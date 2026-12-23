// DECORAÇÃO — o que dá para trocar dentro de casa e como cada coisa é desenhada.
//
// Cada parte da casa tem um lugar marcado, então nada fica em cima de nada e
// ninguém precisa arrastar móvel. A decoração de alguém é só isto:
//   { parede: 'noite', piso: 'tabua', tapete: 'estrela', sofa: 'nenhum', ... }
//
// Para criar outra peça: acrescente em CASA com loja: true, desenhe no objeto da
// parte e ponha o preço no 04_loja.sql com o id "parte-valor" (ex.: "piso-gelo").

import { caixa, bola, poligono } from './cenario.js';
import { desenharAvatar } from './avatar.js';
import * as GEEK from './geek.js';

const { sin, cos, PI } = Math;
const CREME = '#f6ecd8', OURO = '#e8b23a', MADEIRA = '#7b4a2a', LUZES = ['#ff5a5a', '#ffd24a', '#5ad0ff', '#7dff8a'];
// Número "sorteado", mas sempre o mesmo para o mesmo i.
const acaso = (i) => { const v = sin(i * 91.7 + 4.3) * 43758.5453; return v - Math.floor(v); };

// A primeira opção de cada parte é a de graça.
export const CASA = {
  parede: { verde: { nome: 'Papel verde' }, noite: { nome: 'Céu estrelado', loja: true }, bengala: { nome: 'Listras de bengala', loja: true }, floral: { nome: 'Papel florido', loja: true },
    quadrinho: { nome: 'Página de quadrinho', loja: true }, codigo: { nome: 'Chuva de código', loja: true }, blocos: { nome: 'Colinas de blocos', loja: true } },
  piso: { tabua: { nome: 'Tábuas' }, xadrez: { nome: 'Piso xadrez', loja: true }, carpete: { nome: 'Carpete vinho', loja: true }, gelo: { nome: 'Piso de gelo', loja: true },
    tatame: { nome: 'Tatame', loja: true }, grama: { nome: 'Grama de blocos', loja: true }, nave: { nome: 'Convés da nave', loja: true } },
  tapete: { redondo: { nome: 'Tapete redondo' }, estrela: { nome: 'Tapete estrela', loja: true }, biscoito: { nome: 'Tapete de biscoito', loja: true }, persa: { nome: 'Tapete da vovó', loja: true },
    controle: { nome: 'Tapete de controle', loja: true }, radar: { nome: 'Radar de esferas', loja: true }, circulo: { nome: 'Círculo da troca justa', loja: true } },
  sofa: { nenhum: { nome: 'Nada' }, florido: { nome: 'Sofá florido', loja: true }, balanco: { nome: 'Cadeira de balanço', loja: true }, pufes: { nome: 'Dois pufes', loja: true },
    kotatsu: { nome: 'Mesa com cobertor', loja: true }, gamer: { nome: 'Cadeira de três horas', loja: true }, trono: { nome: 'Trono pontudo', loja: true } },
  canto: { nenhum: { nome: 'Nada' }, piano: { nome: 'Piano', loja: true }, aquario: { nome: 'Aquário', loja: true }, fliperama: { nome: 'Fliperama', loja: true },
    espadao: { nome: 'Espada exagerada', loja: true }, estante: { nome: 'Estante de raridades', loja: true }, setup: { nome: 'Mesa de três telas', loja: true }, portal: { nome: 'Porta para outro lugar', loja: true } },
  quadro: { nenhum: { nome: 'Nada' }, retrato: { nome: 'Retrato chique', loja: true }, cuco: { nome: 'Relógio cuco', loja: true },
    procurado: { nome: 'Cartaz de procurado', loja: true }, vidas: { nome: 'Três vidas', loja: true }, katanas: { nome: 'Trio de espadas', loja: true } },
  luz: { nenhum: { nome: 'Nada' }, pisca: { nome: 'Pisca-pisca', loja: true }, globo: { nome: 'Globo de festa', loja: true },
    lanternas: { nome: 'Lanternas de festival', loja: true }, neon: { nome: 'Letreiro de neon', loja: true }, esferas: { nome: 'Sete esferas', loja: true } },
};
export const CASA_PADRAO = Object.fromEntries(Object.entries(CASA).map(([parte, opcoes]) => [parte, Object.keys(opcoes)[0]]));

