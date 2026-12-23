// AVATAR — o armarinho de cada pessoa.
//
// Um avatar é só um objeto pequeno: { madeira, porta, rosto, gorro, ... }. É isso que
// viaja pela rede e fica no banco; o desenho é refeito em cada navegador.
//
// Sistema de coordenadas do desenho: (0, 0) é o chão entre os pés, e o corpo
// cresce para cima (y negativo). Assim "desenhar em x, y" = "pisar em x, y".

import { desenharPresente } from './presente.js';
import { desenharTrofeu } from './trofeu.js';
import { EMOTES, soltarEmote } from './emotes.js';
import { poseDoItem, desenharItem } from './utensilios.js';

export const OPCOES = {
  madeira: {
    carvalho: { nome: 'Carvalho', claro: '#b37748', medio: '#9a6238', escuro: '#6e4426' },
    nogueira: { nome: 'Nogueira', claro: '#7d5136', medio: '#643e28', escuro: '#432818' },
    pinho:    { nome: 'Pinho',    claro: '#e3bd84', medio: '#cfa468', escuro: '#9c7540' },
    cerejeira:{ nome: 'Cerejeira',claro: '#b85c44', medio: '#9c4633', escuro: '#6b2c20' },
    branco:   { nome: 'Pintado de branco', claro: '#fbf5e8', medio: '#e7dcc6', escuro: '#b8a98c' },
    verde:    { nome: 'Pintado de verde',  claro: '#5c9c78', medio: '#417f5d', escuro: '#285640' },
    azul:     { nome: 'Pintado de azul',   claro: '#6c9dbd', medio: '#4d7fa1', escuro: '#31566f' },
    rosa:     { nome: 'Pintado de rosa',   claro: '#eba9a6', medio: '#d98b89', escuro: '#a65f60' },
    amarelo:  { nome: 'Pintado de amarelo', claro: '#f0cf6a', medio: '#dcb44a', escuro: '#a37f26' },
    roxo:     { nome: 'Pintado de roxo',   claro: '#a98bc4', medio: '#8c6cab', escuro: '#5f4579' },
    turquesa: { nome: 'Pintado de turquesa', claro: '#6fbfb8', medio: '#4fa39c', escuro: '#2f726d' },
    preto:    { nome: 'Pintado de preto',  claro: '#5b6165', medio: '#43494d', escuro: '#262a2d' },
  },
  porta: {
    classica: { nome: 'Portas clássicas' },
    lisa:     { nome: 'Portas lisas' },
    ripada:   { nome: 'Portas ripadas' },
    vidro:    { nome: 'Portas de vidro' },
    coracao:  { nome: 'Portas com coração' },
    estrelas: { nome: 'Portas com estrelas' },
  },
  rosto: {
    normal:   { nome: 'Rosto simpático' },
    cilios:   { nome: 'Cílios' },
    sardas:   { nome: 'Sardas' },
    sapeca:   { nome: 'Sorriso sapeca' },
    bravo:    { nome: 'Sobrancelha brava' },
    sono:     { nome: 'Com sono' },
  },
  gorro: {
    vermelho: { nome: 'Gorro vermelho' },
    verde:    { nome: 'Gorro verde' },
    azul:     { nome: 'Gorro azul' },
    rena:     { nome: 'Chifres de rena' },
    cartola:  { nome: 'Cartola' },
    estrela:  { nome: 'Estrela' },
    coroa:    { nome: 'Coroa' },
    coelho:   { nome: 'Orelhas de coelho' },
    palha:    { nome: 'Chapéu de palha' },
    bone:     { nome: 'Boné' },
    flores:   { nome: 'Coroa de flores' },
    laco:     { nome: 'Laço' },
    // loja: true = vendido pelo Seu Cabideiro. O preço está no 04_loja.sql, com o id "gorro-mago".
    aureola:    { nome: 'Auréola', loja: true },
    unicornio:  { nome: 'Unicórnio', loja: true },
    pirata:     { nome: 'Chapéu de pirata', loja: true },
    mago:       { nome: 'Chapéu de mago', loja: true },
    pinheirinho:{ nome: 'Pinheirinho', loja: true },
    astronauta: { nome: 'Capacete espacial', loja: true },
    nenhum:   { nome: 'Sem gorro' },
  },
  acessorio: {
    cachecol: { nome: 'Cachecol na porta' },
    gravata:  { nome: 'Gravata-borboleta' },
    oculos:   { nome: 'Óculos' },
    guirlanda:{ nome: 'Guirlanda' },
    luzinhas: { nome: 'Pisca-pisca' },
    escuros:  { nome: 'Óculos escuros' },
    bigode:   { nome: 'Bigode' },
    barba:    { nome: 'Barba de Papai Noel' },
    medalha:  { nome: 'Medalha' },
    adesivos: { nome: 'Adesivos' },
    perolas:  { nome: 'Colar de pérolas', loja: true },
    monoculo: { nome: 'Monóculo', loja: true },
    faixa:    { nome: 'Faixa de gala', loja: true },
    paleto:   { nome: 'Paletó', loja: true },
    capa:     { nome: 'Capa', loja: true },
    asas:     { nome: 'Asas', loja: true },
    nenhum:   { nome: 'Nada' },
  },
  cor: { // das luvas e das botas
    classica: { nome: 'Luvas verdes, botas vermelhas', luva: '#2f7a4b', bota: '#c8323a' },
    trocada:  { nome: 'Luvas vermelhas, botas verdes', luva: '#c8323a', bota: '#2f7a4b' },
    azul:     { nome: 'Luvas e botas azuis',    luva: '#3a6fa8', bota: '#28507c' },
    dourada:  { nome: 'Luvas e botas douradas', luva: '#e8b23a', bota: '#c08a24' },
    rosa:     { nome: 'Luvas e botas rosa',     luva: '#e0829a', bota: '#c05f7c' },
    roxa:     { nome: 'Luvas e botas roxas',    luva: '#8c6cab', bota: '#5f4579' },
    preta:    { nome: 'Luvas e botas pretas',   luva: '#33393d', bota: '#33393d' },
  },
};

export const AVATAR_PADRAO = { madeira: 'carvalho', porta: 'classica', rosto: 'normal', gorro: 'vermelho', acessorio: 'cachecol', cor: 'classica' };

// "gorro-mago" -> { parte, valor, nome }. Null se não for uma peça à venda.
export function peca(id) {
  const [parte, valor] = String(id).split('-'), op = OPCOES[parte]?.[valor];
  return op?.loja ? { parte, valor, nome: op.nome } : null;
}

