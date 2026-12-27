// AVATAR — o armarinho de cada pessoa.
//
// Um avatar é só um objeto pequeno: { madeira, rosto, gorro, roupa, ... }. É isso que
// viaja pela rede e fica no banco; o desenho é refeito em cada navegador.
//
// Sistema de coordenadas do desenho: (0, 0) é o chão entre os pés, e o corpo
// cresce para cima (y negativo). Assim "desenhar em x, y" = "pisar em x, y".

import { desenharPresente } from './presente.js';
import { desenharTrofeu } from './trofeu.js';
import { EMOTES, soltarEmote } from './emotes.js';
import { UTENSILIOS, poseDoItem, desenharItem } from './utensilios.js';
import { ROUPAS } from './roupas.js';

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
    // braco: cor dos braços e das pernas (sem ela, madeira escura)
    metal: { nome: 'Corpo de metal', loja: true, claro: '#cfd8dd', medio: '#98a5ad', escuro: '#5c6870', braco: '#6d7a83' },
    gelo:  { nome: 'Corpo de gelo',  loja: true, claro: '#d3f0fa', medio: '#9bd2ea', escuro: '#5b9fc0', braco: '#7db9d4' },
    fogo:  { nome: 'Corpo em chamas', loja: true, claro: '#ffa941', medio: '#e2571f', escuro: '#8c2412', braco: '#7a2114' },
    terra: { nome: 'Corpo de blocos', loja: true, claro: '#a97a52', medio: '#86593a', escuro: '#4e9a3c', braco: '#6b4a30' },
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
    capitao:    { nome: 'Palha de capitão', loja: true },
    quepe:      { nome: 'Quepe rebelde', loja: true },
    pinguim:    { nome: 'Gorro de pinguim', loja: true },
    embrulho:   { nome: 'Laço de presente', loja: true },
    iglu:       { nome: 'Iglu', loja: true },
    seta:       { nome: 'Seta do vento', loja: true },
    boina:      { nome: 'Boina verde', loja: true },
    roqueiro:   { nome: 'Peruca de roqueiro', loja: true },
    doutora:    { nome: 'Cartola de rena', loja: true },
    nenhum:   { nome: 'Sem gorro' },
  },
  roupa: { // o desenho está em roupas.js
    // manga: cor da manga (sem ela, braço de fora); curta: só até o ombro
    nenhum:   { nome: 'Sem roupa' },
    sueter:   { nome: 'Suéter de Natal', manga: '#c8323a' },
    listrada: { nome: 'Camiseta listrada', manga: '#2b4a78', curta: true },
    xadrez:   { nome: 'Camisa xadrez', manga: '#a32e34' },
    moletom:  { nome: 'Moletom', manga: '#5f7f92' },
    colete:   { nome: 'Colete e camisa', manga: '#f1ebdc' },
    florida:  { nome: 'Camisa florida', manga: '#2f9c95', curta: true },
    paleto:   { nome: 'Paletó', loja: true, manga: '#2a3338' },
    couro:    { nome: 'Jaqueta de couro', loja: true, manga: '#22201f' },
    noel:     { nome: 'Casaco de Papai Noel', loja: true, manga: '#c8323a' },
    vestido:  { nome: 'Vestido de festa', loja: true },
    jaleco:   { nome: 'Jaleco', loja: true, manga: '#e9eff1' },
    camisa10: { nome: 'Camisa 10', loja: true, manga: '#f4cf2e', curta: true },
    quimono:  { nome: 'Quimono de treino', loja: true, manga: '#ef7f24', curta: true },
    nuvens:   { nome: 'Manto de nuvens', loja: true, manga: '#1d1b22' },
    colegial: { nome: 'Casaco de colegial', loja: true, manga: '#1f2b4d' },
    heroi:    { nome: 'Traje de herói', loja: true, manga: '#2f5fae' },
  },
  acessorio: {
    cachecol: { nome: 'Cachecol' },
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
    capa:     { nome: 'Capa', loja: true },
    asas:     { nome: 'Asas', loja: true },
    torcida:  { nome: 'Óculos da torcida', loja: true },
    relogio:  { nome: 'Relógio alienígena', loja: true },
    esqui:    { nome: 'Óculos de esqui', loja: true },
    bolas:    { nome: 'Bolas de Natal', loja: true },
    mascara:  { nome: 'Máscara do Doutor', loja: true },
    meia:     { nome: 'Meia de Natal', loja: true },
    coracao:  { nome: 'Colar de fã', loja: true },
    galante:  { nome: 'Bigode irresistível', loja: true },
    granada:  { nome: 'Luvas explosivas', loja: true },
    manopla:  { nome: 'Manopla das seis joias', loja: true },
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

// O armário básico das miniaturas: sempre igual, para cada opção aparecer sozinha.
export const MANEQUIM = { madeira: 'carvalho', rosto: 'normal', gorro: 'nenhum', roupa: 'nenhum', acessorio: 'nenhum', cor: 'classica' };
export const AVATAR_PADRAO = { madeira: 'carvalho', rosto: 'normal', gorro: 'vermelho', roupa: 'nenhum', acessorio: 'cachecol', cor: 'classica' };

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
  textura(c, av.madeira, -90, -48);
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
    c.strokeRect(x + 3.5, -43, 13, 8); c.strokeRect(x + 3.5, -32, 13, 8);
  }
  textura(c, av.madeira, -48, -10);
  bola(c, -3.5, -33.5, 1.4, '#e8c46a'); bola(c, 3.5, -33.5, 1.4, '#e8c46a');
  caixa(c, -21, -19.5, 42, 5, 1.5, m.claro);
  caixa(c, -4, -18, 8, 2, 1, '#e8c46a');
}

