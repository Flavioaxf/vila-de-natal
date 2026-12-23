// PRESENTE — a caixa que cada um monta para o amigo secreto.
// Mesma ideia do avatar.js: viaja só { formato, papel, estampa, fita, laco, enfeite }, e o
// desenho é refeito em cada navegador. (0, 0) é o chão, no meio da caixa.

export const EMBRULHO = {
  formato: {
    cubo:    { nome: 'Quadrada', l: 78, a: 64 },
    larga:   { nome: 'Larga', l: 100, a: 44 },
    alta:    { nome: 'Alta', l: 54, a: 86 },
    armario: { nome: 'Armarinho', l: 64, a: 82 },
    mini:    { nome: 'Pequenina', l: 46, a: 40 },
    gigante: { nome: 'Gigante', l: 104, a: 88 },
  },
  papel: {
    vermelho: { nome: 'Vermelho', cor: '#c8323a', sombra: '#97222b' },
    verde:    { nome: 'Verde', cor: '#3b8a5a', sombra: '#27623f' },
    creme:    { nome: 'Creme', cor: '#f6ecd8', sombra: '#d3c3a2' },
    azul:     { nome: 'Azul', cor: '#4d7fa1', sombra: '#31566f' },
    rosa:     { nome: 'Rosa', cor: '#e59a9d', sombra: '#b96d72' },
    roxo:     { nome: 'Roxo', cor: '#7f5a92', sombra: '#583c68' },
    pardo:    { nome: 'Papel pardo', cor: '#c49a66', sombra: '#957044' },
    amarelo:  { nome: 'Amarelo', cor: '#ecc24f', sombra: '#b88f28' },
    laranja:  { nome: 'Laranja', cor: '#e0823d', sombra: '#ab5c22' },
    turquesa: { nome: 'Turquesa', cor: '#4fa39c', sombra: '#2f726d' },
    preto:    { nome: 'Preto', cor: '#3a4044', sombra: '#212528' },
  },
  estampa: {
    lisa:    { nome: 'Lisa' },
    listras: { nome: 'Listras' },
    bolinhas:{ nome: 'Bolinhas' },
    xadrez:  { nome: 'Xadrez' },
    flocos:  { nome: 'Flocos de neve' },
    estrelas:{ nome: 'Estrelas' },
    coracoes:{ nome: 'Corações' },
    ondas:   { nome: 'Ondas' },
    bengalas:{ nome: 'Bengalas doces' },
  },
  fita: {
    dourada:  { nome: 'Dourada', cor: '#e8b23a', sombra: '#b8892e' },
    vermelha: { nome: 'Vermelha', cor: '#d63b44', sombra: '#97222b' },
    branca:   { nome: 'Branca', cor: '#ffffff', sombra: '#cfd8d3' },
    verde:    { nome: 'Verde', cor: '#2f7a4b', sombra: '#1f5434' },
    azul:     { nome: 'Azul', cor: '#5ab4dc', sombra: '#3580a3' },
    rosa:     { nome: 'Rosa', cor: '#f08ab0', sombra: '#bd5c82' },
    roxa:     { nome: 'Roxa', cor: '#8f6fc0', sombra: '#614690' },
    preta:    { nome: 'Preta', cor: '#33393d', sombra: '#15181a' },
  },
  laco: {
    classico: { nome: 'Laço clássico' },
    duplo:    { nome: 'Laço duplo' },
    flor:     { nome: 'Laço em flor' },
    no:       { nome: 'Só um nó' },
  },
  enfeite: {
    nenhum:   { nome: 'Sem enfeite' },
    azevinho: { nome: 'Azevinho' },
    sino:     { nome: 'Sininho' },
    estrela:  { nome: 'Estrela' },
    bengala:  { nome: 'Bengala doce' },
    etiqueta: { nome: 'Etiqueta' },
  },
};

const PADRAO = { formato: 'cubo', papel: 'vermelho', estampa: 'lisa', fita: 'dourada', laco: 'classico', enfeite: 'nenhum' };

export function normalizarEmbrulho(e) {
  const limpo = {};
  for (const parte of Object.keys(EMBRULHO)) limpo[parte] = Object.hasOwn(EMBRULHO[parte], e?.[parte]) ? e[parte] : PADRAO[parte];
  return limpo;
}
export function embrulhoAleatorio() {
  return Object.fromEntries(Object.entries(EMBRULHO).map(([parte, o]) => { const k = Object.keys(o); return [parte, k[Math.floor(Math.random() * k.length)]]; }));
}

