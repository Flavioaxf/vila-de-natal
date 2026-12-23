// GEEK — a ala de jogos, quadrinhos e desenho animado da Tia Poltrona.
// Só os desenhos: o catálogo (nome e "loja: true") fica no decoracao.js, que junta
// estas peças às outras. As medidas são as mesmas de lá: papel e piso cobrem L x A,
// tapete e quadro têm a origem no centro, e móvel tem a origem no chão.
//
// Mesma regra das relíquias: peça original, que lembra sem dizer de onde vem.

import { caixa, bola, poligono } from './cenario.js';
import { desenharAvatar } from './avatar.js';

const { sin, cos, PI, floor, abs, min, max } = Math;
const CREME = '#f6ecd8', OURO = '#e8b23a';
const TEXTO = '"DM Sans", system-ui, sans-serif', TITULO = '"Crimson Text", Georgia, serif';
const acaso = (i) => { const v = sin(i * 53.7 + 8.1) * 43758.5453; return v - floor(v); };
const escrever = (c, texto, x, y, fonte, cor) => { c.font = fonte; c.fillStyle = cor; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(texto, x, y); };
function risco(c, pontos, cor, l) { c.beginPath(); for (const [x, y] of pontos) c.lineTo(x, y); c.strokeStyle = cor; c.lineWidth = l; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
function estrela(c, x, y, r, cor) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + cos(a) * q, y + sin(a) * q); } c.closePath(); c.fillStyle = cor; c.fill(); }
// Desenho em quadradinhos: cada letra do mapa é uma cor; ponto é vazio.
function pixels(c, x, y, lado, linhas, cores) { linhas.forEach((l, j) => [...l].forEach((p, i) => { if (cores[p]) { c.fillStyle = cores[p]; c.fillRect(x + i * lado, y + j * lado, lado + 0.3, lado + 0.3); } })); }
const CORACAO = ['.vv.vv.', 'vbvvvvv', 'vvvvvvv', '.vvvvv.', '..vvv..', '...v...'];

export const PAREDES = {
  // uma página de quadrinho: cada quadro tem o seu clima
  quadrinho(c, L, A) {
    c.fillStyle = '#fbfaf5'; c.fillRect(0, 0, L, A);
    const larguras = [118, 84, 150, 100], h = (A - 14) / 2;
    for (let fila = 0; fila < 2; fila++) for (let x = 5 - fila * 56, i = fila * 3; x < L; i++) {
      const w = larguras[i % 4], y = 5 + fila * (h + 5), mx = x + w / 2, my = y + h / 2;
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = '#fff'; c.fillRect(x, y, w, h);
      const tipo = i % 5;
      if (tipo === 0) { c.fillStyle = '#23262b'; for (let k = 0; k < 34; k++) { const a = (k / 34) * PI * 2, d = 22 + acaso(k) * 12; c.beginPath(); c.moveTo(mx + cos(a) * d * 1.5, my + sin(a) * d * 0.7); c.lineTo(mx + cos(a - 0.05) * 140, my + sin(a - 0.05) * 140); c.lineTo(mx + cos(a + 0.05) * 140, my + sin(a + 0.05) * 140); c.fill(); } escrever(c, '!!', mx, my, `800 26px ${TEXTO}`, '#23262b'); }
      if (tipo === 1) { c.fillStyle = '#b9bcc2'; for (let py = 0; py < h; py += 7) for (let px = 0; px < w; px += 7) bola(c, x + px + (floor(py / 7) % 2) * 3.5, y + py, 0.7 + (py / h) * 2.3, '#a9adb5'); }
      if (tipo === 2) { c.fillStyle = '#23262b'; c.fillRect(x, y, w, h); for (const s of [-1, 1]) { poligono(c, [[mx + s * 12, my + 3], [mx + s * 46, my - 9], [mx + s * 42, my + 8], [mx + s * 20, my + 11]], '#fff'); bola(c, mx + s * 30, my + 2, 5, '#23262b'); bola(c, mx + s * 31, my + 1, 1.6, '#fff'); risco(c, [[mx + s * 8, my - 5], [mx + s * 50, my - 20]], '#fff', 3); } } // um olhar decidido
      if (tipo === 3) { c.fillStyle = '#23262b'; for (let k = 0; k < 11; k++) c.fillRect(x + acaso(k + i) * 20, y + 3 + k * (h / 11), w * (0.5 + acaso(k + 9) * 0.5), 1 + acaso(k + 30) * 2.4); }
      if (tipo === 4) { bola(c, mx, my, w * 0.4, '#23262b', h * 0.37); bola(c, mx, my, w * 0.4 - 2, '#fff', h * 0.37 - 2); for (const d of [-13, 0, 13]) bola(c, mx + d, my, 3, '#23262b'); }
      c.restore(); c.strokeStyle = '#23262b'; c.lineWidth = 2.4; c.strokeRect(x, y, w, h); x += w + 5;
    }
  },
  // letras verdes escorrendo no escuro
  codigo(c, L, A) {
    c.fillStyle = '#071410'; c.fillRect(0, 0, L, A); const letras = '01<>{}/*+=ｱｲｳｴｵｶｷ7Z:;';
    for (let x = 6, i = 0; x < L; x += 13, i++) { const topo = floor(acaso(i) * 11), n = 5 + floor(acaso(i + 70) * 9); for (let k = 0; k < n; k++) { const y = ((topo + k) % 13) * 12 + 6; if (y > A + 6) continue; c.globalAlpha = k === n - 1 ? 1 : 0.2 + (k / n) * 0.6; escrever(c, letras[floor(acaso(i * 9 + k) * letras.length)], x, y, `700 11px ${TEXTO}`, k === n - 1 ? '#d8ffe6' : '#35c46f'); } }
    c.globalAlpha = 1;
  },
  // colinas quadradas ao longe
  blocos(c, L, A) {
    const q = 12; c.fillStyle = '#8ccbf0'; c.fillRect(0, 0, L, A);
    for (let i = 0; i * 190 < L; i++) { const x = floor((30 + i * 190) / q) * q, y = q * (1 + i % 2); c.fillStyle = '#fff'; c.fillRect(x, y, q * 6, q); c.fillRect(x + q, y - q * 0.0 + q, q * 6, q); }
    c.fillStyle = '#ffe37a'; c.fillRect(q * 6, q * 3, q * 2.5, q * 2.5);
    for (let x = 0, i = 0; x < L; x += q, i++) {
      const alto = floor(5 + sin(i * 0.21) * 2.1 + sin(i * 0.083 + 2) * 2);
      for (let k = 0; k < alto; k++) { const y = A - (k + 1) * q, r = acaso(i * 17 + k); c.fillStyle = k === alto - 1 ? (r > 0.5 ? '#6fbf4a' : '#62ad41') : k > alto - 4 ? (r > 0.5 ? '#9a6a43' : '#8b5d39') : r > 0.9 ? '#6fe0e0' : r > 0.5 ? '#8f959b' : '#7f858b'; c.fillRect(x, y, q + 0.4, q + 0.4); }
      if (i % 17 === 8) { const y = A - alto * q; c.fillStyle = '#7a5230'; c.fillRect(x, y - q * 2, q, q * 2); c.fillStyle = '#3f8f3a'; c.fillRect(x - q, y - q * 4, q * 3, q * 2); c.fillRect(x, y - q * 5, q, q); }
    }
  },
};

