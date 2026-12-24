// CENÁRIO — o desenho da vila.
//
// Duas camadas:
//  1. O CHÃO (neve, ruas, praça) nunca muda: é pintado uma vez numa imagem
//     do tamanho do mundo, e a cada quadro só copiamos o pedaço visível.
//  2. Os OBJETOS (casas, árvores, telão) são "carimbos" prontos, desenhados do
//     fundo para a frente junto com os avatares. Quem tem o pé mais embaixo na
//     tela é desenhado por último; é isso que deixa passar por trás das casas.

import { MUNDO, CABANA, MURAL, PRACA, TELAO, ARVORE, ARMANDO, RENA, SINO, FOGUEIRA, FOGOS, LAGO, NEVE, ARCO, CLAREIRAS, noCaminho, sorteador } from './mapa.js';
import { criarArmando } from './armando.js';
import { ATRACOES, criarAtracoes, criarPorCima, criarPinguim, desenharFogos, rotaDoTreno, SHOW, VAGAS } from './atracoes.js';
import { criarRecantos } from './recantos.js';
import { criarBarraca } from './loja.js';
import { criarProvador } from './cabideiro.js';
import { criarSalinha } from './poltrona.js';
import { criarMuralDaVila } from './mural.js';
import { criarMamulengo, criarCabanaPorFora } from './mamulengo.js';
import { desenharPresente, normalizarEmbrulho } from './presente.js';

const LUZES = ['#ff5a5a', '#ffd24a', '#5ad0ff', '#7dff8a'];
const TITULO = '"Crimson Text", Georgia, serif', TEXTO = '"DM Sans", system-ui, sans-serif';
const PAREDES = ['#b37748', '#a4483f', '#4f8468', '#d8b77c', '#5e88a3', '#8d5f7d', '#c98a4b', '#7f8d5a'];

function carregarImagem(src) {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => { console.warn('Imagem não carregou:', src); ok(null); }; // a vila abre mesmo assim
    img.src = src;
  });
}

// Cria um carimbo. (ax, ay) é o ponto da imagem que encosta no chão.
export function carimbo(largura, altura, ax, ay, escala, desenhar) {
  const img = document.createElement('canvas');
  img.width = Math.ceil(largura * escala); img.height = Math.ceil(altura * escala);
  const c = img.getContext('2d');
  c.scale(escala, escala); c.translate(ax, ay);
  desenhar(c);
  return { img, largura, altura, ax, ay };
}
export function carimbar(c, s, x, y, k = 1) { c.drawImage(s.img, x - s.ax * k, y - s.ay * k, s.largura * k, s.altura * k); }

export function poligono(c, pontos, cor) {
  c.beginPath(); pontos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = cor; c.fill();
}
export function caixa(c, x, y, w, h, r, cor) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = cor; c.fill(); }
export function bola(c, x, y, r, cor, ry = r) { c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2); c.fillStyle = cor; c.fill(); }
export function brilho(c, x, y, r, cor) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, cor); g.addColorStop(1, 'rgba(255,205,110,0)');
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}