const ESTAMPAS = {
  lisa() {},
  listras(c, l, a) {
    c.lineWidth = 6;
    for (let x = -l - a; x < l + a; x += 17) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + a, -a); c.stroke(); }
  },
  bolinhas(c, l, a) {
    for (let y = -6, i = 0; y > -a; y -= 12, i++) for (let x = -l / 2 + (i % 2 ? 4 : 11); x < l / 2; x += 14) { c.beginPath(); c.arc(x, y, 3, 0, Math.PI * 2); c.fill(); }
  },
  xadrez(c, l, a) {
    c.globalAlpha *= 0.65;
    for (let x = -l / 2 + 4; x < l / 2; x += 18) c.fillRect(x, -a, 8, a);
    for (let y = -14; y > -a - 8; y -= 18) c.fillRect(-l / 2, y, l, 8);
  },
  flocos(c, l, a) {
    c.lineWidth = 1.6;
    for (let y = -11, i = 0; y > -a; y -= 20, i++) for (let x = -l / 2 + (i % 2 ? 9 : 20); x < l / 2; x += 23) {
      for (let g = 0; g < 3; g++) { const s = Math.sin((g * Math.PI) / 3) * 6, k = Math.cos((g * Math.PI) / 3) * 6; c.beginPath(); c.moveTo(x - k, y - s); c.lineTo(x + k, y + s); c.stroke(); }
    }
  },
};

// Estampas de figurinhas: uma grade desencontrada com o mesmo desenho.
const espalhar = (c, l, a, dx, dy, desenho) => { for (let y = -11, i = 0; y > -a - 4; y -= dy, i++) for (let x = -l / 2 + (i % 2 ? dx * 0.45 : dx * 0.95); x < l / 2 + 4; x += dx) { c.save(); c.translate(x, y); desenho(c); c.restore(); } };
function pontasDeEstrela(c, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.46 : r, g = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(Math.cos(g) * q, Math.sin(g) * q); } c.closePath(); c.fill(); }
Object.assign(ESTAMPAS, {
  estrelas: (c, l, a) => espalhar(c, l, a, 20, 16, () => pontasDeEstrela(c, 5.4)),
  coracoes: (c, l, a) => espalhar(c, l, a, 20, 16, () => { c.beginPath(); c.moveTo(0, 5); c.bezierCurveTo(-9, -1, -4, -8, 0, -2.6); c.bezierCurveTo(4, -8, 9, -1, 0, 5); c.fill(); }),
  ondas(c, l, a) { c.lineWidth = 3.4; for (let y = -4; y > -a - 8; y -= 12) { c.beginPath(); for (let x = -l / 2 - 2; x <= l / 2 + 2; x += 3) c.lineTo(x, y + Math.sin(x / 5) * 3); c.stroke(); } },
  bengalas(c, l, a) { c.lineWidth = 2.8; c.lineCap = 'round'; espalhar(c, l, a, 21, 20, () => { c.rotate(0.3); c.beginPath(); c.moveTo(0, 7); c.lineTo(0, -3); c.arc(3.2, -3, 3.2, Math.PI, Math.PI * 2.05); c.stroke(); }); },
});

// Papelão da caixa antes de ser embrulhada.
const PAPELAO = { cor: '#c9a273', sombra: '#9a7549' };
const LADO = 11; // quanto da lateral aparece

function frente(c, emb, papel, estampa) {
  const { l, a } = EMBRULHO.formato[emb.formato];
  c.fillStyle = papel.sombra; c.beginPath(); c.moveTo(l / 2 - 2, 0); c.lineTo(l / 2 + LADO, -8); c.lineTo(l / 2 + LADO, -a - 6); c.lineTo(l / 2 - 2, -a); c.fill();
  // a estampa é recortada (clip) para não vazar da caixa
  c.save();
  c.beginPath(); c.roundRect(-l / 2, -a, l, a, 3); c.clip();
  c.fillStyle = papel.cor; c.fillRect(-l / 2, -a, l, a);
  c.globalAlpha = 0.5; c.fillStyle = c.strokeStyle = papel === EMBRULHO.papel.creme ? '#c8323a' : '#fff6e2';
  ESTAMPAS[estampa](c, l, a);
  c.restore();
  if (emb.formato === 'armario') { // duas portas e puxadores, em homenagem ao Armando
    c.strokeStyle = papel.sombra; c.lineWidth = 3;
    for (const s of [-1, 1]) {
      c.strokeRect(s > 0 ? 9 : -l / 2 + 5, -a + 20, l / 2 - 14, a - 27);
      c.fillStyle = '#e8c46a'; c.beginPath(); c.arc(s * 13, -a * 0.42, 3, 0, Math.PI * 2); c.fill();
    }
  }
}