// O que vem do banco ou da rede só vale se existir no catálogo.
export function normalizarCasa(d) {
  return Object.fromEntries(Object.entries(CASA).map(([parte, opcoes]) => {
    const v = String(d?.[parte]);
    return [parte, Object.hasOwn(opcoes, v) ? v : CASA_PADRAO[parte]];
  }));
}
// "piso-gelo" -> { parte, valor, nome }. Null se não for uma peça da casa.
export function pecaDaCasa(id) {
  const [parte, valor] = String(id).split('-');
  const op = Object.hasOwn(CASA, parte) && Object.hasOwn(CASA[parte], valor) ? CASA[parte][valor] : null;
  return op?.loja ? { parte, valor, nome: op.nome } : null;
}

function florzinha(c, x, y, r, cor, miolo = OURO) { for (let i = 0; i < 5; i++) { const a = i * 1.257 - 0.5; bola(c, x + cos(a) * r, y + sin(a) * r, r * 0.68, cor); } bola(c, x, y, r * 0.55, miolo); }
export { florzinha };

// ---------- papel de parede: cobre L x A a partir de (0, 0) ----------
export const PAREDES = {
  verde(c, L, A) { c.fillStyle = '#2c5a48'; c.fillRect(0, 0, L, A); c.fillStyle = 'rgba(246,236,216,.07)'; for (let x = 0; x < L; x += 44) c.fillRect(x, 0, 20, A); },
  noite(c, L, A) {
    const g = c.createLinearGradient(0, 0, 0, A); g.addColorStop(0, '#16264d'); g.addColorStop(1, '#34508a'); c.fillStyle = g; c.fillRect(0, 0, L, A);
    for (let i = 0; i < L * 0.09; i++) bola(c, acaso(i) * L, acaso(i + 500) * A, 0.8 + acaso(i + 900) * 1.3, i % 5 ? '#e9f0ff' : '#ffe08a');
    for (let i = 0; i * 105 < L; i++) { const x = 40 + i * 105, y = 22 + acaso(i + 30) * (A * 0.6), r = 5 + acaso(i + 60) * 3; c.beginPath(); for (let k = 0; k < 10; k++) { const a = -PI / 2 + k * PI / 5, q = k % 2 ? r * 0.45 : r; c.lineTo(x + cos(a) * q, y + sin(a) * q); } c.closePath(); c.fillStyle = '#ffd75e'; c.fill(); }
  },
  bengala(c, L, A) { c.fillStyle = '#f6ead2'; c.fillRect(0, 0, L, A); for (let x = 0; x < L; x += 46) { c.fillStyle = '#cf4049'; c.fillRect(x, 0, 16, A); c.fillStyle = 'rgba(207,64,73,.45)'; c.fillRect(x + 26, 0, 3, A); c.fillRect(x + 33, 0, 3, A); } },
  floral(c, L, A) { c.fillStyle = '#efd3c8'; c.fillRect(0, 0, L, A); for (let y = 16, l = 0; y < A + 10; y += 32, l++) for (let x = (l % 2) * 27 + 14, k = 0; x < L + 10; x += 54, k++) { c.strokeStyle = '#7fa07c'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x - 8, y + 9); c.quadraticCurveTo(x, y + 8, x, y); c.quadraticCurveTo(x + 2, y + 10, x + 9, y + 8); c.stroke(); florzinha(c, x, y, 4.2, (k + l) % 2 ? '#d2607a' : '#fbf6ec'); } },
};