// ---------- materiais especiais ----------
// Desenhados por cima do corpo liso, em duas faixas (y0 a y1): a do rosto vem
// antes dos olhos, e a das portas, depois das portas.
const TEXTURAS = {
  metal(c) {
    const g = c.createLinearGradient(-25, -82, 25, -12); for (const [k, a] of [[0, 0.5], [0.22, 0], [0.42, 0.42], [0.5, 0.05], [0.8, 0], [1, 0.3]]) g.addColorStop(k, `rgba(255,255,255,${a})`);
    c.fillStyle = g; c.fillRect(-28, -82, 56, 7); c.fillRect(-25, -75, 50, 63); // tampo e corpo
    c.strokeStyle = 'rgba(60,75,85,.13)'; c.lineWidth = 0.6; for (let y = -80; y < -12; y += 2.6) { c.beginPath(); c.moveTo(-25, y); c.lineTo(25, y); c.stroke(); }
    for (const x of [-22.8, 22.8]) for (const y of [-71, -60, -49, -38, -27, -16]) { bola(c, x, y, 1.5, '#5c6870'); bola(c, x - 0.4, y - 0.4, 0.8, '#eef3f5'); }
  },
  gelo(c) {
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.1; c.lineJoin = 'round'; for (const p of [[[-25, -66], [-14, -72], [-6, -66]], [[25, -56], [16, -50], [20, -42]], [[-25, -30], [-15, -36], [-9, -27], [-14, -18]], [[25, -24], [13, -30], [8, -40]]]) { c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.34)'; for (const q of [[[-19, -14], [-8, -46], [-2, -46], [-13, -14]], [[6, -48], [13, -73], [17, -73], [10, -48]]]) { c.beginPath(); q.forEach(([x, y]) => c.lineTo(x, y)); c.fill(); }
    for (const [x, h] of [[-26, 9], [-20, 5], [22, 6], [26.5, 11]]) { c.beginPath(); c.moveTo(x - 2.4, -76); c.lineTo(x + 2.4, -76); c.lineTo(x, -76 + h); c.closePath(); c.fillStyle = '#eefaff'; c.fill(); } // pingentes no tampo
    caixa(c, -28, -83, 56, 3.4, 1.6, '#f7fdff');
  },
  fogo(c) {
    c.lineCap = c.lineJoin = 'round'; for (const [cor, w] of [['rgba(255,214,90,.5)', 3], ['#fff0a0', 1.1]]) { c.strokeStyle = cor; c.lineWidth = w; for (const p of [[[-25, -58], [-21, -50], [-23, -42], [-17, -36]], [[25, -66], [21, -58], [24, -48]], [[-12, -13], [-9, -22], [-15, -29]], [[19, -13], [14, -21], [18, -32], [12, -40]]]) { c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); } }
    const g = c.createLinearGradient(0, -34, 0, -12); g.addColorStop(0, 'rgba(255,220,90,0)'); g.addColorStop(1, 'rgba(255,226,110,.55)'); c.fillStyle = g; c.fillRect(-25, -34, 50, 22);
  },
  terra(c) { // quadradinhos de 4: terra embaixo, grama escorrendo do tampo
    const acaso = (i) => { const v = Math.sin(i * 91.7 + 4.3) * 43758.5453; return v - Math.floor(v); };
    for (let l = 0, i = 0; l < 16; l++) for (let k = 0; k < 13; k++, i++) { const a = acaso(i); if (a > 0.5) continue; c.fillStyle = a < 0.16 ? 'rgba(60,34,18,.32)' : a < 0.34 ? 'rgba(255,225,180,.2)' : 'rgba(110,105,100,.24)'; const x = Math.max(-25, -26 + k * 4); c.fillRect(x, -76 + l * 4, Math.min(25, -22 + k * 4) - x, 4); }
    for (let k = 0; k < 14; k++) { const h = 6 + Math.floor(acaso(k + 300) * 3) * 4 - (Math.abs(k - 6.5) < 4 ? 4 : 0); c.fillStyle = k % 2 ? '#5fb049' : '#4e9a3c'; c.fillRect(-28 + k * 4, -83, 4, Math.max(5, h)); c.fillStyle = '#7cc862'; if (acaso(k + 50) > 0.5) c.fillRect(-28 + k * 4, -83, 4, 2.4); }
  },
};
function textura(c, madeira, y0, y1) {
  if (!TEXTURAS[madeira]) return;
  c.save(); c.beginPath(); c.rect(-29, y0, 58, y1 - y0); c.clip(); TEXTURAS[madeira](c); c.restore();
}
// Chamas: t vai de 0 a VOLTA_DO_FOGO e o fim emenda no começo (as ondas dão voltas inteiras),
// então a animação cabe em poucos quadros prontos; quem os guarda é fogoPronto.
// frente: as labaredas baixinhas, por cima do corpo.
const VOLTA_DO_FOGO = 1400;
function chamas(c, t, frente) {
  const lingua = (x, y, l, a, pende, cor) => { c.beginPath(); c.moveTo(x - l, y); c.bezierCurveTo(x - l * 1.2, y - a * 0.45, x + pende - l * 0.3, y - a * 0.55, x + pende, y - a); c.bezierCurveTo(x + pende + l * 0.3, y - a * 0.5, x + l * 1.2, y - a * 0.45, x + l, y); c.closePath(); c.fillStyle = cor; c.fill(); };
  const onda = (i, v) => { const a = t / VOLTA_DO_FOGO * Math.PI * 2 * Math.round(VOLTA_DO_FOGO / v / 6.28); return Math.sin(a + i * 2.1) * 0.6 + Math.sin(a * 2 + i * 4.7) * 0.4; };
  if (frente) { for (let i = 0; i < 7; i++) { const x = -21 + i * 7, a = 8 + onda(i, 120) * 2.6; lingua(x, -11, 4.4, a + 3, onda(i, 170) * 2, 'rgba(240,96,30,.85)'); lingua(x, -11, 2.6, a * 0.75, onda(i, 170) * 1.4, '#ffd75e'); } return; }
  for (const [cor, k] of [['#d63a1c', 1], ['#f5852a', 0.74], ['#ffd75e', 0.46]]) {
    for (const lado of [-1, 1]) for (let i = 0; i < 4; i++) lingua(lado * 24, -14 - i * 15, 7.5 * k, (25 + onda(i + lado, 130) * 5) * k, lado * (9 + onda(i, 210) * 3) * k, cor);
    for (let i = 0; i < 7; i++) lingua(-24 + i * 8, -76, 6.6 * k, (24 + (i % 2) * 8 + onda(i + 9, 110) * 6) * k, onda(i, 190) * 4 * k, cor);
  }
  for (let i = 0; i < 5; i++) { const k = (t / VOLTA_DO_FOGO + i * 0.37) % 1; c.globalAlpha = 1 - k; bola(c, Math.sin(i * 7.3 + k * 4) * 26, -84 - k * 31, 1.7, '#ffc34a'); } c.globalAlpha = 1;
}

function poligonoLocal(c, pontos, cor) { c.beginPath(); pontos.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fillStyle = cor; c.fill(); }

// Relógio no pulso. (x, y) é o meio do punho da luva.
function relogio(c, x, y) {
  caixa(c, x - 6, y - 3.6, 12, 7.2, 2, '#20262a'); bola(c, x, y, 5.6, '#8f9aa1'); bola(c, x, y, 4.6, '#20262a'); bola(c, x, y, 4, '#7be04a');
  c.fillStyle = '#15240f'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 4, y - 2.6); c.lineTo(x + s * 0.9, y); c.lineTo(x + s * 4, y + 2.6); c.closePath(); c.fill(); } bola(c, x - 1.2, y - 2.4, 0.8, 'rgba(255,255,255,.8)');
}
// Peças vestidas no braço. Origem na mão, com o antebraço para CIMA (y negativo):
// quem chama gira o desenho, então elas servem para qualquer pose.
const NO_BRACO = {
  granada(c) { // bojo gomado no antebraço, com pino e argola; a mão fica livre
    caixa(c, -5.6, -20, 11.2, 4.4, 1.8, '#e8812e'); bola(c, 0, -10.5, 8.6, '#23281a', 8.2); bola(c, 0, -10.8, 7.7, '#6f7a3a', 7.4);
    c.save(); c.beginPath(); c.ellipse(0, -10.8, 7.7, 7.4, 0, 0, Math.PI * 2); c.clip(); c.strokeStyle = '#454d22'; c.lineWidth = 1.3; for (const y of [-14, -9.4]) { c.beginPath(); c.moveTo(-9, y); c.quadraticCurveTo(0, y + 2, 9, y); c.stroke(); } for (const x of [-3, 3]) { c.beginPath(); c.moveTo(x * 0.8, -19); c.quadraticCurveTo(x * 1.6, -11, x * 0.8, -3); c.stroke(); } bola(c, -3.6, -14.5, 2.2, 'rgba(255,255,255,.35)', 1.5); c.restore();
    caixa(c, -7, -5.6, 14, 4, 1.8, '#e8812e'); linha(c, [[5, -17], [8, -19]], '#e8812e', 1.8); c.strokeStyle = '#f2cc5c'; c.lineWidth = 1.3; c.beginPath(); c.arc(9.4, -20.6, 2.5, 0, Math.PI * 2); c.stroke();
  },
  manopla(c) { // punho fechado de ouro; substitui a luva
    c.beginPath(); c.moveTo(-5.5, -5); c.lineTo(-8.6, -18); c.quadraticCurveTo(0, -20.5, 8.6, -18); c.lineTo(5.5, -5); c.closePath(); c.fillStyle = '#c08a24'; c.fill(); caixa(c, -8.8, -19.2, 17.6, 3.2, 1.5, '#f2cc5c'); linha(c, [[-6.4, -11.5], [6.4, -11.5]], '#8a5f12', 1.1);
    c.beginPath(); c.roundRect(-8.4, -7, 16.8, 15, 5); c.fillStyle = '#8a5f12'; c.fill(); c.beginPath(); c.roundRect(-7.5, -6.2, 15, 13.4, 4.4); c.fillStyle = '#e8b23a'; c.fill();
    c.strokeStyle = '#a87818'; c.lineWidth = 0.9; for (const x of [-3.7, 0, 3.7]) { c.beginPath(); c.moveTo(x, 3); c.lineTo(x, 7); c.stroke(); }
    const joia = (x, y, r, cor) => { bola(c, x, y, r + 0.7, '#8a5f12'); bola(c, x, y, r, cor); bola(c, x - r * 0.3, y - r * 0.35, r * 0.35, 'rgba(255,255,255,.85)'); };
    ['#8a4fc7', '#3a86d8', '#d9323c', '#f08a2e'].forEach((cor, i) => joia(-5.6 + i * 3.75, 3, 1.35, cor)); joia(0, -2.4, 2.5, '#ffd94a'); joia(-6.6, -3, 1.4, '#3fb56a');
  },
};
// (mx, my) é a mão; (ex, ey), o cotovelo.
function vestirNoBraco(c, nome, mx, my, ex, ey) {
  c.save(); c.translate(mx, my); c.rotate(Math.atan2(ex - mx, my - ey)); NO_BRACO[nome](c); c.restore();
}
// Estes ficam por cima de tudo o que o rosto fizer (piscar, rir, chorar).
const SOBRE_O_ROSTO = new Set(['oculos', 'escuros', 'monoculo', 'torcida', 'esqui', 'mascara', 'galante']);

