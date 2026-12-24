// ITENS — os desenhos do que se compra nas lojas do tabuleiro. Preço, nome e efeito
// estão em ITENS, no trilha.js. Cada desenho cabe num quadrado de 40, com o centro em (0, 0).

import { bola, caixa, poligono } from './cenario.js';

const linha = (c, cor, w, ...pontos) => { c.strokeStyle = cor; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pontos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
function cubo(c, x, y, l, giro, pintas) {
  c.save(); c.translate(x, y); c.rotate(giro); caixa(c, -l / 2, -l / 2 + 1.5, l, l, l * 0.22, 'rgba(0,0,0,.3)'); caixa(c, -l / 2, -l / 2, l, l, l * 0.22, '#fff6dc');
  for (const [a, b] of pintas) bola(c, a * l, b * l, l * 0.1, '#c8323a'); c.restore();
}
const DESENHOS = {
  dobro(c) { cubo(c, -7, -6, 20, -0.2, [[-0.22, -0.22], [0.22, 0.22]]); cubo(c, 7, 7, 20, 0.18, [[-0.24, -0.24], [0, 0], [0.24, 0.24]]); },
  certeiro(c) { bola(c, 0, 0, 18, '#c8323a'); bola(c, 0, 0, 13.5, '#fff6dc'); cubo(c, 0, 0, 16, 0.12, [[0, 0]]); },
  surpresa(c) { caixa(c, -14, -5, 28, 21, 3, '#7a4fa0'); caixa(c, -16, -10, 32, 8, 2, '#9468bb'); caixa(c, -3, -10, 6, 26, 0, '#ffd24a'); c.strokeStyle = '#ffd24a'; c.lineWidth = 3.5; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 6.5, -14, 6, 3.6, s * 0.5, 0, 7); c.stroke(); } },
  botas(c) {
    for (const x of [-9, 7]) { caixa(c, x - 6, -13, 12, 22, 3, '#8a4a2c'); caixa(c, x - 6, 4, 18, 9, 4, '#8a4a2c'); caixa(c, x - 7, 11, 20, 4, 2, '#3b2414'); caixa(c, x - 8, -16, 16, 7, 3, '#fafdfb'); }
    linha(c, '#ffd24a', 2, [-19, -2], [-15, -2]); linha(c, '#ffd24a', 2, [-20, 5], [-16, 5]);
  },
  cesta(c) {
    c.strokeStyle = '#8a5a2c'; c.lineWidth = 3.4; c.beginPath(); c.arc(0, 0, 14, Math.PI, 0); c.stroke();
    for (const [x, y] of [[-8, -1], [0, -4], [8, -1]]) { bola(c, x, y, 5.6, '#d9964e'); bola(c, x - 1.5, y - 1.5, 1.2, '#5b3318'); bola(c, x + 2, y, 1.1, '#5b3318'); }
    poligono(c, [[-17, 0], [17, 0], [12, 16], [-12, 16]], '#c98a4b'); for (const y of [5, 10]) linha(c, '#8a5a2c', 1.6, [-15, y], [15, y]); caixa(c, -18, -2, 36, 5, 2.5, '#a86c34');
  },
  cartola(c) { bola(c, 0, 12, 19, '#1b1f2a', 5); caixa(c, -11, -15, 22, 27, 3, '#262b3a'); c.fillStyle = '#c8323a'; c.fillRect(-11, 3, 22, 6); bola(c, 0, -15, 11, '#343a4d', 3); linha(c, '#ffd24a', 2, [15, -15], [15, -7]); linha(c, '#ffd24a', 2, [11, -11], [19, -11]); },
  assobio(c) { caixa(c, -17, -7, 21, 9, 3, '#e8b23a'); bola(c, 5, 3, 11, '#e8b23a'); bola(c, 5, 3, 5, '#8a5a18'); caixa(c, -8, -7, 6, 4, 1, '#8a5a18'); linha(c, '#c8323a', 2.6, [14, 9], [18, 15]); for (const [x, y] of [[-2, -16], [6, -17], [13, -13]]) linha(c, '#fff6dc', 2, [x, y], [x + 1, y + 4]); },
  pote(c) { caixa(c, -13, -11, 26, 28, 7, 'rgba(190,225,240,.75)'); for (const [x, y] of [[-6, 11], [5, 11], [-1, 4], [7, 3]]) { bola(c, x, y, 5, '#d9964e'); bola(c, x - 1, y - 1, 1.1, '#5b3318'); } caixa(c, -11, -17, 22, 7, 2.5, '#c8323a'); linha(c, 'rgba(255,255,255,.9)', 2.4, [-9, -5], [-9, 6]); },
  manta(c) { caixa(c, -16, -12, 32, 25, 4, '#2f7a4b'); for (const x of [-9, 0, 9]) { c.fillStyle = 'rgba(200,50,58,.85)'; c.fillRect(x - 2, -12, 4, 25); } for (const y of [-6, 3]) { c.fillStyle = 'rgba(246,236,216,.7)'; c.fillRect(-16, y, 32, 3); } for (let x = -14; x <= 14; x += 5.6) linha(c, '#f6ecd8', 2, [x, 14], [x, 18]); },
};
export function desenharItem(c, nome, x = 0, y = 0, k = 1) { c.save(); c.translate(x, y); c.scale(k, k); DESENHOS[nome]?.(c); c.restore(); }
export function figura(nome, lado = 40) { // o item como um canvas, para pôr num botão
  const f = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1); f.width = f.height = lado * d; f.style.width = f.style.height = `${lado}px`; f.setAttribute('aria-hidden', 'true');
  const c = f.getContext('2d'); c.scale(d, d); desenharItem(c, nome, lado / 2, lado / 2, lado / 42); return f;
}