// ---------- piso: cobre L x A a partir de (0, 0) ----------
export const PISOS = {
  tabua(c, L, A) {
    c.fillStyle = '#b98a5c'; c.fillRect(0, 0, L, A);
    for (let y = 0, i = 0; y < A; y += 34, i++) {
      c.fillStyle = i % 2 ? 'rgba(255,236,200,.10)' : 'rgba(70,40,20,.07)'; c.fillRect(0, y, L, 34);
      c.fillStyle = 'rgba(70,40,20,.28)'; c.fillRect(0, y, L, 1.5);
      for (let x = (i % 3) * 90 + 40; x < L; x += 270) c.fillRect(x, y, 1.5, 34);
    }
  },
  xadrez(c, L, A) { c.fillStyle = '#efe6d2'; c.fillRect(0, 0, L, A); for (let l = 0; l * 45 < A; l++) for (let k = 0; k * 50 < L; k++) { if ((l + k) % 2) { c.fillStyle = '#4c7a68'; c.fillRect(k * 50, l * 45, 50, 45); } c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(k * 50 + 3, l * 45 + 3, 44, 5); } },
  carpete(c, L, A) { c.fillStyle = '#8a4153'; c.fillRect(0, 0, L, A); c.fillStyle = 'rgba(255,215,190,.13)'; for (let y = 7, l = 0; y < A; y += 13, l++) for (let x = (l % 2) * 9 + 4; x < L; x += 18) c.fillRect(x, y, 7, 2.4); c.fillStyle = 'rgba(40,8,20,.13)'; for (let y = 12, l = 0; y < A; y += 13, l++) for (let x = (l % 2) * 9 + 11; x < L; x += 18) c.fillRect(x, y, 6, 2); },
  gelo(c, L, A) {
    const g = c.createLinearGradient(0, 0, L, A); g.addColorStop(0, '#d5edf3'); g.addColorStop(0.5, '#b2d8e5'); g.addColorStop(1, '#cbe7ef'); c.fillStyle = g; c.fillRect(0, 0, L, A);
    for (let i = 0; i < 26; i++) { const x = acaso(i) * L, y = acaso(i + 70) * A, w = 30 + acaso(i + 140) * 80; c.strokeStyle = i % 3 ? 'rgba(255,255,255,.75)' : 'rgba(90,150,175,.35)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 14 + acaso(i + 9) * 28, x + w, y - 6); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.22)'; for (let x = 60; x < L; x += 260) poligono(c, [[x, A], [x + 120, 0], [x + 165, 0], [x + 45, A]], 'rgba(255,255,255,.20)');
  },
};

// ---------- tapete: origem no centro, uns 380 x 165 ----------
export const TAPETES = {
  redondo(c) { bola(c, 0, 0, 190, '#c8323a', 82); bola(c, 0, 0, 174, CREME, 72); bola(c, 0, 0, 162, '#a82630', 64); bola(c, 0, 0, 70, '#c8323a', 28); },
  estrela(c) { c.lineJoin = 'round'; for (const [r, cor] of [[196, '#b98416'], [182, '#f2cc5c'], [128, '#e8b23a'], [70, '#fbf0cf']]) { c.beginPath(); for (let k = 0; k < 10; k++) { const a = -PI / 2 + k * PI / 5, q = k % 2 ? r * 0.56 : r; c.lineTo(cos(a) * q, sin(a) * q * 0.45); } c.closePath(); c.fillStyle = cor; c.fill(); c.strokeStyle = cor; c.lineWidth = 9; c.stroke(); } },
  biscoito(c) { // um biscoito de gengibre deitado
    const corpo = (f, cor) => { c.fillStyle = cor; bola(c, -118, 0, 58 + f, cor, 44 + f * 0.6); c.lineCap = 'round'; c.strokeStyle = cor; c.lineWidth = 50 + f * 2; c.beginPath(); c.moveTo(-70, 0); c.lineTo(60, 0); c.stroke(); c.lineWidth = 34 + f * 2; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(-40, 0); c.lineTo(-20, s * 54); c.moveTo(50, s * 4); c.lineTo(140, s * 40); c.stroke(); } };
    corpo(5, '#8a5226'); corpo(0, '#c98544');
    bola(c, -130, -16, 6, '#4a2510', 5); bola(c, -130, 16, 6, '#4a2510', 5); c.strokeStyle = '#fffaf0'; c.lineWidth = 5; c.beginPath(); c.moveTo(-104, -20); c.quadraticCurveTo(-86, 0, -104, 20); c.stroke();
    for (const [x, cor] of [[-44, '#c8323a'], [-8, '#2f7a4b'], [28, '#c8323a']]) bola(c, x, 0, 9, cor, 7);
    c.lineWidth = 4; for (const s of [-1, 1]) { c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(-40 + i * 4, s * (46 + (i % 2) * 8)); c.stroke(); c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(112 + (i % 2) * 9, s * (18 + i * 4)); c.stroke(); }
  },
  persa(c) {
    c.strokeStyle = '#e9d9b4'; c.lineWidth = 3; for (let y = -70; y <= 70; y += 9) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 182, y); c.lineTo(s * 198, y + 1); c.stroke(); }
    caixa(c, -184, -76, 368, 152, 4, '#6e2436'); caixa(c, -172, -67, 344, 134, 3, OURO); caixa(c, -167, -63, 334, 126, 2, '#264c5c'); caixa(c, -148, -50, 296, 100, 2, '#9d3345');
    for (let x = -156; x <= 156; x += 26) for (const s of [-1, 1]) poligono(c, [[x - 7, s * 56.5], [x, s * 51], [x + 7, s * 56.5], [x, s * 62]], '#e9d9b4');
    for (const [w, h, cor] of [[122, 40, '#6e2436'], [106, 33, OURO], [96, 29, '#264c5c'], [44, 14, '#e9d9b4'], [28, 9, '#9d3345']]) poligono(c, [[-w, 0], [0, -h], [w, 0], [0, h]], cor);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) florzinha(c, sx * 122, sy * 34, 6, '#e9d9b4', '#c8323a');
  },
};