const ACESSORIOS = {
  coracao(c) { // corrente prateada, um coração roxo e duas estrelinhas
    for (let i = 0; i <= 14; i++) { const a = Math.PI * (i / 14), x = Math.cos(a) * 19, y = -49 + Math.sin(a) * 11; bola(c, x, y, 1.9, '#7f8b93'); bola(c, x - 0.3, y - 0.4, 1.2, '#eef3f5'); }
    const forma = (k, cor) => { c.save(); c.translate(0, -30); c.scale(k, k); c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-14, -1, -9, -11, 0, -4.5); c.bezierCurveTo(9, -11, 14, -1, 0, 8); c.closePath(); c.fillStyle = cor; c.fill(); c.restore(); };
    bola(c, 0, -37.4, 2.2, '#b9c4ca'); forma(1.16, '#e4eaed'); forma(0.94, '#8a4fc7'); bola(c, -3.6, -33, 1.7, '#cda6f2', 1.3);
    for (const s of [-1, 1]) { bola(c, s * 13.5, -38, 2.6, '#8a4fc7'); bola(c, s * 13.5 - 0.6, -38.7, 0.9, '#e0c8f7'); }
  },
  galante(c) { // farto, penteado e com as pontas viradas para cima
    c.translate(0.5, -54); c.scale(0.94, 0.9); c.translate(-0.5, 56);
    for (const [cor, dy, k] of [['#170d08', 0.9, 1.05], ['#38211a', 0, 1]]) { c.beginPath(); c.moveTo(0.5, -58.6 + dy); for (const s of [1, -1]) { const X = (x) => 0.5 + s * x * k; if (s > 0) { c.bezierCurveTo(X(5), -62.5 + dy, X(12), -58 + dy, X(15), -57 + dy); c.quadraticCurveTo(X(18.5), -57 + dy, X(18), -61.5 + dy); c.bezierCurveTo(X(22.5), -54 + dy, X(12), -49.5 + dy, X(0), -54.6 + dy); } else { c.bezierCurveTo(X(12), -49.5 + dy, X(22.5), -54 + dy, X(18), -61.5 + dy); c.quadraticCurveTo(X(18.5), -57 + dy, X(15), -57 + dy); c.bezierCurveTo(X(12), -58 + dy, X(5), -62.5 + dy, X(0), -58.6 + dy); } } c.closePath(); c.fillStyle = cor; c.fill(); }
    c.strokeStyle = 'rgba(255,225,190,.35)'; c.lineWidth = 0.9; c.lineCap = 'round'; for (const s of [-1, 1]) for (const d of [0, 2]) { c.beginPath(); c.moveTo(0.5 + s * 3, -58.4 + d); c.quadraticCurveTo(0.5 + s * 9, -57.6 + d, 0.5 + s * 13, -55 + d * 0.5); c.stroke(); }
  },
  relogio() {}, granada() {}, manopla() {}, // vão no braço, que se mexe: quem desenha é o desenharAvatar
  torcida(c) {
    for (const x of [-9.5, 10.5]) { caixa(c, x - 9.5, -69, 19, 14, 4, '#f2cc2e'); caixa(c, x - 8, -67.5, 16, 11, 2.6, '#1f9a4c'); poligonoLocal(c, [[x, -66.6], [x + 6.8, -62], [x, -57.4], [x - 6.8, -62]], '#ffdf32'); bola(c, x, -62, 2.9, '#1f3f8f'); c.strokeStyle = '#fff'; c.lineWidth = 0.8; c.beginPath(); c.arc(x - 0.6, -59.6, 3.2, -Math.PI * 0.72, -Math.PI * 0.2); c.stroke(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - 6.5, -66.6, 4, 1.4); }
    linha(c, [[-1, -64], [2, -64]], '#f2cc2e', 2.6); for (const s of [-1, 1]) linha(c, [[s * 19 + 0.5, -64], [s * 25, -66]], '#f2cc2e', 2.6);
  },
  esqui(c) {
    caixa(c, -26, -66, 52, 7, 1, '#26303a'); c.fillStyle = '#e8b23a'; c.fillRect(-26, -63.4, 52, 1.6);
    c.beginPath(); c.roundRect(-20, -72, 41, 19, 8); c.fillStyle = '#f4f7f8'; c.fill();
    const g = c.createLinearGradient(-17, -70, 18, -55); g.addColorStop(0, '#ffb03a'); g.addColorStop(0.5, '#e2467a'); g.addColorStop(1, '#5b3fae'); c.beginPath(); c.moveTo(-17, -63); c.quadraticCurveTo(-17, -69.5, -10, -69.5); c.lineTo(11, -69.5); c.quadraticCurveTo(18, -69.5, 18, -63); c.quadraticCurveTo(18, -55.5, 10, -55.5); c.quadraticCurveTo(4, -55.5, 0.5, -59); c.quadraticCurveTo(-3, -55.5, -9, -55.5); c.quadraticCurveTo(-17, -55.5, -17, -63); c.closePath(); c.fillStyle = g; c.fill();
    c.save(); c.clip(); poligonoLocal(c, [[-12, -54], [-3, -71], [2, -71], [-7, -54]], 'rgba(255,255,255,.4)'); poligonoLocal(c, [[-4, -54], [5, -71], [6.6, -71], [-2.4, -54]], 'rgba(255,255,255,.3)'); c.restore();
  },
  bolas(c) {
    linha(c, [[-26, -48], [-13, -44], [0, -47], [13, -44], [26, -48]], '#2f7a4b', 2.4);
    for (const [x, y, fio, cor, luz] of [[-21, -47, 6, '#d9323c', '#ff8d86'], [-10, -45, 13, '#e8b23a', '#ffe7a0'], [1, -47, 5, '#3a86c0', '#a5d8f5'], [11, -45, 15, '#d9323c', '#ff8d86'], [21, -47, 7, '#4fae6d', '#b0ecc0']]) { linha(c, [[x, y], [x, y + fio]], '#c9a15a', 0.9); caixa(c, x - 1.6, y + fio - 1, 3.2, 2.6, 0.8, '#c9a15a'); bola(c, x, y + fio + 5.6, 4.8, cor); bola(c, x - 1.6, y + fio + 4, 1.4, luz); }
  },
  mascara(c) {
    // capuz verde, presilhas douradas e um rosto de ferro
    c.beginPath(); c.moveTo(-28, -45); c.lineTo(-30, -78); c.quadraticCurveTo(-28, -87, -18, -87); c.lineTo(18, -87); c.quadraticCurveTo(28, -87, 30, -78); c.lineTo(28, -45); c.lineTo(18, -38); c.lineTo(0, -44); c.lineTo(-18, -38); c.closePath(); c.fillStyle = '#2d5f3d'; c.fill();
    c.strokeStyle = '#1f452b'; c.lineWidth = 1.4; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 25, -82); c.quadraticCurveTo(s * 27, -62, s * 22, -44); c.stroke(); bola(c, s * 18, -43, 4, '#b98416'); bola(c, s * 18, -43.4, 2.9, '#f2cc5c'); }
    const g = c.createLinearGradient(-18, -78, 18, -48); g.addColorStop(0, '#dbe2e6'); g.addColorStop(0.5, '#a3afb7'); g.addColorStop(1, '#74818a'); c.beginPath(); c.moveTo(-19, -77); c.lineTo(20, -77); c.lineTo(20, -58); c.lineTo(12, -47); c.lineTo(-11, -47); c.lineTo(-19, -58); c.closePath(); c.fillStyle = g; c.fill(); c.strokeStyle = '#56626a'; c.lineWidth = 1.2; c.stroke();
    for (const [x, s] of [[-9, 1], [10, -1]]) { poligonoLocal(c, [[x - 6.4, -66.5 + (s < 0 ? 2.4 : 0)], [x + 6.4, -66.5 + (s > 0 ? 2.4 : 0)], [x + 6, -58.5], [x - 6, -58.5]], '#1b2226'); bola(c, x, -61.8, 2.6, '#fff', 2.3); bola(c, x + 0.6, -61.6, 1.4, '#2a1d14'); }
    linha(c, [[-3, -61], [-1.4, -56.5], [2.4, -56.5], [4, -61]], '#56626a', 1.1); caixa(c, -6.5, -53.8, 14, 4.6, 1, '#1b2226'); c.fillStyle = '#a3afb7'; for (const x of [-3.6, -0.2, 3.2]) c.fillRect(x, -53.8, 1.2, 4.6);
    for (const [x, y] of [[-16, -74], [0.5, -74], [17, -74], [-16, -59], [17, -59]]) { bola(c, x, y, 1.3, '#56626a'); bola(c, x - 0.3, y - 0.3, 0.6, '#f2f6f8'); }
  },
  meia(c) { // pendurada na porta, com um doce para fora
    c.save(); c.translate(11, -43); c.rotate(-0.07);
    c.lineCap = 'butt'; for (const [cor, traco] of [['#fff', []], ['#d9323c', [2.6, 2.6]]]) { c.strokeStyle = cor; c.lineWidth = 2.8; c.setLineDash(traco); c.beginPath(); c.moveTo(3, 4); c.lineTo(3, -4); c.arc(5.6, -4, 2.6, Math.PI, Math.PI * 2.1); c.stroke(); } c.setLineDash([]);
    c.beginPath(); c.moveTo(-7, 2); c.lineTo(7, 2); c.lineTo(7, 15); c.quadraticCurveTo(16, 16, 15.5, 22); c.quadraticCurveTo(15, 27, 8, 27); c.lineTo(-1, 27); c.quadraticCurveTo(-8, 26, -7, 17); c.closePath(); c.fillStyle = '#d9323c'; c.fill(); c.save(); c.clip(); bola(c, 14, 23, 6, '#2f7a4b'); bola(c, -5, 26, 5.4, '#2f7a4b'); c.restore();
    for (const [x, y] of [[-2, 11], [3, 16], [-3, 19]]) bola(c, x, y, 1.2, '#fff'); caixa(c, -9, -1, 18, 6.4, 3, '#fbf8f2'); c.restore();
  },
  perolas(c) { for (const [n, raio, y0] of [[11, 17, -49], [13, 20, -49]]) for (let i = 0; i <= n; i++) { const a = Math.PI * (i / n), x = Math.cos(a) * raio, y = y0 + Math.sin(a) * (raio - 7); bola(c, x, y, 2.5, '#d8cfc4'); bola(c, x - 0.3, y - 0.4, 2, '#fdfaf4'); bola(c, x - 0.9, y - 1, 0.7, '#fff'); } },
  monoculo(c) { c.beginPath(); c.arc(10, -62, 7.4, 0, Math.PI * 2); c.fillStyle = 'rgba(220,240,250,.28)'; c.fill(); c.strokeStyle = '#d9a62e'; c.lineWidth = 2; c.stroke(); c.lineWidth = 1.2; c.beginPath(); c.moveTo(16.5, -58.5); c.quadraticCurveTo(24, -46, 18, -34); c.stroke(); bola(c, 18, -33, 1.6, '#d9a62e'); },
  faixa(c) {
    poligonoLocal(c, [[-25, -48], [-14, -48], [25, -21], [25, -13], [21, -13], [-25, -40]], '#e0596f'); c.strokeStyle = '#f2cc5c'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-15, -47.6); c.lineTo(25, -20.4); c.moveTo(-25, -40.6); c.lineTo(20, -13); c.stroke();
    c.fillStyle = '#ffe9a8'; for (const [x, y] of [[-14, -40.5], [-2, -32.5], [10, -24.5]]) { c.beginPath(); for (let i = 0; i < 10; i++) { const k = i % 2 ? 1.6 : 3.6, a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.fill(); }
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
  roqueiro(c) { // cacheado, preto e cheio: franja até os olhos e cachos até o ombro
    const acaso = (i) => { const v = Math.sin(i * 53.3 + 2.9) * 43758.5453; return v - Math.floor(v); };
    const preto = '#15100e', pontas = []; // [x, y, tamanho, para que lado enrola]
    // a massa do cabelo: redonda em cima, mais larga na altura dos olhos
    c.fillStyle = preto; c.beginPath(); c.moveTo(-20, -74); c.lineTo(-27, -50); c.bezierCurveTo(-40, -58, -40, -84, -31, -95); c.bezierCurveTo(-20, -112, 20, -112, 31, -95); c.bezierCurveTo(40, -84, 40, -56, 26, -47); c.lineTo(21, -74); c.closePath(); c.fill();
    for (let i = 0; i < 22; i++) { const a = Math.PI * (-0.12 + i * 0.059); bola(c, Math.cos(a) * 33, -86 - Math.sin(a) * 20, 3.4 + acaso(i) * 2, preto); } // contorno irregular
    for (const s of [-1, 1]) [[37, -74], [38, -65], [35, -56], [31, -48], [26, -43], [23, -52], [22, -61]].forEach(([x, y], i) => pontas.push([s * (x + acaso(i + s * 9) * 2 - 1), y + (s > 0 ? 3 : 0), 4.4, s]));
    [[-19, -68], [-14, -71], [-9, -67.5], [-3.5, -70.5], [2, -68], [7.5, -71], [12, -67.5], [18, -69]].forEach(([x, y], i) => pontas.push([x, y, 3.6, i % 3 ? 1 : -1]));
    c.lineCap = 'round'; for (const [x, y, r, v] of pontas) { // cada ponta é uma mecha curta que termina num gancho
      c.strokeStyle = preto; c.lineWidth = r; c.beginPath(); c.moveTo(x * 0.86, y - 13); c.quadraticCurveTo(x + v * 3.4, y - 6, x, y - 1); c.stroke();
      c.lineWidth = r * 0.55; c.beginPath(); c.arc(x - v * 1.9, y - 1.2, 2.3, v > 0 ? 0 : Math.PI, v > 0 ? Math.PI * 0.95 : Math.PI * 0.05, v < 0); c.stroke();
    }
    // brilho dos cachos: vírgulas que acompanham a queda do cabelo
    for (let i = 0; i < 74; i++) {
      const a = acaso(i) * Math.PI * 1.36 - Math.PI * 0.18, d = 0.18 + acaso(i + 100) * 0.76, x = Math.cos(a) * 34 * d, y = -83 - Math.sin(a) * 25 * d; if (y > -73 && Math.abs(x) < 23) continue;
      const r = 1.9 + acaso(i + 200) * 1.7, gira = Math.atan2(y + 104, x) + acaso(i + 300) * 1.2; c.strokeStyle = i % 4 ? '#3b2e28' : '#6a574c'; c.lineWidth = i % 4 ? 1 : 0.8; c.beginPath(); c.arc(x, y, r, gira - 1.7, gira + 1.1); c.stroke();
    }
    for (const [x, y, r, v] of pontas) { c.strokeStyle = '#4a3a32'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x * 0.88, y - 11); c.quadraticCurveTo(x + v * 2.6, y - 6, x - v * 0.4, y - 1.6); c.stroke(); }
    c.strokeStyle = preto; c.lineWidth = 0.8; for (let k = 0; k < 16; k++) { const a = Math.PI * (0.03 + k * 0.063), x = Math.cos(a) * (36 + acaso(k) * 3), y = -86 - Math.sin(a) * (23.5 + acaso(k + 30) * 3); c.beginPath(); c.arc(x, y, 1.8 + acaso(k + 60) * 1.6, a + 0.8 + acaso(k + 90) * 2, a + 4.4 + acaso(k + 90) * 2); c.stroke(); } // fios soltos
  },
  doutora(c) { // cartola rosada com galhadas e dois curativos cruzados
    for (const s of [-1, 1]) { linha(c, [[s * 17, -92], [s * 30, -97], [s * 36, -109]], '#7a4e2c', 4); linha(c, [[s * 30, -97], [s * 40, -98]], '#7a4e2c', 3.2); linha(c, [[s * 33, -103], [s * 27, -109]], '#7a4e2c', 2.8); }
    bola(c, 0, -84, 33, '#a83a5c', 6); bola(c, 0, -85.4, 32, '#d9587c', 5);
    c.beginPath(); c.moveTo(-19, -86); c.lineTo(-21, -110); c.quadraticCurveTo(0, -117, 21, -110); c.lineTo(19, -86); c.quadraticCurveTo(0, -81.5, -19, -86); c.closePath(); c.fillStyle = '#e06a8c'; c.fill();
    c.save(); c.clip(); c.fillStyle = 'rgba(120,20,55,.18)'; c.fillRect(9, -118, 14, 40); c.beginPath(); c.moveTo(-22, -86); c.quadraticCurveTo(0, -81, 22, -86); c.lineTo(22, -90); c.quadraticCurveTo(0, -85, -22, -90); c.closePath(); c.fillStyle = '#a83a5c'; c.fill(); c.restore();
    for (const g of [0.75, -0.75]) { c.save(); c.translate(0, -100); c.rotate(g); caixa(c, -10.5, -3, 21, 6, 3, '#d8c09a'); caixa(c, -10, -2.6, 20, 5.2, 2.6, '#fbefd8'); caixa(c, -3.4, -2.6, 6.8, 5.2, 0.6, '#eed9b2'); for (const x of [-1.6, 1.6]) bola(c, x, 0, 0.6, '#c2a679'); c.restore(); }
  },
  boina(c) { // de feltro, murcha e caída para um lado
    c.beginPath(); c.moveTo(-20, -83); c.bezierCurveTo(-47, -78, -46, -97, -24, -102); c.bezierCurveTo(-4, -107, 26, -101, 25, -84); c.closePath(); c.fillStyle = '#2f7d4c'; c.fill();
    c.save(); c.clip(); bola(c, -30, -79, 24, 'rgba(12,50,30,.28)', 9); bola(c, -4, -99, 19, 'rgba(255,255,255,.13)', 4.5);
    c.strokeStyle = 'rgba(12,50,30,.4)'; c.lineWidth = 1.3; c.lineCap = 'round'; for (const [x, y, k] of [[-31, -90, 9], [-24, -86, 7]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + k, y + 4, x + k * 2, y + 1); c.stroke(); } c.restore(); // dobras do lado caído
    linha(c, [[-8, -103.5], [-7, -106]], '#24633c', 2.4); caixa(c, -22, -86, 47, 4.6, 2.3, '#1f5534');
  },
  capitao(c) { // palha trançada, aba larga e fita vermelha
    bola(c, 0, -84, 36, '#b98a35', 7); bola(c, 0, -85.4, 35, '#e8c263', 6);
    c.strokeStyle = 'rgba(140,98,28,.4)'; c.lineWidth = 0.9; for (const k of [0.9, 0.76]) { c.beginPath(); c.ellipse(0, -85.4, 35 * k, 6 * k, 0, 0, Math.PI * 2); c.stroke(); }
    c.beginPath(); c.moveTo(-18, -86); c.bezierCurveTo(-19, -112, 19, -112, 18, -86); c.quadraticCurveTo(0, -82, -18, -86); c.closePath(); c.fillStyle = '#efcd74'; c.fill();
    c.save(); c.clip(); c.lineWidth = 0.8; for (let i = -5; i < 8; i++) { c.beginPath(); c.moveTo(-20, -84 - i * 4); c.lineTo(20, -88 - i * 4); c.moveTo(-20, -88 - i * 4); c.lineTo(20, -84 - i * 4); c.stroke(); }
    c.beginPath(); c.moveTo(-20, -86); c.quadraticCurveTo(0, -81, 20, -86); c.lineTo(20, -93); c.quadraticCurveTo(0, -88, -20, -93); c.closePath(); c.fillStyle = '#cf2f38'; c.fill(); c.restore();
    linha(c, [[-34, -84], [-39, -82]], '#e8c263', 1.2); linha(c, [[33, -83], [37, -80]], '#e8c263', 1.2);
  },
  quepe(c) { // boné de uniforme, com a parte de trás desfiada
    c.beginPath(); c.moveTo(-24, -82); c.lineTo(-29, -90); c.lineTo(-24, -91); c.lineTo(-29, -98); c.lineTo(-22, -98); c.lineTo(-23, -105); c.quadraticCurveTo(-4, -113, 20, -106); c.quadraticCurveTo(27, -101, 24, -92); c.lineTo(23, -82); c.closePath(); c.fillStyle = '#23272d'; c.fill();
    c.beginPath(); c.moveTo(-20, -101); c.quadraticCurveTo(2, -109, 24, -101); c.strokeStyle = '#3c434c'; c.lineWidth = 1.6; c.stroke(); caixa(c, -23, -90, 47, 7.5, 1, '#323840');
    c.beginPath(); c.moveTo(-8, -84); c.quadraticCurveTo(16, -88, 33, -80); c.quadraticCurveTo(16, -76, -6, -80); c.closePath(); c.fillStyle = '#14171b'; c.fill();
    linha(c, [[-8, -85], [24, -86.5]], '#d9a62e', 1.6); bola(c, 13, -97, 5, '#b98416'); bola(c, 13, -97, 3.8, '#f2cc5c'); poligonoLocal(c, [[13, -100], [15, -97], [13, -94], [11, -97]], '#b98416'); bola(c, -2, -98, 3, '#f2cc5c');
  },
  pinguim(c) {
    for (const s of [-1, 1]) { poligonoLocal(c, [[s * 20, -86], [s * 30, -82], [s * 27, -66], [s * 22, -70]], '#26384a'); bola(c, s * 27, -63, 3.6, '#f0a030'); } // abas viram asinhas
    c.beginPath(); c.moveTo(-26, -80); c.bezierCurveTo(-27, -117, 27, -117, 26, -80); c.closePath(); c.fillStyle = '#26384a'; c.fill();
    bola(c, -7, -92, 9, '#fff', 9.5); bola(c, 7, -92, 9, '#fff', 9.5); bola(c, 0, -85, 13, '#fff', 5.5);
    for (const s of [-1, 1]) { bola(c, s * 7, -94, 2.8, '#17202a'); bola(c, s * 7 + 0.9, -95, 0.9, '#fff'); bola(c, s * 13, -88, 2.4, 'rgba(240,138,150,.7)', 1.6); } poligonoLocal(c, [[-5, -91], [5, -91], [0, -85]], '#f0a030');
    linha(c, [[-1, -107], [-4, -113]], '#26384a', 2.2); linha(c, [[1, -107], [4, -114]], '#26384a', 2.2); caixa(c, -27, -84, 54, 5.5, 2.7, '#e9f1f4');
  },
  embrulho(c) { // fita larga descendo pelos lados e um laço enorme no alto
    for (const s of [-1, 1]) { poligonoLocal(c, [[s * 5, -90], [s * 27, -72], [s * 32, -56], [s * 25, -60], [s * 20, -55], [s * 15, -72]], '#a8202b'); }
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(0, -91); c.bezierCurveTo(s * 7, -119, s * 38, -115, s * 32, -95); c.bezierCurveTo(s * 32, -82, s * 12, -82, 0, -91); c.closePath(); c.fillStyle = '#d9323c'; c.fill();
      c.beginPath(); c.ellipse(s * 21, -98, 7.5, 4.6, s * -0.3, 0, Math.PI * 2); c.fillStyle = '#8f1a24'; c.fill(); c.strokeStyle = '#f2cc5c'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(s * 3, -94); c.bezierCurveTo(s * 10, -115, s * 34, -112, s * 29.5, -96); c.stroke();
    }
    caixa(c, -7, -98, 14, 14, 5, '#d9323c'); caixa(c, -7, -92.4, 14, 2.4, 1, '#f2cc5c');
  },
  iglu(c) {
    c.beginPath(); c.moveTo(-29, -80); c.bezierCurveTo(-29, -119, 29, -119, 29, -80); c.closePath(); c.fillStyle = '#eaf6fb'; c.fill();
    c.save(); c.clip(); c.strokeStyle = '#a9cfe0'; c.lineWidth = 1.5; for (const [y, d] of [[-88, 0], [-96, 6], [-103, 0]]) { c.beginPath(); c.moveTo(-30, y); c.quadraticCurveTo(0, y - 3, 30, y); c.stroke(); for (let x = -36 + d; x < 36; x += 12) { c.beginPath(); c.moveTo(x, y); c.lineTo(x * 1.04, y + 8); c.stroke(); } } c.fillStyle = 'rgba(120,175,205,.22)'; c.fillRect(12, -120, 20, 42); c.restore();
    c.beginPath(); c.moveTo(-13, -79); c.lineTo(-13, -87); c.arc(0, -87, 13, Math.PI, 0); c.lineTo(13, -79); c.closePath(); c.fillStyle = '#d2eaf4'; c.fill(); c.strokeStyle = '#a9cfe0'; c.stroke();
    c.beginPath(); c.moveTo(-8, -79); c.lineTo(-8, -86); c.arc(0, -86, 8, Math.PI, 0); c.lineTo(8, -79); c.closePath(); c.fillStyle = '#23465a'; c.fill(); bola(c, 0, -82, 5, 'rgba(255,190,90,.75)', 3.4); // luzinha acesa lá dentro
  },
  seta(c) { // pintada no corpo: desce do tampo até o meio dos olhos
    c.beginPath(); c.moveTo(-4.6, -82); c.lineTo(5.6, -82); c.lineTo(5.6, -71.5); c.lineTo(9, -71.5); c.lineTo(0.5, -61.5); c.lineTo(-8, -71.5); c.lineTo(-4.6, -71.5); c.closePath(); c.fillStyle = '#4fa8dc'; c.fill(); c.strokeStyle = '#2b78ab'; c.lineWidth = 1; c.lineJoin = 'round'; c.stroke();
  },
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
// 'seria' e 'grito' (das poses) deixam os olhos abertos e mudam testa e boca.
function desenharCara(c, m, cara, ms) {
  if (cara === 'seria' || cara === 'grito') {
    for (const [x, s] of [[-9, 1], [10, -1]]) { caixa(c, x - 6, -72.6, 12, 5.4, 2, m.claro); linha(c, [[x - s * 5, -71.4], [x + s * 4.4, -67]], '#4a2c18', 2.6); }
    bola(c, 0.5, -53.8, 7.6, m.claro, 4.7);
    if (cara === 'seria') linha(c, [[-4, -53.4], [5, -54]], '#5a1e1e', 2.1);
    else { bola(c, 0.5, -53.6, 6, '#5a1e1e', 3.9 + Math.sin(ms / 30) * 0.4); bola(c, 0.5, -51.6, 3.4, '#e66b6b', 1.5); caixa(c, -3.6, -57.2, 8.2, 1.7, 0.6, '#fff'); }
    return;
  }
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

// Uma imagem escondida, na escala e, com o que pintar(c) desenhar.
function folhaDe(e, pintar) {
  const img = document.createElement('canvas');
  img.width = LARG * e; img.height = ALT * e;
  const c = img.getContext('2d');
  c.scale(e, e); c.translate(PE_X, PE_Y); pintar(c);
  return img;
}
// O fogo em 16 quadros, como um desenho animado. Cada um é pintado na primeira
// vez em que aparece e serve para todo mundo que estiver em chamas.
const QUADROS = 16, fogo = new Map();
function fogoPronto(t, escala, frente) {
  const e = Math.ceil(escala * 2) / 2, n = Math.floor(t / VOLTA_DO_FOGO * QUADROS) % QUADROS, chave = `${n}|${frente}|${e}`;
  if (!fogo.has(chave)) { if (fogo.size > 160) fogo.clear(); fogo.set(chave, folhaDe(e, (c) => chamas(c, n / QUADROS * VOLTA_DO_FOGO, frente))); }
  return fogo.get(chave);
}

function corpoPronto(av, escala) {
  const e = Math.ceil(escala * 2) / 2; // arredonda para reaproveitar
  const chave = `${av.madeira}|${av.rosto}|${av.gorro}|${av.roupa}|${av.acessorio}|${e}`;
  let pronto = cache.get(chave);
  if (!pronto) {
    const folha = (pintar) => folhaDe(e, pintar);
    pronto = {
      atras: ATRAS[av.acessorio] ? folha((c) => ATRAS[av.acessorio](c)) : null,
      frente: SOBRE_O_ROSTO.has(av.acessorio) ? folha((c) => ACESSORIOS[av.acessorio](c)) : null,
      corpo: folha((c) => { desenharTronco(c, av); ROUPAS[av.roupa]?.(c); if (!SOBRE_O_ROSTO.has(av.acessorio)) ACESSORIOS[av.acessorio](c); if (av.gorro === 'rena') bola(c, 0.5, -57, 2.8, '#e0313b'); }),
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
//   emote: { nome, ms, dado } do gesto que está fazendo (ver emotes.js)
//   item: utensílio na mão; uso: há quantos ms está sendo usado (-1 = não está)
//   susto: 0 a 1, o pulinho de quem ouviu a corneta
//   tocando: o batuque do tambor (ver batuque.js). Aqui sai o corpo, sem os braços;
//     desenharBatida os põe depois, por cima do tambor
//   mao:  embrulho que está segurando; trofeu: ergue o troféu com o outro braço (true, ou o tipo de um troféu especial)
export function desenharAvatar(c, av, x, y, { fase = 0, passada = fase ? 1 : 0, dir = 1, inclina = passada * 0.05, t = 0, semente = 0, escala = 1, porta = 0, remexer = 0, mao = null, trofeu = false, patina = 0, assado = -1, nevado = 0, emote = null, item = null, uso = -1, susto = 0, tocando = null, soBracos = false, sombra = true } = {}) {
  const { luva, bota } = OPCOES.cor[av.cor] ?? OPCOES.cor.classica, membro = OPCOES.madeira[av.madeira].braco ?? '#5a3820';
  // Todo braço passa por aqui. O caminho começa no ombro: a manga curta é um
  // tracejado que só pinta o começo dele.
  const { manga, curta } = OPCOES.roupa[av.roupa] ?? {};
  const riscarBraco = (caminho) => {
    c.beginPath(); caminho(); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = membro; c.lineWidth = 4.5; c.stroke();
    if (!manga) return;
    c.strokeStyle = manga; c.lineWidth = curta ? 8.5 : 7; if (curta) { c.lineCap = 'butt'; c.setLineDash([11, 999]); } c.stroke(); c.setLineDash([]);
  };
  const bracoReto = (pontos) => riscarBraco(() => pontos.forEach((p) => c.lineTo(...p)));
  // Toda mão passa por aqui: luva, punho e a peça de braço, se houver. punho é a
  // altura dele em relação à mão (0 = não aparece); (ex, ey) é o cotovelo.
  // Relógio e manopla são só da mão esquerda; as luvas explosivas são um par.
  const mostrarMao = (lado, mx, my, raio, punho, ex, ey) => {
    if (lado < 0 && av.acessorio === 'manopla') { vestirNoBraco(c, 'manopla', mx, my, ex, ey); return; }
    if (av.acessorio === 'granada') vestirNoBraco(c, 'granada', mx, my, ex, ey);
    bola(c, mx, my, raio, luva);
    if (punho && av.acessorio !== 'granada') caixa(c, mx - 4.5, my + punho - 1.5, 9, 3, 1.5, '#f6ecd8');
    if (lado < 0 && av.acessorio === 'relogio') { if (punho) relogio(c, mx, my + punho + Math.sign(punho) * 2); else relogio(c, mx - 6.5, my - 0.5); } // sem punho, o braço vem deitado
  };
  if (soBracos) { // por cima do tambor: braços, baquetas e mãos
    c.save(); c.translate(x, y); c.scale(Math.abs(dir) < 0.12 ? 0.12 : dir, 1); c.translate(0, -tocando.pulo);
    tocando.maos.forEach((m, i) => {
      const lado = i ? 1 : -1, ombro = -45 + tocando.agacha, ex = lado * 42, ey = (ombro + m.y) / 2 + 7;
      riscarBraco(() => { c.moveTo(lado * 23, ombro); c.quadraticCurveTo(ex, ey, m.x, m.y); });
      if (tocando.segura) {
        const cabo = [m.x - (m.pontaX - m.x) * 0.25, m.y - (m.pontaY - m.y) * 0.25];
        linha(c, [cabo, [m.pontaX, m.pontaY]], '#8a5a34', 3.8); linha(c, [cabo, [m.pontaX, m.pontaY]], '#d9a066', 2.2); bola(c, m.pontaX, m.pontaY, 3.4, '#f6ecd8');
      }
      mostrarMao(lado, m.x, m.y, 5.4, m.y < -55 ? 4.5 : -4.5, ex, ey);
    });
    c.restore(); return;
  }
  const gesto = emote ? EMOTES[emote.nome].pose(emote.ms, emote.dado) : tocando;
  if (tocando && !emote) inclina = tocando.inclina;
  if (emote) {
    // entra e sai do gesto aos poucos, para não dar tranco
    const k = Math.min(1, emote.ms / 160, (EMOTES[emote.nome].dura - emote.ms) / 200);
    fase = gesto.fase ?? 0; passada = (gesto.passada ?? 0) * k; inclina = (gesto.inclina ?? 0) * k; x += ((gesto.lado ?? 0) + (gesto.avanca ?? 0) * Math.sign(dir)) * k; // lado: sempre à direita; avanca: para onde ele olha
    if (gesto.vira) dir *= gesto.vira >= 0 ? 1 : -1;
    gesto.pulo = (gesto.pulo ?? 0) * k;
    gesto.maos = gesto.maos.map((m, i) => { const solta = [(i ? 1 : -1) * 35, -25]; return m && [solta[0] + (m[0] - solta[0]) * k, solta[1] + (m[1] - solta[1]) * k]; });
    gesto.agacha = (gesto.agacha ?? 0) * k;
    gesto.pes &&= gesto.pes.map(([px, py], i) => { const parado = i ? 10 : -10; return [parado + (px - parado) * k, py * k]; });
  }
  // O corpo sobe quando uma perna passa pela outra e desce quando o pé encosta.
  const passo = Math.cos(fase) * passada, pulo = Math.abs(Math.sin(fase)) * 4 * passada;
  const respira = t ? Math.sin(t / 620 + semente) * (1 - passada) : 0;
  c.save();
  c.translate(x, y);
  c.fillStyle = 'rgba(18,56,41,.22)';
  if (sombra) { c.beginPath(); c.ellipse(2, 0, Math.max(9, 28 - pulo - (gesto?.pulo ?? 0) * 0.4), Math.max(2.5, 7 - pulo * 0.3 - (gesto?.pulo ?? 0) * 0.1), 0, 0, Math.PI * 2); c.fill(); }
  if (emote) soltarEmote(c, emote, dir, 'fundo');
  c.scale(Math.abs(dir) < 0.12 ? 0.12 : dir, 1);
  if (gesto) c.translate(0, -gesto.pulo); // o boneco sai do chão, a sombra fica
  if (gesto?.roda) { c.translate(0, -46); c.rotate(gesto.roda); c.translate(0, 46); }
  if (susto) c.translate(0, -Math.sin(susto * Math.PI) * 17);

  // Cada pé passa meia volta no chão, indo para trás, e meia volta no ar, indo
  // para a frente. O outro faz o mesmo com meia volta de atraso.
  const sentado = assado >= 0;
  if (sentado) { caixa(c, -21, -15, 42, 16, 5, '#7b4a2a'); bola(c, 0, -14, 21, '#d8b77c', 5); }
  if (gesto?.pes && !sentado) gesto.pes.forEach(([px, py], i) => { // pose: cada pé tem lugar certo, e a perna sai do corpo inclinado
    const h = i ? 10 : -10, hx = h * Math.cos(inclina) + 14 * Math.sin(inclina), hy = gesto.agacha - 14 * Math.cos(inclina) + h * Math.sin(inclina);
    c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo((hx + px) / 2 + (i ? 5 : -5), (hy + py) / 2 - 3, px, py - 6); c.strokeStyle = membro; c.lineWidth = 5; c.lineCap = 'round'; c.stroke();
    caixa(c, px - 6, py - 8, 13, 7, 3, bota); caixa(c, px - 7, py - 2.5, 15, 2.5, 1.2, '#f6ecd8');
  });
  else for (const [px, f] of sentado ? [] : [[-10, fase], [10, fase + Math.PI]]) {
    if (patina > 0.05 && px < 0) { // o pé de trás sai do gelo
      const a = patina * 13;
      c.beginPath(); c.moveTo(px, -15); c.quadraticCurveTo(px - a * 0.6, -10, px - a * 1.3, -6 - a * 0.6); c.strokeStyle = membro; c.lineWidth = 5; c.lineCap = 'round'; c.stroke();
      c.save(); c.translate(px - a * 1.4, -a * 0.6); c.rotate(patina * 0.5); caixa(c, -6, -8, 13, 7, 3, bota); caixa(c, -7, -2.5, 15, 2.5, 1.2, '#f6ecd8'); c.restore();
      continue;
    }
    const frente = Math.cos(f) * 9 * passada, ergue = Math.max(0, -Math.sin(f)) * 9 * passada;
    c.beginPath(); c.moveTo(px, -15 - pulo);
    c.quadraticCurveTo(px + frente * 0.5 + ergue * 0.7, -11 - ergue, px + frente, -6 - ergue);
    c.strokeStyle = membro; c.lineWidth = 5; c.lineCap = 'round'; c.stroke();
    c.save(); c.translate(px + frente, -ergue); c.rotate(ergue ? Math.cos(f) * -0.35 * passada : 0);
    caixa(c, -6, -8, 13, 7, 3, bota); caixa(c, -7, -2.5, 15, 2.5, 1.2, '#f6ecd8');
    c.restore();
  }

  // Estica no alto, amassa no chão: é o que dá peso ao boneco.
  const estica = (Math.abs(Math.sin(fase)) - 0.5) * 0.045 * passada + respira * 0.011;
  c.translate(0, (gesto?.agacha ?? 0) - pulo);
  c.rotate(inclina + passo * 0.025 + (remexer ? Math.sin(remexer * 0.8) * 0.035 : 0));
  c.scale(1 - estica, 1 + estica);
  // Os dois braços são iguais e saem de trás do corpo. Só passam para a frente
  // quando fazem alguma coisa: mexer no armário ou segurar o presente.
  const braco = (lado, s) => {
    const mx = lado * (35 + patina * 9) + s * 6, my = -25 - Math.abs(s) * 4 + respira - patina * (20 + Math.sin(t / 260 + lado) * 4);
    bracoReto([[lado * 23, -45], [lado * 32 + s * 2, -36], [mx, my]]);
    mostrarMao(lado, mx, my + 2, 5, -4.5, lado * 32 + s * 2, -36);
  };
  const pega = item && !mao && !trofeu && !remexer && !sentado && !porta ? poseDoItem(item, uso, gesto?.maos[1]) : null;
  const maosDoGesto = () => {
    if (!gesto || remexer || gesto === tocando) return;
    gesto.maos.forEach((m, i) => {
      if (!m || (i && (mao || trofeu || pega))) return;
      const lado = i ? 1 : -1, alto = m[1] < -55, canto = gesto.cotovelos?.[i]; // erguida, o cotovelo abre para fora
      const [ex, ey] = canto ?? (alto ? [lado * 40, -50] : [lado * 36, -34]);
      riscarBraco(() => { c.moveTo(lado * 23, -45); if (canto) { c.lineTo(ex, ey); c.lineTo(...m); } else c.quadraticCurveTo(ex, ey, m[0], m[1]); });
      for (const a of gesto.dedos?.[i] ?? []) linha(c, [m, [m[0] + Math.cos(a) * 11, m[1] + Math.sin(a) * 11]], luva, 3.6);
      mostrarMao(lado, m[0], m[1], 5.6, gesto.dedos?.[i] ? 0 : alto ? 4.5 : -4.5, ex, ey);
    });
  };
  const livre = (i) => !gesto?.maos[i]; // braço que não está no gesto balança normalmente
  const { corpo, gorro, atras, frente } = corpoPronto(av, escala);
  if (atras) { // capa e asas mexem um pouco sozinhas, e mais quando a pessoa anda
    c.save(); c.translate(0, -48); c.scale(1 + (t ? Math.sin(t / 380 + semente) * 0.05 : 0) + Math.sin(fase * 2) * 0.07 * passada, 1); c.translate(0, 48);
    c.drawImage(atras, -PE_X, -PE_Y, LARG, ALT); c.restore();
  }
  if (av.madeira === 'fogo') c.drawImage(fogoPronto(t + Math.abs(semente) * 700, escala, false), -PE_X, -PE_Y, LARG, ALT);
  if (gesto?.atras) maosDoGesto();
  if (!remexer) { if (livre(0)) braco(-1, -passo); if (!mao && !trofeu && !sentado && !pega && livre(1)) braco(1, passo); }
  c.drawImage(corpo, -PE_X, -PE_Y, LARG, ALT);
  if (gesto?.cara) desenharCara(c, OPCOES.madeira[av.madeira], gesto.cara, emote?.ms ?? gesto.ms);
  else if (t && (t + semente * 900) % 3900 < 130) { // piscada
    for (const ox of [-9, 10]) { bola(c, ox, -62, 4.8, OPCOES.madeira[av.madeira].claro, 5.4); linha(c, [[ox - 3.5, -61], [ox + 3.5, -61]], '#4a2c18', 1.5); }
  }
  if (av.madeira === 'fogo') c.drawImage(fogoPronto(t + Math.abs(semente) * 700, escala, true), -PE_X, -PE_Y, LARG, ALT);
  if (frente) c.drawImage(frente, -PE_X, -PE_Y, LARG, ALT);
  if (gorro) { // o gorro atrasa um pouco em relação ao corpo
    c.save(); c.translate(0, -83); c.rotate(Math.max(-0.2, Math.min(0.2, -inclina * 0.9)) + Math.sin(fase * 2) * 0.035 * passada + respira * 0.012); c.translate(0, 83);
    c.drawImage(gorro, -PE_X, -PE_Y, LARG, ALT); c.restore();
  }
  if (porta > 0) desenharPortasAbertas(c, OPCOES.madeira[av.madeira], porta);
  if (remexer) {
    // as duas mãos somem e aparecem na abertura, cada uma no seu ritmo
    for (const s of [-1, 1]) {
      const hx = s * (5 + Math.sin(remexer + s) * 5), hy = -33 + Math.cos(remexer * 1.3 + s * 2) * 7;
      bracoReto([[s * 25, -45], [s * 27, -32], [hx, hy]]);
      mostrarMao(s, hx, hy, 5, 0, s * 27, -32);
    }
  } else {
    if (mao) {
      bracoReto([[26, -45], [33, -37], [35, -30]]);
      if (av.acessorio === 'granada') vestirNoBraco(c, 'granada', 35, -28.5, 31, -42); // atrás do embrulho
      c.save(); c.translate(36, -31 + passo); c.rotate(-inclina); c.scale(0.36, 0.36); desenharPresente(c, mao, 0, 0); c.restore();
      bola(c, 35, -28.5, 5, luva);
    }
    if (trofeu) {
      riscarBraco(() => { c.moveTo(26, -45); c.quadraticCurveTo(40, -52, 42, -70); });
      desenharTrofeu(c, 42, -73, trofeu === true ? 0.27 : 0.32, trofeu); mostrarMao(1, 42, -72, 5, 4.5, 40, -52);
    }
  }
  if (!gesto?.atras) maosDoGesto(); // sempre na frente, menos nas poses de braço para trás
  if (pega) { // o objeto e, por cima dele, a mão que o segura
    pega.mao = [pega.mao[0] + passo * 2, pega.mao[1] + Math.abs(passo) * -3 + respira];
    const [hx, hy] = pega.mao, alto = hy < -55;
    const { cobreMao } = UTENSILIOS[item];
    if (!cobreMao) desenharItem(c, item, uso, pega);
    riscarBraco(() => { c.moveTo(23, -45); c.quadraticCurveTo(alto ? 40 : 34, alto ? -48 : -35, hx, hy); });
    if (cobreMao && av.acessorio === 'granada') vestirNoBraco(c, 'granada', hx, hy, alto ? 40 : 30, alto ? -48 : -35);
    if (cobreMao) desenharItem(c, item, uso, pega); // a mão está dentro: só o braço aparece, por trás
    else mostrarMao(1, hx, hy, 5.6, alto ? 4.5 : -5.5, alto ? 40 : 34, alto ? -48 : -35);
  }
  if (sentado) {
    for (const px of [-10, 10]) { caixa(c, px - 3, -14, 6, 9, 2, membro); caixa(c, px - 7, -7, 14, 7, 3, bota); caixa(c, px - 8, -1.5, 16, 2.5, 1.2, '#f6ecd8'); }
    // o graveto estica até o fogo e, quando fica dourado, vai para a boca
    const come = Math.min(1, Math.max(0, assado - 1) * 3), hx = 36 - come * 12, hy = -34 - come * 12, px = 68 - come * 60, py = -44 - come * 10;
    bracoReto([[24, -44], [33, -41], [hx, hy]]);
    linha(c, [[hx - 3, hy + 2], [px, py]], '#8a5a34', 2.4);
    if (assado < 1.4) {
      const q = Math.min(1, assado), cor = `rgb(${255 - q * 45},${250 - q * 105},${240 - q * 170})`;
      caixa(c, px - 6, py - 5.5, 12, 11, 3.5, cor); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(px - 3, py - 3.5, 3, 2);
    }
    mostrarMao(1, hx, hy, 5, 0, 33, -41);
  }
  if (nevado > 0) { // derrete de cima para baixo
    c.globalAlpha = Math.min(1, nevado * 2);
    const topo = av.gorro === 'nenhum' || av.gorro === 'seta' ? -84 : -106, n = 0.4 + nevado * 0.6;
    bola(c, 0, topo, 19 * n, '#fafdfb', 8 * n); bola(c, -9, topo + 3, 10 * n, '#fafdfb', 7 * n); bola(c, 11, topo + 3, 9 * n, '#eef6f2', 6 * n);
    for (const [x, y, g] of [[-20, -80, 9], [19, -79, 9], [-13, -52, 5], [14, -46, 6], [4, -70, 4]]) bola(c, x, y, g * n, '#fafdfb', g * n * 0.7);
    c.globalAlpha = 1;
  }
  c.restore();
  if (susto) { c.font = '800 24px "DM Sans", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#f6ecd8'; c.fillStyle = '#c8323a'; c.strokeText('!', x - 34, y - 104); c.fillText('!', x - 34, y - 104); }
  if (emote) { c.save(); c.translate(x, y); soltarEmote(c, emote, dir); c.restore(); }
}

// Segunda metade de quem toca tambor (a primeira é o desenharAvatar com "tocando").
export const desenharBatida = (c, av, x, y, dir, tocando) => desenharAvatar(c, av, x, y, { dir, tocando, soBracos: true });