// Dados de fora (rede, banco) nunca são confiáveis: só passam valores que
// existem em OPCOES; o resto vira o padrão.
export function normalizarAvatar(a) {
  const limpo = {};
  for (const parte of Object.keys(OPCOES)) {
    limpo[parte] = Object.hasOwn(OPCOES[parte], a?.[parte]) ? a[parte] : AVATAR_PADRAO[parte];
  }
  return limpo;
}

export function avatarAleatorio() {
  const sorteio = (o) => { const k = Object.keys(o).filter((v) => !o[v].loja); // só o que é de graça
    return k[Math.floor(Math.random() * k.length)]; };
  return Object.fromEntries(Object.entries(OPCOES).map(([parte, opcoes]) => [parte, sorteio(opcoes)]));
}

// ---------- utilitários de desenho ----------
function caixa(c, x, y, w, h, r, cor) {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = cor; c.fill();
}
function bola(c, x, y, r, cor, ry = r) {
  c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2); c.fillStyle = cor; c.fill();
}
function linha(c, pontos, cor, largura) {
  c.beginPath(); pontos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = cor; c.lineWidth = largura; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
}

// ---------- partes ----------
function desenharTronco(c, av) {
  const m = OPCOES.madeira[av.madeira];
  // corpo e tampo, de frente e simétricos: sem lateral, nada "entorta" ao virar
  caixa(c, -25, -78, 50, 66, 5, m.medio);
  caixa(c, -28, -82, 56, 7, 2, m.escuro);

  // rosto
  caixa(c, -21, -73, 42, 24, 4, m.claro);
  const rosto = av.rosto ?? 'normal', traco = av.madeira === 'preto' ? '#16181a' : '#4a2c18';
  const [fora, dentro] = { bravo: [-71, -67], sapeca: [-69.5, -70], sono: [-68, -69] }[rosto] ?? [-69.5, -70];
  linha(c, [[-13, fora], [-6, dentro]], traco, rosto === 'bravo' ? 2.2 : 1.6);
  linha(c, [[6, rosto === 'sapeca' ? -71 : dentro], [13, rosto === 'sapeca' ? -73 : fora]], traco, rosto === 'bravo' ? 2.2 : 1.6);
  for (const x of [-9, 10]) {
    bola(c, x, -62, 4.4, '#fff', 5);
    bola(c, x + 1.2, -61.2, 2.3, '#2a1d14');
    bola(c, x + 2, -62.2, 0.9, '#fff');
  }
  if (rosto === 'cilios') for (const s of [-1, 1]) for (const [a, b] of [[4, -64.5], [5.4, -62]]) linha(c, [[(s < 0 ? -9 : 10) + s * a, b], [(s < 0 ? -9 : 10) + s * (a + 2.4), b - 2.6]], traco, 1.5);
  if (rosto === 'sono') for (const x of [-9, 10]) { c.beginPath(); c.ellipse(x, -62, 5, 5.6, 0, Math.PI, Math.PI * 2); c.fillStyle = m.medio; c.fill(); linha(c, [[x - 4.6, -62], [x + 4.6, -62]], traco, 1.4); }
  c.globalAlpha = 0.6; bola(c, -16, -55.5, 3, '#ec8f7a', 1.8); bola(c, 17, -55.5, 3, '#ec8f7a', 1.8); c.globalAlpha = 1;
  if (rosto === 'sardas') for (const [x, y] of [[-17, -58], [-14.5, -56.6], [-13, -58.4], [14, -58.4], [15.6, -56.6], [18, -58]]) bola(c, x, y, 0.9, 'rgba(110,55,25,.75)');
  if (rosto === 'sapeca') { c.beginPath(); c.moveTo(-4, -54); c.quadraticCurveTo(3, -50.5, 8, -57); c.strokeStyle = '#5a1e1e'; c.lineWidth = 2.1; c.stroke(); bola(c, 3.4, -51.4, 2.3, '#e66b6b', 2.6); }
  else if (rosto === 'bravo' || rosto === 'sono') { c.beginPath(); c.moveTo(-4, -54); c.quadraticCurveTo(0.5, rosto === 'bravo' ? -56 : -52, 5, -54); c.strokeStyle = '#5a1e1e'; c.lineWidth = 2; c.stroke(); }
  else { c.beginPath(); c.moveTo(-5, -56); c.quadraticCurveTo(0.5, -49, 6, -56); c.closePath(); c.fillStyle = '#5a1e1e'; c.fill(); }

  // portas e gaveta
  for (const x of [-21, 1]) {
    caixa(c, x, -46, 20, 25, 2, m.claro);
    c.strokeStyle = m.medio; c.lineWidth = 1.6;
    (PORTAS[av.porta] ?? PORTAS.classica)(c, x, m);
  }
  bola(c, -3.5, -33.5, 1.4, '#e8c46a'); bola(c, 3.5, -33.5, 1.4, '#e8c46a');
  caixa(c, -21, -19.5, 42, 5, 1.5, m.claro);
  caixa(c, -4, -18, 8, 2, 1, '#e8c46a');
}

