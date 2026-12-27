// LOJA — as moedas, a janela de compras (uma só, para todas as lojas) e a
// barraca da Dona Cômoda. A outra loja está em cabideiro.js.
// Preço e saldo de verdade moram no banco (04_loja.sql); aqui só se mostra.
//
// Na prateleira do fundo ficam as REFERÊNCIAS do grupo: não estão à venda, mas
// dá para clicar e ver de perto. Para pôr outra, acrescente em REFERENCIAS.

import { LOJA, MOEDAS } from './mapa.js';
import { carimbo, carimbar, poligono, caixa, bola } from './cenario.js';
import { desenharAvatar, peca, MANEQUIM, AVATAR_PADRAO } from './avatar.js';
import { EMOTES } from './emotes.js';
import { GESTOS } from './gestos.js';
import { JUNTOS, ehJunto, desenharTurma } from './juntos.js';
import { UTENSILIOS } from './utensilios.js';
import { prepararCanvas } from './opcoes.js';
import { tocar } from './som.js';
import { falar, calarVoz, prepararVozes, aoLegendar, escolherFala } from './vozes.js';
import { CABIDEIRO } from './cabideiro.js';
import { POLTRONA } from './poltrona.js';
import { DA_COMODA } from './reliquias.js';
import { calma } from './calma.js';

const $ = (id) => document.getElementById(id);
const TEXTO = '"DM Sans", system-ui, sans-serif', TITULO = '"Crimson Text", Georgia, serif';
const escrever = (c, texto, x, y, fonte, cor) => { c.font = fonte; c.fillStyle = cor; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(texto, x, y); };
function estrela(c, x, y, r, cor, dentro = 0.48) { c.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * dentro : r, a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = cor; c.fill(); }

// ---------- moedas ----------
function moeda(c) { // com um armarinho cunhado
  bola(c, 0, 0, 12, '#a87412'); bola(c, 0, -0.8, 11.4, '#f0c24e'); bola(c, 0, -0.8, 9, '#e0a92f');
  caixa(c, -4.6, -6.8, 9.2, 11.6, 1.4, '#fbe3a0'); c.fillStyle = '#c48d1c'; c.fillRect(-0.6, -5.8, 1.2, 9.6); bola(c, -2, -1, 0.9, '#c48d1c'); bola(c, 2, -1, 0.9, '#c48d1c');
}
function moedaEstrela(c) { estrela(c, 0, 1, 19, '#a87412', 0.55); estrela(c, 0, 0, 17.5, '#ffd75e', 0.55); estrela(c, 0, 0, 10.5, '#fff0b8', 0.55); escrever(c, '5', 0, 1, `800 12px ${TEXTO}`, '#8a5c0a'); }