export const PISOS = {
  // placas de metal com faixas de luz
  nave(c, L, A) {
    c.fillStyle = '#5b6672'; c.fillRect(0, 0, L, A);
    for (let y = 0, j = 0; y < A; y += 82, j++) for (let x = -(j % 2) * 62, i = 0; x < L; x += 124, i++) { caixa(c, x + 2, y + 2, 120, 78, 9, (i + j) % 3 ? '#6b7784' : '#74818e'); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x + 10, y + 5, 104, 2); for (const [a, b] of [[11, 12], [113, 12], [11, 70], [113, 70]]) bola(c, x + a, y + b, 2.3, '#48525c'); if ((i + j) % 4 === 1) for (let k = 0; k < 5; k++) caixa(c, x + 38, y + 24 + k * 8, 48, 4, 2, '#4a545e'); }
    for (const y of [A * 0.28, A * 0.8]) { c.fillStyle = 'rgba(90,215,255,.22)'; c.fillRect(0, y - 6, L, 16); c.fillStyle = '#8fe9ff'; c.fillRect(0, y, L, 4); }
  },
  grama(c, L, A) {
    const q = 25, tons = ['#6cb548', '#62a840', '#76c152', '#5b9d3b'];
    for (let y = 0, j = 0; y < A; y += q, j++) for (let x = 0, i = 0; x < L; x += q, i++) { const r = acaso(i * 31 + j * 7); c.fillStyle = tons[floor(r * 4)]; c.fillRect(x, y, q + 0.5, q + 0.5); if (r > 0.93) { c.fillStyle = r > 0.965 ? '#ffd84a' : '#e8606a'; c.fillRect(x + 8, y + 6, 8, 8); c.fillStyle = '#fff'; c.fillRect(x + 10.5, y + 8.5, 3, 3); } }
    c.fillStyle = 'rgba(30,70,20,.12)'; for (let x = 0; x < L; x += q * 4) c.fillRect(x, 0, 1.5, A); for (let y = 0; y < A; y += q * 4) c.fillRect(0, y, L, 1.5);
  },
  tatame(c, L, A) {
    c.fillStyle = '#c9c184'; c.fillRect(0, 0, L, A); const W = 200, H = 100;
    for (let y = 0, j = 0; y < A; y += H, j++) for (let x = -(j % 2) * 100; x < L; x += W) {
      c.fillStyle = (floor(x / 100) + j) % 2 ? '#d3cb90' : '#c4bc7c'; c.fillRect(x, y, W, H); c.fillStyle = 'rgba(110,105,50,.16)'; for (let k = 6; k < H; k += 5) c.fillRect(x, y + k, W, 1);
      c.fillStyle = '#3d5240'; c.fillRect(x, y, W, 6); c.fillRect(x, y + H - 6, W, 6); c.fillStyle = 'rgba(232,178,58,.55)'; for (let k = 8; k < W; k += 16) { c.fillRect(x + k, y + 2, 5, 2); c.fillRect(x + k, y + H - 4, 5, 2); }
    }
  },
};