// O miolo de cada porta. x é a borda esquerda dela; a porta tem 20 x 25.
const PORTAS = {
  classica(c, x) { c.strokeRect(x + 3.5, -43, 13, 8); c.strokeRect(x + 3.5, -32, 13, 8); },
  lisa(c, x) { c.lineWidth = 1; c.strokeRect(x + 1.2, -44.8, 17.6, 22.6); },
  ripada(c, x, m) { for (let y = -43; y < -23; y += 3.6) { c.fillStyle = m.medio; c.fillRect(x + 3, y, 14, 1.9); } },
  vidro(c, x, m) {
    caixa(c, x + 3, -43.5, 14, 20, 1, '#bfe0ea'); c.fillStyle = 'rgba(255,255,255,.65)';
    c.beginPath(); c.moveTo(x + 5, -26); c.lineTo(x + 12, -42); c.lineTo(x + 15, -42); c.lineTo(x + 8, -26); c.fill();
    c.fillStyle = m.medio; c.fillRect(x + 9.2, -43.5, 1.6, 20); c.fillRect(x + 3, -34.5, 14, 1.6);
  },
  coracao(c, x) { const o = x + 10; c.beginPath(); c.moveTo(o, -28); c.bezierCurveTo(o - 11, -35, o - 5, -43, o, -37); c.bezierCurveTo(o + 5, -43, o + 11, -35, o, -28); c.fillStyle = '#d9414b'; c.fill(); },
  estrelas(c, x) { for (const [dx, y, r] of [[6, -40, 3.6], [13.5, -34, 2.7], [6.5, -27.5, 3]]) { c.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(x + dx + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = '#f2cc5c'; c.fill(); } },
};

function poligonoLocal(c, pontos, cor) { c.beginPath(); pontos.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fillStyle = cor; c.fill(); }

const ACESSORIOS = {
  perolas(c) { for (const [n, raio, y0] of [[11, 17, -49], [13, 20, -49]]) for (let i = 0; i <= n; i++) { const a = Math.PI * (i / n), x = Math.cos(a) * raio, y = y0 + Math.sin(a) * (raio - 7); bola(c, x, y, 2.5, '#d8cfc4'); bola(c, x - 0.3, y - 0.4, 2, '#fdfaf4'); bola(c, x - 0.9, y - 1, 0.7, '#fff'); } },
  monoculo(c) { c.beginPath(); c.arc(10, -62, 7.4, 0, Math.PI * 2); c.fillStyle = 'rgba(220,240,250,.28)'; c.fill(); c.strokeStyle = '#d9a62e'; c.lineWidth = 2; c.stroke(); c.lineWidth = 1.2; c.beginPath(); c.moveTo(16.5, -58.5); c.quadraticCurveTo(24, -46, 18, -34); c.stroke(); bola(c, 18, -33, 1.6, '#d9a62e'); },
  faixa(c) {
    poligonoLocal(c, [[-25, -48], [-14, -48], [25, -21], [25, -13], [21, -13], [-25, -40]], '#e0596f'); c.strokeStyle = '#f2cc5c'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-15, -47.6); c.lineTo(25, -20.4); c.moveTo(-25, -40.6); c.lineTo(20, -13); c.stroke();
    c.fillStyle = '#ffe9a8'; for (const [x, y] of [[-14, -40.5], [-2, -32.5], [10, -24.5]]) { c.beginPath(); for (let i = 0; i < 10; i++) { const k = i % 2 ? 1.6 : 3.6, a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.fill(); }
  },
  paleto(c) {
    for (const s of [-1, 1]) { poligonoLocal(c, [[s * 25.5, -49], [s * 8, -49], [s * 1, -30], [s * 3, -12], [s * 25.5, -12]], '#2a3338'); poligonoLocal(c, [[s * 8, -49], [s * 17, -49], [s * 14, -40], [s * 1.5, -29]], '#3c474d'); }
    poligonoLocal(c, [[-8, -49], [8, -49], [0, -31]], '#fff'); for (const s of [-1, 1]) poligonoLocal(c, [[0, -45.5], [s * 7, -49.5], [s * 7, -41.5]], '#c8323a'); bola(c, 0, -45.5, 2, '#8f1f28');
    bola(c, 0, -25, 1.5, '#e8b23a'); bola(c, 0, -18.5, 1.5, '#e8b23a'); poligonoLocal(c, [[13, -36], [20, -36], [18.5, -40], [16.5, -37.5], [14.5, -40]], '#f6ecd8');
  },
  capa(c) { for (const s of [-1, 1]) poligonoLocal(c, [[0, -47], [s * 25, -52], [s * 26, -43], [s * 5, -42]], '#c8323a'); bola(c, 0, -45, 4.4, '#c08a24'); bola(c, 0, -45.4, 3.3, '#ffd75e'); },
  asas(c) { for (const s of [-1, 1]) linha(c, [[s * 24, -48], [s * 2, -39]], '#e6eef2', 2.6); c.beginPath(); c.moveTo(0, -34); c.bezierCurveTo(-8, -40, -4, -46, 0, -41.5); c.bezierCurveTo(4, -46, 8, -40, 0, -34); c.fillStyle = '#ffd75e'; c.fill(); },
  nenhum() {},
  cachecol(c) {
    c.beginPath(); c.moveTo(-1, -46); c.lineTo(2, -46); c.lineTo(5, -25); c.lineTo(-4, -25); c.fillStyle = '#c8323a'; c.fill();
    linha(c, [[-1.6, -39], [2.6, -39]], '#f6ecd8', 1.6); linha(c, [[-2.4, -32], [3.4, -32]], '#f6ecd8', 1.6);
    for (const x of [-3, 0.5, 4]) linha(c, [[x, -25], [x, -22.5]], '#c8323a', 1);
  },
  gravata(c) {
    c.beginPath(); c.moveTo(0, -47); c.lineTo(-9, -52); c.lineTo(-9, -42); c.lineTo(9, -52); c.lineTo(9, -42); c.closePath();
    c.fillStyle = '#c8323a'; c.fill(); bola(c, 0, -47, 2.4, '#e8b23a');
  },
  oculos(c) {
    c.strokeStyle = '#2a1d14'; c.lineWidth = 1.7;
    for (const x of [-9, 10]) { c.beginPath(); c.arc(x, -62, 6.6, 0, Math.PI * 2); c.stroke(); }
    linha(c, [[-2.4, -62.5], [3.4, -62.5]], '#2a1d14', 1.7);
  },
  guirlanda(c) {
    c.beginPath(); c.arc(0, -34, 7, 0, Math.PI * 2); c.strokeStyle = '#2f7a4b'; c.lineWidth = 4.5; c.stroke();
    for (const [x, y] of [[-6, -37], [5, -39], [6, -31], [-4, -28]]) bola(c, x, y, 1.4, '#ff5a5a');
    linha(c, [[0, -27], [-3, -22]], '#c8323a', 2); linha(c, [[0, -27], [3, -22]], '#c8323a', 2);
  },
  luzinhas(c) {
    c.beginPath(); c.moveTo(-25, -46); c.quadraticCurveTo(0, -36, 25, -47); c.moveTo(-25, -28); c.quadraticCurveTo(0, -17, 25, -29);
    c.strokeStyle = '#26392f'; c.lineWidth = 1.2; c.stroke();
    const cores = ['#ff5a5a', '#ffd24a', '#5ad0ff', '#7dff8a'];
    [[-19, -44], [-9, -41], [2, -41], [12, -43], [21, -45.5], [-18, -25], [-8, -23], [3, -22.5], [13, -25], [21, -27.5]]
      .forEach(([x, y], i) => bola(c, x, y + 1, 2.2, cores[i % 4]));
  },
  escuros(c) {
    for (const x of [-9, 10]) { caixa(c, x - 7.5, -67, 15, 10, 4, '#1b1f22'); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(x - 4, -59); c.lineTo(x, -65.5); c.lineTo(x + 2.4, -65.5); c.lineTo(x - 1.6, -59); c.fill(); }
    linha(c, [[-21, -65.5], [21, -65.5]], '#1b1f22', 2);
  },
  bigode(c) {
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0.5, -57.5); c.quadraticCurveTo(0.5 + s * 7, -60, 0.5 + s * 11, -55); c.quadraticCurveTo(0.5 + s * 14, -53, 0.5 + s * 15, -57); c.quadraticCurveTo(0.5 + s * 14, -49.5, 0.5 + s * 7, -52); c.quadraticCurveTo(0.5 + s * 3, -52.5, 0.5, -55); c.closePath(); c.fillStyle = '#3b2414'; c.fill(); }
  },
  barba(c) {
    c.beginPath(); c.moveTo(-21, -57); c.quadraticCurveTo(-23, -40, -12, -34); c.quadraticCurveTo(-6, -27, 0.5, -26); c.quadraticCurveTo(7, -27, 13, -34); c.quadraticCurveTo(24, -40, 22, -57); c.quadraticCurveTo(14, -51, 0.5, -52); c.quadraticCurveTo(-13, -51, -21, -57); c.closePath(); c.fillStyle = '#fafdfb'; c.fill();
    c.strokeStyle = '#cfdad5'; c.lineWidth = 1.3; for (const [x, y] of [[-12, -46], [-3, -40], [6, -46], [12, -42]]) { c.beginPath(); c.arc(x, y, 4, 0.4, 2.2); c.stroke(); }
    for (const s of [-1, 1]) bola(c, 0.5 + s * 5, -54.5, 6, '#fff', 3); c.beginPath(); c.arc(0.5, -51.8, 2.6, 0, Math.PI); c.fillStyle = '#5a1e1e'; c.fill();
  },
  medalha(c) {
    linha(c, [[-12, -48], [0, -34], [12, -48]], '#c8323a', 3.4); bola(c, 0, -30, 7, '#c08a24'); bola(c, 0, -30.4, 6, '#f2cc5c');
    c.fillStyle = '#8a5c0a'; c.font = '800 8px "DM Sans", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('1', 0, -30);
  },
  adesivos(c) {
    bola(c, -14, -37, 4.4, '#fff'); bola(c, -14, -37, 3.6, '#ffd24a'); bola(c, -15.3, -38, 0.6, '#2a1d14'); bola(c, -12.7, -38, 0.6, '#2a1d14'); c.strokeStyle = '#2a1d14'; c.lineWidth = 0.8; c.beginPath(); c.arc(-14, -36.8, 1.7, 0.3, 2.8); c.stroke();
    c.save(); c.translate(12, -29); c.rotate(-0.2); caixa(c, -6, -3.5, 12, 7, 1.5, '#fff'); caixa(c, -5, -2.6, 10, 5.2, 1, '#3a6fa8'); c.restore();
    c.save(); c.translate(11, -41); c.beginPath(); c.moveTo(0, 4); c.bezierCurveTo(-7, -1, -3, -6, 0, -2); c.bezierCurveTo(3, -6, 7, -1, 0, 4); c.fillStyle = '#e0596f'; c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.stroke(); c.fill(); c.restore();
    c.save(); c.translate(-11, -25); c.rotate(0.25); caixa(c, -4.5, -3, 9, 6, 3, '#fff'); caixa(c, -3.7, -2.2, 7.4, 4.4, 2, '#7dcf8a'); c.restore();
  },
};