// ---------- chão ----------
function pintarChao(mapa) {
  const img = document.createElement('canvas');
  img.width = MUNDO.largura; img.height = MUNDO.altura;
  const c = img.getContext('2d'), r = sorteador(77);

  c.fillStyle = '#dce9e4'; c.fillRect(0, 0, MUNDO.largura, MUNDO.altura);
  // montinhos de neve
  for (let i = 0; i < 260; i++) {
    const x = r() * MUNDO.largura, y = r() * MUNDO.altura, w = 40 + r() * 130;
    bola(c, x, y, w, r() > 0.45 ? 'rgba(255,255,255,.22)' : 'rgba(150,190,180,.06)', w * 0.3);
  }
  // clareira escura atrás da primeira fileira de pinheiros
  const topo = c.createLinearGradient(0, 0, 0, 210);
  topo.addColorStop(0, '#123829'); topo.addColorStop(0.45, '#2c5a48'); topo.addColorStop(1, 'rgba(220,233,228,0)');
  c.fillStyle = topo; c.fillRect(0, 0, MUNDO.largura, 210);

  // Caminhos: neve amontoada, neve suja e chão batido, sempre TUDO de uma camada
  // antes da próxima. Assim um caminho se abre no outro, sem borda no meio.
  for (const [cor, sobra] of [['#eef6f2', 17], ['#dfd6c2', 6], ['#cdbb9b', 0]]) {
    for (const k of mapa.caminhos) for (const p of k) bola(c, p.x, p.y, p.r + sobra, cor, (p.r + sobra) * 0.94);
    bola(c, PRACA.x, PRACA.y, PRACA.rx + sobra * 0.8, cor, PRACA.ry + sobra * 0.7);
  }
  for (const k of CLAREIRAS) { bola(c, k.x, k.y, k.rx, 'rgba(205,187,155,.35)', k.ry); bola(c, k.x + 6, k.y + 2, k.rx * 0.8, 'rgba(205,187,155,.4)', k.ry * 0.76); }
  // textura: terra revirada, pedrinhas e neve que ficou nas beiradas
  for (const k of mapa.caminhos) for (let i = 0; i < k.length; i++) {
    const p = k[i], q = k[Math.min(i + 1, k.length - 1)], o = k[Math.max(i - 1, 0)], d = Math.hypot(q.x - o.x, q.y - o.y) || 1, nx = -(q.y - o.y) / d, ny = (q.x - o.x) / d;
    const em = (lado, raio, cor, alto) => bola(c, p.x + nx * lado, p.y + ny * lado, raio, cor, alto);
    if (r() < 0.55) em((r() - 0.5) * p.r * 1.5, 4 + r() * 8, r() > 0.5 ? 'rgba(120,96,64,.13)' : 'rgba(255,250,235,.22)', 2 + r() * 3);
    if (r() < 0.16) { const l = (r() > 0.5 ? 1 : -1) * p.r * (0.75 + r() * 0.35), g = 2.5 + r() * 3.5; em(l, g, '#a69a84', g * 0.72); em(l - 0.8, g * 0.6, '#c3b8a2', g * 0.38); }
    if (r() < 0.2) em((r() > 0.5 ? 1 : -1) * p.r * (0.95 + r() * 0.25), 7 + r() * 11, 'rgba(244,250,247,.9)', 4 + r() * 4);
  }
  // anéis de pedra da praça
  for (let anel = 1; anel <= 6; anel++) {
    const k = anel / 6.4, n = 10 + anel * 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + anel * 0.4;
      c.save(); c.translate(PRACA.x + Math.cos(a) * PRACA.rx * k, PRACA.y + Math.sin(a) * PRACA.ry * k);
      c.beginPath(); c.ellipse(0, 0, 17, 8, 0, 0, Math.PI * 2);
      c.fillStyle = r() > 0.5 ? 'rgba(120,96,64,.15)' : 'rgba(255,250,235,.26)'; c.fill(); c.restore();
    }
  }
  // meio-fio de pedras em volta da praça, com vão em cada entrada
  for (let i = 0; i < 118; i++) {
    const a = (i / 118) * Math.PI * 2, x = PRACA.x + Math.cos(a) * (PRACA.rx - 3), y = PRACA.y + Math.sin(a) * (PRACA.ry - 3), g = 8 + r() * 3.5;
    if (noCaminho(mapa.caminhos, x, y, 2)) continue;
    bola(c, x, y + 2, g, 'rgba(70,55,35,.3)', g * 0.62); bola(c, x, y, g, r() > 0.5 ? '#a39a89' : '#b5ab98', g * 0.62); bola(c, x - 1, y - 2.5, g * 0.7, r() > 0.4 ? '#f4faf7' : '#c9c0ae', g * 0.3);
  }
  pintarLago(c);

  // luz quente derramada no chão
  for (const k of mapa.casas) brilho(c, k.x, k.y + 18, 120, 'rgba(255,205,110,.42)');
  for (const p of mapa.postes) brilho(c, p.x, p.y, 130, 'rgba(255,205,110,.45)');
  brilho(c, ARVORE.x, ARVORE.y, 230, 'rgba(255,205,110,.45)'); brilho(c, FOGUEIRA.x, FOGUEIRA.y, 210, 'rgba(255,160,70,.55)');

  // sombras de tudo que está de pé
  const s = 'rgba(18,56,41,.17)';
  for (const p of mapa.pinheiros) bola(c, p.x + 8, p.y, 34 * p.tamanho, s, 10 * p.tamanho);
  for (const k of mapa.casas) bola(c, k.x + 14, k.y - 4, 100, s, 20);
  for (const e of mapa.enfeites) bola(c, e.x + 4, e.y, 20 * e.tamanho, s, 6 * e.tamanho);
  for (const [o, w] of [[NEVE, 32], [RENA, 112], [SINO, 62], [FOGOS, 46], [CABANA, 80], [MURAL, 108]]) bola(c, o.x + 5, o.y, w, s, 11);
  bola(c, ARVORE.x + 10, ARVORE.y, 100, s, 24); bola(c, TELAO.x + 10, TELAO.y, 230, s, 14); bola(c, ARMANDO.x + 4, ARMANDO.y, 42, s, 10);
  return img;
}