const APANHA = 700; // a moeda sobe e some
// Devolve as moedas como "coisas" que o mundo desenha junto com as pessoas.
// pega: já é minha; em: quando peguei (para a animação).
export function criarMoedas(pegas) {
  const E = Math.min(2, Math.max(1, window.devicePixelRatio || 1)) * 1.4;
  const comum = carimbo(28, 28, 14, 14, E, moeda), rara = carimbo(44, 44, 22, 22, E, moedaEstrela);
  return MOEDAS.map((m) => ({
    ...m, pega: pegas.has(m.id), em: -1e9,
    desenhar(c, t) {
      const k = (performance.now() - this.em) / APANHA;
      if (this.pega && k >= 1) return;
      const sobe = this.pega ? k * 46 : Math.sin(t / 420 + m.id) * 3;
      if (!this.pega) bola(c, m.x, m.y, 9, 'rgba(18,56,41,.2)', 3.5);
      c.save(); c.globalAlpha = this.pega ? 1 - k * k : 1; c.translate(m.x, m.y - 18 - sobe);
      if (this.pega) { c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = '#123829'; c.font = `800 17px ${TEXTO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText(`+${m.valor}`, 0, -26); escrever(c, `+${m.valor}`, 0, -26, `800 17px ${TEXTO}`, '#ffd75e'); }
      carimbar(c, m.valor > 1 ? rara : comum, 0, 0);
      const brilho = t ? ((t / 1700 + m.id * 0.37) % 1) * 5 : 1; // um lampejo de vez em quando
      if (brilho < 1) { c.globalAlpha *= Math.sin(brilho * Math.PI); estrela(c, 6, -7, 7, '#fff', 0.25); }
      c.restore();
    },
  }));
}

// ---------- Dona Cômoda, a vendedora ----------
// Origem no chão, 92 de altura.
function donaComoda(c, x, y, { escala = 1, t = 0, fala = false } = {}) {
  const respira = Math.sin(t / 560) * 0.9;
  c.save(); c.translate(x, y); c.scale(escala, escala);
  for (const s of [-1, 1]) caixa(c, s * 20 - 5, -10, 10, 10, 3, '#4d2620');
  c.translate(0, respira);
  for (const s of [-1, 1]) { c.strokeStyle = '#6e3b32'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(s * 32, -42); c.quadraticCurveTo(s * 47, -32, s * 37, -17); c.stroke(); bola(c, s * 36, -16, 5.5, '#c8323a'); }
  bola(c, 0, -80, 15, '#d9d4ca', 12); bola(c, 0, -92, 8.5, '#eeeae2'); // cabelo grisalho em coque
  caixa(c, -34, -72, 68, 66, 6, '#94534a'); caixa(c, -38, -77, 76, 8, 3, '#6e3b32');
  caixa(c, -29, -66, 58, 27, 5, '#b26a5e');
  for (const gy of [-35, -20]) { caixa(c, -29, gy, 58, 12, 3, '#b26a5e'); bola(c, -13, gy + 6, 2.3, '#e8b23a'); bola(c, 13, gy + 6, 2.3, '#e8b23a'); }
  // óculos redondos, sempre um pouco escorregados
  const pisca = t && t % 4300 < 140;
  for (const s of [-1, 1]) {
    bola(c, s * 11, -55, 7.6, '#fff');
    if (pisca) caixa(c, s * 11 - 5, -56, 10, 2, 1, '#3b1f19'); else bola(c, s * 11, -54, 3.3, '#2a1410');
    c.strokeStyle = '#e8b23a'; c.lineWidth = 2; c.beginPath(); c.arc(s * 11, -55, 8, 0, Math.PI * 2); c.stroke();
  }
  c.beginPath(); c.moveTo(-3.4, -55); c.quadraticCurveTo(0, -58, 3.4, -55); c.stroke();
  if (fala && Math.sin(t / 75) > -0.2) bola(c, 0, -43.5, 4, '#4a1512', 2.6 + Math.sin(t / 60)); else { c.strokeStyle = '#4a1512'; c.lineWidth = 1.9; c.beginPath(); c.arc(0, -46, 4, 0.3, Math.PI - 0.3); c.stroke(); }
  // xale com um ramo de azevinho
  poligono(c, [[-36, -40], [0, -24], [36, -40], [34, -30], [0, -13], [-34, -30]], '#2f7a4b'); c.strokeStyle = '#f6ecd8'; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(-33, -32); c.lineTo(0, -16); c.lineTo(33, -32); c.stroke(); c.setLineDash([]);
  for (const s of [-1, 1]) bola(c, s * 3.4, -19, 3, '#e0313b');
  c.restore();
}

// ---------- a barraca na praça ----------
function fundoDaBarraca(c) {
  bola(c, 0, -2, 108, 'rgba(18,56,41,.2)', 13);
  caixa(c, -88, -122, 176, 122, 3, '#5a3820'); c.fillStyle = 'rgba(255,226,170,.10)'; for (let x = -84; x < 84; x += 24) c.fillRect(x, -120, 11, 118);
  for (const y of [-78]) caixa(c, -86, y, 172, 5, 1, '#9a6238');
  // miudezas na prateleira: um gostinho do que há lá dentro
  caixa(c, -78, -98, 9, 20, 1, '#c8323a'); caixa(c, -68, -101, 8, 23, 1, '#2f7a4b'); caixa(c, -59, -96, 9, 18, 1, '#e8b23a');
  bola(c, 52, -86, 7, '#fafdfb', 8); bola(c, 66, -86, 7, '#d9c3a5', 8); for (const x of [52, 66]) for (const s of [-2.6, 2.6]) bola(c, x + s, -97, 1.8, x < 60 ? '#fafdfb' : '#d9c3a5', 5);
}
function frenteDaBarraca(c) {
  for (const s of [-1, 1]) { caixa(c, s * 90 - 5, -128, 10, 128, 2, '#7b4a2a'); bola(c, s * 90, 0, 13, '#fff', 5); }
  caixa(c, -96, -46, 192, 10, 3, '#c98a56'); caixa(c, -90, -37, 180, 37, 2, '#9a6238');
  for (let x = -84; x < 84; x += 34) caixa(c, x, -31, 28, 25, 3, '#b37748');
  // toldo listrado com pontas redondas
  for (let i = 0; i < 9; i++) { const cor = i % 2 ? '#f6ecd8' : '#c8323a', x = -108 + i * 24; poligono(c, [[x + 6 - i * 1.35, -150], [x + 30 - (i + 1) * 1.35, -150], [x + 24, -116], [x, -116]], cor); bola(c, x + 12, -116, 12, cor, 8); }
  c.beginPath(); c.moveTo(-104, -146); c.quadraticCurveTo(-60, -166, 0, -161); c.quadraticCurveTo(64, -167, 104, -146); c.quadraticCurveTo(84, -138, 66, -145); c.quadraticCurveTo(40, -136, 14, -145); c.quadraticCurveTo(-20, -135, -46, -145); c.quadraticCurveTo(-78, -137, -104, -146); c.closePath(); c.fillStyle = '#fafdfb'; c.fill();
  // placa
  for (const s of [-1, 1]) { c.strokeStyle = '#3b2414'; c.lineWidth = 2; c.beginPath(); c.moveTo(s * 26, -34); c.lineTo(s * 26, -28); c.stroke(); }
  caixa(c, -36, -29, 72, 23, 4, '#123829'); c.strokeStyle = '#e8b23a'; c.lineWidth = 1.5; c.strokeRect(-33, -26, 66, 17); escrever(c, 'LOJA', 0, -17, `600 17px ${TITULO}`, '#f6ecd8');
}
export function criarBarraca(E) {
  const fundo = carimbo(224, 180, 112, 166, E, fundoDaBarraca), frente = carimbo(240, 186, 120, 172, E, frenteDaBarraca), { x, y } = LOJA;
  const LUZES = ['#ff5a5a', '#ffd24a', '#5ad0ff', '#7dff8a'];
  return {
    y, x0: x - 120, x1: x + 120, y0: y - 172, y1: y + 14,
    desenhar(c, t) {
      carimbar(c, fundo, x, y); donaComoda(c, x + 4, y - 20, { escala: 0.92, t }); carimbar(c, frente, x, y);
      for (let i = 0; i < 9; i++) { c.globalAlpha = t && Math.floor(t / 460 + i) % 3 === 0 ? 0.35 : 1; bola(c, x - 96 + i * 24, y - 109, 3.4, LUZES[i % 4]); }
      c.globalAlpha = 1;
    },
  };
}

// ---------- referências do grupo (não estão à venda) ----------
// x, y: onde encosta na prateleira. Desenho com origem embaixo, no meio.
function livroPocar(c) {
  caixa(c, -27, -74, 54, 74, 3, '#0e5a66'); caixa(c, -27, -74, 7, 74, 2, '#093f48'); c.strokeStyle = '#ffd75e'; c.lineWidth = 1; c.strokeRect(-16, -70, 39, 66);
  escrever(c, 'COMO', 3.5, -63, `800 7px ${TEXTO}`, '#f6ecd8'); escrever(c, 'POCAR', 3.5, -53.5, `800 10.5px ${TEXTO}`, '#ffd75e'); escrever(c, 'até desidratar', 3.5, -44.5, `700 5.3px ${TEXTO}`, '#f6ecd8');
  // um copo d'água vazio e a última gota
  c.beginPath(); c.moveTo(-5, -38); c.lineTo(12, -38); c.lineTo(9.5, -19); c.lineTo(-2.5, -19); c.closePath(); c.fillStyle = 'rgba(200,235,245,.4)'; c.fill(); c.strokeStyle = '#d7eff5'; c.lineWidth = 1.3; c.stroke();
  c.beginPath(); c.moveTo(3.5, -32); c.quadraticCurveTo(8, -25, 3.5, -23); c.quadraticCurveTo(-1, -25, 3.5, -32); c.fillStyle = '#7fd0ea'; c.fill();
  escrever(c, 'Manual completo', 3.5, -13.5, `600 4.4px ${TEXTO}`, '#f6ecd8'); escrever(c, 'por Ian', 3.5, -7.5, `italic 600 7px ${TITULO}`, '#ffd75e');
}
function coelhosCasados(c) {
  bola(c, 0, -3, 32, '#e6d9bd', 5); caixa(c, -31, -4, 62, 4, 2, '#cdb88f'); // base de bolo
  for (const [s, pelo, orelha] of [[-1, '#cdb59a', '#e8b7a8'], [1, '#fbf8f2', '#f3c1c4']]) {
    const x = s * 13;
    for (const d of [-4, 4]) { c.save(); c.translate(x + d, -46); c.rotate(d * 0.035); bola(c, 0, -9, 3.6, pelo, 12); bola(c, 0, -8, 1.8, orelha, 8.5); c.restore(); }
    if (s < 0) { caixa(c, x - 10, -28, 20, 25, 7, '#26302d'); poligono(c, [[x - 4, -28], [x + 4, -28], [x, -13]], '#fff'); poligono(c, [[x, -25], [x - 5, -28], [x - 5, -22]], '#c8323a'); poligono(c, [[x, -25], [x + 5, -28], [x + 5, -22]], '#c8323a'); }
    else { c.beginPath(); c.moveTo(x - 7, -28); c.lineTo(x + 7, -28); c.quadraticCurveTo(x + 11, -14, x + 17, -3); c.lineTo(x - 13, -3); c.quadraticCurveTo(x - 9, -14, x - 7, -28); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#d9dfe2'; c.lineWidth = 1; for (const d of [-5, 1, 7]) { c.beginPath(); c.moveTo(x + d * 0.5, -22); c.lineTo(x + d, -5); c.stroke(); } }
    bola(c, x, -37, 11.5, pelo, 10.5); for (const d of [-4, 4]) bola(c, x + d, -38, 1.7, '#2a1d14'); bola(c, x, -34.5, 1.6, '#d9727a', 1.2); for (const d of [-7, 7]) bola(c, x + d, -34, 2.2, 'rgba(236,143,122,.55)');
    if (s < 0) { caixa(c, x - 7, -57, 14, 9, 1.5, '#26302d'); caixa(c, x - 10, -49, 20, 2.6, 1, '#26302d'); }
    else { c.beginPath(); c.moveTo(x - 9, -45); c.quadraticCurveTo(x + 17, -47, x + 18, -6); c.quadraticCurveTo(x + 13, -20, x + 10, -34); c.closePath(); c.fillStyle = 'rgba(255,255,255,.72)'; c.fill(); for (const d of [-6, -1, 4]) bola(c, x + d, -46.5, 2.5, '#f08ab0'); }
  }
  for (const [x, y] of [[-3, -17], [3, -17], [0, -20]]) bola(c, x, y, 3.4, '#e0596f'); // o buquê, entre os dois
  c.fillStyle = '#e0313b'; c.beginPath(); c.moveTo(0, -58); c.bezierCurveTo(-11, -66, -5, -73, 0, -67); c.bezierCurveTo(5, -73, 11, -66, 0, -58); c.fill();
}
function manifesto(c) {
  caixa(c, -25, -68, 50, 68, 2, '#b3202a'); caixa(c, -25, -68, 6, 68, 2, '#7f141c'); estrela(c, 3, -52, 8.5, '#ffd24a', 0.4);
  escrever(c, 'MANIFESTO', 3, -36, `600 7.6px ${TITULO}`, '#f6ecd8'); escrever(c, 'COMUNISTA', 3, -28, `600 7.6px ${TITULO}`, '#f6ecd8');
  c.fillStyle = '#ffd24a'; c.fillRect(-10, -22, 26, 1.2); escrever(c, 'Marx e Engels', 3, -15, `600 5.4px ${TITULO}`, '#f6ecd8'); escrever(c, '1848', 3, -8, `600 5.4px ${TITULO}`, '#ffd24a');
}
function cracha(c) { // pendurado num prego: a origem é embaixo
  c.strokeStyle = '#1e5b9b'; c.lineWidth = 3; c.beginPath(); c.moveTo(-3, -58); c.lineTo(-11, -84); c.moveTo(3, -58); c.lineTo(11, -84); c.stroke(); c.beginPath(); c.moveTo(-11, -84); c.quadraticCurveTo(0, -90, 11, -84); c.stroke(); bola(c, 0, -87, 2.6, '#c9ccd0');
  caixa(c, -3, -61, 6, 6, 1, '#9aa3a8'); caixa(c, -22, -56, 44, 56, 4, '#fdfdfb'); caixa(c, -22, -56, 44, 15, 4, '#e5602a'); c.fillStyle = '#e5602a'; c.fillRect(-22, -46, 44, 5);
  escrever(c, 'ATACADÃO', 0, -47.5, `800 7px ${TEXTO}`, '#fff');
  caixa(c, -10, -37, 20, 18, 2, '#dfe7ea'); c.save(); c.beginPath(); c.rect(-10, -37, 20, 18); c.clip(); c.translate(0, -8); c.scale(0.27, 0.27); desenharAvatar(c, { madeira: 'pinho', gorro: 'nenhum', acessorio: 'gravata' }, 0, 0, { escala: 1.6 }); c.restore();
  escrever(c, 'FUNCIONÁRIO', 0, -13.5, `800 5px ${TEXTO}`, '#26302d'); c.fillStyle = '#26302d'; for (let i = 0; i < 15; i++) c.fillRect(-13 + i * 1.8, -9, i % 3 ? 0.7 : 1.2, 5);
}
// Um papel igual aos do chão da cabana. A pista é dupla e nunca é dita: há olhos
// amarelos espiando no meio do rabisco, e agulhas de pinheiro grudadas no papel.
function rabisco(c) {
  c.save(); c.translate(0, -26); c.rotate(-0.07);
  poligono(c, [[-21, -25], [20, -26], [21, 14], [17, 19], [20, 25], [-20, 26]], '#e9e2d0'); poligono(c, [[-21, -25], [-9, -25.3], [-21, -14]], '#cfc5ac');
  c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#2f7a4b'; c.lineWidth = 1.7;
  c.beginPath(); [[-16, 9], [-12, -9], [-8, 7], [-4, -14], [2, 9], [6, -7], [9, 7], [13, -12], [17, 9]].forEach(([x, y]) => c.lineTo(x, y)); c.stroke();
  c.lineWidth = 0.9; c.beginPath(); [[-15, 7], [-11, -5], [-9, 9], [-3, -10], [1, 6], [6, -3], [10, 9], [13, -7], [16, 6]].forEach(([x, y]) => c.lineTo(x, y)); c.stroke();
  for (const [x, raio] of [[-6.4, 2.7], [0.2, 2.2]]) { bola(c, x, 1, raio, '#ffd21f'); c.strokeStyle = '#26302c'; c.lineWidth = 0.8; c.beginPath(); c.arc(x, 1, raio, 0, Math.PI * 2); c.stroke(); bola(c, x + 0.8, 1.2, 0.9, '#26302c'); }
  c.fillStyle = '#26302c'; for (let i = 0; i < 9; i++) c.fillRect(-15.5 + i * 3.6, 18, 2.5, 0.8);
  c.strokeStyle = '#1f4d36'; c.lineWidth = 1; for (const [x, y, g] of [[11, 15, 0.5], [14, 13.5, -0.4], [-15, -9, 1.1]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(g) * 7, y + Math.sin(g) * 7); c.stroke(); }
  bola(c, 0, -23, 2, '#c8323a'); c.restore();
}
// As falas são sempre INDIRETAS: descrevem o objeto e nunca explicam a piada nem
// citam de quem ela é. Quem é do grupo entende sozinho.
export const REFERENCIAS = [
  { titulo: 'Papel rabiscado', x: 228, y: 88, desenhar: rabisco, fala: ['Um papel dobrado, riscado com muita pressa.', 'C23'], falaAchado: ['Então já descobriram de quem é a letra? Eu não pergunto nada.', 'C19'] },
  { titulo: 'Como pocar até desidratar', x: 62, y: 98, desenhar: livroPocar, fala: ['Um manual completo, de capa azul. O copo da capa está vazio.', 'C24'] },
  { titulo: 'Dois coelhos', x: 152, y: 98, desenhar: coelhosCasados, fala: ['Dois coelhinhos em cima de um bolo, ela de branco e ele de gravata.', 'C25'] },
  { titulo: 'Manifesto Comunista', x: 408, y: 98, desenhar: manifesto, fala: ['Um livro vermelho que nunca sai da prateleira.', 'C26'] },
  { titulo: 'Crachá do Atacadão', x: 498, y: 98, desenhar: cracha, fala: ['Um crachá pendurado num prego, à espera do dono.', 'C27'] },
  ...DA_COMODA,
];

// ---------- a janela ----------
const L = 560, A = 270;
const ehEmote = (id) => Object.hasOwn(EMOTES, id);
const poseDe = (id, ms) => { const d = (EMOTES[id] ?? UTENSILIOS[id]).dura, k = ms % (d + 700); return ehEmote(id) ? (k < d ? { emote: { nome: id, ms: k } } : {}) : { item: id, uso: k < d ? k : -1 }; };
const moedas = (n) => (n === 1 ? '1 moeda' : `${n} moedas`);

function cenaDaLoja(c, t, falando) {
  // parede, prateleiras e pisca-pisca
  c.fillStyle = '#4a2d1b'; c.fillRect(0, 0, L, A); c.fillStyle = 'rgba(255,220,160,.06)'; for (let x = 0; x < L; x += 40) c.fillRect(x, 0, 19, A);
  const luz = c.createRadialGradient(L / 2, 40, 20, L / 2, 90, 330); luz.addColorStop(0, 'rgba(255,205,120,.42)'); luz.addColorStop(1, 'rgba(255,205,120,0)'); c.fillStyle = luz; c.fillRect(0, 0, L, A);
  for (const [x, w] of [[14, 186], [360, 186]]) for (const y of [98, 186]) { caixa(c, x, y, w, 8, 2, '#b37748'); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + 3, y + 8, w - 6, 5); }
  for (const r of REFERENCIAS) { c.save(); c.translate(r.x, r.y); r.desenhar(c); c.restore(); }
  // embaixo, entre as relíquias, um saquinho de confete à venda
  c.save(); c.translate(164, 176); c.scale(1.25, 1.25); UTENSILIOS.confete.desenhar(c, -1, () => {}); c.restore();
  c.strokeStyle = '#123829'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 28; i++) c.lineTo(i * 20, 9 + Math.sin(i * 0.9) * 4); c.stroke();
  for (let i = 0; i < 28; i++) { c.globalAlpha = t && Math.floor(t / 480 + i) % 3 === 0 ? 0.4 : 1; bola(c, i * 20 + 10, 12 + Math.sin(i * 0.9 + 0.4) * 4, 3.8, ['#ff5a5a', '#ffd24a', '#5ad0ff', '#7dff8a'][i % 4]); } c.globalAlpha = 1;
  donaComoda(c, L / 2, 232, { escala: 1.75, t, fala: falando });
  caixa(c, 0, 216, L, 12, 0, '#c98a56'); caixa(c, 0, 227, L, 50, 0, '#9a6238'); for (let x = 10; x < L; x += 78) caixa(c, x, 235, 66, 40, 4, '#b37748');
}

// Cada loja diz o que vende, como é por dentro e o que o vendedor fala.
const daComoda = (id) => EMOTES[id] ?? JUNTOS[id] ?? UTENSILIOS[id];
const turmasDe = (n) => Object.keys(JUNTOS).filter((id) => JUNTOS[id].pessoas === n);
const TURMA = [MANEQUIM, { ...AVATAR_PADRAO, madeira: 'azul', gorro: 'verde' }, { ...AVATAR_PADRAO, gorro: 'rena' }]; // quem aparece nos cartões de dupla e trio
const COMODA = {
  titulo: 'Loja da Dona Cômoda', referencias: REFERENCIAS, cena: cenaDaLoja,
  vende: (id) => !!daComoda(id), nome: (id) => daComoda(id).nome,
  miniatura(c, id, _, t, ms) {
    if (ehJunto(id)) { c.translate(32, 66); desenharTurma(desenharAvatar, c, id, TURMA, ms % (JUNTOS[id].dura + 700), t); return; }
    const z = 0.46 * (daComoda(id).previa ?? 1); c.translate(ehEmote(id) ? 32 : 25, 66); c.scale(z, z); desenharAvatar(c, MANEQUIM, 0, 0, { escala: 1, t, ...poseDe(id, ms) });
  },
  grupos: [['Gestos', ['amor', 'chorar', 'cambalhota', 'cochilar', ...Object.keys(GESTOS)]], ['Em dupla', turmasDe(2)], ['Em trio', turmasDe(3)], ['Poses', 'pose-'], ['Para segurar', ['confete', 'corneta', 'mao']]],
  sons: { abre: 'sineta', escolhe: 'gaveta' },
  // [descrição embaixo da cena, código da gravação]. O que ela diz em voz alta
  // aparece na legenda (LEGENDAS, em vozes.js); a descrição só completa.
  falas: {
    sobre: { // comentário próprio de cada gesto, pose e coisa de segurar (indireto, como tudo por aqui)
      ...Object.fromEntries(Object.entries({
        cochilar: 'C32', amor: 'C33', chorar: 'C34', cambalhota: 'C35', confete: 'C36', corneta: 'C37', mao: 'C38',
        'pose-t': 'C39', 'pose-ninja': 'C40', 'pose-apontar': 'C41', 'pose-dramatica': 'C42', 'pose-envergar': 'C43',
        'pose-pouso': 'C45', 'pose-teia': 'C46', 'pose-energia': 'C47', 'pose-poder': 'C48',
      }).map(([id, codigo]) => [id, [(n, m) => `${n}: ${m}.`, codigo]])),
      // os que chegaram na última hora usam as falas dela que servem para tudo
      ...Object.fromEntries(Object.entries({ dedo: 'C18', nivel: 'C49', travar: 'C13', fimdejogo: 'C16', quadril: 'C19' }).map(([id, codigo]) => [id, [(n, m) => `${n}: ${m}.`, codigo]])),
      ...Object.fromEntries(Object.entries({ toca: 'C05', abraco: 'C50', duelo: 'C11', fusao: 'C17', maos: 'C14', esquadrao: 'C18', piramide: 'C16', ensaio: 'C15' })
        .map(([id, codigo]) => [id, [(n, m) => `${n}: ${m}. É para ${JUNTOS[id].pessoas} pessoas, e só quem chama precisa ter.`, codigo]])),
      'pose-voar': [(n, m) => `${n}: ${m}. A capa é com o Seu Cabideiro.`, 'C44'],
    },
    ola: [[null, 'C01'], [null, 'C02']], volta: [[null, 'C03'], [null, 'C04']], // null: a legenda já diz tudo
    oferece: ['C05', 'C20', 'C15', 'C17', 'C49', 'C50'].map((c) => [(n, m) => `${n} custa ${m}.`, c]), // reações que servem para qualquer item
    falta: [[(n, m, f) => `${n} custa ${m}, e ${f}.`, 'C06'], [(n, m, f) => `${n} custa ${m}, e ${f}.`, 'C22'], [(n, m, f) => `${n} custa ${m}, e ${f}.`, 'C51']],
    tem: [(n) => `${n} já é seu. Está em Emotes e itens.`, 'C07'],
    comprou: [[(n) => `${n} é seu! Está em Emotes e itens.`, 'C08'], [(n) => `${n} é seu! Está em Emotes e itens.`, 'C09'], [(n) => `${n} é seu! Está em Emotes e itens.`, 'C21'], [(n) => `${n} é seu! Está em Emotes e itens.`, 'C52']],
    tchau: [null, 'C10'], espera: [null, 'C20'], // sem balão: só tocam se houver gravação
  },
};
// Quem vende coisas de usar diz também: peca(id) -> { parte, valor }, onde a peça
// vai ('avatar' ou 'casa') e o nome dos botões. Com "conjunto", dá para juntar
// uma peça de cada parte e comprar todas de uma vez.
// voz: a altura das sílabas de cada um; letra: o começo do código das gravações.
Object.assign(COMODA, { quem: 'Dona Cômoda', voz: 330, letra: 'C' }); Object.assign(CABIDEIRO, { quem: 'Seu Cabideiro', voz: 205, letra: 'S' }); Object.assign(POLTRONA, { quem: 'Tia Poltrona', voz: 265, letra: 'T' });
Object.assign(CABIDEIRO, { onde: 'avatar', peca, verbos: { por: 'Vestir', tirar: 'Tirar', usando: 'Vestindo' } });
const LOJAS = { comoda: COMODA, cabideiro: CABIDEIRO, poltrona: POLTRONA };

const DICA = 'Toque em um item à venda ou em algo das prateleiras.', DICA_CASA = 'Toque em uma peça para pôr em casa ou tirar.';

// A relíquia clicada vem para a frente, grande, sem encostar na legenda.
function aproximar(c, t, vista, desde) {
  const k = Math.min(1, (t ? t - desde : 1e4) / 260), s = 1 + 1.4 * (1 - (1 - k) ** 3), q = (s - 1) / 1.4;
  c.fillStyle = `rgba(20,10,4,${0.62 * q})`; c.fillRect(0, 0, L, A);
  c.save(); c.translate(vista.x + (L / 2 - vista.x) * q, vista.y + (212 - vista.y) * q); c.scale(s, s); vista.desenhar(c); c.restore();
}

// ganchos: avatar(), casa(), carteira(), comprar(id) -> { ok, erro }, acharamMamulengo(),
//          usar(onde, { parte: valor, ou null para tirar }) -> deu certo?
export function criarLoja(ganchos) {
  const janela = $('loja'), lista = $('loja-itens'), botao = $('loja-comprar'), conjunto = $('conjunto');
  let loja = COMODA, vista = null, desde = 0, falaAte = 0, cartoes = [], ocupado = false;
  // o que está escolhido: { parte do corpo: id }. Fora do conjunto, só cabe um.
  let provando = {}, jaJuntou = false, mexeu = 0, esperou = false, saldoNaTela = 0, abertura = 0;
  let dica = DICA, ficha = ''; // a descrição da peça escolhida, para voltar a ela depois de ver uma relíquia
  const escolhidos = () => Object.values(provando);
  const novos = () => escolhidos().filter((id) => !ganchos.carteira().itens.has(id));
  const custo = () => novos().reduce((s, id) => s + ganchos.carteira().precos[id], 0);

  // Uma fala é [texto ou função, código da gravação, som de reserva]; de uma lista
  // de falas sai a que está há mais tempo sem tocar. Texto null não mexe no balão.
  function dizer(falas, ...dados) {
    const fala = Array.isArray(falas?.[0]) ? escolherFala(falas) : [].concat(falas ?? null);
    const [frase, codigo, som] = fala, texto = typeof frase === 'function' ? frase(...dados) : frase;
    if (texto) { $('loja-fala').textContent = texto; falaAte = performance.now() + 500 + texto.length * 38; }
    return { codigo, som, texto, altura: loja.voz, aoComecar: (ms) => { if (!som) falaAte = performance.now() + ms; } };
  }
  const falarJa = (falas, ...dados) => { mexeu = performance.now(); esperou = false; falar(dizer(falas, ...dados)); ficha = $('loja-fala').textContent; };
  // Guarda a relíquia na prateleira, e a descrição dela sai junto.
  function guardar() { if (!vista) return; vista = null; $('loja-fala').textContent = (escolhidos().length && ficha) || dica; }

  // A legenda fica sobre a cena. Com a loja já fechada (a despedida), vai para a vila, com o nome de quem fala.
  const legenda = document.createElement('p'); legenda.id = 'legenda'; legenda.hidden = true; legenda.setAttribute('aria-hidden', 'true');
  aoLegendar((frase) => {
    legenda.hidden = !frase; if (!frase) return;
    const onde = janela.open ? $('loja-cena') : document.body; if (legenda.parentNode !== onde) onde.append(legenda);
    legenda.replaceChildren(); const s = document.createElement('span'); s.textContent = janela.open ? frase : `${loja.quem}: ${frase}`; legenda.append(s);
  });
  const vestindo = (id) => { const p = loja.peca?.(id); return !!p && ganchos[loja.onde]()[p.parte] === p.valor; };

  function pintarEstado() {
    const k = ganchos.carteira(), sel = escolhidos(), faltam = novos(), total = custo();
    for (const x of cartoes) { const meu = k.itens.has(x.id); x.b.setAttribute('aria-pressed', sel.includes(x.id)); x.preco.textContent = vestindo(x.id) ? loja.verbos.usando : meu ? 'É seu' : k.precos[x.id]; x.preco.classList.toggle('preco', !meu); }
    if (loja.conjunto) pintarConjunto(k, total);
    botao.hidden = !sel.length || (!faltam.length && !loja.peca);
    if (botao.hidden) return;
    const falta = total - k.saldo;
    botao.disabled = ocupado || (faltam.length > 0 && falta > 0);
    botao.textContent = !faltam.length ? (sel.every(vestindo) ? loja.verbos.tirar : loja.verbos.por)
      : falta > 0 ? (falta === 1 ? 'Falta 1 moeda' : `Faltam ${falta} moedas`)
      : faltam.length > 1 ? `Comprar ${faltam.length} peças por ${total}` : `Comprar por ${total}`;
  }
  // ---------- o conjunto: quatro lugares fixos e o total ----------
  function pintarConjunto(k, total) {
    const sel = escolhidos(), soma = $('conjunto-total');
    soma.textContent = !sel.length ? 'Toque nas peças para montar' : novos().length ? total : 'Já é tudo seu';
    soma.classList.toggle('preco', novos().length > 0); soma.classList.toggle('demais', total > k.saldo);
    $('conjunto-pecas').replaceChildren(...Object.entries(loja.conjunto).map(([parte, lugar]) => {
      const li = document.createElement('li'), id = provando[parte];
      if (!id) { li.textContent = lugar; li.className = 'vago'; return li; }
      const b = document.createElement('button'), cv = document.createElement('canvas'), nome = document.createElement('span'), preco = document.createElement('b');
      b.type = 'button'; b.title = `Tirar do conjunto: ${loja.nome(id)}`; b.setAttribute('aria-label', b.title);
      nome.textContent = loja.nome(id); const meu = k.itens.has(id); preco.textContent = meu ? 'É seu' : k.precos[id]; preco.classList.toggle('preco', !meu);
      b.append(cv, nome, preco); b.onclick = () => { largar(parte); (conjunto.querySelector('button') ?? $('loja-fechar')).focus({ preventScroll: true }); }; li.append(b);
      loja.miniatura(prepararCanvas(cv, 64, 72), id, null, 0, 0);
      return li;
    }));
  }
  const comentadas = new Set(); // itens de que o vendedor já falou nesta visita
  function largar(parte) { delete provando[parte]; vista = null; tocar(loja.sons.tira); pintarEstado(); falarJa(loja.falas.menos); }

  function escolher(id) {
    const k = ganchos.carteira(), preco = k.precos[id], nome = loja.nome(id), { falas } = loja, parte = loja.conjunto ? loja.peca(id).parte : 'unico';
    if (loja.conjunto && provando[parte] === id) { largar(parte); return; } // tocar de novo tira
    provando[parte] = id; vista = null; pintarEstado();
    const meu = k.itens.has(id), muitos = novos().length > 1, falta = custo() > k.saldo;
    tocar(!meu && falta ? 'semmoeda' : loja.sons.escolhe);
    if (meu) falarJa(falas.tem, nome);
    else if (falta && muitos && k.saldo >= preco) falarJa(falas.apertou);
    else if (k.saldo < preco) falarJa(falas.falta, nome, moedas(preco), preco - k.saldo === 1 ? 'falta 1' : `faltam ${preco - k.saldo}`);
    else if (falas.sobre?.[id] && !comentadas.has(id)) { comentadas.add(id); falarJa(falas.sobre[id], nome, moedas(preco)); } // o comentário próprio vem uma vez por visita
    else if (muitos && !jaJuntou) { jaJuntou = true; falarJa(falas.juntou, nome, moedas(preco)); }
    else falarJa(falas.oferece, nome, moedas(preco));
  }

  async function comprar(qual) {
    const lista = novos(), total = custo(); let feitos = 0, erro = null;
    // um de cada vez: o banco confere o saldo em cada compra
    for (const id of lista) { const r = await ganchos.comprar(id); if (!r.ok) { erro = r.erro; break; } feitos++; }
    if (!erro) tocar(feitos > 1 ? 'conjunto' : 'compra', { dura: Math.min(10, Math.max(3, Math.round(total / 3))) }); else tocar('negado');
    if (qual !== loja || !janela.open) return;
    if (!erro) falarJa(feitos > 1 ? qual.falas.levou : qual.falas.comprou, qual.nome(lista[0]));
    else if (feitos) falarJa(`Só ${feitos === 1 ? 'uma peça foi comprada' : `${feitos} peças foram compradas`}. O resto não foi cobrado; tente de novo.`);
    else falarJa(erro === 'saldo' ? 'Ih, faltaram moedas. Confira seu saldo.' : 'A conexão falhou. Nada foi cobrado; tente de novo.');
  }
  async function vestir(qual) { // já é tudo dele: vestir ou tirar
    const sel = escolhidos(), tirar = sel.every(vestindo), ok = await ganchos.usar(loja.onde, Object.fromEntries(sel.map((id) => { const p = qual.peca(id); return [p.parte, tirar ? null : p.valor]; })));
    tocar(!ok ? 'negado' : tirar ? qual.sons.tira : qual.sons.veste);
    if (qual === loja && janela.open) falarJa(!ok ? 'A conexão falhou. Tente de novo.' : tirar ? qual.falas.tirou : qual.falas.vestiu);
  }
  botao.onclick = async () => {
    if (ocupado) return;
    ocupado = true; botao.disabled = true;
    try { await (novos().length ? comprar : vestir)(loja); } finally { ocupado = false; if (ganchos.carteira()) pintarEstado(); }
  };
  $('loja-fechar').onclick = () => janela.close();
  janela.addEventListener('close', () => { if (ganchos.carteira()) falar(dizer(loja.falas.tchau)); else calarVoz(); });
  // Botões invisíveis por cima do desenho: mouse, toque e teclado sem conta de posição.
  const botoesDasReliquias = () => loja.referencias.map((r) => {
    const b = document.createElement('button'); b.type = 'button'; b.title = r.titulo; b.setAttribute('aria-label', `Ver de perto: ${r.titulo}`);
    Object.assign(b.style, { left: `${((r.x - 38) / L) * 100}%`, top: `${((r.y - 88) / A) * 100}%`, width: `${(76 / L) * 100}%`, height: `${(94 / A) * 100}%` });
    b.onclick = (ev) => { ev.stopPropagation(); if (vista === r) { guardar(); return; } vista = r; desde = performance.now(); const f = ficha; falarJa(r.falaAchado && ganchos.acharamMamulengo() ? r.falaAchado : r.fala); ficha = f; };
    return b;
  });
  $('loja-cena').onclick = guardar;

  return {
    aberta: () => janela.open, fechar: () => janela.close(),
    // Falso quando o banco ainda não tem os itens desta loja.
    pronta: (qual) => { const k = ganchos.carteira(); return !!k && Object.keys(k.precos).some(LOJAS[qual].vende); },
    // soMeus: mostra só o que já comprei (é o botão "Decorar" de dentro de casa)
    abrir(qual, soMeus = false) {
      loja = LOJAS[qual]; prepararVozes(loja.letra);
      const k = ganchos.carteira(); provando = {}; vista = null; ficha = ''; dica = soMeus ? DICA_CASA : DICA; $('loja-fala').textContent = dica; jaJuntou = false; comentadas.clear(); saldoNaTela = k.saldo;
      $('loja-saldo').textContent = moedas(k.saldo); conjunto.hidden = !loja.conjunto;
      $('loja-titulo').textContent = soMeus ? 'Decorar minha casa' : loja.titulo; $('loja-referencias').replaceChildren(...botoesDasReliquias());
      cartoes = Object.keys(k.precos).filter((id) => loja.vende(id) && (!soMeus || k.itens.has(id))).sort((a, b) => k.precos[a] - k.precos[b]).map((id) => {
        const b = document.createElement('button'), cv = document.createElement('canvas'), nome = document.createElement('span'), preco = document.createElement('b');
        b.type = 'button'; nome.textContent = loja.nome(id); b.append(cv, nome, preco); b.onclick = () => escolher(id);
        return { id, b, preco, cv };
      });
      const grupos = (loja.grupos ?? [[null, '']]).flatMap(([titulo, comeco]) => {
        const deste = cartoes.filter((x) => [].concat(comeco).some((p) => (p && !p.endsWith('-') ? x.id === p : x.id.startsWith(p)))).map((x) => x.b);
        if (!titulo || !deste.length) return deste;
        const h = document.createElement('h3'); h.textContent = titulo; return [h, ...deste];
      });
      lista.replaceChildren(...grupos);
      pintarEstado(); janela.showModal(); lista.scrollTop = 0; tocar('porta', { vol: 0.4 }); tocar(loja.sons.abre, { vol: 0.8, em: 250 });
      mexeu = performance.now(); esperou = false;
      // o balão aparece na hora; a voz espera a porta fechar
      falar({ ...dizer(soMeus ? loja.falas.minhaCasa : cartoes.some((x) => k.itens.has(x.id)) ? loja.falas.volta : loja.falas.ola), atraso: 550 });
      const c = prepararCanvas($('loja-tela'), L, A), telas = cartoes.map((x) => ({ id: x.id, c: prepararCanvas(x.cv, 64, 72) })), inicio = performance.now();
      const esta = ++abertura; let vez = 0;
      const quadro = (agora) => {
        if (!janela.open || esta !== abertura) return; // fechou, ou já abriu outra loja
        vez++;
        const t = calma ? 0 : agora, avatar = ganchos.avatar(), saldo = ganchos.carteira()?.saldo ?? 0;
        loja.cena(c, t, agora < falaAte, { avatar, casa: ganchos.casa(), provando: escolhidos(), quieta: agora - Math.max(falaAte, mexeu, inicio) });
        if (vista) aproximar(c, t, vista, desde);
        // o saldo desce contando, junto com o barulho das moedas
        if (saldoNaTela !== saldo && (calma || vez % 3 === 0)) { const d = saldo - saldoNaTela; saldoNaTela = calma ? saldo : saldoNaTela + Math.sign(d) * Math.ceil(Math.abs(d) / 9); $('loja-saldo').textContent = moedas(saldoNaTela); }
        // faz tempo que ninguém mexe: o vendedor resmunga (ou ronca) uma vez
        if (!esperou && agora - Math.max(falaAte, mexeu) > 11000) { esperou = true; falar(dizer(loja.falas.espera)); }
        // com muitas miniaturas, cada quadro refaz só um terço: leve em celular
        for (const [i, x] of telas.entries()) { if (telas.length > 7 && vez > 3 && (i + vez) % 3) continue; x.c.clearRect(0, 0, 64, 72); x.c.save(); loja.miniatura(x.c, x.id, avatar, agora, Math.max(0, agora - inicio)); x.c.restore(); }
        requestAnimationFrame(quadro);
      };
      requestAnimationFrame(quadro);
    },
  };
}