// ---------- móveis: origem no chão. t = relógio, para o que se mexe ----------
export const SOFAS = {
  florido(c) {
    bola(c, 0, -3, 116, 'rgba(40,20,5,.22)', 13); for (const x of [-88, 80]) caixa(c, x, -12, 9, 13, 2, '#5a3820');
    caixa(c, -86, -98, 172, 70, 20, '#c7657c'); caixa(c, -80, -92, 78, 58, 14, '#d97f93'); caixa(c, 2, -92, 78, 58, 14, '#d97f93');
    caixa(c, -84, -46, 168, 38, 8, '#b4546b'); caixa(c, -78, -52, 77, 24, 9, '#e393a4'); caixa(c, 1, -52, 77, 24, 9, '#e393a4');
    for (const s of [-1, 1]) { caixa(c, s * 92 - 18, -66, 36, 58, 15, '#c7657c'); bola(c, s * 92, -54, 13, '#d97f93', 11); }
    [[-60, -76], [-32, -62], [-14, -82], [22, -66], [44, -82], [66, -64], [-52, -41], [28, -40], [58, -42], [-92, -26], [92, -28], [-20, -20], [46, -20]].forEach(([x, y], i) => florzinha(c, x, y, 3.6, i % 2 ? '#fff4e6' : '#f7d774', '#8a3a50'));
    c.save(); c.translate(-50, -62); c.rotate(-0.2); caixa(c, -17, -15, 34, 30, 7, '#2f7a4b'); caixa(c, -17, -3, 34, 5, 0, OURO); c.restore();
  },
  balanco(c, t = 0) {
    bola(c, 0, -2, 70, 'rgba(40,20,5,.22)', 10); c.save(); c.translate(0, -4); c.rotate(t ? sin(t / 760) * 0.075 : 0); c.lineCap = 'round';
    c.strokeStyle = '#6b3f22'; c.lineWidth = 8; c.beginPath(); c.moveTo(-62, -9); c.quadraticCurveTo(0, 10, 62, -9); c.stroke();
    c.lineWidth = 7; for (const [a, b] of [[[-36, -4], [-34, -46]], [[34, -4], [32, -46]]]) { c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
    for (const x of [-38, 38]) { c.beginPath(); c.moveTo(x, -46); c.lineTo(x * 0.94, -136); c.stroke(); bola(c, x * 0.94, -139, 6.5, '#8a5430'); }
    c.lineWidth = 4.5; for (const x of [-22, -7, 8, 23]) { c.beginPath(); c.moveTo(x, -50); c.lineTo(x * 0.95, -122); c.stroke(); } caixa(c, -38, -134, 76, 16, 6, '#8a5430');
    // mantinha de tricô no encosto
    caixa(c, -27, -126, 54, 42, 3, '#c8323a'); c.strokeStyle = CREME; c.lineWidth = 3; for (const y of [-115, -101]) { c.beginPath(); for (let i = 0; i <= 9; i++) c.lineTo(-26 + i * 5.8, y + (i % 2 ? 5 : 0)); c.stroke(); } c.lineWidth = 1.6; for (let x = -25; x < 28; x += 6) { c.beginPath(); c.moveTo(x, -84); c.lineTo(x, -78); c.stroke(); }
    caixa(c, -44, -56, 88, 14, 6, '#d9a24a'); caixa(c, -44, -47, 88, 7, 3, '#8a5430');
    c.strokeStyle = '#6b3f22'; c.lineWidth = 7; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 46, -46); c.lineTo(s * 48, -76); c.stroke(); caixa(c, s * 47 - 7, -82, 14, 8, 4, '#8a5430'); } c.restore();
  },
  pufes(c) {
    for (const [x, y, cor, luz, som] of [[-46, -14, '#e8b23a', '#f5cf6d', '#b98416'], [44, 0, '#3f8a9c', '#66aebd', '#28606e']]) { bola(c, x, y - 2, 50, 'rgba(40,20,5,.22)', 11); c.beginPath(); c.moveTo(x - 48, y - 12); c.bezierCurveTo(x - 58, y - 44, x - 26, y - 76, x - 6, y - 80); c.bezierCurveTo(x + 24, y - 78, x + 58, y - 42, x + 48, y - 12); c.quadraticCurveTo(x, y + 9, x - 48, y - 12); c.closePath(); c.fillStyle = cor; c.fill(); bola(c, x + 3, y - 38, 31, luz, 15); c.strokeStyle = som; c.lineWidth = 2; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x - 4, y - 78); c.quadraticCurveTo(x + s * 44, y - 52, x + s * 36, y - 8); c.stroke(); } bola(c, x - 5, y - 80, 5, som, 4); }
  },
};
export const CANTOS = {
  piano(c) {
    bola(c, 0, -2, 104, 'rgba(40,20,5,.24)', 12); caixa(c, -88, -132, 176, 128, 5, '#2d2320'); caixa(c, -94, -140, 188, 12, 4, '#42332d'); caixa(c, -80, -122, 160, 40, 3, '#3a2c27');
    for (const s of [-1, 1]) { caixa(c, s * 84 - 8, -72, 16, 70, 3, '#211917'); caixa(c, s * 60 - 3, -116, 6, 12, 1, OURO); bola(c, s * 60, -120, 5, '#ffd97a', 7); }
    caixa(c, -22, -118, 44, 32, 2, '#fbf6ea'); c.strokeStyle = '#5b4a42'; c.lineWidth = 1.2; for (const y of [-110, -103, -96]) { c.beginPath(); c.moveTo(-17, y); c.lineTo(17, y); c.stroke(); } for (const [x, y] of [[-10, -108], [0, -101], [9, -106]]) bola(c, x, y, 2.4, '#2d2320', 2);
    caixa(c, -92, -78, 184, 18, 3, '#42332d'); caixa(c, -82, -74, 164, 12, 1, '#fdfaf2'); c.fillStyle = '#b9ada0'; for (let x = -72; x < 82; x += 10.2) c.fillRect(x, -74, 1, 12); c.fillStyle = '#1c1513'; for (let i = 0; i < 15; i++) if (![2, 6, 9, 13].includes(i)) c.fillRect(-75 + i * 10.2, -74, 6, 7);
    caixa(c, -30, -30, 60, 9, 4, '#a62b36'); for (const x of [-25, 19]) caixa(c, x, -22, 6, 24, 2, '#211917');
  },
  aquario(c, t = 0) {
    bola(c, 0, -2, 88, 'rgba(40,20,5,.22)', 11); caixa(c, -76, -46, 152, 46, 4, MADEIRA); for (const x of [-70, 4]) caixa(c, x, -40, 66, 34, 3, '#9a6238'); for (const x of [-10, 10]) bola(c, x, -23, 2.6, OURO);
    caixa(c, -72, -138, 144, 94, 6, '#d8eef4'); const g = c.createLinearGradient(0, -126, 0, -48); g.addColorStop(0, '#7cc8e0'); g.addColorStop(1, '#2f86ab'); c.fillStyle = g; c.fillRect(-67, -126, 134, 78);
    c.save(); c.beginPath(); c.rect(-67, -126, 134, 78); c.clip(); bola(c, -10, -44, 80, '#e6cf9a', 11);
    c.lineCap = 'round'; for (const [x, h, cor] of [[-52, 44, '#3f9c5a'], [-44, 30, '#5cb873'], [48, 50, '#3f9c5a'], [56, 32, '#5cb873']]) { c.strokeStyle = cor; c.lineWidth = 4; c.beginPath(); c.moveTo(x, -50); c.quadraticCurveTo(x + sin(t / 700 + x) * 9, -50 - h / 2, x + sin(t / 700 + x) * 5, -50 - h); c.stroke(); }
    poligono(c, [[8, -50], [8, -72], [30, -72], [30, -50]], '#c98a56'); poligono(c, [[4, -72], [19, -86], [34, -72]], '#c8323a'); caixa(c, 15, -62, 8, 12, 3, '#4a2d1b'); // uma casinha afundada
    [[0, -104, '#f08a2e', 2300, 1], [2, -84, '#ffd24a', 3100, 0.8], [4, -112, '#e0596f', 2700, 0.7]].forEach(([f, y, cor, v, k]) => { const a = t / v + f, x = sin(a) * 44, d = cos(a) >= 0 ? 1 : -1; c.save(); c.translate(x, y + sin(t / 500 + f) * 2.5); c.scale(d * k, k); poligono(c, [[-9, 0], [-19, -7], [-17, 0], [-19, 7]], cor); bola(c, 0, 0, 11, cor, 7); bola(c, 5, -2, 2.1, '#fff'); bola(c, 5.6, -2, 1.1, '#222'); c.restore(); });
    for (let i = 0; i < 5; i++) { const k = (t / 2600 + i * 0.21) % 1; bola(c, 38 + sin(k * 9 + i) * 3, -52 - k * 72, 1.6 + i % 2, 'rgba(255,255,255,.7)'); } c.restore();
    c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(-60, -122, 7, 68); caixa(c, -75, -143, 150, 9, 3, '#33403f');
  },
  fliperama(c, t = 0) {
    bola(c, 0, -2, 60, 'rgba(40,20,5,.24)', 11); poligono(c, [[-46, 0], [-46, -92], [-52, -104], [-46, -178], [46, -178], [52, -104], [46, -92], [46, 0]], '#2b3a78'); poligono(c, [[-46, 0], [-46, -92], [-38, -92], [-38, 0]], '#c8323a'); poligono(c, [[46, 0], [46, -92], [38, -92], [38, 0]], '#c8323a');
    caixa(c, -46, -180, 92, 26, 4, '#ffd24a'); c.font = '800 13px "DM Sans", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#8f1f28'; c.fillText('PEGA NEVE', 0, -166);
    caixa(c, -39, -150, 78, 56, 5, '#11152b'); c.save(); c.beginPath(); c.rect(-34, -145, 68, 46); c.clip(); c.fillStyle = '#123829'; c.fillRect(-34, -145, 68, 46); // na tela, flocos caem e um cestinho corre atrás
    for (let i = 0; i < 7; i++) { const k = (t / 2400 + i * 0.143) % 1; c.fillStyle = '#fff'; c.fillRect(-30 + ((i * 29) % 60), -145 + k * 42, 3, 3); } const cx = sin(t / 620) * 22; c.fillStyle = '#ffd24a'; c.fillRect(cx - 8, -105, 16, 4); c.fillRect(cx - 8, -109, 3, 5); c.fillRect(cx + 5, -109, 3, 5); c.restore();
    poligono(c, [[-46, -92], [46, -92], [54, -76], [-54, -76]], '#1d2750'); caixa(c, -28, -96, 4, 14, 2, '#c9ced6'); bola(c, -26, -97, 5, '#e0313b'); for (const [x, cor] of [[4, '#ffd24a'], [17, '#5ad0ff'], [30, '#7dff8a']]) bola(c, x, -84, 5, cor, 3.6);
    caixa(c, -20, -56, 40, 34, 3, '#1d2750'); for (const x of [-9, 9]) caixa(c, x - 3, -47, 6, 10, 1, t && Math.floor(t / 600 + x) % 2 ? '#ff8a5a' : '#e8b23a');
  },
};

