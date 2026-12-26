// UTENSÍLIOS — objetos que o boneco segura e usa: confete, mão gigante,
// corneta e bola de neve.
//
// São duas coisas separadas:
//   p.item  o que está na mão (continua lá enquanto a pessoa anda)
//   p.uso   { t0 }: quando ela usou pela última vez
// Pela rede vai só "peguei tal coisa" e "usei agora". O que voa pelo ar é um
// EFEITO: uma função do tempo, que cada navegador calcula igual.
//
// Para criar outro, acrescente aqui: o menu e a rede já o reconhecem.

const { sin, cos, abs, min, max, PI } = Math;
const CORES = ['#e0313b', '#e8b23a', '#5ab4dc', '#4fae6d', '#f08ab0', '#f6ecd8'];

function bola(c, x, y, r, cor) { c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fillStyle = cor; c.fill(); }
function caixa(c, x, y, w, h, r, cor) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = cor; c.fill(); }
const mistura = (a, b, k) => a + (b - a) * k;
// Número "sorteado", mas sempre o mesmo para o mesmo i.
const acaso = (i) => { const v = sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

// loja: true = precisa comprar (o preço está no banco)
// cobreMao: a pessoa enfia a mão DENTRO do objeto, então a luva não aparece
// dura: quanto o uso leva (ms); verbo: texto do botão
// guarda/usa: onde a mão fica ([x, y] a partir do chão) e quanto o objeto gira
// desenhar(c, ms, desvira): origem na mão; ms = -1 quando só está segurando.
//   desvira() anula o espelhamento, para números e letras não saírem ao contrário
export const UTENSILIOS = {
  confete: {
    loja: true, nome: 'Confete', verbo: 'Estourar confete', dura: 1300,
    guarda: { mao: [36, -33], gira: 0.3 },
    usa: (ms) => ({ mao: [41, -62 + (ms > 260 ? max(0, 1 - (ms - 260) / 220) * 9 : 0)], gira: 0.28 }),
    desenhar(c, ms) {
      c.beginPath(); c.moveTo(-4, 8); c.lineTo(4, 8); c.lineTo(9, -27); c.lineTo(-9, -27); c.closePath(); c.fillStyle = '#c8323a'; c.fill();
      c.save(); c.clip(); c.strokeStyle = '#f6ecd8'; c.lineWidth = 4; for (let y = -34; y < 12; y += 11) { c.beginPath(); c.moveTo(-11, y + 8); c.lineTo(11, y); c.stroke(); } c.restore();
      c.beginPath(); c.ellipse(0, -27, 9.5, 3.4, 0, 0, PI * 2); c.fillStyle = '#e8b23a'; c.fill();
      c.beginPath(); c.ellipse(0, -27, 6.8, 2, 0, 0, PI * 2); c.fillStyle = '#7a5312'; c.fill();
      if (ms < 260) for (let i = 0; i < 4; i++) bola(c, -4.5 + i * 3, -28 - (i % 2) * 1.5, 1.9, CORES[i]);
      const k = (ms - 260) / 170; // clarão do estouro
      if (k > 0 && k < 1) { c.globalAlpha = 1 - k; bola(c, 0, -32, 9 + k * 15, '#fff3c4'); c.globalAlpha = 1; }
    },
  },
  mao: {
    loja: true, cobreMao: true, nome: 'Mão nº 1', verbo: 'Torcer', dura: 2600,
    guarda: { mao: [40, -40], gira: 0.1 },
    usa: (ms) => ({ mao: [42 + sin(ms / 130) * 9, -70 - abs(cos(ms / 130)) * 5], gira: 0.12 + sin(ms / 130) * 0.42, cresce: 1.3 }),
    desenhar(c, ms, desvira) {
      const forma = (folga) => { // punho, dedão, dedos fechados e o indicador para cima
        caixa(c, -11 - folga, -13 - folga, 22 + folga * 2, 17 + folga * 2, 5 + folga, c.fillStyle);
        caixa(c, -16 - folga, -33 - folga, 32 + folga * 2, 24 + folga * 2, 8 + folga, c.fillStyle);
        caixa(c, -14 - folga, -62 - folga, 12 + folga * 2, 38 + folga * 2, 6 + folga, c.fillStyle);
        c.save(); c.translate(15, -19); c.rotate(0.55); caixa(c, -5 - folga, -13 - folga, 11 + folga * 2, 19 + folga * 2, 5.5 + folga, c.fillStyle); c.restore();
      };
      c.fillStyle = '#8f1f27'; forma(1.8); c.fillStyle = '#d93a43'; forma(0);
      c.strokeStyle = '#8f1f27'; c.lineWidth = 1.6; c.lineCap = 'round';
      for (const x of [1.5, 8.5]) { c.beginPath(); c.moveTo(x, -32); c.lineTo(x, -26); c.stroke(); }
      caixa(c, -11, -3, 22, 6, 2.5, '#f6ecd8');
      c.save(); c.translate(0, -16); desvira(); c.fillStyle = '#f6ecd8'; c.font = '800 13px "DM Sans", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('nº1', 0, 0); c.restore();
      if (ms >= 0) { // risquinhos de movimento
        c.strokeStyle = '#e8b23a'; c.lineWidth = 2.4; c.globalAlpha = abs(cos(ms / 130));
        for (const s of [-1, 1]) for (const i of [0, 1]) { c.beginPath(); c.arc(-3, -34, 30 + i * 6, -PI / 2 + s * 0.45, -PI / 2 + s * 0.8, s < 0); c.stroke(); }
        c.globalAlpha = 1;
      }
    },
  },
  corneta: {
    loja: true, nome: 'Corneta', verbo: 'Tocar corneta', dura: 1500,
    guarda: { mao: [36, -30], gira: -1.05 },
    usa: (ms) => ({ mao: [29, -55 + sin(ms / 28) * 0.8], gira: -0.16 + sin(ms / 34) * 0.025 }),
    desenhar(c, ms, desvira) {
      c.strokeStyle = '#b98416'; c.lineWidth = 5.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-15, 0); c.lineTo(18, 0); c.stroke();
      c.strokeStyle = '#efc04e'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-15, -0.6); c.lineTo(18, -0.6); c.stroke();
      caixa(c, -18, -3.4, 4, 6.8, 1.5, '#b98416');
      c.beginPath(); c.moveTo(12, -2.6); c.quadraticCurveTo(28, -3, 35, -12); c.lineTo(35, 12); c.quadraticCurveTo(28, 3, 12, 2.6); c.closePath(); c.fillStyle = '#efc04e'; c.fill();
      c.beginPath(); c.ellipse(35, 0, 3.6, 12.4, 0, 0, PI * 2); c.fillStyle = '#b98416'; c.fill(); c.beginPath(); c.ellipse(35.4, 0, 2.1, 9.4, 0, 0, PI * 2); c.fillStyle = '#6e4a0c'; c.fill();
      c.strokeStyle = '#c8323a'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(7, 2); c.quadraticCurveTo(3, 9, 6, 15); c.moveTo(8, 2); c.quadraticCurveTo(12, 9, 9, 14); c.stroke(); bola(c, 7.5, 2.6, 2.8, '#c8323a');
      if (ms < 120 || ms > 1300) return;
      c.strokeStyle = '#e8b23a'; c.lineWidth = 3;
      for (let i = 0; i < 3; i++) { const k = ((ms - 120) / 520 + i / 3) % 1; c.globalAlpha = (1 - k) * 0.95; c.beginPath(); c.arc(32, 0, 14 + k * 40, -0.55, 0.55); c.stroke(); }
      c.globalAlpha = min(1, (1300 - ms) / 200); c.save(); c.translate(62, -30 + sin(ms / 40) * 1.5); desvira(); c.rotate(-0.08);
      c.font = '800 19px "DM Sans", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = '#f6ecd8'; c.lineWidth = 5; c.strokeText('FAAAA!', 0, 0); c.fillStyle = '#c8323a'; c.fillText('FAAAA!', 0, 0); c.restore();
      c.globalAlpha = 1;
    },
  },
  neve: {
    nome: 'Bola de neve', verbo: 'Jogar neve', dura: 1100,
    guarda: { mao: [36, -35], gira: 0 },
    // leva a mão para trás, arremessa e volta
    usa: (ms) => { const k = min(1, ms / 190), a = min(1, max(0, (ms - 190) / 90)); return { mao: [mistura(27 * k + 36 * (1 - k), 51, a), mistura(-86 * k - 35 * (1 - k), -57, a)], gira: 0 }; },
    desenhar(c, ms) {
      const r = ms < 0 || ms < 220 ? 8.5 : 8.5 * max(0, (ms - 800) / 300); // outra bola vai se formando
      if (r <= 0.4) return;
      bola(c, 0, -7, r + 0.8, '#b9d3d6'); bola(c, 0, -7, r, '#ffffff'); bola(c, 2.2, -4.8, r * 0.55, '#e3efee');
    },
  },
};
export const ehUtensilio = (nome) => Object.hasOwn(UTENSILIOS, nome);