function gorroNatalino(c, cor, sombra) {
  c.beginPath(); c.moveTo(24, -83); c.quadraticCurveTo(20, -105, 0, -109); c.quadraticCurveTo(-17, -111, -25, -104);
  c.quadraticCurveTo(-31, -99, -33, -101); c.lineTo(-29, -94); c.quadraticCurveTo(-24, -97, -23, -83); c.closePath();
  c.fillStyle = cor; c.fill();
  c.beginPath(); c.moveTo(0, -109); c.quadraticCurveTo(9, -104, 12, -84); c.strokeStyle = sombra; c.lineWidth = 1.2; c.stroke();
  bola(c, -33, -102, 5, '#fff');
  caixa(c, -27, -87, 54, 8, 4, '#fff');
}
// O que fica ATRÁS do corpo e dos braços: numa folha própria, desenhada antes.
const ATRAS = {
  capa(c) {
    c.beginPath(); c.moveTo(-21, -50); c.quadraticCurveTo(-34, -30, -39, -9); c.quadraticCurveTo(-30, -14, -24, -8); c.quadraticCurveTo(-12, -13, 0, -8); c.quadraticCurveTo(12, -13, 24, -8); c.quadraticCurveTo(30, -14, 39, -9); c.quadraticCurveTo(34, -30, 21, -50); c.closePath(); c.fillStyle = '#a3222d'; c.fill();
    c.strokeStyle = 'rgba(70,8,14,.45)'; c.lineWidth = 1.6; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 25, -42); c.quadraticCurveTo(s * 31, -26, s * 32, -13); c.stroke(); }
  },
  asas(c) {
    for (const s of [-1, 1]) {
      c.save(); c.scale(s, 1);
      for (const [x, y, rx, ry, g, cor] of [[33, -36, 12, 5, 0.5, '#dfe8ee'], [35, -44, 13, 5.4, 0.12, '#eef4f7'], [35, -54, 13, 5.6, -0.3, '#fff'], [32, -63, 13, 5.4, -0.75, '#fff']]) { c.save(); c.translate(x - 2, y); c.rotate(g); bola(c, 0, 0, rx, cor, ry); c.strokeStyle = 'rgba(120,150,170,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-8, 0); c.lineTo(rx - 3, 0); c.stroke(); c.restore(); }
      c.restore();
    }
  },
};
export const desenharGorro = (c, nome) => GORROS[nome](c);