// ---------- o que fica pendurado: origem no meio da peça ----------
export const QUADROS = {
  retrato(c) {
    caixa(c, -44, -52, 88, 104, 6, '#8a5c0a'); caixa(c, -40, -48, 80, 96, 4, OURO); caixa(c, -33, -41, 66, 82, 2, '#4b3a55');
    c.save(); c.beginPath(); c.rect(-33, -41, 66, 82); c.clip(); bola(c, 0, -6, 34, 'rgba(255,220,160,.22)'); desenharAvatar(c, { madeira: 'nogueira', rosto: 'normal', gorro: 'cartola', acessorio: 'monoculo', cor: 'classica' }, 0, 48, { escala: 2 }); c.restore();
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) bola(c, sx * 40, sy * 48, 6, '#f2cc5c');
  },
  cuco(c, t = 0) {
    c.strokeStyle = OURO; c.lineWidth = 2; for (const [x, h] of [[-11, 40], [11, 50]]) { c.beginPath(); c.moveTo(x, 26); c.lineTo(x, h); c.stroke(); caixa(c, x - 3.5, h, 7, 14, 3, '#5a3820'); }
    c.save(); c.translate(0, 26); c.rotate(t ? sin(t / 420) * 0.32 : 0); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 26); c.stroke(); bola(c, 0, 28, 6, OURO); c.restore();
    caixa(c, -29, -24, 58, 54, 3, '#8a5430'); poligono(c, [[-40, -20], [0, -56], [40, -20], [33, -15], [0, -44], [-33, -15]], '#5a3820'); poligono(c, [[-40, -20], [0, -56], [40, -20], [35, -21], [0, -51], [-35, -21]], '#fafdfb');
    const canta = t && t % 9000 < 1500; caixa(c, -7, -35, 14, 15, 6, '#2a1a10'); if (canta) { bola(c, 0, -26 + sin(t / 80), 6, '#ffd24a'); poligono(c, [[-2, -26], [2, -26], [0, -21]], '#e8743a'); bola(c, -2.4, -28, 1, '#222'); bola(c, 2.4, -28, 1, '#222'); } else { caixa(c, -6, -34, 5.6, 13, 1, '#c98a56'); caixa(c, 0.4, -34, 5.6, 13, 1, '#c98a56'); }
    bola(c, 0, 5, 19, '#5a3820'); bola(c, 0, 5, 16.5, CREME); c.fillStyle = '#5a3820'; for (let i = 0; i < 12; i++) bola(c, sin(i * PI / 6) * 13.4, 5 - cos(i * PI / 6) * 13.4, 1.1, '#5a3820');
    const h = new Date(), m = h.getMinutes() / 60; c.lineCap = 'round'; c.strokeStyle = '#2a1a10'; for (const [a, r, l] of [[(h.getHours() % 12 + m) / 12, 7.5, 2.6], [m, 11.5, 1.8]]) { c.lineWidth = l; c.beginPath(); c.moveTo(0, 5); c.lineTo(sin(a * PI * 2) * r, 5 - cos(a * PI * 2) * r); c.stroke(); } // marca a hora de verdade
  },
};
export const LUMINARIAS = {
  // fio de lado a lado da parede, com L de largura; origem na ponta esquerda
  pisca(c, t = 0, L = 1000) {
    const n = Math.round(L / 125), vao = L / n, y = (x) => 7 + 15 * sin(((x % vao) / vao) * PI); c.strokeStyle = '#12301f'; c.lineWidth = 2.4; c.beginPath(); for (let x = 0; x <= L; x += 5) c.lineTo(x, y(x)); c.stroke();
    for (let i = 0; i * 25 + 12 < L; i++) { const x = i * 25 + 12, acesa = !t || Math.floor(t / 520 + i) % 3 !== 0; c.globalAlpha = acesa ? 0.28 : 0; bola(c, x, y(x) + 7, 11, LUZES[i % 4]); c.globalAlpha = acesa ? 1 : 0.45; bola(c, x, y(x) + 6, 4, LUZES[i % 4], 5.6); } c.globalAlpha = 1;
  },
  globo(c, t = 0) {
    c.strokeStyle = '#4a4f55'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -70); c.lineTo(0, -24); c.stroke(); caixa(c, -6, -28, 12, 7, 2, '#4a4f55'); bola(c, 0, 0, 25, '#8d99a3');
    c.save(); c.beginPath(); c.arc(0, 0, 24, 0, PI * 2); c.clip(); for (let l = -4; l < 4; l++) for (let k = -5; k < 6; k++) { const a = ((k * 0.42 + t / 2600) % 0.42) + k * 0.42, x = sin(Math.max(-1.55, Math.min(1.55, a))) * 24 * cos((l + 0.5) * 0.36); const brilho = (Math.floor(t / 180) + l * 5 + k * 3) % 7; c.fillStyle = brilho === 0 ? '#fff' : brilho === 3 ? LUZES[(k + 8) % 4] : (l + k) % 2 ? '#c4ced6' : '#a5b1bb'; c.fillRect(x, l * 6 + 0.6, 5.2, 5); } c.restore();
    bola(c, -8, -9, 6, 'rgba(255,255,255,.4)', 4);
  },
};
// As manchas coloridas que o globo joga no piso, que vai de (x0, y0) a (x1, y1).
export function luzesDoGlobo(c, t, x0, y0, x1, y1) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  for (let i = 0; i < 16; i++) { const a = t / 2600 + i * 2.4, k = 0.25 + acaso(i) * 0.72; c.globalAlpha = 0.2 + 0.1 * sin(t / 300 + i * 2); bola(c, mx + cos(a) * k * (x1 - x0) * 0.48, my + sin(a) * k * (y1 - y0) * 0.46, 28 + acaso(i + 20) * 14, LUZES[i % 4], 13 + acaso(i + 20) * 6); }
  c.globalAlpha = 1;
}