export const TAPETES = {
  controle(c) {
    const corpo = (f, cor) => { c.beginPath(); c.moveTo(-118, -58 - f); c.quadraticCurveTo(0, -72 - f, 118, -58 - f); c.bezierCurveTo(178 + f, -50 - f, 200 + f, 62 + f, 150, 76 + f); c.bezierCurveTo(118, 82 + f, 102, 34 + f, 66, 32 + f); c.lineTo(-66, 32 + f); c.bezierCurveTo(-102, 34 + f, -118, 82 + f, -150, 76 + f); c.bezierCurveTo(-200 - f, 62 + f, -178 - f, -50 - f, -118, -58 - f); c.closePath(); c.fillStyle = cor; c.fill(); };
    corpo(7, '#2b2f45'); corpo(0, '#e9e6f0'); corpo(-7, '#f7f5fb');
    caixa(c, -124, -27, 54, 17, 4, '#3a3f58'); caixa(c, -106, -40, 18, 43, 4, '#3a3f58');
    for (const [x, y, cor, s] of [[97, -42, '#4fae6d', 'x'], [124, -19, '#e0596f', 'o'], [70, -19, '#5a86d8', 'q'], [97, 4, OURO, 't']]) { bola(c, x, y, 15, '#3a3f58', 11); bola(c, x, y - 1.5, 12.5, cor, 9); c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.beginPath(); if (s === 'x') { c.moveTo(x - 4, y - 5); c.lineTo(x + 4, y + 2); c.moveTo(x + 4, y - 5); c.lineTo(x - 4, y + 2); } if (s === 'o') c.ellipse(x, y - 1.5, 5, 3.8, 0, 0, PI * 2); if (s === 'q') c.rect(x - 4.5, y - 5, 9, 7); if (s === 't') { c.moveTo(x, y - 6); c.lineTo(x + 5.5, y + 2); c.lineTo(x - 5.5, y + 2); c.closePath(); } c.stroke(); }
    for (const x of [-42, 42]) { bola(c, x, 12, 24, '#3a3f58', 16); bola(c, x, 9, 17, '#5b6180', 11); } for (const x of [-15, 15]) caixa(c, x - 9, -34, 18, 7, 3.5, '#8a8fa8'); bola(c, 0, -14, 8, '#c8323a', 6);
  },
  // um círculo riscado a giz; vale uma coisa por outra de mesmo valor
  circulo(c) {
    bola(c, 0, 0, 192, '#33233f', 84); bola(c, 0, 0, 185, '#46305a', 79); c.save(); c.scale(1, 0.43); c.strokeStyle = '#f3d98a'; c.lineJoin = 'round';
    const anel = (r, l) => { c.lineWidth = l; c.beginPath(); c.arc(0, 0, r, 0, PI * 2); c.stroke(); };
    anel(172, 5); anel(142, 3); anel(70, 3.5);
    for (const g of [-PI / 2, PI / 2]) { c.lineWidth = 4; c.beginPath(); for (let i = 0; i < 3; i++) c.lineTo(cos(g + i * 2.0944) * 142, sin(g + i * 2.0944) * 142); c.closePath(); c.stroke(); }
    for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6, x = cos(a) * 142, y = sin(a) * 142; c.beginPath(); c.arc(x, y, 19, 0, PI * 2); c.fillStyle = '#46305a'; c.fill(); c.lineWidth = 3; c.stroke(); c.beginPath(); if (i % 3 === 0) { c.moveTo(x - 8, y + 7); c.lineTo(x, y - 9); c.lineTo(x + 8, y + 7); c.closePath(); } else if (i % 3 === 1) c.arc(x, y, 7, 0.5, 5); else { c.moveTo(x - 8, y); c.lineTo(x + 8, y); c.moveTo(x, y - 9); c.lineTo(x, y + 9); } c.stroke(); }
    for (let i = 0; i < 40; i++) { const a = i * PI / 20; c.lineWidth = 3; c.beginPath(); c.moveTo(cos(a) * 151, sin(a) * 151); c.lineTo(cos(a + acaso(i) * 0.07) * 164, sin(a + acaso(i) * 0.07) * 164); c.stroke(); }
    c.beginPath(); c.arc(0, 0, 34, 0, PI * 2); c.stroke(); c.beginPath(); c.moveTo(0, -56); c.lineTo(0, 56); c.moveTo(-56, 0); c.lineTo(56, 0); c.stroke(); c.restore();
  },
  radar(c) {
    bola(c, 0, 4, 194, '#8b929c', 84); bola(c, 0, 0, 190, '#e4e8ec', 81); bola(c, 0, 0, 170, '#1d5a38', 70); bola(c, 0, 0, 165, '#2f8a55', 67);
    c.save(); c.beginPath(); c.ellipse(0, 0, 165, 67, 0, 0, PI * 2); c.clip(); c.fillStyle = 'rgba(190,255,205,.35)'; for (let x = -160; x < 165; x += 32) c.fillRect(x, -70, 1.8, 140); for (let y = -65; y < 70; y += 13) c.fillRect(-170, y, 340, 1.2); c.restore();
    for (const [x, y] of [[-96, -22], [-40, 28], [58, -34], [104, 14], [22, 6], [-112, 22], [40, 42]]) { bola(c, x, y, 13, 'rgba(255,214,74,.35)', 6); bola(c, x, y, 7, '#ffd64a', 3.6); }
    poligono(c, [[-9, 6], [0, -8], [9, 6]], '#e0433b'); bola(c, 0, -84, 15, '#c8323a', 5);
  },
};