const GORROS = {
  nenhum() {},
  aureola(c) {
    c.beginPath(); c.ellipse(0, -96, 19, 5.5, 0, 0, Math.PI * 2); c.strokeStyle = 'rgba(255,225,130,.45)'; c.lineWidth = 8; c.stroke(); c.strokeStyle = '#ffd75e'; c.lineWidth = 3.6; c.stroke(); c.strokeStyle = '#fff6d0'; c.lineWidth = 1.2; c.stroke();
  },
  unicornio(c) {
    for (const [x, y, rr, cor] of [[-18, -84, 6, '#8f6fc0'], [-10, -89, 6.5, '#5ab4dc'], [9, -89, 6.5, '#f08ab0'], [17, -84, 6, '#8f6fc0']]) bola(c, x, y, rr, cor);
    for (const s of [-1, 1]) { poligonoLocal(c, [[s * 13, -87], [s * 24, -101], [s * 24, -84]], '#fbf8f2'); poligonoLocal(c, [[s * 17, -88], [s * 22, -96], [s * 22, -86]], '#f3b8c0'); }
    poligonoLocal(c, [[-5.5, -85], [0, -114], [5.5, -85]], '#f2cc5c'); c.strokeStyle = '#c08a24'; c.lineWidth = 1.5; for (const y of [-90, -97, -104]) { const w = (y + 114) * 0.19; c.beginPath(); c.moveTo(-w, y); c.lineTo(w, y - 3); c.stroke(); }
  },
  pirata(c) {
    c.beginPath(); c.moveTo(-34, -86); c.quadraticCurveTo(-27, -98, -15, -98); c.quadraticCurveTo(-8, -110, 0, -110); c.quadraticCurveTo(8, -110, 15, -98); c.quadraticCurveTo(27, -98, 34, -86); c.quadraticCurveTo(16, -80, 0, -80); c.quadraticCurveTo(-16, -80, -34, -86); c.closePath(); c.fillStyle = '#23282b'; c.fill();
    c.strokeStyle = '#e8b23a'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-33, -86); c.quadraticCurveTo(-16, -81, 0, -81); c.quadraticCurveTo(16, -81, 33, -86); c.stroke();
    linha(c, [[-7, -90], [7, -98]], '#fff', 2); linha(c, [[-7, -98], [7, -90]], '#fff', 2); bola(c, 0, -96, 5, '#fff', 4.6); caixa(c, -2.8, -93, 5.6, 4, 1, '#fff'); for (const s of [-1, 1]) bola(c, s * 1.9, -96, 1.2, '#23282b');
  },
  mago(c) {
    c.beginPath(); c.moveTo(-18, -84); c.quadraticCurveTo(-9, -99, -4, -113); c.quadraticCurveTo(4, -119, 14, -110); c.quadraticCurveTo(7, -110, 7, -105); c.quadraticCurveTo(12, -94, 18, -84); c.closePath(); c.fillStyle = '#4c3a8c'; c.fill();
    bola(c, 0, -83.5, 30, '#3d2e74', 4.8); caixa(c, -17.5, -89, 35, 4.6, 1, '#e8b23a');
    c.fillStyle = '#ffd75e'; for (const [x, y, q] of [[-3, -101, 3.4], [7, -96, 2.4], [-9, -93, 2]]) { c.beginPath(); for (let i = 0; i < 10; i++) { const k = i % 2 ? q * 0.45 : q, a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.fill(); }
  },
  pinheirinho(c) {
    for (const [y, w, h] of [[-82, 23, 15], [-91, 17, 13], [-100, 11, 12]]) { poligonoLocal(c, [[-w, y], [0, y - h], [w, y]], '#2f7a4b'); poligonoLocal(c, [[0, y - h], [w, y], [w * 0.2, y]], '#24603a'); }
    for (const [x, y, cor] of [[-15, -83, '#ff5a5a'], [-4, -84, '#ffd24a'], [8, -83, '#5ad0ff'], [18, -83, '#ff5a5a'], [-9, -92, '#5ad0ff'], [3, -93, '#ff5a5a'], [11, -92, '#ffd24a'], [-4, -101, '#ffd24a'], [5, -101, '#7dff8a']]) bola(c, x, y, 2.2, cor);
    c.beginPath(); for (let i = 0; i < 10; i++) { const k = i % 2 ? 2.6 : 5.6, a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(Math.cos(a) * k, -111.5 + Math.sin(a) * k); } c.closePath(); c.fillStyle = '#ffd75e'; c.fill();
  },
  astronauta(c) {
    c.beginPath(); c.roundRect(-32, -103, 64, 57, 25); c.fillStyle = 'rgba(190,225,245,.24)'; c.fill(); c.strokeStyle = '#eef2f4'; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#b9c4ca'; c.lineWidth = 1; c.beginPath(); c.roundRect(-29.5, -100.5, 59, 52, 23); c.stroke();
    caixa(c, -30, -51, 60, 7, 3, '#d5dde1'); caixa(c, -6, -50, 12, 5, 1.5, '#e5602a'); for (const s of [-1, 1]) caixa(c, s * 33 - 4, -83, 8, 17, 3, '#c9d3d8');
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.arc(-8, -80, 17, Math.PI * 1.05, Math.PI * 1.4); c.stroke(); linha(c, [[24, -103], [28, -112]], '#c9d3d8', 2); bola(c, 28, -113, 2.8, '#e0313b');
  },
  coroa(c) {
    c.beginPath(); c.moveTo(-20, -82); c.lineTo(-23, -103); c.lineTo(-11, -93); c.lineTo(0, -108); c.lineTo(11, -93); c.lineTo(23, -103); c.lineTo(20, -82); c.closePath(); c.fillStyle = '#f2cc5c'; c.fill();
    caixa(c, -21, -87, 42, 6, 2, '#d9a62e'); for (const [x, y, cor] of [[-23, -104, '#c8323a'], [0, -109, '#3a6fa8'], [23, -104, '#c8323a']]) bola(c, x, y, 2.8, cor); for (const x of [-12, 0, 12]) bola(c, x, -84, 1.9, x ? '#2f7a4b' : '#c8323a');
  },
  coelho(c) {
    for (const s of [-1, 1]) { c.save(); c.translate(s * 10, -82); c.rotate(s * 0.14); bola(c, 0, -13, 6.2, '#fbf8f2', 16); bola(c, 0, -12, 3.1, '#f3b8c0', 11.5); c.restore(); }
    caixa(c, -22, -85, 44, 4.5, 2, '#fbf8f2');
  },
  palha(c) {
    bola(c, 0, -84, 34, '#c99a43', 6.5); bola(c, 0, -85.5, 33, '#ddb25a', 5.5);
    c.beginPath(); c.moveTo(-16, -86); c.quadraticCurveTo(-15, -106, 0, -106); c.quadraticCurveTo(15, -106, 16, -86); c.closePath(); c.fillStyle = '#e6c06c'; c.fill(); caixa(c, -16, -92, 32, 5, 1, '#2f7a4b');
    c.strokeStyle = 'rgba(130,90,25,.4)'; c.lineWidth = 1; for (const x of [-8, 0, 8]) { c.beginPath(); c.moveTo(x, -104); c.lineTo(x * 1.25, -93); c.stroke(); }
  },
  bone(c) {
    c.beginPath(); c.moveTo(-23, -82); c.quadraticCurveTo(-23, -104, 0, -104); c.quadraticCurveTo(23, -104, 23, -82); c.closePath(); c.fillStyle = '#3a6fa8'; c.fill();
    c.beginPath(); c.moveTo(4, -86); c.quadraticCurveTo(28, -90, 38, -80); c.quadraticCurveTo(24, -80, 4, -80); c.closePath(); c.fillStyle = '#28507c'; c.fill();
    bola(c, 0, -104, 2.6, '#28507c'); bola(c, -2, -93, 6, '#f6ecd8'); caixa(c, -4.6, -96.5, 5.2, 7, 1, '#9a6238');
  },
  flores(c) {
    c.beginPath(); c.ellipse(0, -83, 25, 6, 0, Math.PI, Math.PI * 2); c.strokeStyle = '#2f7a4b'; c.lineWidth = 4; c.stroke();
    for (const [x, y, cor] of [[-22, -84, '#f08ab0'], [-12, -89, '#fff'], [0, -91, '#e0596f'], [12, -89, '#ffd24a'], [22, -84, '#a98bc4']]) { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + x; bola(c, x + Math.cos(a) * 3.6, y + Math.sin(a) * 3.6, 3, cor); } bola(c, x, y, 2.1, cor === '#ffd24a' ? '#c08a24' : '#f2cc5c'); }
  },
  laco(c) {
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -88); c.bezierCurveTo(s * 8, -106, s * 27, -104, s * 24, -88); c.bezierCurveTo(s * 25, -76, s * 9, -78, 0, -88); c.fillStyle = '#e0596f'; c.fill(); c.beginPath(); c.moveTo(s * 4, -88); c.lineTo(s * 16, -92); c.strokeStyle = '#b53f55'; c.lineWidth = 1.6; c.stroke(); }
    bola(c, 0, -88, 5.4, '#c74a60');
  },
  vermelho: (c) => gorroNatalino(c, '#c8323a', '#a82630'),
  verde: (c) => gorroNatalino(c, '#2f7a4b', '#215a37'),
  azul: (c) => gorroNatalino(c, '#3a6fa8', '#28507c'),
  rena(c) {
    for (const s of [-1, 1]) {
      linha(c, [[s * 11, -82], [s * 15, -94], [s * 13, -105]], '#6b4527', 3.4);
      linha(c, [[s * 15, -94], [s * 23, -101]], '#6b4527', 3);
    }
  },
  cartola(c) {
    caixa(c, -15, -105, 30, 23, 2, '#26302c'); caixa(c, -23, -85, 46, 4.5, 2, '#26302c'); caixa(c, -15, -91, 30, 5, 0, '#c8323a');
  },
  estrela(c) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 6 : 14, a = -Math.PI / 2 + (i * Math.PI) / 5;
      c.lineTo(Math.cos(a) * r, -95 + Math.sin(a) * r);
    }
    c.closePath(); c.fillStyle = '#f2cc5c'; c.fill(); c.strokeStyle = '#c9932a'; c.lineWidth = 1.4; c.stroke();
  },
};