// Onde está a mão direita e quanto o objeto gira. maoDoGesto: num emote, o
// objeto acompanha a mão em vez de ficar parado.
export function poseDoItem(item, ms, maoDoGesto) {
  const u = UTENSILIOS[item], g = u.guarda;
  if (ms < 0) return { mao: maoDoGesto ?? g.mao, gira: g.gira, cresce: 1 };
  const alvo = u.usa(ms), k = min(1, ms / 140, (u.dura - ms) / 200); // entra e sai sem tranco
  return { mao: [mistura(g.mao[0], alvo.mao[0], k), mistura(g.mao[1], alvo.mao[1], k)], gira: mistura(g.gira, alvo.gira, k), cresce: mistura(1, alvo.cresce ?? 1, k) };
}
export function desenharItem(c, item, ms, pose) {
  const espelhado = c.getTransform().a < 0;
  c.save(); c.translate(...pose.mao); c.rotate(pose.gira); c.scale(pose.cresce, pose.cresce);
  UTENSILIOS[item].desenhar(c, ms, () => { if (espelhado) c.scale(-1, 1); });
  c.restore();
}

// Há quantos ms a pessoa está usando o objeto (-1 = só segurando).
export function usoDe(p, agora) {
  const ms = p.item && p.uso ? agora - p.uso.t0 : -1;
  return ms >= 0 && ms < UTENSILIOS[p.item].dura ? ms : -1;
}