export const SOFAS = {
  gamer(c, t = 0) { // cadeira de corrida com luz que muda de cor
    const luz = `hsl(${(t / 24) % 360} 90% 62%)`; bola(c, 0, -3, 62, 'rgba(40,20,5,.24)', 11);
    c.globalAlpha = 0.2; bola(c, 0, -2, 72, luz, 13); c.globalAlpha = 1;
    for (const [x, y] of [[-42, -4], [-22, 2], [22, 2], [42, -4]]) { risco(c, [[0, -20], [x, y - 7]], '#23262b', 7); bola(c, x, y - 3, 6, '#3a3f48'); } caixa(c, -5, -42, 10, 26, 3, '#8a9099');
    c.beginPath(); c.moveTo(-32, -58); c.lineTo(-41, -122); c.quadraticCurveTo(-40, -132, -28, -134); c.lineTo(-24, -164); c.quadraticCurveTo(0, -176, 24, -164); c.lineTo(28, -134); c.quadraticCurveTo(40, -132, 41, -122); c.lineTo(32, -58); c.closePath(); c.fillStyle = '#262a33'; c.fill(); c.strokeStyle = luz; c.lineWidth = 3; c.stroke();
    poligono(c, [[-20, -60], [-26, -126], [-15, -134], [15, -134], [26, -126], [20, -60]], '#c8323a'); poligono(c, [[-9, -60], [-12, -132], [12, -132], [9, -60]], '#262a33');
    for (const s of [-1, 1]) caixa(c, s * 10 - 5, -151, 10, 6, 3, '#11141a'); caixa(c, -19, -146, 38, 15, 6, '#3a3f4a'); caixa(c, -22, -82, 44, 15, 6, '#3a3f4a');
    caixa(c, -41, -62, 82, 22, 9, '#262a33'); caixa(c, -27, -61, 54, 14, 6, '#c8323a'); for (const s of [-1, 1]) { caixa(c, s * 44 - 4, -78, 8, 30, 3, '#3a3f48'); caixa(c, s * 45 - 9, -86, 18, 9, 4, '#262a33'); }
  },
  trono(c) { // quem senta aqui não dura muito
    bola(c, 0, -3, 92, 'rgba(40,20,5,.26)', 13);
    const espada = (x, y, giro, tam, cor) => { c.save(); c.translate(x, y); c.rotate(giro); poligono(c, [[-4.2, 0], [-3.6, -tam], [0, -tam - 9], [3.6, -tam], [4.2, 0]], cor); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-0.8, -tam, 1.6, tam); c.restore(); };
    for (let i = -8; i <= 8; i++) espada(i * 5, -66, i * 0.115, 84 - abs(i) * 2.6 + acaso(i + 20) * 14, i % 2 ? '#6d747c' : '#838b94');
    for (let i = -5; i <= 5; i++) espada(i * 6.4, -50, i * 0.05, 74 + acaso(i + 50) * 10, i % 2 ? '#9aa2ab' : '#7a828b');
    for (const [x, y, g] of [[-34, -128, -0.42], [34, -126, 0.42], [-13, -141, -0.1], [16, -139, 0.14]]) { c.save(); c.translate(x, y); c.rotate(g); caixa(c, -8, -2, 16, 4, 1.5, '#5a4a2a'); caixa(c, -2, -13, 4, 12, 1.5, '#3b2a18'); bola(c, 0, -14, 3, OURO); c.restore(); }
    poligono(c, [[-58, -2], [-50, -58], [50, -58], [58, -2]], '#545b63'); for (let i = 0; i < 9; i++) espada(-48 + i * 12, -3, (i - 4) * -0.02, 38 + (i % 3) * 5, i % 2 ? '#6d747c' : '#8b939c');
    caixa(c, -50, -64, 100, 15, 4, '#7a828b'); caixa(c, -40, -71, 80, 11, 5, '#7a1f2a'); for (const s of [-1, 1]) { espada(s * 55, -24, s * -0.05, 58, '#9aa2ab'); risco(c, [[s * 36, -84], [s * 66, -78]], '#838b94', 9); bola(c, s * 66, -78, 6, '#6d747c'); }
  },
  kotatsu(c, t = 0) { // entrou embaixo, não sai mais
    bola(c, 0, -3, 104, 'rgba(40,20,5,.22)', 14); c.beginPath(); c.moveTo(-66, -46); c.lineTo(66, -46); c.quadraticCurveTo(92, -24, 104, -4); for (let i = 0; i < 8; i++) c.quadraticCurveTo(91 - i * 26, 7, 78 - i * 26, -3); c.quadraticCurveTo(-92, -24, -66, -46); c.closePath(); c.fillStyle = '#b8404a'; c.fill();
    c.save(); c.clip(); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const x = -96 + i * 24 + (j % 2) * 12, y = -36 + j * 15; bola(c, x, y, 5.4, '#f2d9a8', 4); bola(c, x, y, 2.8, '#b8404a', 2); } c.restore();
    poligono(c, [[-70, -48], [-54, -68], [54, -68], [70, -48]], '#a8703f'); caixa(c, -71, -50, 142, 7, 2, '#7b4a2a'); poligono(c, [[-60, -51], [-49, -65], [49, -65], [60, -51]], '#bd8450');
    c.beginPath(); c.moveTo(-22, -68); c.quadraticCurveTo(-20, -56, -8, -56); c.lineTo(8, -56); c.quadraticCurveTo(20, -56, 22, -68); c.closePath(); c.fillStyle = '#e9e2d0'; c.fill(); for (const [x, y] of [[-11, -70], [0, -72], [11, -70], [-5, -78], [6, -78]]) { bola(c, x, y, 7, '#ef8a2c'); bola(c, x - 2, y - 2.4, 1.8, '#ffb866'); poligono(c, [[x, y - 6], [x + 5, y - 9], [x + 2, y - 5]], '#4d8a3f'); } // laranjinhas
    caixa(c, 34, -69, 11, 12, 3, '#4d7fa1'); for (const d of [0, 1]) { const k = t ? (t / 2200 + d / 2) % 1 : 0.4; c.globalAlpha = (1 - k) * 0.6; bola(c, 39 + sin(k * 6 + d) * 3, -72 - k * 24, 2.5 + k * 3, '#fff'); } c.globalAlpha = 1;
    // um gato, claro
    const respira = t ? sin(t / 620) * 1 : 0; bola(c, -58, -10, 25, '#3a3a40', 13 + respira); bola(c, -76, -15, 11, '#3a3a40', 9.5); poligono(c, [[-85, -20], [-83, -31], [-76, -23]], '#3a3a40'); poligono(c, [[-76, -23], [-69, -31], [-67, -20]], '#3a3a40'); for (const x of [-80, -72]) risco(c, [[x - 2, -15], [x, -13.5], [x + 2, -15]], '#f6ecd8', 1.2); risco(c, [[-36, -8], [-28, -2], [-36, 3], [-48, 2]], '#3a3a40', 5);
  },
};

