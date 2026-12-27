// ENTRADA — a primeira tela: um armário na neve, à noite, com a vila ao fundo.
//
// O formulário é um bilhete preso nas portas. O Armando recebe quem chega: acena
// quando a pessoa diz o nome, tapa os olhos enquanto ela digita o código e, se der
// certo, o bilhete cai, as portas se abrem e a tela entra pela luz.
//
// Quem é quem:
//   #entrada-ceu     canvas da tela toda: céu, morros, vila, neve caindo
//   #entrada-dentro  canvas pequeno, dentro do armário: o que se vê pelas portas
//   #entrada-avatar  o Armando
//   style.css        o armário em si, o bilhete e o movimento das portas

import { calma } from './calma.js';
import { desenharAvatar, desenharBatida, AVATAR_PADRAO } from './avatar.js';
import { bola, brilho, criarNevasca, desenharArvore, desenharCasa, desenharPinheiro, desenharPoste, ENFEITES, luzesArvore, luzesCasa, piscar } from './cenario.js';
import { prepararCanvas } from './opcoes.js';
import { tocar } from './som.js';

const $ = (id) => document.getElementById(id);
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const mistura = (a, b, k) => a + (b - a) * k;
const FOLGA = 26;       // o fundo é maior que a tela, para poder deslizar com o mouse
const LIMITE = 2600;    // ms: num aparelho lento, a pessoa entra mesmo que as portas não tenham aberto

// Onde ficam as mãos do Armando em cada humor. Medidas do boneco: os pés estão em 0
// e os olhos, perto de -67. A primeira mão é a da esquerda de quem olha.
const MAOS = {
  calmo: () => [[-35, -25], [35, -25]],
  acena: (t) => [[-35, -25], [42 + Math.sin(t / 95) * 9, -78 + Math.abs(Math.sin(t / 95)) * 3]],
  tapa: () => [[-8.5, -65], [9.5, -65]],
  espia: () => [[-8.5, -65], [21, -56]],
  nega: () => [[-30, -40], [30, -40]],
  festa: (t) => [[-37 + Math.sin(t / 60) * 3, -82], [37 - Math.sin(t / 60) * 3, -82]],
};
const SEM_OLHAR = 'Pode digitar, não estou olhando.';
const CARA = { acena: 'feliz', nega: 'triste', festa: 'rindo' };