// ---------- o que voa pelo ar ----------
export const ALCANCE = 700; // até onde dá para jogar a bola
const SOLTA = 220; // a bola sai da mão um pouco depois do clique
const voo = (d) => 260 + d * 1.05;
export const chegadaDaBola = (d) => SOLTA + voo(d);

const VIDA = { confete: 9500, neve: 2600 };
// de: { x, y, dir } de quem usou; ate: onde a bola cai
export function criarEfeito(tipo, de, ate, t0) {
  if (tipo === 'confete') return { tipo, x: de.x, y: de.y, dir: de.dir, t0: t0 + 260, vida: VIDA.confete, local: de.local };
  if (tipo !== 'neve') return null;
  const d = Math.hypot(ate.x - de.x, ate.y - de.y);
  return { tipo, x: de.x, y: de.y, dir: de.dir, ate, quem: de.quem, t0: t0 + SOLTA, chega: t0 + chegadaDaBola(d), vida: voo(d) + VIDA.neve, local: de.local, acertou: null };
}

// Cada papelzinho sai rápido, freia no ar e desce planando até o seu lugar no
// chão, onde fica até sumir. chao: true desenha só os que já caíram.
export function desenharConfete(c, dir, ms, chao, calma = false) {
  if (ms < 0) return;
  const s = ms / 1000;
  c.globalAlpha = min(1, (VIDA.confete - ms) / 1500);
  for (let i = 0; i < 64; i++) {
    const a = -PI / 2 + 0.32 + (acaso(i) - 0.5) * 1.15, forca = 330 + acaso(i + 90) * 420, cai = 62 + acaso(i + 40) * 40;
    const vx = cos(a) * forca / 3.2, vy = sin(a) * forca / 3.2, piso = -6 + acaso(i + 200) * 46;
    const pousa = (piso + 92 - vy) / cai, t = calma ? pousa : min(s, pousa), parou = t >= pousa;
    if (parou !== chao) continue;
    const freio = 1 - Math.exp(-3.2 * t);
    const x = dir * (50 + vx * freio + sin(t * 3 + i) * 9), y = -92 + vy * freio + cai * t;
    c.save(); c.translate(x, parou ? piso : y); c.rotate(i + (parou ? 0 : t * 5)); c.scale(1, parou ? 0.6 : cos(t * 8 + i)); // gira como papel
    c.fillStyle = CORES[i % 6];
    if (i % 9) c.fillRect(-3.6, -2.2, 7.2, 4.4);
    else { c.strokeStyle = CORES[i % 5]; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-9, 0); c.bezierCurveTo(-5, -8, -1, 8, 3, 0); c.quadraticCurveTo(6, -6, 9, 0); c.stroke(); } // serpentina
    c.restore();
  }
  c.globalAlpha = 1;
}