// O vão escuro com prateleira, e as duas portas girando para fora.
function desenharPortasAbertas(c, m, porta) {
  caixa(c, -21, -46, 42, 25, 1, '#2a1a10');
  caixa(c, -21, -34, 42, 2, 0, m.escuro);
  const abre = 20 * Math.cos(porta * 2.1); // passa de zero: a porta vira para o lado de fora
  for (const s of [-1, 1]) {
    const dobra = s * 21, ponta = dobra - s * abre, desce = Math.sin(porta * 2.1) * 3;
    c.beginPath(); c.moveTo(dobra, -46); c.lineTo(ponta, -46 + desce); c.lineTo(ponta, -21 + desce); c.lineTo(dobra, -21); c.closePath();
    c.fillStyle = abre > 0 ? m.claro : m.medio; c.fill(); c.strokeStyle = m.escuro; c.lineWidth = 1; c.stroke();
  }
}

// Troca olhos e boca por cima do rosto pronto. 'feliz': olhinhos fechados e
// sorriso; 'rindo': boca escancarada; 'triste': choro; 'dorme': cochilo.
function desenharCara(c, m, cara, ms) {
  for (const x of [-9, 10]) {
    bola(c, x, -62, 4.9, m.claro, 5.5);
    const arco = cara === 'dorme' ? -57.5 : -66.5; // dormindo, a pálpebra curva para baixo
    c.beginPath(); c.moveTo(x - 4, -61); c.quadraticCurveTo(x, arco, x + 4, -61); c.strokeStyle = '#4a2c18'; c.lineWidth = 1.9; c.lineCap = 'round'; c.stroke();
  }
  if (cara === 'triste' || cara === 'dorme') {
    bola(c, 0.5, -54, 7.5, m.claro, 4.6); // apaga o sorriso
    if (cara === 'dorme') { bola(c, 0.5, -53.5, 2.6, '#5a1e1e', 1.8 + Math.sin(ms / 420)); return; }
    c.beginPath(); c.moveTo(-5.5, -50.5); c.quadraticCurveTo(0.5, -58 + Math.sin(ms / 60), 6.5, -50.5); c.strokeStyle = '#5a1e1e'; c.lineWidth = 2.2; c.lineCap = 'round'; c.stroke();
    return;
  }
  if (cara !== 'rindo') return;
  const abre = 5.5 + Math.abs(Math.sin(ms / 75)) * 2.2;
  c.beginPath(); c.moveTo(-7, -57); c.lineTo(8, -57); c.quadraticCurveTo(7, -57 + abre * 1.3, 0.5, -57 + abre * 1.3); c.quadraticCurveTo(-6, -57 + abre * 1.3, -7, -57); c.closePath(); c.fillStyle = '#5a1e1e'; c.fill();
  bola(c, 0.5, -57 + abre, 3.2, '#e66b6b', 1.7);
}

// ---------- cache ----------
// Tronco, acessório e gorro são dezenas de formas que não mudam de um quadro
// para o outro. Desenhamos uma vez em duas imagens escondidas (corpo e gorro,
// separados para o gorro poder balançar) e depois só as carimbamos. É o que mais ajuda celulares e PCs fracos.
const cache = new Map();
const LARG = 90, ALT = 124, PE_X = 45, PE_Y = 118;

function corpoPronto(av, escala) {
  const e = Math.ceil(escala * 2) / 2; // arredonda para reaproveitar
  const chave = `${av.madeira}|${av.porta}|${av.rosto}|${av.gorro}|${av.acessorio}|${e}`;
  let pronto = cache.get(chave);
  if (!pronto) {
    const folha = (pintar) => {
      const img = document.createElement('canvas');
      img.width = LARG * e; img.height = ALT * e;
      const c = img.getContext('2d');
      c.scale(e, e); c.translate(PE_X, PE_Y); pintar(c);
      return img;
    };
    pronto = {
      atras: ATRAS[av.acessorio] ? folha((c) => ATRAS[av.acessorio](c)) : null,
      corpo: folha((c) => { desenharTronco(c, av); ACESSORIOS[av.acessorio](c); if (av.gorro === 'rena') bola(c, 0.5, -57, 2.8, '#e0313b'); }),
      gorro: av.gorro === 'nenhum' ? null : folha((c) => GORROS[av.gorro](c)),
    };
    if (cache.size > 200) cache.clear();
    cache.set(chave, pronto);
  }
  return pronto;
}