const LOMBADAS = ['#c8323a', '#e8b23a', '#3b6fa8', '#2f7a4b', '#f0eadb', '#7a4fa0', '#e07a34'];
export const CANTOS = {
  setup(c, t = 0) { // três telas, mil luzinhas
    const cor = (d) => `hsl(${(t / 26 + d) % 360} 90% 62%)`; bola(c, 0, -2, 98, 'rgba(40,20,5,.24)', 12); c.globalAlpha = 0.22; bola(c, 0, -78, 100, cor(0), 34); c.globalAlpha = 1;
    for (const x of [-84, 76]) caixa(c, x, -62, 8, 62, 2, '#1d2027'); caixa(c, 46, -58, 30, 56, 4, '#262a33'); caixa(c, 50, -54, 22, 40, 3, '#11141a'); for (const y of [-44, -25]) { c.strokeStyle = cor(y * 3); c.lineWidth = 3; c.beginPath(); c.arc(61, y, 7.5, 0, PI * 2); c.stroke(); for (let i = 0; i < 3; i++) { const a = t / 90 + i * 2.09; risco(c, [[61, y], [61 + cos(a) * 6, y + sin(a) * 6]], cor(y * 3), 2); } }
    caixa(c, -94, -70, 188, 10, 3, '#2d323d'); c.fillStyle = cor(90); c.fillRect(-90, -61, 180, 2.4);
    for (const [x, w, g] of [[-62, 52, 0.05], [62, 52, -0.05], [0, 74, 0]]) { c.save(); c.translate(x, -72); c.rotate(g); caixa(c, -4, -14, 8, 14, 1, '#1d2027'); caixa(c, -14, -3, 28, 4, 2, '#1d2027'); caixa(c, -w / 2, -56, w, 44, 3, '#15181e'); c.beginPath(); c.rect(-w / 2 + 3, -53, w - 6, 38); c.clip();
      if (x < 0) { c.fillStyle = '#0c1a16'; c.fillRect(-30, -56, 60, 44); for (let i = 0; i < 7; i++) { c.fillStyle = ['#5ad0ff', '#7dff8a', '#ffd24a'][i % 3]; c.fillRect(-19 + (i % 3) * 5, -49 + i * 5, 10 + ((i * 7 + floor(t / 700)) % 16), 2); } }
      else if (x > 0) { c.fillStyle = '#2b2350'; c.fillRect(-30, -56, 60, 44); for (let i = 0; i < 5; i++) { bola(c, -17, -47 + i * 7.4, 2.4, LOMBADAS[i]); c.fillStyle = '#b9b3d8'; c.fillRect(-12, -48 + i * 7.4, 18 + (i * 11) % 13, 2.2); } }
      else { // no meio, um joguinho: a navinha atira nos invasores
        c.fillStyle = '#0b1030'; c.fillRect(-40, -56, 80, 44); for (let i = 0; i < 10; i++) bola(c, -32 + acaso(i) * 64, -52 + acaso(i + 30) * 34, 0.7, '#fff'); const passo = sin(t / 900) * 7; for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) pixels(c, -26 + i * 11 + passo, -50 + j * 9, 1.1, ['.a...a.', 'aaaaaaa', 'a.aaa.a', '.a...a.'], { a: j ? '#7dff8a' : '#ff9ad5' });
        const nx = sin(t / 640) * 22; poligono(c, [[nx - 5, -17], [nx, -26], [nx + 5, -17]], '#5ad0ff'); const k = (t / 520) % 1; c.fillStyle = '#ffd24a'; c.fillRect(nx - 0.8, -27 - k * 24, 1.6, 5); }
      c.restore(); }
    caixa(c, -34, -76, 46, 6, 2, '#15181e'); for (let i = 0; i < 9; i++) { c.fillStyle = cor(i * 38); c.fillRect(-32 + i * 4.8, -75, 3.8, 2.6); } caixa(c, 20, -76, 8, 6, 3, '#f0eadb'); caixa(c, -84, -83, 11, 13, 2, '#c8323a'); escrever(c, 'ZZZ', -78.5, -77, `800 5px ${TEXTO}`, '#fff');
  },
  estante(c, t = 0) { // coleção completa, tirar o pó é que são elas
    bola(c, 0, -2, 72, 'rgba(40,20,5,.24)', 11); caixa(c, -64, -178, 128, 178, 4, '#5a3820'); caixa(c, -58, -172, 116, 166, 2, '#3b2414');
    for (const y of [-130, -88, -46, -6]) caixa(c, -60, y, 120, 6, 1, '#7b4a2a');
    for (const [y, x0, n] of [[-130, -56, 9], [-46, -20, 14]]) for (let i = 0; i < n; i++) { const h = 29 + (i % 3) * 2; caixa(c, x0 + i * 5.4, y - h, 4.9, h, 0.8, y === -46 ? '#f0eadb' : LOMBADAS[i % 7]); c.fillStyle = y === -46 ? LOMBADAS[i % 2 ? 0 : 2] : 'rgba(255,255,255,.6)'; c.fillRect(x0 + i * 5.4 + 0.8, y - h + 4, 3.3, 7); }
    // bonequinhos: um de cabelo espetado, um robô e uma maga
    const base = (x, y) => bola(c, x, y - 1, 11, '#20242c', 3);
    base(14, -130); caixa(c, 8, -146, 12, 14, 3, '#e07a34'); caixa(c, 8, -139, 12, 3, 0, '#3b6fa8'); bola(c, 14, -151, 6, '#f1c49c'); poligono(c, [[7, -152], [3, -163], [10, -158], [13, -168], [16, -158], [25, -162], [21, -152], [14, -156]], '#23262b');
    base(42, -130); caixa(c, 34, -149, 16, 16, 2, '#e9edf2'); caixa(c, 37, -160, 10, 10, 2, '#e9edf2'); caixa(c, 38, -156, 8, 3, 1, '#5ad0ff'); poligono(c, [[42, -160], [35, -169], [41, -163], [43, -163], [49, -169]], OURO); for (const s of [-1, 1]) caixa(c, 42 + s * 11 - 3, -149, 6, 14, 2, '#3b6fa8'); caixa(c, 38, -145, 8, 5, 1, '#c8323a');
    base(-42, -88); poligono(c, [[-52, -89], [-42, -112], [-32, -89]], '#7a4fa0'); bola(c, -42, -113, 5.6, '#f1c49c'); poligono(c, [[-54, -115], [-30, -115], [-39, -119], [-37, -128], [-46, -119]], '#4b2f6b'); risco(c, [[-28, -90], [-26, -120]], '#a8703f', 2); bola(c, -26, -122, 3.6, t && floor(t / 600) % 2 ? '#bff3ff' : '#5ad0ff');
    // um bicho redondo, um capacete e um dado de vinte lados
    base(-10, -88); bola(c, -10, -99, 11, '#58b7a6', 10); bola(c, -10, -95, 7, '#d8f0e2', 5.5); poligono(c, [[-13, -107], [-10, -119], [-7, -107]], '#f3d98a'); for (const s of [-1, 1]) { bola(c, -10 + s * 10, -106, 4, '#58b7a6'); bola(c, -10 + s * 4, -101, 1.6, '#23262b'); }
    base(20, -88); bola(c, 20, -101, 11, '#2f7a4b', 12); caixa(c, 10, -102, 20, 7, 3, '#e8b23a'); base(45, -88); poligono(c, [[45, -112], [56, -106], [56, -94], [45, -88], [34, -94], [34, -106]], '#b3202a'); poligono(c, [[45, -108], [53, -95], [37, -95]], '#d8434d'); escrever(c, '20', 45, -99, `800 6.5px ${TEXTO}`, '#fff');
    caixa(c, -56, -76, 32, 30, 2, '#6a4a8a'); caixa(c, -52, -72, 24, 22, 1, '#8d6bb0'); estrela(c, -40, -61, 7, OURO); // caixa de jogo
    caixa(c, -54, -36, 50, 30, 3, '#4d7fa1'); caixa(c, -50, -31, 42, 8, 2, '#f0eadb'); escrever(c, 'RARIDADES', -29, -27, `800 6px ${TEXTO}`, '#26302c'); caixa(c, 4, -30, 48, 24, 3, '#8a9099'); for (const x of [14, 28, 42]) bola(c, x, -18, 5, '#5b6672');
  },
  espadao(c) { // maior que o dono, como manda o figurino
    bola(c, 0, -2, 62, 'rgba(40,20,5,.24)', 11); poligono(c, [[-54, 0], [-46, -26], [-22, -40], [14, -42], [40, -30], [54, 0]], '#7f858b'); poligono(c, [[-46, -26], [-22, -40], [14, -42], [2, -22], [-30, -16]], '#a0a6ac'); poligono(c, [[40, -30], [54, 0], [18, 0], [24, -20]], '#676d73');
    c.save(); c.translate(0, -30); c.rotate(0.13); poligono(c, [[-17, 4], [-17, -106], [17, -106], [17, 4]], '#c3cad1'); poligono(c, [[-17, 4], [-17, -106], [-9, -106], [-9, 4]], '#e9eef2'); poligono(c, [[9, 4], [9, -106], [17, -106], [17, 4]], '#98a1aa'); for (const y of [-92, -80]) bola(c, 0, y, 4, '#6a737c');
    caixa(c, -25, -114, 50, 10, 3, '#8a5c0a'); caixa(c, -25, -114, 50, 4, 2, OURO); caixa(c, -4.5, -146, 9, 34, 3, '#7a1f2a'); for (let y = -142; y < -114; y += 6) risco(c, [[-4, y], [4, y + 4]], '#f0eadb', 1.6); bola(c, 0, -149, 6.5, OURO); c.restore();
    bola(c, -8, -37, 13, '#8fae6a', 4); bola(c, 22, -34, 9, '#7d9c5a', 3.4); for (const [x, y] of [[-36, -14], [34, -10]]) risco(c, [[x, y], [x + 7, y + 5], [x + 5, y + 11]], '#5f656b', 1.8);
  },
  portal(c, t = 0) { // abre para algum lugar; a volta não é garantida
    bola(c, 0, -2, 70, 'rgba(40,20,5,.24)', 11); caixa(c, -54, -14, 108, 14, 4, '#4a545e'); caixa(c, -44, -22, 88, 10, 3, '#6b7784'); for (const x of [-34, 0, 34]) bola(c, x, -7, 3, t && floor(t / 400 + x) % 2 ? '#ffd24a' : '#7dff8a');
    c.save(); c.translate(0, -94); c.scale(1, 1.42); bola(c, 0, 0, 55, '#5b6672'); bola(c, 0, 0, 50, '#8d99a5'); bola(c, 0, 0, 45, '#0f3d22'); c.beginPath(); c.arc(0, 0, 44, 0, PI * 2); c.clip();
    for (let q = 5; q > 0; q--) bola(c, 0, 0, q * 9, ['#d9ffb0', '#a8f06a', '#6fd04a', '#3fa63c', '#2a7a34'][q - 1]);
    for (let b = 0; b < 4; b++) { c.beginPath(); for (let i = 0; i < 26; i++) { const r = i * 1.85, a = b * PI / 2 + i * 0.17 - t / 700; c.lineTo(cos(a) * r, sin(a) * r); } c.strokeStyle = b % 2 ? 'rgba(235,255,200,.75)' : 'rgba(20,90,45,.55)'; c.lineWidth = 4.5; c.lineCap = 'round'; c.stroke(); }
    c.restore(); for (let i = 0; i < 7; i++) { const k = t ? (t / 1900 + i / 7) % 1 : i / 7, a = i * 2.4; c.globalAlpha = 1 - k; bola(c, cos(a) * (30 + k * 38), -94 + sin(a) * (44 + k * 40), 2.6, '#c9ff9a'); } c.globalAlpha = 1;
    for (const [x, y] of [[-54, -94], [54, -94], [0, -172]]) { caixa(c, x - 8, y - 9, 16, 18, 4, '#3a434c'); bola(c, x, y, 4, '#a8f06a'); }
  },
};