function tampa(c, emb, papel) {
  const { l, a } = EMBRULHO.formato[emb.formato];
  c.fillStyle = papel.sombra; c.beginPath(); c.moveTo(l / 2 + 3, -a + 7); c.lineTo(l / 2 + LADO + 4, -a - 1); c.lineTo(l / 2 + LADO + 4, -a - 14); c.lineTo(l / 2 + 3, -a - 7); c.fill();
  c.fillStyle = papel.cor; c.beginPath(); c.roundRect(-l / 2 - 4, -a - 7, l + 8, 14, 3); c.fill();
}

// Uma alça do laço, deitada para o lado s.
function alca(c, fita, s) {
  c.fillStyle = fita.cor; c.beginPath(); c.moveTo(0, -3); c.bezierCurveTo(s * 9, -26, s * 32, -20, s * 24, -7); c.quadraticCurveTo(s * 15, 1, 0, -3); c.fill();
  c.fillStyle = fita.sombra; c.beginPath(); c.ellipse(s * 15, -10, 5, 2.6, s * -0.5, 0, Math.PI * 2); c.fill();
}
const pontas = (c, fita) => { c.fillStyle = fita.sombra; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -2); c.lineTo(s * 17, 7); c.lineTo(s * 9, 9); c.fill(); } };
const LACOS = {
  classico(c, fita) { pontas(c, fita); alca(c, fita, -1); alca(c, fita, 1); },
  duplo(c, fita) { pontas(c, fita); for (const s of [-1, 1]) { c.save(); c.translate(0, -3); c.rotate(s * -0.62); c.scale(0.9, 0.9); alca(c, fita, s); c.restore(); } alca(c, fita, -1); alca(c, fita, 1); },
  flor(c, fita) {
    for (const [n, d, cor, giro] of [[8, 13, fita.sombra, 0.4], [7, 9.5, fita.cor, 0], [5, 4.5, fita.sombra, 0.3]]) for (let i = 0; i < n; i++) { const a = giro + (i / n) * Math.PI * 2; c.save(); c.translate(Math.cos(a) * d, -9 + Math.sin(a) * d * 0.72); c.rotate(a); c.beginPath(); c.ellipse(0, 0, 8, 4.8, 0, 0, Math.PI * 2); c.fillStyle = cor; c.fill(); c.restore(); }
    c.translate(0, -5);
  },
  no(c, fita) { c.fillStyle = fita.cor; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -6); c.lineTo(s * 21, -13); c.lineTo(s * 17, -7); c.lineTo(s * 21, -2); c.closePath(); c.fill(); } },
};
// O que vai preso no nó. Origem no nó; pende para a frente da caixa.
const ENFEITES = {
  nenhum() {},
  azevinho(c) { for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.rotate(0.35); c.beginPath(); c.moveTo(0, 2); c.quadraticCurveTo(5, -4, 9, 0); c.quadraticCurveTo(13, -4, 21, 3); c.quadraticCurveTo(13, 9, 9, 6); c.quadraticCurveTo(5, 10, 0, 2); c.fillStyle = '#2a6b4a'; c.fill(); c.strokeStyle = '#fff6e2'; c.lineWidth = 1; c.stroke(); c.restore(); } for (const [x, y] of [[-3.5, 0], [3.5, 0], [0, 5]]) { c.beginPath(); c.arc(x, y, 3.6, 0, Math.PI * 2); c.fillStyle = '#e0313b'; c.fill(); } },
  sino(c) { c.fillStyle = '#b8892e'; c.beginPath(); c.arc(0, 20, 3.4, 0, Math.PI * 2); c.fill(); c.fillStyle = '#f2cc5c'; c.strokeStyle = '#b8892e'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-11, 18); c.quadraticCurveTo(-7, 15, -7, 8); c.quadraticCurveTo(-6, 0, 0, 0); c.quadraticCurveTo(6, 0, 7, 8); c.quadraticCurveTo(7, 15, 11, 18); c.closePath(); c.fill(); c.stroke(); },
  estrela(c) { c.save(); c.translate(0, 9); c.fillStyle = '#b8892e'; pontasDeEstrela(c, 14.5); c.fillStyle = '#ffd75e'; pontasDeEstrela(c, 12); c.restore(); },
  bengala(c) { c.save(); c.translate(0, 4); c.rotate(0.35); const curva = () => { c.beginPath(); c.moveTo(0, 24); c.lineTo(0, 2); c.arc(6, 2, 6, Math.PI, Math.PI * 2.08); }; c.lineCap = 'round'; c.lineWidth = 6.4; c.strokeStyle = '#c9b8a0'; curva(); c.stroke(); c.lineWidth = 5; c.strokeStyle = '#fff'; curva(); c.stroke(); c.lineCap = 'butt'; c.setLineDash([4, 4]); c.strokeStyle = '#c8323a'; curva(); c.stroke(); c.setLineDash([]); c.restore(); },
  etiqueta(c) { c.save(); c.rotate(0.3); c.fillStyle = '#fbf5e6'; c.strokeStyle = '#a98d62'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(0, 2); c.lineTo(9, 9); c.lineTo(9, 29); c.lineTo(-9, 29); c.lineTo(-9, 9); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#e0313b'; c.beginPath(); c.moveTo(0, 24); c.bezierCurveTo(-9, 17, -4, 11, 0, 16); c.bezierCurveTo(4, 11, 9, 17, 0, 24); c.fill(); c.restore(); },
};