// ---------- carimbos ----------
export function desenharPinheiro(c) {
  caixa(c, -6, -18, 12, 18, 2, '#5a3820');
  for (const [y, w, h] of [[-12, 38, 48], [-42, 30, 42], [-70, 21, 38]]) {
    poligono(c, [[-w, y], [0, y - h], [w, y]], '#24573f');
    poligono(c, [[0, y - h], [w, y], [w * 0.25, y]], '#1b4632');
    c.beginPath(); c.moveTo(0, y - h); c.lineTo(-w * 0.55, y - h * 0.45);
    c.quadraticCurveTo(-w * 0.25, y - h * 0.32, -w * 0.08, y - h * 0.5);
    c.quadraticCurveTo(w * 0.2, y - h * 0.3, w * 0.5, y - h * 0.5); c.closePath(); c.fillStyle = '#f4faf7'; c.fill();
  }
}

export function desenharCasa(c, casa) {
  const parede = PAREDES[casa.lote % PAREDES.length];
  caixa(c, 32, -160, 22, 44, 2, '#8a4a3c'); caixa(c, 28, -165, 30, 9, 4, '#fff');
  caixa(c, -72, -88, 144, 88, 3, parede);
  c.strokeStyle = 'rgba(40,20,10,.16)'; c.lineWidth = 2;
  for (let y = -74; y < 0; y += 14) { c.beginPath(); c.moveTo(-72, y); c.lineTo(72, y); c.stroke(); }
  c.fillStyle = 'rgba(40,20,10,.20)'; c.fillRect(-72, -86, 144, 8);

  // telhado e a neve por cima dele
  poligono(c, [[-90, -82], [-56, -142], [56, -142], [90, -82]], '#7b3a30');
  c.beginPath(); c.moveTo(-58, -146); c.lineTo(58, -146); c.quadraticCurveTo(66, -144, 78, -112);
  c.quadraticCurveTo(60, -98, 44, -110); c.quadraticCurveTo(24, -98, 4, -110); c.quadraticCurveTo(-18, -96, -38, -110);
  c.quadraticCurveTo(-58, -98, -78, -112); c.quadraticCurveTo(-66, -144, -58, -146); c.fillStyle = '#fafdfb'; c.fill();
  caixa(c, -92, -87, 184, 8, 4, '#fff');

  // porta com guirlanda
  caixa(c, -19, -56, 38, 56, 5, '#f6ecd8'); caixa(c, -15, -52, 30, 52, 4, '#5a3820');
  c.beginPath(); c.arc(0, -34, 7, 0, Math.PI * 2); c.strokeStyle = '#2f7a4b'; c.lineWidth = 4.5; c.stroke();
  bola(c, 0, -27, 2.6, '#c8323a'); bola(c, 10, -20, 2, '#e8b23a');

  // janelas acesas
  for (const x of [-46, 46]) {
    caixa(c, x - 17, -61, 34, 34, 3, '#f6ecd8'); caixa(c, x - 13, -57, 26, 26, 1, '#ffd98a');
    c.fillStyle = '#f6ecd8'; c.fillRect(x - 1.5, -57, 3, 26); c.fillRect(x - 13, -45.5, 26, 3);
    caixa(c, x - 19, -29, 38, 6, 3, '#fff');
  }
  // placa com o nome
  c.font = `700 15px ${TEXTO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  let nome = casa.nome;
  while (c.measureText(nome).width > 118 && nome.length > 3) nome = nome.replace(/…?$/, '').slice(0, -1) + '…';
  const w = c.measureText(nome).width + 24;
  caixa(c, -w / 2, -110, w, 24, 6, '#5a3820'); caixa(c, -w / 2 + 2, -108, w - 4, 20, 5, '#6e4426');
  c.fillStyle = '#f6ecd8'; c.fillText(nome, 0, -97.5);
  bola(c, -64, 0, 16, '#fff', 6); bola(c, 62, 0, 20, '#fff', 7);
}

export function desenharArvore(c) {
  caixa(c, -14, -34, 28, 34, 3, '#5a3820');
  for (const [y, w, h] of [[-24, 98, 100], [-84, 78, 88], [-140, 56, 76], [-190, 36, 60]]) {
    poligono(c, [[-w, y], [0, y - h], [w, y]], '#2a6b4a');
    poligono(c, [[0, y - h], [w, y], [w * 0.2, y]], '#1f5439');
    c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(0, y + 18, w, y); c.lineTo(w * 0.86, y - 13); c.quadraticCurveTo(0, y + 6, -w * 0.86, y - 13); c.closePath();
    c.fillStyle = 'rgba(250,253,251,.9)'; c.fill();
  }
  for (const [x, y, cor] of [[-46, -48, '#c8323a'], [8, -40, '#e8b23a'], [52, -50, '#c8323a'], [-24, -104, '#e8b23a'], [28, -98, '#c8323a'], [-14, -154, '#c8323a'], [18, -160, '#e8b23a'], [0, -204, '#c8323a']]) {
    bola(c, x, y, 6.5, cor); bola(c, x - 2, y - 2, 1.8, 'rgba(255,255,255,.75)');
  }
  c.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 9 : 21, a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(Math.cos(a) * r, -254 + Math.sin(a) * r); }
  c.closePath(); c.fillStyle = '#f2cc5c'; c.fill(); c.strokeStyle = '#c9932a'; c.lineWidth = 2; c.stroke();
}

// O telão é um "armário deitado": por enquanto mostra a arte das premiações.
function desenharTelao(c, arte) {
  const l = TELAO.largura;
  for (const x of [-l / 2 + 40, l / 2 - 56]) caixa(c, x, -44, 16, 44, 2, '#5a3820');
  caixa(c, -l / 2, -190, l, 158, 10, '#9a6238'); caixa(c, -l / 2 - 8, -198, l + 16, 16, 6, '#7b4a2a');
  caixa(c, -l / 2 + 12, -172, l - 24, 128, 6, '#123829');
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (arte) {
    const w = l - 32, h = w / 4;
    c.drawImage(arte, -w / 2, -168, w, h);
  } else {
    c.fillStyle = '#f6ecd8'; c.font = `600 38px ${TITULO}`; c.fillText('Armário Awards', 0, -120);
  }
  c.fillStyle = '#f2cc5c'; c.font = `700 13px ${TEXTO}`; c.fillText('27 de dezembro, aqui na praça', 0, -56);
  c.beginPath(); c.moveTo(-l / 2 - 8, -194); c.quadraticCurveTo(-l / 4, -214, 0, -200); c.quadraticCurveTo(l / 4, -212, l / 2 + 8, -194); c.closePath(); c.fillStyle = '#fff'; c.fill();
}

export function desenharPoste(c) {
  caixa(c, -3, -86, 6, 86, 2, '#26392f'); caixa(c, -8, -6, 16, 6, 2, '#26392f');
  brilho(c, 0, -95, 36, 'rgba(255,215,130,.75)');
  caixa(c, -9, -107, 18, 22, 3, '#ffe2a0'); caixa(c, -12, -111, 24, 6, 3, '#26392f'); caixa(c, -10, -115, 20, 6, 3, '#fff');
}

export function pintarLago(c, { x, y, rx, ry } = LAGO) {
  bola(c, x, y + 4, rx + 20, '#f4faf7', ry + 17); bola(c, x, y, rx, '#a9d3e0', ry); bola(c, x - 12, y - 8, rx * 0.86, '#bfe0ea', ry * 0.78);
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.lineCap = 'round';
  for (const [a, b, w] of [[-90, -30, 60], [20, -44, 44], [60, 18, 58], [-60, 30, 40], [-10, 4, 30]]) { c.beginPath(); c.moveTo(x + a, y + b); c.lineTo(x + a + w, y + b - w * 0.22); c.stroke(); }
  c.lineWidth = 1.5; c.beginPath(); c.ellipse(x - 20, y + 6, 78, 26, 0.1, 0, Math.PI * 1.6); c.stroke(); // riscos de patins
}

// Enfeites pequenos que preenchem os vazios da vila.
export const ENFEITES = {
  arbusto(c) { bola(c, -11, -11, 14, '#2a6b4a', 12); bola(c, 11, -11, 14, '#1f5439', 12); bola(c, 0, -19, 15, '#2a6b4a', 13); bola(c, 0, -28, 12, '#fafdfb', 5); for (const [x, y] of [[-14, -13], [-3, -12], [8, -16], [15, -9], [-7, -21]]) bola(c, x, y, 2.6, '#e0313b'); },
  bengala(c) {
    const curva = () => { c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -40); c.arc(9, -40, 9, Math.PI, Math.PI * 2.1); };
    c.lineCap = 'round'; curva(); c.strokeStyle = '#fafdfb'; c.lineWidth = 8; c.stroke(); c.lineCap = 'butt'; curva(); c.setLineDash([7, 7]); c.strokeStyle = '#c8323a'; c.stroke(); c.setLineDash([]);
    bola(c, 0, 0, 11, '#fff', 4); poligono(c, [[-1, -14], [-11, -20], [-11, -8]], '#2f7a4b'); poligono(c, [[1, -14], [11, -20], [11, -8]], '#2f7a4b'); bola(c, 0, -14, 3, '#e8b23a');
  },
  pedra(c) { bola(c, 0, -9, 19, '#8d9a96', 11); bola(c, -5, -12, 12, '#a5b0ac', 7); bola(c, 1, -17, 13, '#fafdfb', 5); bola(c, 17, -4, 8, '#7d8a86', 5); },
  monte(c) { bola(c, 0, -5, 25, '#fafdfb', 9); bola(c, 6, -9, 14, '#fff', 8); bola(c, 8, -3, 14, 'rgba(150,190,180,.2)', 4); },
  toco(c) { caixa(c, -12, -19, 24, 19, 4, '#7b4a2a'); bola(c, 0, -19, 12, '#d8b77c', 5); bola(c, 0, -19, 6, '#b98457', 2.5); bola(c, -5, -20, 6, '#fff', 2.5); bola(c, 14, -1, 7, '#fff', 3); },
  neve(c) { bola(c, 0, -10, 14, '#fafdfb', 12); bola(c, 0, -29, 10, '#fafdfb'); bola(c, -3, -31, 1.4, '#2a1d14'); bola(c, 4, -31, 1.4, '#2a1d14'); poligono(c, [[0, -28], [9, -26], [0, -25]], '#e08a35'); caixa(c, -9, -22, 18, 4, 2, '#2f7a4b'); caixa(c, 3, -20, 5, 10, 1, '#2f7a4b'); caixa(c, -9, -40, 18, 5, 2, '#c8323a'); bola(c, 0, -42, 4, '#fff'); },
};

function desenharArco(c) {
  const m = ARCO.meia, curva = () => { c.beginPath(); c.moveTo(-m, 0); c.lineTo(-m, -92); c.quadraticCurveTo(-m, -146, 0, -146); c.quadraticCurveTo(m, -146, m, -92); c.lineTo(m, 0); };
  curva(); c.strokeStyle = '#fafdfb'; c.lineWidth = 13; c.stroke(); curva(); c.setLineDash([13, 13]); c.strokeStyle = '#c8323a'; c.stroke(); c.setLineDash([]);
  for (const s of [-1, 1]) bola(c, s * m, 0, 17, '#fff', 6);
  poligono(c, [[-2, -142], [-26, -156], [-24, -128]], '#2f7a4b'); poligono(c, [[2, -142], [26, -156], [24, -128]], '#2f7a4b'); bola(c, 0, -142, 7, '#e8b23a');
}

// ---------- montagem ----------
// Um objeto do mundo: a linha do chão (y), a caixa visível e como desenhar.
export function objeto(s, x, y, k = 1, luzes = null) {
  return {
    y, x0: x - s.ax * k, x1: x + (s.largura - s.ax) * k, y0: y - s.ay * k, y1: y + (s.altura - s.ay) * k,
    desenhar(c, t) { carimbar(c, s, x, y, k); if (luzes) piscar(c, luzes, x, y, t); },
  };
}

// Onde ficam as lâmpadas da casa e da árvore (o tabuleiro também usa).
export const luzesCasa = Array.from({ length: 11 }, (_, i) => [-85 + i * 17, -75 + Math.sin(i * 1.6) * 2.5]);
export const luzesArvore = [[-28, 80], [-88, 64], [-144, 46], [-194, 28]].flatMap(([y, w]) => [-2, -1, 0, 1, 2].map((i) => [(i / 2) * w, y - 4 + (4 - i * i) * 2]));

export async function criarCenario(mapa) {
  // Espera as fontes: texto desenhado no canvas não se corrige sozinho depois.
  await Promise.all([document.fonts.load(`700 15px ${TEXTO}`), document.fonts.load(`600 38px ${TITULO}`)]).catch(() => {});
  // "falante": quem não é jogador mas também solta balões; olhar: para quem ele olha
  const mexidos = {}, falante = { x: ARMANDO.x, y: ARMANDO.y - 28, balao: null, olhar: null };
  const [armando, parado, arte] = await Promise.all([
    criarArmando(ARMANDO.x, ARMANDO.y, Math.min(2, Math.max(1, window.devicePixelRatio || 1)), falante, () => mexidos.armando ?? -1e9)
      .catch((e) => { console.warn('Armando ficou parado:', e.message); return null; }),
    carregarImagem('assets/mario-armario.svg'), carregarImagem('assets/armario-awards-header.png')]);

  const E = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  const pinheiro = carimbo(90, 120, 45, 114, E * 1.2, desenharPinheiro);
  const poste = carimbo(80, 140, 40, 134, E, desenharPoste);
  const enfeite = Object.fromEntries(Object.entries(ENFEITES).map(([nome, f]) => [nome, carimbo(64, 66, 32, 58, E * 1.2, f)]));
  const objetos = [];
  const por = (...args) => objetos.push(objeto(...args));

  mapa.pinheiros.forEach((p, i) => { const o = objeto(pinheiro, p.x, p.y, p.tamanho); o.desenhar = sacudivel(o.desenhar, p, () => mexidos[`p${i}`]); objetos.push(o); });
  mapa.postes.forEach((p) => por(poste, p.x, p.y));
  mapa.enfeites.forEach((e) => por(enfeite[e.tipo], e.x, e.y, e.tamanho));
  const estado = { voo: null, gente: [], bolas: [] };
  objetos.push(...criarAtracoes(E, mexidos, estado));
  const recantos = criarRecantos(E, mexidos); objetos.push(...recantos.objetos);
  const mamulengo = criarMamulengo(mapa.esconderijos);
  objetos.push(criarBarraca(E), criarProvador(E), criarSalinha(E), criarMuralDaVila(E), criarCabanaPorFora(E, mamulengo));
  const luzesArco = Array.from({ length: 9 }, (_, i) => { const a = Math.PI + (i / 8) * Math.PI; return [Math.cos(a) * ARCO.meia, -92 + Math.sin(a) * 52]; });
  por(carimbo(160, 176, 80, 164, E, desenharArco), ARCO.x, ARCO.y, 1, luzesArco);

  for (const casa of mapa.casas) por(carimbo(200, 185, 100, 175, E, (c) => desenharCasa(c, casa)), casa.x, casa.y, 1, luzesCasa);

  por(carimbo(220, 290, 110, 282, E, desenharArvore), ARVORE.x, ARVORE.y, 1, luzesArvore);

  const l = TELAO.largura;
  const luzesTelao = Array.from({ length: 15 }, (_, i) => [-l / 2 + 6 + (i * (l - 12)) / 14, -181]);
  por(carimbo(l + 30, 225, l / 2 + 15, 218, E, (c) => desenharTelao(c, arte)), TELAO.x, TELAO.y, 1, luzesTelao);

  if (armando) objetos.push(armando);
  else por(carimbo(114, 152, 58, 141, E, (c) => { if (parado) c.drawImage(parado, -58, -141, 114, 152); }), ARMANDO.x, ARMANDO.y);
  const mascote = objetos.at(-1); // o tabuleiro tira ele da praça e põe na trilha

  objetos.sort((a, b) => a.y - b.y);
  return { ...MUNDO, grade: mapa.grade, chao: pintarChao(mapa), objetos, falante, mascote, moedas: [], // as moedas são de cada um: o main.js põe só as minhas
    falantes: recantos.falantes, mamulengo, pinguim: criarPinguim(E, mexidos), porCima: criarPorCima(E, estado),
    ceu(c, larg, alt, paraTela) {
      const ms = performance.now() - (mexidos.fogos ?? -1e9);
      if (ms < SHOW) desenharFogos(c, larg, alt, ms, paraTela(FOGOS.x, FOGOS.y - 60));
    },
    mexidos, // a sonoplastia olha aqui o que acabou de ser tocado
    ondeFica: (nome) => (/^p\d/.test(nome) ? mapa.pinheiros[nome.slice(1)] : nome === 'armando' ? ARMANDO : ATRACOES[nome]),
    // Dá para mexer agora? (fogos no ar e trenó voando fazem esperar)
    livre(nome) {
      if (nome === 'fogos') return performance.now() - (mexidos.fogos ?? -1e9) > SHOW;
      if (nome === 'rena' && estado.voo) return !!rotaDoTreno(estado.voo, performance.now()).embarcando && estado.voo.ids.length < VAGAS;
      return true;
    },
    // p: quem mexeu (pode faltar, se a pessoa ainda não apareceu aqui)
    mexer(nome, p, mundo) {
      const agora = performance.now();
      if (!this.livre(nome)) return;
      mexidos[nome] = agora;
      if (!p || p.local) return;
      if (nome === 'fogueira') mundo.agir(p, 'fogueira', FOGUEIRA.x);
      if (nome === 'neve') { estado.bolas.push({ x: NEVE.x, y: NEVE.y - 45, p, t0: agora + 250 }); p.nevadoEm = agora + 770; }
      if (nome === 'danca') recantos.falantes.danca.puxar(); // responde sempre, seja quem for que mexeu
      if (nome === 'tambor') { if (recantos.tocar(p, mundo)) mundo.agir(p, 'tambor'); else mundo.gesticular(p, 'aplaudir'); }
      if (/^p\d/.test(nome)) p.nevadoEm = agora + 650;
      if (nome === 'rena') {
        estado.voo ??= { t0: agora, ids: [] };
        if (!estado.voo.ids.includes(p.id)) estado.voo.ids.push(p.id);
        Object.assign(p, { voo: estado.voo, caminho: [], fila: null, acao: null });
      }
    },
  };
}

// Pinheiro cutucado: balança e derruba neve.
function sacudivel(desenhar, p, quando) {
  return (c, t) => {
    const k = t && quando() ? (performance.now() - quando()) / 1300 : 2;
    if (k > 1) { desenhar(c, t); return; }
    c.save(); c.translate(p.x, p.y); c.rotate(Math.sin(k * 34) * 0.07 * (1 - k)); c.translate(-p.x, -p.y); desenhar(c, t); c.restore();
    c.globalAlpha = 1 - k * k;
    for (let i = 0; i < 9; i++) bola(c, p.x + Math.sin(i * 2.7) * 34 * p.tamanho, p.y - (95 - (i % 3) * 25) * p.tamanho * (1 - k ** 1.6), 4.5 - (i % 3), '#fff');
    c.globalAlpha = 1;
  };
}

// Pilha de presentes em volta do pé da árvore: até 36, em três fileiras.
// Pode ser chamada de novo quando a lista mudar; troca só os presentes.
export function porPresentes(cenario, embrulhos) {
  const E = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), POR_FILA = 12, k = 0.42;
  const lista = embrulhos.slice(0, 36), novos = lista.map((bruto, i) => {
    const fila = Math.floor(i / POR_FILA), naFila = Math.min(POR_FILA, lista.length - fila * POR_FILA);
    const x = ARVORE.x + ((i % POR_FILA) - (naFila - 1) / 2) * 19, y = ARVORE.y + 12 + fila * 17;
    const s = carimbo(56, 60, 28, 56, E, (c) => { c.scale(k, k); desenharPresente(c, normalizarEmbrulho(bruto), 0, 0); });
    return { presente: true, y, x0: x - 28, x1: x + 28, y0: y - 56, y1: y + 4, desenhar: (c) => carimbar(c, s, x, y) };
  });
  cenario.objetos = [...cenario.objetos.filter((o) => !o.presente), ...novos].sort((a, b) => a.y - b.y);
}

export function piscar(c, pontos, x, y, t) {
  const vez = Math.floor(t / 700);
  pontos.forEach(([px, py], i) => {
    const acesa = (i + vez) % 3 !== 0;
    c.globalAlpha = acesa ? 1 : 0.35;
    bola(c, x + px, y + py, 3.4, LUZES[i % 4]);
    if (acesa) { c.globalAlpha = 0.25; bola(c, x + px, y + py, 7, LUZES[i % 4]); }
  });
  c.globalAlpha = 1;
}

// ---------- neve caindo ----------
// Fica presa à tela, não ao mundo: poucos flocos bastam em qualquer lugar.
export function criarNevasca(quantos) {
  const flocos = Array.from({ length: quantos }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.2, v: 0.03 + Math.random() * 0.05, f: Math.random() * 6 }));
  return (c, larg, alt, t) => {
    c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath();
    for (const f of flocos) {
      const y = ((f.y + (t / 1000) * f.v) % 1) * (alt + 10) - 5;
      const x = (((f.x + Math.sin(t / 1800 + f.f) * 0.012 + (t / 1000) * 0.006) % 1 + 1) % 1) * larg;
      c.moveTo(x + f.r, y); c.arc(x, y, f.r, 0, Math.PI * 2);
    }
    c.fill();
  };
}