export const QUADROS = {
  procurado(c) {
    c.save(); c.rotate(-0.035); poligono(c, [[-42, -56], [40, -57], [42, 50], [35, 56], [-40, 55], [-43, 20]], '#d9bd86'); poligono(c, [[-38, -52], [36, -53], [38, 48], [-37, 50]], '#ead3a0');
    escrever(c, 'PROCURADO', 0, -43, `800 12px ${TEXTO}`, '#4a2814'); caixa(c, -31, -34, 62, 50, 1, '#7f5a35'); caixa(c, -29, -32, 58, 46, 1, '#9fc4cf'); c.save(); c.beginPath(); c.rect(-29, -32, 58, 46); c.clip(); desenharAvatar(c, { madeira: 'nogueira', rosto: 'normal', gorro: 'nenhum', acessorio: 'cachecol', cor: 'classica' }, 0, 44, { escala: 2 }); c.restore();
    escrever(c, 'VIVO OU EMBRULHADO', 0, 22, `800 6px ${TEXTO}`, '#4a2814'); escrever(c, '761.000.000', 0, 35, `800 11px ${TEXTO}`, '#4a2814'); escrever(c, 'de moedas', 0, 45, `600 7px ${TITULO}`, '#4a2814'); bola(c, 0, -54, 3, '#c8323a'); c.restore();
  },
  katanas(c) {
    caixa(c, -58, 28, 116, 9, 3, '#5a3820'); for (const x of [-42, 34]) caixa(c, x, -34, 8, 66, 2, '#7b4a2a');
    for (const [y, bainha, cabo] of [[-22, '#23262b', '#c8323a'], [0, '#7a1f2a', '#f0eadb'], [20, '#2b3a78', OURO]]) { c.beginPath(); c.moveTo(-60, y + 3); c.quadraticCurveTo(0, y - 9, 34, y); c.strokeStyle = bainha; c.lineWidth = 7; c.lineCap = 'round'; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-56, y + 1); c.quadraticCurveTo(0, y - 11, 32, y - 2); c.stroke(); bola(c, 36, y + 0.5, 3, OURO, 6.5); risco(c, [[41, y + 1], [62, y + 6]], cabo, 6.5); for (const d of [4, 11, 18]) risco(c, [[40 + d, y - 1 + d * 0.24], [42 + d, y + 3 + d * 0.24]], '#23262b', 1.5); }
  },
  vidas(c, t = 0) { // três corações; o último está por um fio
    caixa(c, -62, -25, 124, 46, 5, '#23262b'); caixa(c, -58, -21, 116, 38, 3, '#3a3f4a');
    for (let i = 0; i < 3; i++) { const bate = i === 2 && t && t % 1100 < 160 ? 1.12 : 1, l = 4.6; c.save(); c.translate(-38 + i * 38, -3); c.scale(bate, bate); pixels(c, -3.5 * l, -3 * l, l, CORACAO, { v: '#5a2530', b: '#5a2530' }); if (i === 2) { c.beginPath(); c.rect(-20, -20, 20, 40); c.clip(); } pixels(c, -3.5 * l, -3 * l, l, CORACAO, { v: '#e0313b', b: '#ffc2c6' }); c.restore(); }
  },
};