function laco(c, emb, fita, k) {
  c.save(); c.scale(k, k);
  c.save(); (LACOS[emb.laco] ?? LACOS.classico)(c, fita);
  c.fillStyle = fita.cor; c.strokeStyle = fita.sombra; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, -4, 6, 5.5, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.restore(); (ENFEITES[emb.enfeite] ?? ENFEITES.nenhum)(c);
  c.restore();
}

// Desenha o presente em qualquer ponto da montagem. Cada etapa vai de 0 a 1:
//   tampa (0 = caixa aberta), papel, fitaV, fitaH, laco
// "dentro(c, borda)" desenha o conteúdo entre o fundo e a frente da caixa, e é
// por isso que ele some de verdade quando desce.
const PRONTO = { tampa: 1, papel: 1, fitaV: 1, fitaH: 1, laco: 1 };
export function desenharPresente(c, emb, x, y, e = PRONTO) {
  const { l, a } = EMBRULHO.formato[emb.formato], papel = EMBRULHO.papel[emb.papel], fita = EMBRULHO.fita[emb.fita];
  c.save();
  c.translate(x - LADO / 2, y);
  c.fillStyle = 'rgba(18,56,41,.22)'; c.beginPath(); c.ellipse(LADO / 2, 0, l * 0.62, 6, 0, 0, Math.PI * 2); c.fill();

  if (e.tampa < 1) {
    c.fillStyle = '#5f4527'; c.beginPath(); c.moveTo(-l / 2, -a); c.lineTo(-l / 2 + LADO, -a - 9); c.lineTo(l / 2 + LADO, -a - 9); c.lineTo(l / 2, -a); c.lineTo(l / 2, -a + 4); c.lineTo(-l / 2, -a + 4); c.fill();
    e.dentro?.(c, -a);
  }

  // Papelão por baixo; por cima, o papel de presente até onde já desenrolou.
  const pintar = (peca) => {
    if (e.papel < 1) peca(PAPELAO, 'lisa');
    if (e.papel > 0) {
      c.save();
      if (e.papel < 1) { c.beginPath(); c.rect(-l / 2 - 8, -a - 30, avancoPapel(emb, e.papel), a + 60); c.clip(); }
      peca(papel, emb.estampa);
      c.restore();
    }
  };
  pintar((p, est) => frente(c, emb, p, est));
  c.fillStyle = fita.cor;
  if (e.fitaH > 0 && emb.formato !== 'armario') c.fillRect(-l / 2, -a * 0.52, l * e.fitaH, 11);
  if (e.fitaV > 0) c.fillRect(-6, -a, 12, a * e.fitaV);

  // A tampa vem da mesa, do lado direito, fazendo um arco até o lugar.
  c.save();
  if (e.tampa < 1) {
    const k = 1 - e.tampa;
    c.translate(k * (l / 2 + 62), k * (a - 8) - Math.sin(e.tampa * Math.PI) * 46);
    c.translate(0, -a); c.rotate(k * -0.12); c.translate(0, a);
  }
  pintar((p) => tampa(c, emb, p));
  if (e.tampa === 1) { c.fillStyle = 'rgba(40,20,10,.14)'; c.fillRect(-l / 2, -a + 7, l, 3); }
  c.fillStyle = fita.cor;
  if (e.fitaV > 0) c.fillRect(-6, -a - 7, 12, 14);
  c.restore();

  if (e.laco > 0) { c.translate(0, -a - 7); laco(c, emb, fita, e.laco); }
  c.restore();
}

// Quantos pixels o papel já cobriu, contando da esquerda da caixa.
export function avancoPapel(emb, k) { return k * (EMBRULHO.formato[emb.formato].l + LADO + 20); }
