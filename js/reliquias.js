// RELÍQUIAS — objetos do grupo expostos nas três lojas. Não estão à venda.
// Cada desenho tem origem embaixo, no meio: é onde encosta na prateleira.
//
// As falas são sempre INDIRETAS: descrevem o objeto e nunca explicam a piada nem
// citam de quem ela é. Quem é do grupo entende sozinho.

import { poligono, caixa, bola } from './cenario.js';

const TEXTO = '"DM Sans", system-ui, sans-serif', TITULO = '"Crimson Text", Georgia, serif';
const escrever = (c, texto, x, y, fonte, cor) => { c.font = fonte; c.fillStyle = cor; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(texto, x, y); };

function cuecaDeQueijo(c) { // num cabidinho, com furos e uma pontinha derretendo
  c.strokeStyle = '#7b4a2a'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-23, -46); c.lineTo(0, -56); c.lineTo(23, -46); c.moveTo(0, -56); c.quadraticCurveTo(0, -64, 5, -62); c.stroke();
  const corpo = () => { c.beginPath(); c.moveTo(-27, -45); c.lineTo(27, -45); c.lineTo(28, -19); c.quadraticCurveTo(14, -17, 7, -4); c.quadraticCurveTo(0, -1, -7, -4); c.quadraticCurveTo(-14, -17, -28, -19); c.closePath(); };
  corpo(); c.fillStyle = '#f4c542'; c.fill(); c.save(); corpo(); c.clip();
  for (const [x, y, r] of [[-17, -33, 4.6], [-5, -26, 3], [13, -31, 5.4], [3, -13, 3.4], [22, -23, 3], [-23, -22, 2.6], [3, -36, 2.2]]) { bola(c, x, y, r, '#cf9a1f', r * 0.86); bola(c, x + 0.7, y + 0.9, r * 0.74, '#dfab2c', r * 0.6); }
  caixa(c, -29, -46, 58, 8, 0, '#fbe08a'); c.restore();
  c.strokeStyle = '#d9a52a'; c.lineWidth = 1.4; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 27, -20); c.quadraticCurveTo(s * 13, -18, s * 7, -5); c.stroke(); } c.beginPath(); c.moveTo(0, -38); c.lineTo(0, -5); c.stroke();
  c.beginPath(); c.moveTo(-26, -19); c.quadraticCurveTo(-26, -8, -23.5, -8); c.quadraticCurveTo(-21, -8, -21, -18); c.closePath(); c.fillStyle = '#f4c542'; c.fill();
}
function panoDeChao(c) { // rosa, pendurado num prego. Foi esfregado, mas a mancha venceu
  bola(c, 0, -60, 2.6, '#c9ccd0');
  const pano = () => { c.beginPath(); c.moveTo(0, -60); c.quadraticCurveTo(17, -54, 24, -43); c.quadraticCurveTo(20, -24, 26, -4); c.lineTo(17, -8); c.lineTo(9, -1); c.lineTo(0, -7); c.lineTo(-10, 0); c.lineTo(-17, -7); c.lineTo(-26, -3); c.quadraticCurveTo(-20, -26, -24, -43); c.quadraticCurveTo(-16, -55, 0, -60); c.closePath(); };
  pano(); c.fillStyle = '#ef9fbb'; c.fill(); c.save(); pano(); c.clip();
  c.strokeStyle = 'rgba(170,70,110,.22)'; c.lineWidth = 0.8; for (let i = -60; i < 0; i += 5) { c.beginPath(); c.moveTo(-28, i); c.lineTo(28, i); c.stroke(); } for (let i = -25; i < 28; i += 5) { c.beginPath(); c.moveTo(i, -60); c.lineTo(i, 0); c.stroke(); }
  // Uma mancha lavada não tem contorno: é um amarelo-esverdeado que se espalhou,
  // com uma linha bem fraca onde a água secou.
  const mancha = (x, y, rx, ry, semente, forca) => {
    c.save(); c.translate(x, y); c.scale(1, ry / rx); c.beginPath();
    for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, d = rx * (1 + Math.sin(a * 2 + semente) * 0.12 + Math.sin(a * 5 + semente * 2) * 0.07 + Math.sin(a * 9 + semente) * 0.035); c.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
    c.closePath(); const g = c.createRadialGradient(-rx * 0.2, 0, 0, 0, 0, rx * 1.15); g.addColorStop(0, `rgba(222,206,88,${forca * 0.62})`); g.addColorStop(0.6, `rgba(196,190,62,${forca * 0.8})`); g.addColorStop(1, `rgba(160,158,44,${forca})`);
    c.fillStyle = g; c.fill(); c.strokeStyle = `rgba(128,118,40,${forca * 0.45})`; c.lineWidth = 0.7; c.stroke(); c.restore();
  };
  mancha(0, -27, 23, 17, 0.6, 0.6); mancha(-3, -31, 14, 10, 2, 0.72); mancha(11, -15, 10, 8, 4, 0.7); mancha(-15, -10, 8, 6, 1, 0.66); // uma por cima da outra
  c.lineCap = 'round'; for (const [x, y, ate, l] of [[-9, -22, -4, 3], [-2, -20, -9, 2.2], [6, -20, -3, 3.2], [15, -14, -5, 2.4]]) { c.strokeStyle = 'rgba(164,160,46,.62)'; c.lineWidth = l; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 1.5, (y + ate) / 2, x - 0.5, ate); c.stroke(); } // escorridos
  for (const [x, y, w, l] of [[-19, -36, 27, 3.4], [-16, -29, 31, 2.6], [-12, -22, 26, 3]]) { c.strokeStyle = 'rgba(243,170,196,.5)'; c.lineWidth = l; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 7, x + w, y - 1); c.stroke(); } // onde esfregaram, o rosa quase voltou
  for (const [x, y, r, cor] of [[-9, -33, 1.1, 'rgba(201,112,46,.8)'], [3, -25, 0.9, 'rgba(110,125,45,.8)'], [7, -34, 0.8, 'rgba(201,112,46,.7)'], [13, -14, 1, 'rgba(201,112,46,.75)'], [-15, -11, 0.8, 'rgba(110,125,45,.75)']]) bola(c, x, y, r, cor, r * 0.8); // o que não saiu de jeito nenhum
  c.restore();
  c.strokeStyle = 'rgba(150,55,95,.4)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-1, -58); c.quadraticCurveTo(-9, -50, -14, -42); c.moveTo(2, -58); c.quadraticCurveTo(11, -49, 15, -38); c.stroke();
}
function biscoitoMordido(c) { // um passarinho, no pratinho, sem um pedaço das costas
  bola(c, 0, -3, 27, '#e4e9ea', 4.5); bola(c, 0, -4.4, 20, '#cfd8da', 2.8);
  const passaro = () => { c.beginPath(); c.moveTo(-26, -24); c.lineTo(-18, -30); c.bezierCurveTo(-18, -45, 2, -45, 2, -31); c.quadraticCurveTo(10, -26, 27, -29); c.quadraticCurveTo(22, -8, 0, -7); c.quadraticCurveTo(-19, -7, -19, -23); c.closePath(); };
  c.save(); c.beginPath(); c.rect(-40, -60, 80, 62); for (const [x, y, r] of [[13, -31, 7], [20, -25, 6.4], [22, -34, 6]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2, true); } c.clip('evenodd');
  passaro(); c.fillStyle = '#a4652f'; c.fill(); c.translate(0, -1.4); passaro(); c.fillStyle = '#d6974f'; c.fill();
  c.strokeStyle = '#fffaf0'; c.lineWidth = 1.7; c.lineCap = 'round'; c.beginPath(); c.moveTo(-6, -22); c.quadraticCurveTo(2, -13, 11, -20); c.moveTo(-4, -18); c.quadraticCurveTo(2, -11, 8, -16); c.stroke(); bola(c, -10, -34, 2, '#3b2414'); c.restore();
  for (const [x, y] of [[19, -5], [25, -3], [14, -6], [30, -1]]) bola(c, x, y, 1.5, '#a4652f', 1.1);
}
function panelas(c) { // empilhadas, da maior para a menor
  c.save(); c.scale(0.86, 0.86);
  for (const [y, w, h, cor, luz] of [[0, 25, 20, '#a62b36', '#c94a52'], [-20, 20, 15, '#2f7a4b', '#4b9a68'], [-35, 15, 11, '#d99a26', '#f0bb4c']]) {
    c.strokeStyle = '#3b3f42'; c.lineWidth = 3; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * (w + 1), y - h * 0.62, 4, 0, Math.PI * 2); c.stroke(); }
    caixa(c, -w, y - h, w * 2, h, [2, 2, 7, 7], cor); c.fillStyle = luz; c.fillRect(-w + 5, y - h + 4, 4, h - 9); caixa(c, -w - 2, y - h - 1, w * 2 + 4, 4, 2, '#c9ced2');
  }
  c.beginPath(); c.arc(0, -46, 15, Math.PI, 0); c.closePath(); c.fillStyle = '#d99a26'; c.fill(); caixa(c, -16, -48, 32, 3, 1.5, '#c9ced2'); bola(c, 0, -63, 3.6, '#3b3f42'); c.restore();
}
function fatiaDeBolo(c) { // no prato, com a etiqueta pendurada
  bola(c, 0, -3, 28, '#f2efe6', 4.8); bola(c, 0, -4.2, 21, '#dcd5c4', 3);
  poligono(c, [[-20, -8], [20, -8], [20, -36], [-20, -30]], '#e9c48b'); c.fillStyle = '#c8323a'; c.fillRect(-20, -21, 40, 4); poligono(c, [[-20, -30], [20, -36], [20, -31], [-20, -26]], '#fff6e8');
  poligono(c, [[-20, -30], [20, -36], [8, -43], [-14, -36]], '#fffaf2'); for (const x of [-15, -6, 3, 12]) bola(c, x, -28 - (x + 20) * 0.15, 4, '#fff6e8', 5); bola(c, 6, -43, 4.6, '#d2303c'); c.strokeStyle = '#2f7a4b'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(6, -47); c.quadraticCurveTo(8, -52, 12, -52); c.stroke();
  c.strokeStyle = '#b59c62'; c.lineWidth = 1; c.beginPath(); c.moveTo(-16, -33); c.quadraticCurveTo(-27, -36, -25, -25); c.stroke();
  c.save(); c.translate(-24, -16); c.rotate(-0.14); caixa(c, -8, -10, 16, 20, 2, '#f7e7b8'); bola(c, 0, -7, 1.2, '#8a6a2a'); escrever(c, 'P', 0, 2.2, `700 13px ${TITULO}`, '#7a2436'); c.restore();
}
function bolaDeVolei(c) { // num suporte de campeão
  caixa(c, -14, -7, 28, 7, 2, '#8a5c0a'); caixa(c, -10, -12, 20, 6, 2, '#e8b23a');
  c.save(); c.beginPath(); c.arc(0, -34, 22, 0, Math.PI * 2); c.clip(); c.fillStyle = '#f7f4ea'; c.fillRect(-24, -58, 48, 48);
  c.translate(0, -34); for (const [a, cor] of [[0, '#2f6fb0'], [2.094, '#f2c53d'], [4.189, '#f7f4ea']]) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(10, -12, 6, -26); c.lineTo(30, -26); c.lineTo(28, 8); c.quadraticCurveTo(14, 8, 0, 0); c.fillStyle = cor; c.fill(); c.strokeStyle = 'rgba(40,50,60,.5)'; c.lineWidth = 1; for (const k of [0, 7, 14]) { c.beginPath(); c.moveTo(k * 0.9, k * 0.5); c.quadraticCurveTo(10 + k, -12 + k * 0.6, 6 + k * 1.1, -28); c.stroke(); } c.restore(); }
  c.restore(); c.strokeStyle = 'rgba(40,50,60,.35)'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, -34, 22, 0, Math.PI * 2); c.stroke(); bola(c, -8, -43, 5, 'rgba(255,255,255,.4)', 3.4);
}
function refrigerante(c) { // garrafa sem marca; o que há dentro é que não bate
  caixa(c, -6, -68, 12, 7, 2, '#c8323a');
  const vidro = () => { c.beginPath(); c.moveTo(-5, -61); c.lineTo(5, -61); c.quadraticCurveTo(5, -50, 13, -43); c.quadraticCurveTo(16, -34, 12, -25); c.quadraticCurveTo(16, -14, 13, 0); c.lineTo(-13, 0); c.quadraticCurveTo(-16, -14, -12, -25); c.quadraticCurveTo(-16, -34, -13, -43); c.quadraticCurveTo(-5, -50, -5, -61); c.closePath(); };
  vidro(); c.fillStyle = 'rgba(225,245,235,.55)'; c.fill(); c.save(); vidro(); c.clip(); const g = c.createLinearGradient(0, -46, 0, 0); g.addColorStop(0, '#6ed08c'); g.addColorStop(0.45, '#4a2a1c'); g.addColorStop(1, '#2b1610'); c.fillStyle = g; c.fillRect(-18, -46, 36, 48); // duas cores que não se misturam
  for (const [x, y, r] of [[-6, -40, 2], [2, -36, 1.4], [7, -42, 1.7], [-3, -29, 1.2], [5, -9, 1.3]]) bola(c, x, y, r, 'rgba(255,255,255,.6)'); caixa(c, -18, -27, 36, 15, 0, '#f6ecd8'); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-10, -42, 3, 40); c.restore();
  escrever(c, 'REFRI', 0, -21.5, `800 7px ${TEXTO}`, '#c8323a'); escrever(c, '(quase)', 0, -15.2, `600 4.6px ${TEXTO}`, '#5a3820');
}
function pedra(c) { // numa almofada, feito joia, com os riscos do voo
  caixa(c, -27, -11, 54, 11, 5, '#6d5a8c'); bola(c, 0, -11, 25, '#8470a6', 4.6); for (const s of [-1, 1]) bola(c, s * 27, -3, 3, '#e8b23a');
  poligono(c, [[-19, -14], [-21, -26], [-10, -39], [7, -41], [20, -30], [18, -14], [4, -10], [-10, -11]], '#8a9490'); poligono(c, [[-21, -26], [-10, -39], [7, -41], [1, -29]], '#b3bcb8'); poligono(c, [[7, -41], [20, -30], [18, -14], [1, -29]], '#737d79');
  c.strokeStyle = '#59625f'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-12, -20); c.lineTo(-5, -23); c.lineTo(-2, -17); c.stroke();
  c.strokeStyle = 'rgba(246,236,216,.75)'; c.lineWidth = 2; c.lineCap = 'round'; for (const [x, y, w] of [[-27, -39, 11], [-25, -46, 16], [-15, -51, 12]]) { c.beginPath(); c.moveTo(x - 6, y - 5); c.lineTo(x - 6 + w * 0.8, y - 5 + w * 0.42); c.stroke(); }
}
function valeAlmoco(c) { // encostado num copo de talheres
  caixa(c, 8, -32, 17, 32, 3, '#9fb6bd'); for (const [x, g] of [[13, -0.12], [20, 0.12]]) { c.save(); c.translate(x, -30); c.rotate(g); caixa(c, -1.3, -22, 2.6, 24, 1, '#dfe5e7'); if (g < 0) { for (const d of [-3, 0, 3]) caixa(c, d - 0.8, -31, 1.6, 10, 0.8, '#dfe5e7'); caixa(c, -3.8, -23, 7.6, 3, 1.4, '#dfe5e7'); } else bola(c, 0, -26, 4, '#dfe5e7', 6); c.restore(); }
  c.save(); c.rotate(-0.07); caixa(c, -30, -36, 52, 33, 3, '#f7e7b8'); c.strokeStyle = '#2f7a4b'; c.lineWidth = 1.4; c.strokeRect(-27.5, -33.5, 47, 28); c.setLineDash([2, 2]); c.beginPath(); c.moveTo(11, -33); c.lineTo(11, -6); c.stroke(); c.setLineDash([]);
  escrever(c, 'VALE RU', -8, -26, `800 8.4px ${TEXTO}`, '#1f5a37'); escrever(c, 'UNIVASF', -8, -17.5, `700 6px ${TEXTO}`, '#1f5a37'); escrever(c, '1 almoço', -8, -10, `600 5px ${TEXTO}`, '#5a3820'); c.save(); c.translate(15.5, -19.5); c.rotate(-Math.PI / 2); escrever(c, 'Nº 0412', 0, 0, `700 4.6px ${TEXTO}`, '#c8323a'); c.restore(); c.restore();
}