function desenharBola(c, e, agora, chao) {
  const total = e.chega - e.t0, k = (agora - e.t0) / total, fim = e.acertou ? e.ate.y - 60 : e.ate.y - 3;
  if (k < 0) return;
  if (k < 1) {
    const x0 = e.x + e.dir * 51, y0 = e.y - 64, onde = (q) => [mistura(x0, e.ate.x, q), mistura(y0, e.ate.y - 60, q) - sin(q * PI) * (22 + total * 0.09)];
    if (chao) { bola(c, onde(k)[0], mistura(e.y, e.ate.y, k), 5, 'rgba(18,56,41,.18)'); return; }
    for (let i = 5; i >= 0; i--) { const q = k - i * 0.03; if (q < 0) continue; const [x, y] = onde(q); c.globalAlpha = i ? 0.4 - i * 0.06 : 1; if (!i) bola(c, x, y, 9.4, '#b9d3d6'); bola(c, x, y, i ? 7 - i : 8.5, '#fff'); }
    c.globalAlpha = 1; return;
  }
  const s = (agora - e.chega) / 1000;
  if (chao) { // errou: fica um montinho
    if (!e.acertou) { c.globalAlpha = max(0, min(1, 2.6 - s)); c.fillStyle = '#c4dcdd'; c.beginPath(); c.ellipse(e.ate.x, e.ate.y, 17, 6.5, 0, 0, PI * 2); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(e.ate.x, e.ate.y - 2, 14, 5, 0, 0, PI * 2); c.fill(); c.globalAlpha = 1; }
    return;
  }
  if (s > 0.6) return;
  c.globalAlpha = 1 - s / 0.6;
  for (let i = 0; i < 14; i++) { const a = i * 0.449, d = (34 + acaso(i) * 34) * (1 - (1 - s / 0.6) ** 2); bola(c, e.ate.x + cos(a) * d, fim + sin(a) * d * 0.7 + s * s * 110, 5 * (1 - s) * (0.6 + acaso(i + 5) * 0.6), '#fff'); }
  c.globalAlpha = 1;
}

// Chamada duas vezes por quadro: o que está no chão (antes das pessoas) e o que
// está no ar (depois delas).
export function desenharEfeitos(c, efeitos, local, agora, chao, calma) {
  for (const e of efeitos) {
    if (e.local !== local) continue;
    if (e.tipo === 'confete') { c.save(); c.translate(e.x, e.y); desenharConfete(c, e.dir, agora - e.t0, chao, calma); c.restore(); }
    else desenharBola(c, e, agora, chao);
  }
}
