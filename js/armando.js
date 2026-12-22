// ARMANDO — o mascote da praça, vivo.
// O desenho é o mesmo assets/mario-armario.svg. Aqui ele é separado em camadas
// (braços, pupilas, boca, gorro...) usando os comentários do próprio arquivo,
// e cada camada é carimbada com o seu movimento.

const K = 114 / 600, X = -58, Y = -141; // do tamanho do SVG para o tamanho na vila
const OMBRO_E = [176, 430], OMBRO_D = [428, 420], PESCOCO = [300, 206], CHAO = [300, 730];

async function fatiar(src, escala) {
  const doc = new DOMParser().parseFromString(await (await fetch(src)).text(), 'image/svg+xml');
  const partes = { base: [], bracoE: [], pupilas: [], boca: [], bracoD: [], gorro: [] };
  let grupo = '';
  for (const no of doc.documentElement.childNodes) {
    if (no.nodeType === 8) { grupo = no.data.trim(); continue; } // comentário = nome do próximo grupo
    if (no.nodeType !== 1 || no.nodeName === 'metadata') continue;
    const texto = new XMLSerializer().serializeToString(no), d = no.getAttribute('d') ?? '';
    if (grupo.startsWith('braço esquerdo')) partes.bracoE.push(texto);
    else if (grupo.startsWith('braço direito')) partes.bracoD.push(texto);
    else if (grupo.startsWith('gorro')) partes.gorro.push(texto);
    else if (grupo.startsWith('painel') && no.nodeName === 'circle') partes.pupilas.push(texto);
    else if (grupo.startsWith('painel') && /^M(272|286)/.test(d)) partes.boca.push(texto);
    else if (grupo) partes.base.push(texto); // a sombra vem antes de qualquer grupo e já está pintada no chão
  }
  const camadas = {};
  await Promise.all(Object.entries(partes).map(async ([nome, itens]) => {
    if (!itens.length) throw new Error(`camada vazia: ${nome}`);
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">${itens.join('')}</svg>`);
    await img.decode();
    const cv = document.createElement('canvas'); cv.width = Math.ceil(114 * escala); cv.height = Math.ceil(152 * escala);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    camadas[nome] = cv;
  }));
  return camadas;
}

// Devolve um objeto do mundo. falante: { olhar, balao }; acenouEm(): hora do último tchau.
export async function criarArmando(x, y, escala, falante, acenouEm) {
  const cam = await fatiar('assets/mario-armario.svg', escala * 1.5);
  let ox = 0, oy = 0, ergue = 0, antes = 0; // suavizados de quadro em quadro
  return {
    y, x0: x - 75, x1: x + 65, y0: y - 160, y1: y + 12,
    desenhar(c, t) {
      const dt = Math.min(100, t - antes); antes = t;
      const suaviza = 1 - Math.exp(-dt / 130), alvo = falante.olhar;
      // olha para você, se estiver por perto; senão, para a frente
      const dx = alvo ? alvo.x - x : 0, dy = alvo ? alvo.y - 60 - (y - 80) : 0, d = Math.hypot(dx, dy), ve = d > 1 && d < 750;
      ox += ((ve ? (dx / d) * 9 : 3) - ox) * suaviza; oy += ((ve ? (dy / d) * 8 : 2) - oy) * suaviza;
      const acenando = t > 0 && performance.now() - acenouEm() < 2200;
      ergue += ((acenando ? 1 : 0) - ergue) * suaviza;
      const respira = Math.sin(t / 640), falando = t > 0 && falante.balao;

      c.save();
      c.translate(x + X, y + Y); c.scale(K, K); // daqui em diante, medidas do SVG
      const em = ([px, py], giro, ex = 1, ey = 1) => { c.translate(px, py); c.rotate(giro); c.scale(ex, ey); c.translate(-px, -py); };
      const por = (nome) => c.drawImage(cam[nome], 0, 0, 600, 800);
      em(CHAO, (ox / 9) * 0.018 + Math.sin(t / 1300) * 0.008, 1 - respira * 0.004, 1 + respira * 0.009);
      // descansando, o braço balança; no tchau, gira para cima e vai e vem
      c.save(); em(OMBRO_E, Math.sin(t / 640) * 0.06 + ergue * (1.95 + Math.sin(t / 85) * 0.3)); por('bracoE'); c.restore();
      por('base');
      c.save(); c.translate(ox, oy); por('pupilas'); c.restore();
      if (t && t % 4300 < 140) for (const px of [244, 358]) { // piscada
        c.fillStyle = '#b37748'; c.beginPath(); c.ellipse(px, 310, 24, 27, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#4a2c18'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(px - 17, 314); c.quadraticCurveTo(px, 322, px + 17, 314); c.stroke();
      }
      c.save(); em([301, 340], 0, 1, falando ? 0.55 + Math.abs(Math.sin(t / 95)) * 0.75 : 1); por('boca'); c.restore();
      c.save(); em(OMBRO_D, Math.sin(t / 900) * 0.045 - ergue * 0.05); por('bracoD'); c.restore();
      c.save(); em(PESCOCO, Math.sin(t / 1300 + 1) * 0.015 - (ox / 9) * 0.015); por('gorro'); c.restore();
      c.restore();
    },
  };
}
