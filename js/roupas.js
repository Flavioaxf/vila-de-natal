// ROUPAS — o que o armário veste no corpo, da linha do queixo até a gaveta.
// Fica por baixo do acessório: dá para usar camisa E óculos, paletó E cachecol.
//
// O nome, a cor da manga e "loja: true" ficam em OPCOES.roupa (avatar.js); aqui,
// só o desenho. O corpo vai de x -25 a 25 e de y -48 (queixo) a -12 (pés).

const { sin, cos, PI } = Math;
function caixa(c, x, y, w, h, r, cor) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = cor; c.fill(); }
function bola(c, x, y, r, cor, ry = r) { c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, PI * 2); c.fillStyle = cor; c.fill(); }
function forma(c, pontos, cor) { c.beginPath(); pontos.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fillStyle = cor; c.fill(); }
function risco(c, pontos, cor, l = 1.2) { c.beginPath(); pontos.forEach(([x, y]) => c.lineTo(x, y)); c.strokeStyle = cor; c.lineWidth = l; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
// A peça lisa que quase todas usam de base. dentro() pinta a estampa sem vazar.
function base(c, cor, dentro) {
  c.save(); c.beginPath(); c.roundRect(-26, -49, 52, 37.5, [2, 2, 5, 5]); c.fillStyle = cor; c.fill(); c.clip(); dentro?.(); c.restore();
}
const gola = (c, cor, l = 11, h = 7) => { c.beginPath(); c.ellipse(0, -49, l, h, 0, 0, PI); c.fillStyle = cor; c.fill(); };
const espelhar = (f) => { for (const s of [-1, 1]) f(s); };

export const ROUPAS = {
  nenhum() {},
  // ---------- de graça ----------
  sueter(c) {
    base(c, '#c8323a', () => {
      for (const y of [-44, -24]) { c.beginPath(); for (let x = -27, i = 0; x <= 27; x += 3, i++) c.lineTo(x, y + (i % 2 ? -2 : 1)); c.strokeStyle = '#f6ecd8'; c.lineWidth = 1.5; c.stroke(); }
      for (const x of [-18, 0, 18]) { forma(c, [[x, -40], [x + 5.4, -33], [x - 5.4, -33]], '#2f7a4b'); forma(c, [[x, -36], [x + 6.6, -28.6], [x - 6.6, -28.6]], '#2f7a4b'); bola(c, x, -40, 1.4, '#ffd75e'); }
    });
    gola(c, '#f6ecd8'); caixa(c, -26, -16.5, 52, 5, 2, '#f6ecd8'); for (let x = -23; x < 25; x += 4) risco(c, [[x, -15.5], [x, -12.5]], '#d9c9a8', 0.9);
  },
  listrada(c) { base(c, '#f6f2e8', () => { for (let y = -45; y < -11; y += 7) { c.fillStyle = '#2b4a78'; c.fillRect(-27, y, 54, 3.4); } }); gola(c, '#2b4a78', 12, 6); },
  xadrez(c) {
    base(c, '#b8353a', () => { c.fillStyle = 'rgba(25,20,25,.42)'; for (const x of [-24, -11, 2, 15]) c.fillRect(x, -50, 6, 40); for (const y of [-45, -32, -19]) c.fillRect(-27, y, 54, 6); c.fillStyle = 'rgba(255,240,210,.5)'; for (const x of [-15, -2, 11, 24]) c.fillRect(x, -50, 0.9, 40); for (const y of [-36, -23]) c.fillRect(-27, y, 54, 0.9); });
    espelhar((s) => forma(c, [[0, -44], [s * 4, -50], [s * 14, -50], [s * 9, -41]], '#8f252b')); risco(c, [[0, -44], [0, -12]], '#7a1d23', 1.3); for (const y of [-39, -31, -23, -16]) bola(c, 0, y, 1.3, '#f6ecd8');
  },
  moletom(c) {
    base(c, '#5f7f92'); c.beginPath(); c.ellipse(0, -49, 18, 9, 0, 0, PI); c.fillStyle = '#48667a'; c.fill(); gola(c, '#33495a', 10, 5);
    espelhar((s) => { risco(c, [[s * 5, -42], [s * 5.6, -31]], '#f6ecd8', 1.5); bola(c, s * 5.6, -30, 1.4, '#f6ecd8'); });
    forma(c, [[-10, -27], [10, -27], [15, -17], [-15, -17]], '#54738a'); espelhar((s) => risco(c, [[s * 10, -26.6], [s * 14.6, -17.4]], '#3e596b', 1.4)); caixa(c, -26, -15.5, 52, 4, 2, '#48667a');
  },
  colete(c) { // camisa branca, colete de lã e botões
    base(c, '#fbf8f0'); espelhar((s) => { forma(c, [[s * 21, -49], [s * 11, -49], [0, -31], [0, -12], [s * 26, -12], [s * 26, -38]], '#6b7f4a'); risco(c, [[s * 11, -48.5], [0, -31]], '#8ba062', 2); forma(c, [[0, -44], [s * 4, -50], [s * 11, -50], [s * 7, -42]], '#ece5d3'); });
    risco(c, [[0, -30], [0, -13]], '#4f6034', 1.2); for (const y of [-26, -20, -15]) bola(c, 2.6, y, 1.3, '#e8b23a');
  },
  florida(c) { // de férias, mesmo na neve
    base(c, '#2f9c95', () => {
      for (const [x, y, k, cor] of [[-17, -41, 1, '#ffd75e'], [16, -38, 1.1, '#ff8f7a'], [-10, -24, 1.15, '#ff8f7a'], [19, -20, 0.95, '#ffd75e'], [-22, -16, 0.9, '#fff'], [6, -15, 0.85, '#fff']]) { for (let i = 0; i < 5; i++) { const a = i * PI * 0.4 - 1.57; bola(c, x + cos(a) * 3.2 * k, y + sin(a) * 3.2 * k, 2.4 * k, cor); } bola(c, x, y, 1.6 * k, '#b5502c'); }
      for (const [x, y, g] of [[-24, -30, 0.5], [9, -29, -0.6], [-4, -14, 0.9], [24, -46, 1]]) { c.save(); c.translate(x, y); c.rotate(g); bola(c, 0, 0, 5, '#1f6f5c', 1.8); c.restore(); }
    });
    forma(c, [[-7, -50], [7, -50], [0, -37]], '#d9a878'); espelhar((s) => forma(c, [[0, -36], [s * 6, -50], [s * 14, -50], [s * 9, -40]], '#24807a')); risco(c, [[0, -36], [0, -12]], '#1f6f6a', 1.2);
  },
  // ---------- do Seu Cabideiro ----------
  paleto(c) {
    base(c, '#fff');
    espelhar((s) => { forma(c, [[s * 25.5, -49], [s * 8, -49], [s * 1, -30], [s * 3, -12], [s * 25.5, -12]], '#2a3338'); forma(c, [[s * 8, -49], [s * 17, -49], [s * 14, -40], [s * 1.5, -29]], '#3c474d'); });
    forma(c, [[-8, -49], [8, -49], [0, -31]], '#fff'); espelhar((s) => forma(c, [[0, -45.5], [s * 7, -49.5], [s * 7, -41.5]], '#c8323a')); bola(c, 0, -45.5, 2, '#8f1f28');
    bola(c, 0, -25, 1.5, '#e8b23a'); bola(c, 0, -18.5, 1.5, '#e8b23a'); forma(c, [[13, -36], [20, -36], [18.5, -40], [16.5, -37.5], [14.5, -40]], '#f6ecd8');
  },
  couro(c) {
    base(c, '#f2f2ee'); espelhar((s) => { forma(c, [[s * 26, -49], [s * 12, -49], [s * 5, -30], [s * 6, -12], [s * 26, -12]], '#22201f'); forma(c, [[s * 11, -50], [s * 22, -49], [s * 17, -39], [s * 12, -41], [s * 5, -29]], '#3d3937'); risco(c, [[s * 5.4, -29], [s * 6.4, -13]], '#c9ced1', 1.3); risco(c, [[s * 13, -26], [s * 21, -29]], '#c9ced1', 1.3); });
    for (const [x, y] of [[-18, -45], [18, -45], [-14, -42], [14, -42]]) bola(c, x, y, 1.1, '#dfe4e6'); caixa(c, -26, -16, 20, 4, 1, '#3d3937'); caixa(c, 6, -16, 20, 4, 1, '#3d3937'); caixa(c, 8, -17, 6, 6, 1, '#c9ced1'); caixa(c, 9.6, -15.4, 2.8, 2.8, 0.5, '#22201f');
  },
  noel(c) {
    base(c, '#c8323a'); caixa(c, -4.5, -49, 9, 37, 2, '#fbf8f2'); espelhar((s) => { bola(c, s * 8, -47, 9, '#fbf8f2', 4.2); bola(c, s * 18, -46, 7, '#fbf8f2', 3.8); });
    caixa(c, -26, -28, 52, 7, 0, '#26211f'); caixa(c, -7, -30, 14, 11, 2, '#e8b23a'); caixa(c, -3.8, -27, 7.6, 5, 1, '#26211f'); for (let x = -23; x <= 24; x += 7.6) bola(c, x, -13, 5, '#fbf8f2', 3.6);
  },
  vestido(c) { // corpete e saia rodada, que passa da largura do corpo
    c.beginPath(); c.moveTo(-24, -31); c.quadraticCurveTo(-29, -20, -34, -8); for (let i = 0; i < 6; i++) { const x = -34 + i * 11.33; c.quadraticCurveTo(x + 5.6, -2, x + 11.33, -8); } c.quadraticCurveTo(29, -20, 24, -31); c.closePath(); c.fillStyle = '#6d3f96'; c.fill();
    for (const [x0, x1] of [[-13, -20], [-4, -7], [5, 7], [14, 20]]) risco(c, [[x0, -28], [x1, -8]], 'rgba(40,15,65,.4)', 1.4);
    c.save(); c.beginPath(); c.moveTo(-26, -42); c.quadraticCurveTo(-13, -51, 0, -42); c.quadraticCurveTo(13, -51, 26, -42); c.lineTo(25, -29); c.lineTo(-25, -29); c.closePath(); c.fillStyle = '#8450b0'; c.fill(); c.clip(); for (let i = 0; i < 16; i++) bola(c, -23 + (i * 17) % 47, -43 + (i * 7) % 14, 0.9, '#f3dcff'); c.restore();
    espelhar((s) => risco(c, [[s * 15, -45], [s * 19, -49]], '#8450b0', 3)); caixa(c, -25.5, -31, 51, 4.4, 1.5, '#f2cc5c'); espelhar((s) => bola(c, s * 5, -29, 5, '#f2cc5c', 3.2)); bola(c, 0, -29, 2.4, '#c08a24');
    for (const [x, y] of [[-22, -14], [-10, -19], [1, -12], [12, -19], [23, -13]]) { bola(c, x, y, 1.3, '#f3dcff'); }
  },
  jaleco(c) {
    base(c, '#7fb0c4'); espelhar((s) => { forma(c, [[s * 26, -49], [s * 9, -49], [s * 2, -28], [s * 3, -12], [s * 26, -12]], '#fcfdfd'); forma(c, [[s * 8, -50], [s * 18, -49], [s * 15, -41], [s * 11, -41], [s * 2, -28]], '#e3eaed'); risco(c, [[s * 2.4, -28], [s * 3.2, -13]], '#c6d2d7', 1.1); });
    caixa(c, 9, -31, 12, 9, 1.4, '#eaf0f2'); risco(c, [[9.6, -30.6], [20.4, -30.6]], '#c6d2d7', 1.1); risco(c, [[13, -34], [13, -28]], '#c8323a', 1.7); risco(c, [[16.5, -33.4], [16.5, -28]], '#2b4a78', 1.7);
    risco(c, [[-11, -49], [-11, -36], [-14, -31]], '#33424a', 1.8); bola(c, -14.6, -28.6, 3.4, '#33424a'); bola(c, -14.6, -28.6, 2, '#c9d3d8'); // estetoscópio
  },
  camisa10(c) {
    base(c, '#f4cf2e', () => { c.fillStyle = '#1f8f4a'; c.fillRect(-27, -16, 54, 3); }); c.beginPath(); c.moveTo(-9, -50); c.lineTo(0, -40); c.lineTo(9, -50); c.strokeStyle = '#1f8f4a'; c.lineWidth = 3.4; c.lineJoin = 'round'; c.stroke();
    c.font = '800 19px "DM Sans", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1f6f3e'; c.fillText('10', 0, -26);
  },
  quimono(c) { // de treino: laranja, com a camiseta azul e a faixa
    base(c, '#ef7f24'); forma(c, [[-10, -50], [10, -50], [0, -32]], '#2f56a0'); espelhar((s) => risco(c, [[s * 11, -49], [0, -31]], '#c65f12', 2.6)); risco(c, [[0, -31], [-5, -24]], '#c65f12', 2.6);
    caixa(c, -26, -26, 52, 6, 1, '#2f56a0'); caixa(c, -4.5, -27, 9, 8, 2, '#23437f'); forma(c, [[-3, -20], [-9, -12], [-4, -12], [0, -20]], '#2f56a0'); forma(c, [[2, -20], [5, -12], [10, -13], [5, -20]], '#2f56a0'); risco(c, [[-17, -46], [-15, -30]], 'rgba(150,65,5,.4)', 1.2); risco(c, [[17, -46], [15, -30]], 'rgba(150,65,5,.4)', 1.2);
    c.strokeStyle = '#fff'; c.lineWidth = 1; bola(c, 17, -38, 4.8, '#fff'); bola(c, 17, -38, 4, '#c8323a'); caixa(c, 15.2, -40.4, 3.6, 4.8, 0.6, '#fff'); // um armarinho no peito
  },
  nuvens(c) { // manto escuro de gola alta
    const nuvem = (x, y, k) => { for (const [f, cor] of [[1.35, '#fff'], [0, '#c21f2c']]) { for (const [dx, dy, r] of [[-5, 0, 3.4], [0, -2.4, 4.6], [5.4, 0, 3.6], [0, 1.4, 3.6]]) bola(c, x + dx * k, y + dy * k, r * k + f, cor); } risco(c, [[x - 2 * k, y - 0.4], [x + 1.6 * k, y - 2.6 * k], [x + 1.4 * k, y + 0.6]], '#fff', 0.8); };
    base(c, '#1d1b22', () => { nuvem(-15, -34, 1); nuvem(17, -25, 1.05); nuvem(-10, -16, 0.85); nuvem(25, -44, 0.7); });
    espelhar((s) => forma(c, [[0, -44], [s * 3, -50.5], [s * 22, -50.5], [s * 19, -44], [s * 6, -40]], '#2c2934')); risco(c, [[0, -43], [0, -12]], '#4a4656', 1.1); espelhar((s) => risco(c, [[s * 4, -49.6], [s * 21, -49.6]], '#a3202b', 1.4));
  },
  colegial(c) { // casaco comprido, gola em pé, corrente de um lado
    base(c, '#1f2b4d'); forma(c, [[-6, -50], [6, -50], [3, -12], [-3, -12]], '#e9e2cf'); espelhar((s) => { forma(c, [[s * 5, -51.5], [s * 17, -52], [s * 14, -42], [s * 7, -40]], '#2d3d6b'); risco(c, [[s * 5.6, -40], [s * 3.6, -13]], '#d9a62e', 1.4); });
    for (const [x, y] of [[-10, -34], [-9, -25], [-8, -16]]) bola(c, x, y, 1.6, '#f2cc5c');
    c.setLineDash([2.2, 1.3]); c.beginPath(); c.moveTo(9, -45); c.quadraticCurveTo(15, -29, 23, -41); c.strokeStyle = '#f2cc5c'; c.lineWidth = 2.4; c.lineCap = 'butt'; c.stroke(); c.setLineDash([]);
    caixa(c, -26, -16, 52, 4.4, 0, '#7a3f8c'); for (let x = -24; x < 26; x += 6) forma(c, [[x, -13.8], [x + 2, -15.6], [x + 4, -13.8], [x + 2, -12.2]], '#f2cc5c');
  },
  heroi(c) { // emblema próprio: um armarinho dentro do escudo
    base(c, '#2f5fae', () => { forma(c, [[-27, -50], [27, -50], [27, -43], [0, -31], [-27, -43]], '#c8323a'); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(-20, -50, 4, 40); });
    forma(c, [[-12, -46], [12, -46], [12, -37], [0, -26], [-12, -37]], '#8a5c0a'); forma(c, [[-10.4, -44.6], [10.4, -44.6], [10.4, -37.6], [0, -28], [-10.4, -37.6]], '#ffd75e');
    caixa(c, -4.4, -43, 8.8, 9.6, 1.2, '#c8323a'); risco(c, [[0, -42], [0, -34.4]], '#ffd75e', 1); bola(c, -1.6, -38, 0.8, '#ffd75e'); bola(c, 1.6, -38, 0.8, '#ffd75e');
    caixa(c, -26, -21.5, 52, 5.4, 0, '#ffd75e'); bola(c, 0, -18.8, 4.4, '#8a5c0a'); bola(c, 0, -18.8, 3.2, '#f2cc5c');
  },
};
