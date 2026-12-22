// PRESENTE — a caixa que cada um monta para o amigo secreto.
// Mesma ideia do avatar.js: viaja só { formato, papel, estampa, fita }, e o
// desenho é refeito em cada navegador. (0, 0) é o chão, no meio da caixa.

export const EMBRULHO = {
  formato: {
    cubo:    { nome: 'Quadrada', l: 78, a: 64 },
    larga:   { nome: 'Larga', l: 100, a: 44 },
    alta:    { nome: 'Alta', l: 54, a: 86 },
    armario: { nome: 'Armarinho', l: 64, a: 82 },
  },
  papel: {
    vermelho: { nome: 'Vermelho', cor: '#c8323a', sombra: '#97222b' },
    verde:    { nome: 'Verde', cor: '#3b8a5a', sombra: '#27623f' },
    creme:    { nome: 'Creme', cor: '#f6ecd8', sombra: '#d3c3a2' },
    azul:     { nome: 'Azul', cor: '#4d7fa1', sombra: '#31566f' },
    rosa:     { nome: 'Rosa', cor: '#e59a9d', sombra: '#b96d72' },
    roxo:     { nome: 'Roxo', cor: '#7f5a92', sombra: '#583c68' },
    pardo:    { nome: 'Papel pardo', cor: '#c49a66', sombra: '#957044' },
  },
  estampa: {
    lisa:    { nome: 'Lisa' },
    listras: { nome: 'Listras' },
    bolinhas:{ nome: 'Bolinhas' },
    xadrez:  { nome: 'Xadrez' },
    flocos:  { nome: 'Flocos de neve' },
  },
  fita: {
    dourada:  { nome: 'Dourada', cor: '#e8b23a', sombra: '#b8892e' },
    vermelha: { nome: 'Vermelha', cor: '#d63b44', sombra: '#97222b' },
    branca:   { nome: 'Branca', cor: '#ffffff', sombra: '#cfd8d3' },
    verde:    { nome: 'Verde', cor: '#2f7a4b', sombra: '#1f5434' },
    azul:     { nome: 'Azul', cor: '#5ab4dc', sombra: '#3580a3' },
  },
};

const PADRAO = { formato: 'cubo', papel: 'vermelho', estampa: 'lisa', fita: 'dourada' };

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

function laco(c, fita, k) {
  c.save(); c.scale(k, k);
  for (const s of [-1, 1]) {
    c.fillStyle = fita.sombra; c.beginPath(); c.moveTo(0, -2); c.lineTo(s * 17, 7); c.lineTo(s * 9, 9); c.fill();
    c.fillStyle = fita.cor; c.beginPath(); c.moveTo(0, -3); c.bezierCurveTo(s * 9, -26, s * 32, -20, s * 24, -7); c.quadraticCurveTo(s * 15, 1, 0, -3); c.fill();
    c.fillStyle = fita.sombra; c.beginPath(); c.ellipse(s * 15, -10, 5, 2.6, s * -0.5, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = fita.cor; c.strokeStyle = fita.sombra; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, -4, 6, 5.5, 0, 0, Math.PI * 2); c.fill(); c.stroke();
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

  if (e.laco > 0) { c.translate(0, -a - 7); laco(c, fita, e.laco); }
  c.restore();
}

// Quantos pixels o papel já cobriu, contando da esquerda da caixa.
export function avancoPapel(emb, k) { return k * (EMBRULHO.formato[emb.formato].l + LADO + 20); }