// ---------- quem guarda o quê ----------
export const DA_COMODA = [ // na prateleira de baixo
  { titulo: 'Bola de vôlei', x: 50, y: 186, desenhar: bolaDeVolei, fala: ['Só os craques encostam nesta bola. Eu apenas tiro o pó, e com muito respeito.', 'C14'] },
  { titulo: 'Refrigerante', x: 116, y: 186, desenhar: refrigerante, fala: ['Tem algo diferente nesse refri. Eu cheirei, tampei de volta e não faço perguntas.', 'C13'] },
  { titulo: 'Pedra arremessada', x: 418, y: 186, desenhar: pedra, fala: ['Voou uma vez só, e com uma pontaria que ninguém esperava. Nem quem estava na frente.', 'C18'] },
  { titulo: 'Vale-almoço', x: 502, y: 186, desenhar: valeAlmoco, fala: ['Ajuda a pagar o almoço. A fila continua por sua conta.', 'C11'] },
];
export const DO_CABIDEIRO = [
  { titulo: 'Cueca de queijo', x: 52, y: 98, desenhar: cuecaDeQueijo, fala: ['Oui, é queijo. Non, não pergunte. Esta peça já tirou muita gente do sério.', 'S35'] },
  { titulo: 'Pano de chão', x: 120, y: 98, desenhar: panoDeChao, fala: ['Já esfreguei três vezes, mon ami. O rosa voltou. A lembrança daquela noite, hélas, também.', 'S36'] },
];
export const DA_POLTRONA = [
  { titulo: 'Fatia de bolo', x: 88, y: 62, desenhar: fatiaDeBolo, fala: ['Guardei esta fatia para quem faltou no aniversário. Já faz um tempinho, meu bem. Eu não comeria.', 'T19'] },
  { titulo: 'Panelas', x: 140, y: 62, desenhar: panelas, fala: ['Essas eu não vendo. Tem gente que gosta tanto delas que vem aqui só para olhar.', 'T20'] },
  { titulo: 'Biscoito de passarinho', x: 191, y: 62, desenhar: biscoitoMordido, fala: ['Acho que não era para estar mordido. Eu só cochilei um minutinho, juro.', 'T21'] },
];