// A ala geek mora em outro arquivo; daqui em diante, é tudo uma coisa só.
Object.assign(PAREDES, GEEK.PAREDES); Object.assign(PISOS, GEEK.PISOS); Object.assign(TAPETES, GEEK.TAPETES);
Object.assign(SOFAS, GEEK.SOFAS); Object.assign(CANTOS, GEEK.CANTOS); Object.assign(QUADROS, GEEK.QUADROS); Object.assign(LUMINARIAS, GEEK.LUMINARIAS);
// Luzes que atravessam a parede de lado a lado; as outras ficam num ponto só.
export const FIOS = ['pisca', 'lanternas', 'esferas'];

// Uma peça sozinha, para os cartões da loja (64 x 72).
export function miniaturaDaCasa(c, { parte, valor }, t) {
  const amostra = (pintar, k) => { c.save(); c.beginPath(); c.roundRect(5, 9, 54, 54, 8); c.clip(); c.translate(5, 9); c.scale(k, k); pintar(c, 54 / k, 54 / k); c.restore(); };
  if (parte === 'parede') return amostra(PAREDES[valor], 0.55);
  if (parte === 'piso') return amostra(PISOS[valor], 0.36);
  const [x, y, k, desenhar] = {
    tapete: [32, 38, 0.146, TAPETES], sofa: [32, 60, { florido: 0.27, kotatsu: 0.29, gamer: 0.31, trono: 0.28 }[valor] ?? 0.35, SOFAS], canto: [32, 64, { fliperama: 0.32, estante: 0.32, espadao: 0.31, portal: 0.32 }[valor] ?? 0.31, CANTOS],
    quadro: [32, valor === 'cuco' ? 36 : 37, { katanas: 0.46, vidas: 0.46 }[valor] ?? 0.54, QUADROS], luz: { globo: [32, 42, 0.8, LUMINARIAS], neon: [32, 37, 0.58, LUMINARIAS], lanternas: [2, 18, 1, LUMINARIAS], esferas: [0, 14, 0.8, LUMINARIAS] }[valor] ?? [4, 24, 0.75, LUMINARIAS],
  }[parte];
  c.save(); c.translate(x, y); c.scale(k, k); if (FIOS.includes(valor)) LUMINARIAS[valor](c, t, { lanternas: 60, esferas: 80 }[valor] ?? 75); else desenhar[valor](c, t); c.restore();
}