export function criarEntrada() {
  const tela = $('entrada'), ceu = $('entrada-ceu'), nome = $('nome'), codigo = $('codigo'), fala = $('entrada-fala');
  const casas = [...document.querySelectorAll('.codigo span')];
  let c, larg = 0, alt = 0, fundo, meio, frente, luzes = [], nevasca, dentro, boneco;
  let laco = 0, humor = 'calmo', ate = 0, maos = MAOS.calmo(), mouse = 0, desliza = 0;

  // ---------- o cenário ----------
  // Uma camada é uma imagem pronta: pintada uma vez, copiada a cada quadro.
  const camada = (pintar) => {
    const img = document.createElement('canvas'), k = Math.min(1.5, devicePixelRatio || 1);
    img.width = Math.ceil((larg + FOLGA * 2) * k); img.height = Math.ceil(alt * k);
    const p = img.getContext('2d'); p.scale(k, k); p.translate(FOLGA, 0); pintar(p); return img;
  };
  const morro = (p, y, sobe, onda, cor) => {
    p.beginPath(); p.moveTo(-FOLGA, alt);
    for (let x = -FOLGA; x <= larg + FOLGA; x += 12) p.lineTo(x, y - Math.sin(x / onda + sobe) * 16 - Math.sin(x / (onda * 0.37) + sobe * 2) * 6);
    p.lineTo(larg + FOLGA, alt); p.closePath(); p.fillStyle = cor; p.fill();
  };
  const em = (p, x, y, k, desenhar) => { p.save(); p.translate(x, y); p.scale(k, k); desenhar(p); p.restore(); };

  function montar() {
    const caixa = tela.getBoundingClientRect(), movel = document.querySelector('.guarda-roupa').getBoundingClientRect();
    // o teclado do celular encolhe a tela: o céu fica do tamanho que já tinha
    const novaAlt = caixa.width === larg ? Math.max(alt, caixa.height) : caixa.height;
    if (!caixa.width || (caixa.width === larg && novaAlt === alt)) return;
    larg = caixa.width; alt = novaAlt;
    ceu.style.height = `${alt}px`; c = prepararCanvas(ceu, larg, alt);
    const chao = Math.min(alt - 24, movel.bottom - caixa.top + tela.scrollTop - 14), longe = chao - Math.min(150, alt * 0.2);
    const esq = movel.left - caixa.left, dir = movel.right - caixa.left, largo = esq > 200;
    const k = largo ? 0.62 : 0.42;
    nevasca = criarNevasca(Math.round(Math.min(130, 40 + larg / 14)));
    luzes = [];

    fundo = camada((p) => {
      const g = p.createLinearGradient(0, 0, 0, longe + 20);
      g.addColorStop(0, '#06140f'); g.addColorStop(0.55, '#123829'); g.addColorStop(1, '#3b7560');
      p.fillStyle = g; p.fillRect(-FOLGA, 0, larg + FOLGA * 2, alt);
      for (let i = 0; i < larg / 9; i++) { // espalhadas sem sorteio: a mesma noite para todo mundo
        const x = (i * 137.5) % (larg + FOLGA * 2) - FOLGA, y = ((i * 89.3) % 100) / 100 * longe * 0.8;
        p.globalAlpha = 0.25 + (i % 5) * 0.14; bola(p, x, y, i % 11 ? 0.9 : 1.7, '#f6ecd8');
      }
      p.globalAlpha = 1;
      const baixa = alt < 480, r = largo ? 46 : 24; // com a tela baixa, a lua vai para o lado que está vazio
      const lx = baixa ? larg * 0.07 : largo ? dir + (larg - dir) * 0.52 : larg * 0.84, ly = baixa ? alt * 0.27 : largo ? alt * 0.2 : alt * 0.15;
      const halo = p.createRadialGradient(lx, ly, r, lx, ly, r * 5); halo.addColorStop(0, 'rgba(246,236,216,.22)'); halo.addColorStop(1, 'rgba(246,236,216,0)');
      p.fillStyle = halo; p.fillRect(lx - r * 5, ly - r * 5, r * 10, r * 10);
      bola(p, lx, ly, r, '#f6ecd8'); bola(p, lx - r * 0.3, ly - r * 0.2, r * 0.17, '#e6d8bd'); bola(p, lx + r * 0.32, ly + r * 0.28, r * 0.24, '#e6d8bd'); bola(p, lx + r * 0.1, ly - r * 0.5, r * 0.1, '#e6d8bd');
      morro(p, longe - 22, 1.3, 190, '#4f8a76');
      for (let x = -FOLGA; x < larg + FOLGA; x += 34) em(p, x + (x * 7) % 13, longe - 12 - Math.sin(x / 190 + 1.3) * 14, 0.3 + ((x * 3) % 10) / 70, desenharPinheiro);
      p.globalAlpha = 0.5; morro(p, longe - 14, 1.3, 190, '#4f8a76'); p.globalAlpha = 1; // névoa: o que está longe perde o contraste
    });

    meio = camada((p) => {
      morro(p, longe + 14, 4, 260, '#b9d3c9');
      // a vila: casas acesas dos dois lados do armário, e a árvore da praça
      const lugares = largo
        ? [[0.1, 0], [0.42, 10], [0.74, -2]].flatMap(([f, dy], i) => [[esq * f, dy, i], [dir + (larg - dir) * (1 - f), dy + 4, i + 3]])
        : [[larg * 0.02, -4, 0], [larg * 0.98, 0, 4]];
      lugares.forEach(([x, dy, lote]) => {
        const y = longe + 30 + dy; brilho(p, x, y - 26 * k, 120 * k, 'rgba(255,205,110,.55)');
        em(p, x, y, k, (q) => desenharCasa(q, { lote, nome: '' })); luzes.push([luzesCasa, x, y, k]);
      });
      const ax = largo ? esq * 0.24 : larg * 0.18, ay = longe + (largo ? 46 : 30); brilho(p, ax, ay - 90 * k, 230 * k, 'rgba(255,205,110,.4)');
      em(p, ax, ay, k, desenharArvore); luzes.push([luzesArvore, ax, ay, k]);
      for (const [x, dy, z] of [[esq * 0.58, 44, 0.8], [dir + (larg - dir) * 0.42, 48, 0.9], [dir + (larg - dir) * 0.08, 34, 0.6]]) if (largo) em(p, x, longe + dy, z, desenharPinheiro);
      morro(p, longe + 62, 2.2, 330, '#dbe9e3');
    });

    frente = camada((p) => {
      p.beginPath(); p.moveTo(-FOLGA, chao - 6); p.quadraticCurveTo(larg / 2, chao - 42, larg + FOLGA, chao - 6); p.lineTo(larg + FOLGA, alt); p.lineTo(-FOLGA, alt); p.closePath();
      const g = p.createLinearGradient(0, chao - 30, 0, alt); g.addColorStop(0, '#f4faf7'); g.addColorStop(1, '#cfe2da'); p.fillStyle = g; p.fill();
      const meioX = (esq + dir) / 2, sombra = p.createRadialGradient(0, 0, 0, 0, 0, 1); sombra.addColorStop(0, 'rgba(18,56,41,.5)'); sombra.addColorStop(0.7, 'rgba(18,56,41,.28)'); sombra.addColorStop(1, 'rgba(18,56,41,0)');
      p.save(); p.translate(meioX, chao + 10); p.scale((dir - esq) * 0.6, 20); p.fillStyle = sombra; p.fillRect(-1, -1, 2, 2); p.restore();
      if (!largo) return;
      const perto = alt > 620 ? 1.5 : 1;
      em(p, dir + 62 * perto, chao - 2, perto * 1.15, desenharPoste);
      em(p, dir + 128 * perto, chao + 12, perto * 1.25, ENFEITES.neve);
      if (esq > 330) { em(p, esq - 262, chao + 2, perto * 0.9, ENFEITES.arbusto); em(p, 30, chao + 26, 2.4, desenharPinheiro); em(p, larg - 26, chao + 30, 2.8, desenharPinheiro); }
    });

    // o que se vê pelas portas abertas: a praça, bem iluminada
    const vao = $('entrada-dentro'), w = vao.clientWidth, h = vao.clientHeight; dentro = prepararCanvas(vao, w, h);
    const g = dentro.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1d5a43'); g.addColorStop(0.6, '#ffd98a'); dentro.fillStyle = g; dentro.fillRect(0, 0, w, h);
    brilho(dentro, w / 2, h * 0.6, w * 0.7, 'rgba(255,240,200,.95)');
    dentro.beginPath(); dentro.ellipse(w / 2, h * 1.12, w * 0.9, h * 0.34, 0, 0, Math.PI * 2); dentro.fillStyle = '#fffaf0'; dentro.fill();
    const z = Math.min(1.1, h / 400);
    em(dentro, w * 0.16, h * 0.86, z * 0.95, desenharPinheiro); em(dentro, w * 0.85, h * 0.87, z * 1.05, desenharPinheiro);
    em(dentro, w / 2, h * 0.9, z, (q) => { desenharArvore(q); piscar(q, luzesArvore, 0, 0, 700); });
  }

  function pintarCeu(t) {
    if (!c) return;
    c.clearRect(0, 0, larg, alt);
    const por = (img, k) => c.drawImage(img, -FOLGA + desliza * k, 0, larg + FOLGA * 2, alt);
    por(fundo, 5); por(meio, 13);
    for (const [pontos, x, y, k] of luzes) { c.save(); c.translate(x + desliza * 13, y); c.scale(k, k); piscar(c, pontos, 0, 0, t); c.restore(); }
    varal(t);
    por(frente, 0); // a neve da frente fica parada, porque o armário está em cima dela
    nevasca(c, larg, alt, t);
  }
  // O fio de luzes no alto: barrigas entre um prego e outro.
  function varal(t) {
    const n = Math.max(2, Math.round(larg / 340)), vao = larg / n, y = (u) => 10 + 4 * 30 * u * (1 - u);
    c.beginPath(); for (let i = 0; i < n; i++) for (let j = 0; j <= 14; j++) c.lineTo((i + j / 14) * vao, y(j / 14));
    c.strokeStyle = '#04100b'; c.lineWidth = 2; c.stroke();
    const pontos = []; for (let i = 0; i < n; i++) for (let j = 0; j < 7; j++) { const u = (j + 0.5) / 7; pontos.push([(i + u) * vao, y(u) + 7]); }
    c.save(); piscar(c, pontos, 0, 0, t); c.restore();
  }

  // ---------- o Armando ----------
  function sentir(novo, ms = 0, frase) { humor = novo; ate = ms ? performance.now() + ms : 0; if (frase !== undefined) fala.textContent = frase; if (calma) quadro(performance.now()); }
  const olhandoCodigo = () => document.activeElement === codigo;
  function pintarArmando(t) {
    if (ate && t > ate) { ate = 0; humor = olhandoCodigo() ? 'tapa' : 'calmo'; }
    // de vez em quando ele não resiste e espia por entre as luvas
    const agora = humor === 'tapa' && codigo.value.length && t % 5200 < 900 ? 'espia' : humor;
    const alvo = MAOS[agora](t), k = calma ? 1 : 0.2;
    maos = maos.map((m, i) => [mistura(m[0], alvo[i][0], k), mistura(m[1], alvo[i][1], k)]);
    const pulo = calma ? 0 : humor === 'festa' ? Math.abs(Math.sin(t / 160)) * 16 : 0, inclina = humor === 'nega' && !calma ? Math.sin(t / 70) * 0.07 : agora === 'espia' ? 0.06 : 0;
    boneco.clearRect(0, 0, 220, 240);
    boneco.save(); boneco.scale(1.55, 1.55);
    const x = 71, y = 149, pose = { maos: maos.map(([mx, my]) => ({ x: mx, y: my })), pulo, inclina, agacha: 0, cara: CARA[humor], ms: t };
    desenharAvatar(boneco, AVATAR_PADRAO, x, y, { t, escala: 3, tocando: pose });
    desenharBatida(boneco, AVATAR_PADRAO, x, y, 1, pose); // os braços vão por cima do rosto
    boneco.restore();
  }

  function quadro(t) { desliza += (mouse - desliza) * 0.05; pintarCeu(calma ? 0 : t); pintarArmando(t); }
  // Fora desta tela o desenho para e devolve a memória das imagens grandes.
  function girar(t) {
    laco = 0;
    if (tela.hidden) { fundo = meio = frente = c = null; larg = alt = ceu.width = 0; return; }
    quadro(t);
    if (!calma) laco = requestAnimationFrame(girar);
  }

  // ---------- o bilhete ----------
  // O campo de verdade é invisível e fica por cima; as quatro casas só mostram os números.
  function pintarCodigo() {
    casas.forEach((s, i) => { s.textContent = codigo.value[i] ?? ''; s.classList.toggle('vez', olhandoCodigo() && i === Math.min(3, codigo.value.length)); });
  }
  const primeiroNome = () => (nome.value ? nome.selectedOptions[0].textContent : '');
  nome.addEventListener('change', () => { if (nome.value) { sentir('acena', 2400, `Oi, ${primeiroNome()}!`); tocar('balao'); } });
  codigo.addEventListener('focus', () => { pintarCodigo(); sentir('tapa', 0, SEM_OLHAR); });
  codigo.addEventListener('blur', () => { pintarCodigo(); if (humor === 'tapa') sentir('calmo', 0, primeiroNome() ? `Oi, ${primeiroNome()}!` : 'Boa noite! Quem chegou?'); });
  codigo.addEventListener('input', () => { const so = codigo.value.replace(/\D/g, ''); if (so !== codigo.value) codigo.value = so; pintarCodigo(); fala.textContent = SEM_OLHAR; });
  tela.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse') mouse = 1 - (ev.clientX / innerWidth) * 2; });
  new ResizeObserver(() => {
    if (tela.hidden) return;
    montar(); if (calma) quadro(performance.now());
    if (tela.contains(document.activeElement) && innerWidth < 900) document.activeElement.scrollIntoView({ block: 'center' }); // o teclado abriu
  }).observe(tela);

  return {
    // Chamado sempre que esta tela aparece.
    ligar() {
      boneco ??= prepararCanvas($('entrada-avatar'), 220, 240);
      pintarCodigo(); sentir('calmo', 0, 'Boa noite! Quem chegou?'); montar();
      if (!laco) laco = requestAnimationFrame(girar);
    },
    errou(frase) { pintarCodigo(); sentir('nega', 1500, frase); tocar('negado'); },
    // Código certo: o bilhete cai, as portas se abrem e a tela entra pela luz.
    async abrir() {
      codigo.blur(); sentir('festa', 0, 'Pode entrar!');
      if (calma) return;
      tela.scrollTo(0, 0); tela.classList.add('abrindo'); $('clarao').classList.add('cheio');
      // Os tempos estão no CSS. Aqui só esperamos o clarão cobrir a tela, que é o último a acabar.
      const clarao = $('clarao').getAnimations()[0], limite = espera(LIMITE);
      await Promise.race([clarao?.ready, limite]);
      tocar('porta', { em: 260 }); tocar('chegou', { em: 620 });
      await Promise.race([clarao?.finished.catch(() => {}), limite]);
    },
    // Volta tudo ao lugar. O clarão some devagar por cima da tela seguinte.
    fechar() { tela.classList.remove('abrindo'); $('clarao').classList.remove('cheio'); pintarCodigo(); },
  };
}