export const LUMINARIAS = {
  // sete bolas laranja que flutuam; juntas, dizem que realizam um pedido
  esferas(c, t = 0, L = 1000) {
    const n = L < 200 ? 2 : 7, NA_PAREDE = [0.028, 0.19, 0.385, 0.56, 0.8, 0.88, 0.96]; // fora da chaminé, que tampa o meio
    for (let i = 0; i < n; i++) {
      const x = L * (n === 7 ? NA_PAREDE[i] : (i + 0.5) / n), y = 24 + (t ? sin(t / 700 + i * 1.3) * 4 : 0), q = L < 200 ? i + 3 : i + 1; c.globalAlpha = 0.25 + (t ? sin(t / 500 + i) * 0.1 : 0); bola(c, x, y, 25, '#ffc04a'); c.globalAlpha = 1;
      bola(c, x, y, 16, '#d9700f'); bola(c, x, y - 1, 14.6, '#f7941d'); bola(c, x - 5, y - 7, 5, 'rgba(255,240,200,.75)', 3.4);
      for (let k = 0; k < q; k++) { const a = k * PI * 2 / max(1, q > 5 ? q - 1 : q) - PI / 2, d = q === 1 || (q > 5 && k === q - 1) ? 0 : 7; estrela(c, x + cos(a) * d, y + 1 + sin(a) * d, q === 1 ? 5.5 : 3.3, '#c21f26'); }
    }
  },
  lanternas(c, t = 0, L = 1000) {
    const n = max(1, Math.round(L / 125)), vao = L / n; c.strokeStyle = '#2a1a10'; c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= L; x += 5) c.lineTo(x, 4 + 7 * sin(((x % vao) / vao) * PI)); c.stroke();
    for (let i = 0; i < n; i++) {
      c.save(); c.translate((i + 0.5) * vao, 11); c.rotate(t ? sin(t / 900 + i) * 0.07 : 0); c.globalAlpha = 0.24; bola(c, 0, 19, 30, '#ffb45a'); c.globalAlpha = 1; const cor = i % 2 ? '#f0e2c2' : '#d8343c';
      caixa(c, -8, 0, 16, 5, 1.5, '#23262b'); bola(c, 0, 19, 16, cor, 15); bola(c, 0, 19, 9, i % 2 ? '#fff6dc' : '#ff7a5c', 12); c.strokeStyle = 'rgba(60,20,10,.28)'; c.lineWidth = 1; for (const y of [10, 15, 20, 25, 30]) { const w = 16 * Math.sqrt(1 - min(1, abs(y - 19) / 15) ** 2); c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(0, y + 2.5, w, y); c.stroke(); }
      caixa(c, -7, 32, 14, 4, 1.5, '#23262b'); risco(c, [[0, 36], [0, 45]], i % 2 ? '#d8343c' : OURO, 2.4); c.restore();
    }
  },
  neon(c, t = 0) { // letreiro de fliperama, com aquela falhadinha
    const falha = t && t % 5200 < 260 && floor(t / 60) % 2, brilho = falha ? 0.35 : 1; caixa(c, -49, -31, 98, 62, 8, '#171a26'); c.strokeStyle = '#2b3050'; c.lineWidth = 2; c.strokeRect(-44, -26, 88, 52);
    for (const [texto, y, cor] of [['FASE', -11, '#ff5ab8'], ['BÔNUS', 11, '#5ae4ff']]) { c.save(); c.globalAlpha = brilho; c.font = `800 21px ${TEXTO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = cor; for (const [l, a] of [[9, 0.14], [5, 0.28], [2, 1]]) { c.globalAlpha = brilho * a; c.lineWidth = l; c.strokeText(texto, 0, y); } c.globalAlpha = brilho; c.fillStyle = '#fff'; c.fillText(texto, 0, y); c.restore(); }
  },
};
// Meia largura e altura dos móveis de chão (ver TAMANHOS em casa.js).
export const TAMANHOS = { gamer: [52, 176], trono: [72, 168], kotatsu: [102, 90], setup: [94, 136], estante: [64, 182], espadao: [56, 188], portal: [60, 180] };
