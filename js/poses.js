// POSES — as poses icônicas que a Dona Cômoda vende. São emotes como os outros
// (ver emotes.js), só que usam o corpo inteiro. Além de maos, pulo e inclina:
//   pes        [esquerdo, direito]: onde cada pé pisa ([x, y] a partir do chão)
//   agacha     quanto o corpo desce
//   cotovelos  dobra cada braço num canto certo, em vez da curva comum
//   dedos      ângulos dos dedos esticados de cada mão (apontar, lançar)
//   atras      true = os braços passam por trás do corpo
//   fundo      como o "solta", mas desenhado atrás do boneco
// lado é 1 ou -1: para onde o boneco olha, para o raio não sair pelas costas.
//
// Mesma regra das relíquias: o nome descreve a pose, sem citar de onde ela vem.

const { sin, cos, abs, min, max, PI } = Math;
const trecho = (ms, a, b) => { const k = min(1, max(0, (ms - a) / (b - a))); return k * k * (3 - 2 * k); };
const entre = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const acaso = (i) => { const v = sin(i * 78.2 + 3.1) * 43758.5453; return v - Math.floor(v); };
function bola(c, x, y, r, cor, ry = r) { c.beginPath(); c.ellipse(x, y, max(0, r), max(0, ry), 0, 0, PI * 2); c.fillStyle = cor; c.fill(); }
function risco(c, pontos, cor, l) { c.beginPath(); pontos.forEach(([x, y]) => c.lineTo(x, y)); c.strokeStyle = cor; c.lineWidth = l; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
function fila(ms, n, intervalo, vida, f) { for (let i = 0; i < n; i++) { const k = (ms - i * intervalo) / vida; if (k > 0 && k < 1) f(i, k); } }

// Um som desenhado, daqueles que tremem no ar em volta de quem faz pose.
function estrondo(c, x, y, k, cor) {
  c.save(); c.translate(x, y); c.scale(k, k); c.rotate(-0.12);
  for (const [t, l] of [['#f6ecd8', 8], [cor, 4]]) { risco(c, [[-8, -8], [7, -9], [6, 8], [-9, 9]], t, l); risco(c, [[11, -14], [13, -9.5]], t, l * 0.75); risco(c, [[16, -15], [18, -10.5]], t, l * 0.75); }
  c.restore();
}
// Riscos que apontam para um centro, como em quadrinho.
function foco(c, x, y, perto, longe, cor, n, gira = 0) { c.fillStyle = cor; for (let i = 0; i < n; i++) { const a = (i + acaso(i) * 0.5) / n * PI * 2 + gira, d = perto * (1 + acaso(i + 40) * 0.35), l = 0.028; c.beginPath(); c.moveTo(x + cos(a) * d, y + sin(a) * d); c.lineTo(x + cos(a - l) * longe, y + sin(a - l) * longe); c.lineTo(x + cos(a + l) * longe, y + sin(a + l) * longe); c.fill(); } }
function aura(c, ms, k) { // línguas de luz em volta do corpo
  for (const [cor, q] of [['rgba(232,160,30,.55)', 1], ['rgba(255,215,94,.75)', 0.82], ['rgba(255,247,205,.8)', 0.62]]) {
    c.beginPath(); c.moveTo(-40 * q * k, 0);
    for (let i = 0; i <= 10; i++) { const a = i / 10, x = (-46 + a * 92) * q * k, alto = (62 + sin(a * PI) * 74) * q * k, treme = sin(ms / 46 + i * 2.3) * 7; c.lineTo(x, -alto - (i % 2 ? 24 * k : 0) + treme); }
    c.lineTo(40 * q * k, 0); c.closePath(); c.fillStyle = cor; c.fill();
  }
}

export const POSES = {
  'pose-t': {
    nome: 'Forma de T', dura: 3600, loja: true,
    pose: (ms) => ({ maos: [[-54, -45], [54, -45]], cotovelos: [[-38, -45], [38, -45]], pulo: 5 + sin(ms / 300) * 3, lado: sin(ms / 520) * 16 }),
  },
  'pose-ninja': {
    nome: 'Corrida secreta', dura: 3200, loja: true,
    pose: (ms) => ({ maos: [[-52, -50 + sin(ms / 60) * 1.5], [-46, -66 + sin(ms / 60) * 1.5]], cotovelos: [[-36, -48], [-12, -58]], atras: true, inclina: 0.3, fase: ms / 62, passada: 1, cara: 'seria' }),
    fundo(c, ms, lado) {
      fila(ms, 22, 140, 520, (i, k) => { c.globalAlpha = (1 - k) * 0.85; bola(c, -lado * (18 + k * 52), -5 - sin(k * PI) * 9 - (i % 3) * 3, 5 + k * 6, '#fff'); });
      for (let i = 0; i < 6; i++) { const k = (ms / 380 + i * 0.31) % 1; c.globalAlpha = sin(k * PI) * 0.6; const y = -16 - i * 14; risco(c, [[-lado * (34 + k * 60), y], [-lado * (62 + k * 74), y]], '#7da3ad', 2.4); }
    },
  },
  'pose-apontar': {
    nome: 'Já foi avisado', dura: 3400, loja: true,
    pose(ms) { const k = trecho(ms, 420, 580); return { maos: [[-15, -79], entre([18, -38], [54, -58], k)], cotovelos: [[-42, -64], entre([40, -30], [38, -52], k)], dedos: [null, k > 0.6 ? [-0.06] : null], pes: [[-20, 0], [19, 0]], agacha: 2, inclina: -0.11 + k * 0.03, cara: 'seria' }; },
    solta(c, ms, lado) { const k = (ms - 520) / 620; if (k <= 0 || k >= 1) return; c.globalAlpha = 1 - k; foco(c, lado * 76, -62, 10 + k * 22, 26 + k * 40, '#c8323a', 11, 0.2); },
  },
  'pose-dramatica': {
    nome: 'Pose dramática', dura: 4200, loja: true,
    pose: (ms) => { const r = sin(ms / 330) * 0.8; return { maos: [[-7, -61 + r], [19, -21]], cotovelos: [[-40, -70 + r], [47, -39]], dedos: [[-1.25, -0.75, -0.25], null], pes: [[-25, 0], [15, 0]], agacha: 3, inclina: -0.17 + sin(ms / 500) * 0.012, cara: 'seria' }; },
    fundo(c, ms) { fila(ms, 9, 360, 1500, (i, k) => { c.globalAlpha = min(1, k * 6, (1 - k) * 3); const s = i % 2 ? 1 : -1; estrondo(c, s * (50 + (i % 3) * 9) + sin(ms / 40 + i) * 1.4, -28 - (i * 37) % 62 - k * 24, 0.75 + (i % 3) * 0.17, '#6d3f96'); }); },
  },
  'pose-envergar': {
    nome: 'Envergar demais', dura: 3600, loja: true,
    pose(ms) { const k = trecho(ms, 250, 700); return { maos: [entre([-34, -30], [-50, -58], k), entre([34, -30], [42, -76], k)], cotovelos: [[-37, -40], [38, -52]], dedos: k > 0.7 ? [[2.6, 3.2, 3.8], [-1.9, -1.3, -0.7]] : null, pes: [[-13, 0], [25, 0]], agacha: 4 * k, inclina: 0.06 - 0.5 * k + (k === 1 ? sin(ms / 26) * 0.008 : 0), cara: k > 0.6 ? 'grito' : 'seria' }; },
    fundo(c, ms) { const k = trecho(ms, 560, 760) * trecho(3600 - ms, 0, 300); if (!k) return; c.globalAlpha = 0.85 * k; foco(c, -14, -48, 62, 112, '#e8b23a', 26, Math.floor(ms / 90) * 0.7); },
  },
  'pose-voar': {
    nome: 'Para o alto', dura: 4000, loja: true,
    pose(ms) { const k = trecho(ms, 340, 900), fim = trecho(ms, 3300, 3800), no = k * (1 - fim); return { maos: [[-20, -24], entre([30, -40], [31, -104], k)], cotovelos: [[-45, -36], entre([40, -34], [37, -66], k)], agacha: 7 * trecho(ms, 0, 260) * (1 - k), pes: [[-10 - no * 3, no * 5], [11 - no * 4, no * -4]], pulo: no * (66 + sin(ms / 260) * 5), inclina: no * 0.13, cara: 'feliz' }; },
    fundo(c, ms) {
      if (ms < 420) return; for (let i = 0; i < 7; i++) { const k = (ms / 460 + i * 0.29) % 1; c.globalAlpha = sin(k * PI) * 0.7 * trecho(3700 - ms, 0, 400); const x = -42 + i * 14; risco(c, [[x, -110 + k * 74], [x, -84 + k * 88]], '#8fb7c4', 2.6); }
      const q = (ms - 380) / 620; if (q < 1) { c.globalAlpha = 1 - q; for (let i = 0; i < 8; i++) bola(c, (i - 3.5) * (8 + q * 12), -2 - (i % 2) * 5 * q, 7 * (1 - q * 0.4), '#fff', 4); }
    },
  },
  'pose-pouso': {
    nome: 'Pouso triunfal', dura: 3700, loja: true,
    pose(ms) {
      if (ms < 760) { const k = ms / 760, alto = sin(min(1, k * 1.02) * PI) * 150; return { maos: [[-40, -70], [40, -70]], pulo: k < 0.12 ? alto * 0.7 : alto, inclina: 0.05, cara: 'seria' }; }
      const q = trecho(ms, 2700, 3300), treme = ms < 980 ? sin(ms / 14) * 1.2 : 0; // cai com o punho no chão, espera e só então se levanta
      return { maos: [entre([-46, -66], [-24, -26], q), entre([35, -14], [24, -26], q)], cotovelos: [entre([-36, -54], [-46, -36], q), entre([43, -34], [46, -36], q)], pes: [entre([-29, 0], [-12, 0], q), entre([13, 0], [12, 0], q)], agacha: 6 * (1 - q), inclina: 0.19 * (1 - q), lado: treme, cara: 'seria' };
    },
    fundo(c, ms) { // o chão racha
      const k = trecho(ms, 750, 860) * trecho(3500 - ms, 0, 500); if (!k) return;
      c.globalAlpha = k; for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + 0.3, d = (34 + acaso(i) * 26) * k; risco(c, [[22 + cos(a) * 8, sin(a) * 3], [22 + cos(a + 0.18) * d * 0.55, sin(a + 0.18) * d * 0.2], [22 + cos(a - 0.05) * d, sin(a - 0.05) * d * 0.36]].map(([x, y]) => [x - 10, y]), '#7f9ba0', 2); }
    },
    solta(c, ms) { const k = (ms - 755) / 640; if (k <= 0 || k >= 1) return; c.globalAlpha = 1 - k; c.strokeStyle = '#fff'; c.lineWidth = 5 * (1 - k); c.beginPath(); c.ellipse(12, -1, 26 + k * 74, 8 + k * 22, 0, 0, PI * 2); c.stroke(); for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1; bola(c, 12 + s * (18 + k * (26 + acaso(i) * 58)), -sin(k * PI) * (14 + acaso(i + 9) * 34), 5.5 * (1 - k * 0.5), '#fff'); } },
  },
  'pose-teia': {
    nome: 'Lançar o fio', dura: 3000, loja: true,
    pose(ms) { const k = trecho(ms % 1450, 130, 300) * trecho(1450 - (ms % 1450), 0, 260); return { maos: [[-31, -13], entre([30, -40], [51, -68], k)], cotovelos: [[-42, -32], entre([42, -38], [40, -52], k)], dedos: [null, [-0.95, 0.12]], pes: [[-30, 0], [30, 0]], agacha: 7, inclina: 0.06, cara: 'seria' }; },
    solta(c, ms, lado) {
      const m = ms % 1450, k = min(1, max(0, (m - 280) / 260)), some = trecho(m, 1050, 1400); if (!k || some === 1) return;
      const x0 = 57, y0 = -74, x1 = x0 + 118 * k, y1 = y0 - 84 * k; c.scale(lado, 1); c.globalAlpha = 1 - some;
      for (const [cor, l] of [['#7f9ba0', 3.4], ['#fff', 1.8]]) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sin(m / 60) * 6 * (1 - k) + 5, x1, y1); c.strokeStyle = cor; c.lineWidth = l; c.lineCap = 'round'; c.stroke(); }
      if (k === 1) { const abre = trecho(m, 540, 700) * 24; for (const [cor, l] of [['#7f9ba0', 2.8], ['#fff', 1.4]]) { for (let i = 0; i < 8; i++) { const a = i * PI / 4; risco(c, [[x1, y1], [x1 + cos(a) * abre, y1 + sin(a) * abre]], cor, l); } for (const q of [0.45, 0.85]) risco(c, Array.from({ length: 9 }, (_, i) => [x1 + cos(i * PI / 4) * abre * q, y1 + sin(i * PI / 4) * abre * q]), cor, l); } }
    },
  },
  'pose-energia': {
    nome: 'Onda de energia', dura: 4400, loja: true,
    pose(ms) { const k = trecho(ms, 1900, 2020), treme = ms > 2000 ? sin(ms / 16) * 1 : sin(ms / 22) * 0.5; return { maos: [entre([-33, -31], [47, -50], k), entre([-29, -21], [49, -38], k)], cotovelos: [entre([-42, -44], [6, -46], k), entre([14, -34], [38, -40], k)], pes: [[-26, 0], [23, 0]], agacha: 5, inclina: -0.07 + k * 0.13, lado: treme, cara: ms > 1500 ? 'grito' : 'seria' }; },
    solta(c, ms, lado) {
      c.scale(lado, 1);
      if (ms < 1950) { // a luz se junta entre as mãos
        const k = trecho(ms, 250, 1700), r = 3 + k * 10 + sin(ms / 40) * 1.4, x = -39, y = -25; c.globalAlpha = 0.35; bola(c, x, y, r * 2, '#5ac8f0'); c.globalAlpha = 0.9; bola(c, x, y, r, '#9be4fa'); bola(c, x, y, r * 0.55, '#fff');
        for (let i = 0; i < 9; i++) { const q = (ms / 520 + i * 0.37) % 1, a = i * 2.4; c.globalAlpha = q * k; bola(c, x + cos(a) * 46 * (1 - q), y + sin(a) * 34 * (1 - q), 2.2, '#5ac8f0'); } return;
      }
      const vai = trecho(ms, 1980, 2260), some = trecho(ms, 3700, 4150), x = 57, y = -45, l = 250 * vai, a = (17 + sin(ms / 24) * 2.4) * (1 - some); if (a < 0.5) return;
      for (const [q, cor, alfa] of [[1.35, '#5ac8f0', 0.35], [1, '#7fd8f6', 0.85], [0.52, '#fff', 0.95]]) { c.globalAlpha = alfa; c.beginPath(); c.moveTo(x, y - a * q * 0.7); c.lineTo(x + l, y - a * q); c.arc(x + l, y, a * q, -PI / 2, PI / 2); c.lineTo(x, y + a * q * 0.7); c.closePath(); c.fillStyle = cor; c.fill(); bola(c, x + 2, y, a * q * 1.12, cor); }
      for (let i = 0; i < 6; i++) { const q = (ms / 300 + i * 0.21) % 1; c.globalAlpha = (1 - q) * (1 - some); risco(c, [[x + q * l, y - a * 1.5 - i], [x + q * l + 22, y - a * 1.5 - i]], '#bdeefc', 2); }
    },
  },
  'pose-poder': {
    nome: 'Passar dos limites', dura: 4600, loja: true,
    pose(ms) { const k = trecho(ms, 0, 1500); return { maos: [[-37, -27 - k * 5], [37, -27 - k * 5]], cotovelos: [[-47, -45], [47, -45]], pes: [[-24, 0], [24, 0]], agacha: 5 + sin(ms / 150), lado: sin(ms / 17) * (0.5 + k), cara: ms > 700 ? 'grito' : 'seria' }; },
    fundo(c, ms) { const k = trecho(ms, 700, 1500) * trecho(4550 - ms, 0, 450); if (k) { c.globalAlpha = k; aura(c, ms, 0.72 + k * 0.4); } },
    solta(c, ms) {
      if (ms < 500) return; const f = trecho(4550 - ms, 0, 400);
      for (let i = 0; i < 9; i++) { const k = (ms / 1100 + i * 0.31) % 1, x = sin(i * 4.1) * 54; c.globalAlpha = f * min(1, (1 - k) * 3); c.save(); c.translate(x, -4 - k * 96); c.rotate(ms / 300 + i); c.fillStyle = i % 2 ? '#fff' : '#9db3b8'; c.fillRect(-3, -3, 6, 5); c.restore(); }
      if (ms > 1500 && ms % 620 < 170) { c.globalAlpha = f; const s = Math.floor(ms / 620) % 2 ? 1 : -1; risco(c, [[s * 34, -96], [s * 44, -80], [s * 34, -74], [s * 47, -52]], '#fff', 4.4); risco(c, [[s * 34, -96], [s * 44, -80], [s * 34, -74], [s * 47, -52]], '#5ab4dc', 2); }
    },
  },
};
