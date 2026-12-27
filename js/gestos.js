// GESTOS — os emotes que vieram depois dos cinco primeiros (ver emotes.js). Todos à venda
// na Dona Cômoda, com o preço em 10_emotes.sql.
// Além dos campos de lá:
//   livre    true = o que está na mão some enquanto o gesto dura
//   previa   quanto encolher o desenho no botão do menu, para o que é grande caber
// O nome descreve o gesto, sem citar de onde a ideia veio.

const { sin, cos, abs, min, max, PI, floor } = Math;
export const trecho = (ms, a, b) => { const k = min(1, max(0, (ms - a) / (b - a))); return k * k * (3 - 2 * k); };
export const entre = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const acaso = (i) => { const v = sin(i * 91.7 + 5.3) * 43758.5453; return v - floor(v); };
export function bola(c, x, y, r, cor, ry = r) { c.beginPath(); c.ellipse(x, y, max(0, r), max(0, ry), 0, 0, PI * 2); c.fillStyle = cor; c.fill(); }
export function risco(c, pontos, cor, l) { c.beginPath(); pontos.forEach(([x, y]) => c.lineTo(x, y)); c.strokeStyle = cor; c.lineWidth = l; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
export function fila(ms, n, intervalo, vida, f) { for (let i = 0; i < n; i++) { const k = (ms - i * intervalo) / vida; if (k > 0 && k < 1) f(i, k); } }
export function letreiro(c, texto, x, y, corpo, cor = '#c8323a', borda = '#f6ecd8') {
  c.font = `800 ${corpo}px "DM Sans", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = corpo * 0.34; c.strokeStyle = borda; c.strokeText(texto, x, y); c.fillStyle = cor; c.fillText(texto, x, y);
}
export function estrela(c, x, y, r, cor, pontas = 5, gira = 0, dentro = 0.45) {
  c.beginPath(); for (let i = 0; i < pontas * 2; i++) { const a = -PI / 2 + gira + (i * PI) / pontas, q = i % 2 ? r * dentro : r; c.lineTo(x + cos(a) * q, y + sin(a) * q); }
  c.closePath(); c.fillStyle = cor; c.fill();
}
const pula = (k) => (k >= 1 ? 1 : 1 + 2 ** (-8 * k) * sin((k * 8 - 0.75) * 2.1)); // cresce, passa um pouco e volta

// A luva de desenho animado com um dedo só em pé. (0, 0) é o pulso.
function luvona(c) {
  const parte = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = '#fff8e8'; c.fill(); c.strokeStyle = '#4a2c18'; c.lineWidth = 3; c.stroke(); };
  parte(-9, -112, 19, 76, 9.5);                                                    // o dedo
  for (const [x, y] of [[-29, -58], [12, -60], [27, -52]]) parte(x, y, 18, 36, 8); // os outros, dobrados
  parte(-30, -44, 72, 42, 14);                                                     // a palma
  c.save(); c.translate(-22, -26); c.rotate(0.5); parte(-6, -9, 40, 17, 8.5); c.restore(); // o dedão por cima
  c.strokeStyle = 'rgba(74,44,24,.45)'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-4, -84); c.lineTo(5, -84); c.moveTo(-3, -80); c.lineTo(4, -80); c.stroke(); // a dobra
  c.beginPath(); c.roundRect(-23, -6, 56, 15, 6); c.fillStyle = '#c8323a'; c.fill(); c.strokeStyle = '#4a2c18'; c.lineWidth = 3; c.stroke();
}
function balde(c, x, y) { // o balde de pipoca; (x, y) é o meio da boca
  c.save(); c.translate(x, y);
  for (let i = 0; i < 9; i++) bola(c, -11 + (i % 5) * 5.5, -2 - (i > 4 ? 5 : 0) - acaso(i) * 2, 4.4, i % 2 ? '#fff8e8' : '#ffe9a8');
  c.beginPath(); c.moveTo(-15, 0); c.lineTo(15, 0); c.lineTo(11, 27); c.lineTo(-11, 27); c.closePath(); c.fillStyle = '#f6ecd8'; c.fill();
  c.save(); c.clip(); c.fillStyle = '#c8323a'; for (const q of [-13, -3, 7]) c.fillRect(q, 0, 5, 28); c.restore();
  c.strokeStyle = '#8f1f27'; c.lineWidth = 1.6; c.stroke(); c.restore();
}

export const GESTOS = {
  dedo: {
    nome: 'Dedo do meio', dura: 3200, loja: true, livre: true, previa: 0.6,
    pose(ms) { const k = trecho(ms, 80, 300); return { maos: [[-26, -36], entre([30, -36], [36, -72], k)], inclina: -0.07 * k, pulo: ms > 300 && ms < 560 ? sin((ms - 300) / 260 * PI) * 7 : 0, cara: 'seria' }; },
    solta(c, ms, lado) {
      const k = pula(min(1, max(0, (ms - 240) / 620))) * trecho(3200 - ms, 0, 240); if (ms < 240 || k <= 0) return;
      const q = (ms - 240) / 520; if (q < 1) { c.globalAlpha = 1 - q; estrela(c, lado * 40, -150, 60 + q * 70, '#e8b23a', 11, 0.1, 0.62); c.globalAlpha = 1; }
      c.translate(lado * 37, -74); c.rotate(lado * (0.05 + sin(ms / 210) * 0.05)); c.scale(k * 1.35, k * 1.35); luvona(c);
    },
  },
  nivel: {
    nome: 'Subir de nível', dura: 3000, loja: true, previa: 0.8,
    pose(ms) { const k = trecho(ms, 250, 520) * trecho(2900 - ms, 0, 300); return { maos: [entre([-30, -30], [-33, -88], k), entre([30, -30], [33, -88], k)], pulo: k * (13 + sin(ms / 200) * 3), cara: k ? 'rindo' : 'feliz' }; },
    fundo(c, ms) {
      const k = trecho(ms, 100, 420) * trecho(2950 - ms, 0, 450); if (!k) return;
      const luz = c.createLinearGradient(0, 0, 0, -165); luz.addColorStop(0, `rgba(255,215,94,${0.75 * k})`); luz.addColorStop(1, 'rgba(255,247,205,0)');
      c.fillStyle = luz; c.fillRect(-36 * k, -165, 72 * k, 165); c.globalAlpha = k * 0.8; c.strokeStyle = '#e8b23a'; c.lineWidth = 3;
      for (const q of [0, 0.5]) { const s = (ms / 900 + q) % 1; c.globalAlpha = k * (1 - s); c.beginPath(); c.ellipse(0, -s * 110, 42, 11, 0, 0, PI * 2); c.stroke(); }
    },
    solta(c, ms) {
      fila(ms - 200, 16, 130, 900, (i, k) => { c.globalAlpha = 1 - k; estrela(c, sin(i * 5.1) * 40, -8 - k * 118, 5, i % 2 ? '#ffd75e' : '#fff', 4, k * 3, 0.35); });
      const k = pula(min(1, max(0, (ms - 420) / 500))); if (ms > 420) { c.globalAlpha = trecho(2950 - ms, 0, 300); c.save(); c.translate(0, -138); c.scale(k, k); letreiro(c, 'NÍVEL +1', 0, 0, 21, '#1d6b45'); c.restore(); }
    },
  },
  travar: {
    nome: 'Travou', dura: 4400, loja: true,
    pose(ms) { const falha = floor(ms / 130) % 7 === 3; return { maos: [[-42, -60], [31, -24]], inclina: 0.1, lado: falha ? (floor(ms / 130) % 2 ? 9 : -8) : 0, cara: ms > 3900 ? 'feliz' : 'seria' }; }, // parado no meio do passo, com uma tremida de vez em quando
    solta(c, ms) {
      if (ms < 3900) {
        for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, k = ((ms / 110 - i) % 8 + 8) % 8 / 8; c.globalAlpha = 1 - k * 0.85; bola(c, cos(a) * 13, -140 + sin(a) * 13, 3.6, '#123829'); }
        c.globalAlpha = 1; letreiro(c, `Carregando ${min(99, floor(ms / 24))}%`, 0, -114, 12.5, '#123829');
        if (floor(ms / 130) % 7 === 3) for (let i = 0; i < 6; i++) { c.globalAlpha = 0.75; c.fillStyle = ['#5ad0ff', '#ff5a9a', '#7dff8a'][i % 3]; c.fillRect(-34 + acaso(i + floor(ms / 130)) * 40, -92 + i * 14, 26, 4); }
      } else letreiro(c, 'Voltei!', 0, -120, 16, '#1d6b45');
    },
  },
  fimdejogo: {
    nome: 'Fim de jogo', dura: 5000, loja: true, previa: 0.75,
    pose(ms) { const k = trecho(ms, 250, 620) * (1 - trecho(ms, 4100, 4450)); return { maos: k > 0.5 ? [[-34, -62], [34, -62]] : [null, null], roda: -k * PI / 2, pulo: k * -21, cara: k > 0.3 ? 'dorme' : 'feliz' }; }, // cai de costas e, no fim da contagem, levanta
    solta(c, ms) {
      if (ms < 650) return;
      if (ms > 4150) { letreiro(c, 'Mais uma!', 0, -122, 16, '#1d6b45'); return; }
      letreiro(c, 'FIM DE JOGO', 0, -104, 19); if (ms > 1300) letreiro(c, `Continuar? ${max(1, 3 - floor((ms - 1300) / 950))}`, 0, -81, 13, '#123829');
    },
  },
  decepcao: {
    nome: 'Decepção', dura: 3400, loja: true, livre: true,
    pose(ms) { const k = trecho(ms, 120, 420); return { maos: [[-31, -26], entre([32, -28], [5, -63], k)], cotovelos: [null, [37, -46]], inclina: 0.1 * k + sin(ms / 190) * 0.035 * k, agacha: 2 * k, cara: 'triste' }; },
    solta(c, ms, lado) {
      fila(ms - 500, 3, 420, 2400, (i, k) => { c.globalAlpha = min(1, k * 8, (1 - k) * 4); bola(c, (i - 1) * 13, -122, 4.2, '#f6ecd8'); bola(c, (i - 1) * 13, -122, 2.9, '#123829'); });
      const k = (ms - 700) / 1500; if (k > 0 && k < 1) { c.globalAlpha = 1 - k; const x = lado * -25, y = -80 + k * 24; c.beginPath(); c.moveTo(x, y - 9); c.quadraticCurveTo(x + 7, y + 4, x, y + 5); c.quadraticCurveTo(x - 7, y + 4, x, y - 9); c.fillStyle = '#5ab4dc'; c.fill(); }
    },
  },
  pipoca: {
    nome: 'Pipoca', dura: 7000, loja: true, livre: true,
    pose(ms) { const k = (sin(ms / 230) + 1) / 2; return { maos: [[-22, -27], entre([-2, -41], [6, -53], k)], cotovelos: [null, [35, -33]], inclina: sin(ms / 460) * 0.03, cara: k > 0.7 ? 'rindo' : 'feliz' }; },
    solta(c, ms, lado) { c.scale(lado, 1); balde(c, -9, -35); fila(ms, 11, 620, 700, (i, k) => { c.globalAlpha = 1 - k * k; bola(c, 4 + sin(i * 4) * 24 * k, -48 - sin(k * PI) * 26 + k * 10, 3.2, i % 2 ? '#fff8e8' : '#ffe9a8'); }); },
  },
  quadril: {
    nome: 'Vai e vem', dura: 6000, loja: true, livre: true,
    pose(ms) { const s = sin(ms / 165), q = min(1, max(-1, s * 1.7)); return { maos: [[-22 + q * 21, -27], [22 + q * 21, -27]], cotovelos: [[-33 + q * 5, -38], [33 + q * 5, -38]], lado: -q * 7, inclina: q * 0.1, pulo: abs(cos(ms / 165)) * 2, cara: 'feliz' }; },
    solta(c, ms) { const q = sin(ms / 165); if (abs(q) < 0.8) return; for (const i of [0, 1]) risco(c, [[(q > 0 ? 1 : -1) * (52 + i * 8), -36 + i * 5], [(q > 0 ? 1 : -1) * (58 + i * 8), -24 + i * 5]], '#e8b23a', 2.6); },
  },
};