// Desenha o avatar pisando em (x, y).
//   fase: em que ponto da passada está; passada: 0 parado, 1 andando
//     (os valores do meio fazem a pessoa começar e parar de andar aos poucos)
//   dir:  1 olhando para a direita, -1 para a esquerda (no meio = virando)
//   inclina: quanto o corpo pende para a frente; t: relógio da respiração e das
//     piscadas (0 = não respira); semente: tira as pessoas do mesmo compasso
//   porta: 0 fechada, 1 escancarada; remexer: número que cresce = mãos lá dentro
//   patina: 0 a 1, braços abertos e um pé no ar; nevado: 1 coberto de neve, 0 limpo
//   assado: sentado na fogueira com o marshmallow (0 cru, 1 dourado, 2 já comeu); -1 = em pé
//   emote: { nome, ms } do gesto que está fazendo (ver emotes.js)
//   item: utensílio na mão; uso: há quantos ms está sendo usado (-1 = não está)
//   susto: 0 a 1, o pulinho de quem ouviu a corneta
//   mao:  embrulho que está segurando; trofeu: ergue o troféu com o outro braço
export function desenharAvatar(c, av, x, y, { fase = 0, passada = fase ? 1 : 0, dir = 1, inclina = passada * 0.05, t = 0, semente = 0, escala = 1, porta = 0, remexer = 0, mao = null, trofeu = false, patina = 0, assado = -1, nevado = 0, emote = null, item = null, uso = -1, susto = 0 } = {}) {
  const { luva, bota } = OPCOES.cor[av.cor] ?? OPCOES.cor.classica;
  const gesto = emote ? EMOTES[emote.nome].pose(emote.ms) : null;
  if (gesto) {
    // entra e sai do gesto aos poucos, para não dar tranco
    const k = Math.min(1, emote.ms / 160, (EMOTES[emote.nome].dura - emote.ms) / 200);
    fase = gesto.fase ?? 0; passada = (gesto.passada ?? 0) * k; inclina = (gesto.inclina ?? 0) * k; x += (gesto.lado ?? 0) * k;
    if (gesto.vira) dir *= gesto.vira >= 0 ? 1 : -1;
    gesto.pulo = (gesto.pulo ?? 0) * k;
    gesto.maos = gesto.maos.map((m, i) => { const solta = [(i ? 1 : -1) * 35, -25]; return m && [solta[0] + (m[0] - solta[0]) * k, solta[1] + (m[1] - solta[1]) * k]; });
  }
  // O corpo sobe quando uma perna passa pela outra e desce quando o pé encosta.
  const passo = Math.cos(fase) * passada, pulo = Math.abs(Math.sin(fase)) * 4 * passada;
  const respira = t ? Math.sin(t / 620 + semente) * (1 - passada) : 0;
  c.save();
  c.translate(x, y);
  c.fillStyle = 'rgba(18,56,41,.22)';
  c.beginPath(); c.ellipse(2, 0, 28 - pulo - (gesto?.pulo ?? 0) * 0.4, 7 - pulo * 0.3 - (gesto?.pulo ?? 0) * 0.1, 0, 0, Math.PI * 2); c.fill();
  c.scale(Math.abs(dir) < 0.12 ? 0.12 : dir, 1);
  if (gesto) c.translate(0, -gesto.pulo); // o boneco sai do chão, a sombra fica
  if (gesto?.roda) { c.translate(0, -46); c.rotate(gesto.roda); c.translate(0, 46); }
  if (susto) c.translate(0, -Math.sin(susto * Math.PI) * 17);

  // Cada pé passa meia volta no chão, indo para trás, e meia volta no ar, indo
  // para a frente. O outro faz o mesmo com meia volta de atraso.
  const sentado = assado >= 0;
  if (sentado) { caixa(c, -21, -15, 42, 16, 5, '#7b4a2a'); bola(c, 0, -14, 21, '#d8b77c', 5); }
  for (const [px, f] of sentado ? [] : [[-10, fase], [10, fase + Math.PI]]) {
    if (patina > 0.05 && px < 0) { // o pé de trás sai do gelo
      const a = patina * 13;
      c.beginPath(); c.moveTo(px, -15); c.quadraticCurveTo(px - a * 0.6, -10, px - a * 1.3, -6 - a * 0.6); c.strokeStyle = '#5a3820'; c.lineWidth = 5; c.lineCap = 'round'; c.stroke();
      c.save(); c.translate(px - a * 1.4, -a * 0.6); c.rotate(patina * 0.5); caixa(c, -6, -8, 13, 7, 3, bota); caixa(c, -7, -2.5, 15, 2.5, 1.2, '#f6ecd8'); c.restore();
      continue;
    }
    const frente = Math.cos(f) * 9 * passada, ergue = Math.max(0, -Math.sin(f)) * 9 * passada;
    c.beginPath(); c.moveTo(px, -15 - pulo);
    c.quadraticCurveTo(px + frente * 0.5 + ergue * 0.7, -11 - ergue, px + frente, -6 - ergue);
    c.strokeStyle = '#5a3820'; c.lineWidth = 5; c.lineCap = 'round'; c.stroke();
    c.save(); c.translate(px + frente, -ergue); c.rotate(ergue ? Math.cos(f) * -0.35 * passada : 0);
    caixa(c, -6, -8, 13, 7, 3, bota); caixa(c, -7, -2.5, 15, 2.5, 1.2, '#f6ecd8');
    c.restore();
  }

  // Estica no alto, amassa no chão: é o que dá peso ao boneco.
  const estica = (Math.abs(Math.sin(fase)) - 0.5) * 0.045 * passada + respira * 0.011;
  c.translate(0, -pulo);
  c.rotate(inclina + passo * 0.025 + (remexer ? Math.sin(remexer * 0.8) * 0.035 : 0));
  c.scale(1 - estica, 1 + estica);
  // Os dois braços são iguais e saem de trás do corpo. Só passam para a frente
  // quando fazem alguma coisa: mexer no armário ou segurar o presente.
  const braco = (lado, s) => {
    const mx = lado * (35 + patina * 9) + s * 6, my = -25 - Math.abs(s) * 4 + respira - patina * (20 + Math.sin(t / 260 + lado) * 4);
    linha(c, [[lado * 23, -45], [lado * 32 + s * 2, -36], [mx, my]], '#5a3820', 4.5);
    bola(c, mx, my + 2, 5, luva);
    caixa(c, mx - 4.5, my - 4, 9, 3, 1.5, '#f6ecd8');
  };
  const pega = item && !mao && !trofeu && !remexer && !sentado && !porta ? poseDoItem(item, uso, gesto?.maos[1]) : null;
  const livre = (i) => !gesto?.maos[i]; // braço que não está no gesto balança normalmente
  const { corpo, gorro, atras } = corpoPronto(av, escala);
  if (atras) { // capa e asas mexem um pouco sozinhas, e mais quando a pessoa anda
    c.save(); c.translate(0, -48); c.scale(1 + (t ? Math.sin(t / 380 + semente) * 0.05 : 0) + Math.sin(fase * 2) * 0.07 * passada, 1); c.translate(0, 48);
    c.drawImage(atras, -PE_X, -PE_Y, LARG, ALT); c.restore();
  }
  if (!remexer) { if (livre(0)) braco(-1, -passo); if (!mao && !trofeu && !sentado && !pega && livre(1)) braco(1, passo); }
  c.drawImage(corpo, -PE_X, -PE_Y, LARG, ALT);
  if (gesto?.cara) desenharCara(c, OPCOES.madeira[av.madeira], gesto.cara, emote.ms);
  else if (t && (t + semente * 900) % 3900 < 130) { // piscada
    for (const ox of [-9, 10]) { bola(c, ox, -62, 4.8, OPCOES.madeira[av.madeira].claro, 5.4); linha(c, [[ox - 3.5, -61], [ox + 3.5, -61]], '#4a2c18', 1.5); }
  }
  if (gorro) { // o gorro atrasa um pouco em relação ao corpo
    c.save(); c.translate(0, -83); c.rotate(-inclina * 0.9 + Math.sin(fase * 2) * 0.035 * passada + respira * 0.012); c.translate(0, 83);
    c.drawImage(gorro, -PE_X, -PE_Y, LARG, ALT); c.restore();
  }
  if (porta > 0) desenharPortasAbertas(c, OPCOES.madeira[av.madeira], porta);
  if (remexer) {
    // as duas mãos somem e aparecem na abertura, cada uma no seu ritmo
    for (const s of [-1, 1]) {
      const hx = s * (5 + Math.sin(remexer + s) * 5), hy = -33 + Math.cos(remexer * 1.3 + s * 2) * 7;
      linha(c, [[s * 25, -45], [s * 27, -32], [hx, hy]], '#5a3820', 4.5);
      bola(c, hx, hy, 5, luva);
    }
  } else {
    if (mao) {
      linha(c, [[26, -45], [33, -37], [35, -30]], '#5a3820', 4.5);
      c.save(); c.translate(36, -31 + passo); c.rotate(-inclina); c.scale(0.36, 0.36); desenharPresente(c, mao, 0, 0); c.restore();
      bola(c, 35, -28.5, 5, luva);
    }
    if (trofeu) {
      c.beginPath(); c.moveTo(26, -45); c.quadraticCurveTo(40, -52, 42, -70); c.strokeStyle = '#5a3820'; c.lineWidth = 4.5; c.lineCap = 'round'; c.stroke();
      desenharTrofeu(c, 42, -73, 0.27); bola(c, 42, -72, 5, luva); caixa(c, 37.5, -69, 9, 3, 1.5, '#f6ecd8');
    }
  }
  if (gesto && !remexer) gesto.maos.forEach((m, i) => { // mãos do gesto: sempre na frente
    if (!m || (i && (mao || trofeu || pega))) return;
    const lado = i ? 1 : -1, alto = m[1] < -55; // erguida, o cotovelo abre para fora
    c.beginPath(); c.moveTo(lado * 23, -45); c.quadraticCurveTo(alto ? lado * 40 : lado * 36, alto ? -50 : -34, m[0], m[1]); c.strokeStyle = '#5a3820'; c.lineWidth = 4.5; c.lineCap = 'round'; c.stroke();
    bola(c, m[0], m[1], 5.6, luva); caixa(c, m[0] - 4.5, m[1] + (alto ? 3 : -6), 9, 3, 1.5, '#f6ecd8');
  });
  if (pega) { // o objeto e, por cima dele, a mão que o segura
    pega.mao = [pega.mao[0] + passo * 2, pega.mao[1] + Math.abs(passo) * -3 + respira];
    const [hx, hy] = pega.mao, alto = hy < -55;
    desenharItem(c, item, uso, pega);
    c.beginPath(); c.moveTo(23, -45); c.quadraticCurveTo(alto ? 40 : 34, alto ? -48 : -35, hx, hy); c.strokeStyle = '#5a3820'; c.lineWidth = 4.5; c.lineCap = 'round'; c.stroke();
    bola(c, hx, hy, 5.6, luva); caixa(c, hx - 4.5, hy + (alto ? 3 : -7), 9, 3, 1.5, '#f6ecd8');
  }
  if (sentado) {
    for (const px of [-10, 10]) { caixa(c, px - 3, -14, 6, 9, 2, '#5a3820'); caixa(c, px - 7, -7, 14, 7, 3, bota); caixa(c, px - 8, -1.5, 16, 2.5, 1.2, '#f6ecd8'); }
    // o graveto estica até o fogo e, quando fica dourado, vai para a boca
    const come = Math.min(1, Math.max(0, assado - 1) * 3), hx = 36 - come * 12, hy = -34 - come * 12, px = 68 - come * 60, py = -44 - come * 10;
    linha(c, [[24, -44], [33, -41], [hx, hy]], '#5a3820', 4.5);
    linha(c, [[hx - 3, hy + 2], [px, py]], '#8a5a34', 2.4);
    if (assado < 1.4) {
      const q = Math.min(1, assado), cor = `rgb(${255 - q * 45},${250 - q * 105},${240 - q * 170})`;
      caixa(c, px - 6, py - 5.5, 12, 11, 3.5, cor); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(px - 3, py - 3.5, 3, 2);
    }
    bola(c, hx, hy, 5, luva);
  }
  if (nevado > 0) { // derrete de cima para baixo
    c.globalAlpha = Math.min(1, nevado * 2);
    const topo = av.gorro === 'nenhum' ? -84 : -106, n = 0.4 + nevado * 0.6;
    bola(c, 0, topo, 19 * n, '#fafdfb', 8 * n); bola(c, -9, topo + 3, 10 * n, '#fafdfb', 7 * n); bola(c, 11, topo + 3, 9 * n, '#eef6f2', 6 * n);
    for (const [x, y, g] of [[-20, -80, 9], [19, -79, 9], [-13, -52, 5], [14, -46, 6], [4, -70, 4]]) bola(c, x, y, g * n, '#fafdfb', g * n * 0.7);
    c.globalAlpha = 1;
  }
  c.restore();
  if (susto) { c.font = '800 24px "DM Sans", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#f6ecd8'; c.fillStyle = '#c8323a'; c.strokeText('!', x - 34, y - 104); c.fillText('!', x - 34, y - 104); }
  if (emote) { c.save(); c.translate(x, y); soltarEmote(c, emote); c.restore(); }
}
