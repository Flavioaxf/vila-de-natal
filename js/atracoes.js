// ATRAÇÕES — coisas da vila em que dá para mexer.
// Cada uma tem um lugar fixo, um ponto onde a pessoa para e um desenho que muda
// por alguns instantes depois de mexida. "mexidos" guarda a hora do último toque;
// pela rede só passa o nome da atração, e cada navegador faz a animação.

import { RENA, SINO, FOGUEIRA, FOGOS, LAGO, NEVE, noGelo } from './mapa.js';
import { carimbo, carimbar, poligono, caixa, bola } from './cenario.js';
import { desenharPresente } from './presente.js';
import { desenharAvatar } from './avatar.js';
import { emoteDe } from './emotes.js';
import { usoDe } from './utensilios.js';
import { TOQUES } from './recantos.js';

// alcance do clique: [meia largura, altura]; para: onde a pessoa fica
export const ATRACOES = {
  sino: { ...SINO, alcance: [62, 165], para: { x: SINO.x - 84, y: SINO.y + 14 } },
  rena: { ...RENA, alcance: [118, 120], para: { x: RENA.x - 50, y: RENA.y + 34 } },
  fogueira: { ...FOGUEIRA, alcance: [112, 80], para: lugarNaFogueira },
  fogos: { ...FOGOS, alcance: [44, 80], para: { x: FOGOS.x, y: FOGOS.y + 34 } },
  neve: { ...NEVE, alcance: [32, 95], para: { x: NEVE.x + 58, y: NEVE.y + 12 } },
  ...TOQUES, // as referências espalhadas pela vila
};

// Seis lugares em roda. Cada um senta no livre mais perto.
function lugarNaFogueira(eu, pessoas) {
  const lugares = [[-108, 34], [108, 34], [-66, 62], [66, 62], [-112, -22], [112, -22]].map(([x, y]) => ({ x: FOGUEIRA.x + x, y: FOGUEIRA.y + y }));
  const longe = (l, p) => Math.hypot(l.x - p.x, l.y - p.y);
  const livres = lugares.filter((l) => !pessoas.some((p) => p.id !== eu.id && !p.local && Math.min(longe(l, p), longe(l, p.caminho.at(-1) ?? p)) < 30));
  return (livres.length ? livres : lugares).sort((a, b) => longe(a, eu) - longe(b, eu))[0];
}

// ---------- passeio de trenó ----------
export const EMBARQUE = 4000, VOO = 17000, VAGAS = 3;
const ROTA = [[1040, 700], [560, 640], [330, 1080], [620, 1560], [1300, 1690], [2080, 1540], [2470, 1050], [2150, 560], [1560, 420], [1040, 700]];
// Onde o trenó está. Depende só da hora da partida, então todos calculam igual.
export function rotaDoTreno(voo, agora) {
  const k = (agora - voo.t0 - EMBARQUE) / VOO;
  if (k >= 1) return { ...RENA, alto: 0, dir: 1, acabou: true };
  if (k <= 0) return { ...RENA, alto: 0, dir: 1, embarcando: true };
  const u = (k < 0.12 ? k * k / 0.24 : k > 0.88 ? 0.88 - (1 - k) ** 2 / 0.24 : k - 0.06) / 0.88; // sai e chega devagar
  const n = ROTA.length - 1, i = Math.min(n - 1, Math.floor(u * n)), t = u * n - i, em = (j) => ROTA[(j + n) % n];
  const [a, b, c, d] = [em(i - 1), em(i), em(i + 1), em(i + 2)], f = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3);
  const vai = 0.5 * (c[0] - a[0] + 2 * (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t + 3 * (3 * b[0] - a[0] - 3 * c[0] + d[0]) * t * t);
  return { x: f(0), y: f(1), alto: 150 * Math.min(1, k / 0.12, (1 - k) / 0.12) + Math.sin(k * 40) * 8 * Math.min(1, k / 0.12, (1 - k) / 0.12), dir: vai >= 0 ? 1 : -1 };
}

const CORES = ['#ff5a5a', '#ffd24a', '#5ad0ff', '#7dff8a', '#ff9ad5'];
const entre = (k) => k >= 0 && k <= 1;

function coracao(c, x, y, r) {
  c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.7, y - r * 0.3, x - r * 0.7, y - r * 1.4, x, y - r * 0.4);
  c.bezierCurveTo(x + r * 0.7, y - r * 1.4, x + r * 1.7, y - r * 0.3, x, y + r); c.fill();
}

// ---------- desenhos parados ----------
function torreDoSino(c) {
  for (const s of [-1, 1]) { caixa(c, s * 44 - 6, -118, 12, 118, 3, '#7b4a2a'); caixa(c, s * 44 - 12, -8, 24, 10, 4, '#fff'); }
  caixa(c, -50, -112, 100, 9, 3, '#9a6238');
  poligono(c, [[-68, -114], [0, -156], [68, -114]], '#7b3a30');
  c.beginPath(); c.moveTo(-60, -122); c.lineTo(0, -161); c.lineTo(60, -122); c.quadraticCurveTo(44, -114, 30, -124); c.quadraticCurveTo(12, -112, -4, -124); c.quadraticCurveTo(-24, -112, -40, -122); c.closePath(); c.fillStyle = '#fafdfb'; c.fill();
}
function sino(c) {
  c.beginPath(); c.moveTo(-7, 2); c.quadraticCurveTo(-18, 6, -19, 26); c.quadraticCurveTo(-21, 36, -27, 41); c.lineTo(27, 41); c.quadraticCurveTo(21, 36, 19, 26); c.quadraticCurveTo(18, 6, 7, 2); c.closePath(); c.fillStyle = '#e8b23a'; c.fill();
  c.beginPath(); c.moveTo(-11, 12); c.quadraticCurveTo(-15, 24, -17, 34); c.strokeStyle = 'rgba(255,243,196,.8)'; c.lineWidth = 3; c.lineCap = 'round'; c.stroke();
  caixa(c, -27, 38, 54, 5, 2, '#b8892e'); caixa(c, -3, -4, 6, 8, 2, '#5a3820');
}
function treno(c, comPresentes = true) {
  c.strokeStyle = '#e8b23a'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-98, -4); c.lineTo(-6, -4); c.quadraticCurveTo(12, -6, 8, -22); c.stroke();
  for (const x of [-78, -26]) { c.beginPath(); c.moveTo(x, -6); c.lineTo(x, -22); c.stroke(); }
  if (comPresentes) for (const [x, y, e] of [[-72, -46, { formato: 'alta', papel: 'azul', estampa: 'bolinhas', fita: 'dourada' }], [-42, -46, { formato: 'cubo', papel: 'verde', estampa: 'listras', fita: 'branca' }]]) { c.save(); c.translate(x, y); c.scale(0.45, 0.45); desenharPresente(c, e, 0, 0); c.restore(); }
  c.beginPath(); c.moveTo(-104, -66); c.quadraticCurveTo(-92, -60, -90, -48); c.lineTo(-20, -48); c.quadraticCurveTo(-6, -50, -4, -62); c.quadraticCurveTo(10, -30, -12, -18); c.lineTo(-84, -18); c.quadraticCurveTo(-106, -26, -104, -66); c.closePath(); c.fillStyle = '#c8323a'; c.fill();
  caixa(c, -92, -51, 76, 6, 3, '#f6ecd8'); c.fillStyle = 'rgba(80,10,15,.25)'; c.fillRect(-92, -24, 80, 5);
}
function lenha(c) {
  for (const [x, y, w] of [[-104, 4, 46], [58, 4, 46]]) { caixa(c, x, y - 18, w, 17, 8, '#7b4a2a'); bola(c, x + 6, y - 9.5, 6, '#d8b77c', 7.5); bola(c, x + 6, y - 9.5, 2.5, '#9a6238', 3.5); caixa(c, x + 12, y - 21, w - 18, 6, 3, '#fff'); }
  for (const [x, y] of [[-34, 0], [-20, 6], [0, 8], [20, 6], [34, 0], [-26, -9], [26, -9]]) bola(c, x, y, 9, x % 4 ? '#8d9a96' : '#a5b0ac', 6);
  c.save(); c.rotate(-0.2); caixa(c, -26, -12, 52, 10, 5, '#5a3820'); c.restore(); c.save(); c.rotate(0.22); caixa(c, -26, -13, 52, 10, 5, '#6e4426'); c.restore();
}
function lancador(c) {
  for (const [x, h, cor] of [[-20, 40, '#4d7fa1'], [0, 50, '#e8b23a'], [20, 38, '#3b8a5a']]) { caixa(c, x - 6, -22 - h, 12, h, 2, cor); poligono(c, [[x - 9, -22 - h], [x, -38 - h], [x + 9, -22 - h]], '#c8323a'); caixa(c, x - 6, -8 - h, 12, 5, 0, '#f6ecd8'); }
  caixa(c, -36, -32, 72, 32, 4, '#9a6238'); caixa(c, -36, -32, 72, 6, 2, '#7b4a2a');
  c.fillStyle = '#f6ecd8'; c.font = '700 13px "DM Sans", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FOGOS', 0, -12);
}
function corpoDeNeve(c) {
  bola(c, 0, -18, 25, '#fafdfb', 22); bola(c, 0, -52, 18, '#fafdfb'); bola(c, 9, -14, 14, 'rgba(150,190,180,.25)', 15);
  bola(c, -6, -56, 2.2, '#2a1d14'); bola(c, 6, -56, 2.2, '#2a1d14'); poligono(c, [[0, -52], [16, -48], [0, -47]], '#e08a35');
  caixa(c, -16, -41, 32, 7, 3, '#c8323a'); caixa(c, 6, -38, 8, 20, 2, '#c8323a'); bola(c, 0, -26, 2.2, '#2a1d14'); bola(c, 0, -16, 2.2, '#2a1d14');
}
function pinguim(c) {
  for (const s of [-1, 1]) caixa(c, s * 7 - 6, -4, 12, 5, 2.5, '#e08a35');
  bola(c, 0, -20, 15, '#26302c', 18); bola(c, 0, -17, 10, '#fff', 13); bola(c, 0, -40, 12, '#26302c', 11); bola(c, -4, -39, 5, '#fff'); bola(c, 5, -39, 5, '#fff');
  bola(c, -3, -40, 1.8, '#2a1d14'); bola(c, 5, -40, 1.8, '#2a1d14'); poligono(c, [[-3, -37], [1, -32], [5, -37]], '#e08a35'); caixa(c, -11, -32, 22, 5, 2.5, '#c8323a'); caixa(c, 5, -30, 6, 13, 2, '#c8323a');
}

function desenharRena(c, t, k, galope = 0) {
  // k: 0..1 enquanto recebe carinho
  const feliz = entre(k), baixa = feliz ? Math.sin(k * Math.PI) * 0.16 : Math.sin(t / 1500) * 0.03;
  [38, 50, 78, 90].forEach((x, i) => { c.save(); c.translate(x, -34); c.rotate(Math.sin(t / 95 + (i > 1 ? 1.4 : 0) + (i % 2) * 0.7) * 0.6 * galope); caixa(c, -3.5, 0, 7, 32, 3, '#7b4f2e'); caixa(c, -4.5, 28, 9, 6, 2, '#3b2414'); c.restore(); });
  bola(c, 64, -44, 34, '#9a6840', 17); bola(c, 64, -37, 24, '#b98457', 9); bola(c, 31, -50, 6, '#f6ecd8', 5);
  c.save(); c.translate(88, -50); c.rotate(-baixa);
  poligono(c, [[-9, 4], [2, -36], [18, -30], [12, 8]], '#9a6840'); caixa(c, -5, -18, 22, 6, 3, '#c8323a'); bola(c, 5, -9, 4, '#e8b23a');
  c.strokeStyle = '#5a3820'; c.lineWidth = 3.4; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const s of [0, 11]) { c.beginPath(); c.moveTo(3 + s, -50); c.lineTo(-1 + s, -70); c.lineTo(5 + s, -82); c.moveTo(-1 + s, -70); c.lineTo(-9 + s, -76); c.stroke(); }
  c.save(); c.translate(-2, -47); c.rotate(-0.5 + (t % 2600 < 200 ? Math.sin(t / 25) * 0.25 : 0)); bola(c, -5, 0, 8, '#7b4f2e', 4); c.restore();
  bola(c, 12, -42, 15, '#9a6840', 12); bola(c, 24, -37, 10, '#b98457', 8);
  if (feliz || t % 3300 < 130) { c.beginPath(); c.arc(13, -44, 3.6, Math.PI, 0); c.strokeStyle = '#2a1d14'; c.lineWidth = 2; c.stroke(); }
  else { bola(c, 13, -45, 2.8, '#2a1d14'); bola(c, 14, -46, 0.9, '#fff'); }
  if (feliz) { c.globalAlpha = 0.35; bola(c, 32, -40, 11 + Math.sin(t / 70) * 2, '#ff5a5a'); c.globalAlpha = 1; }
  bola(c, 32, -40, 4.6, '#e0313b'); c.restore();
  if (!feliz) return;
  c.fillStyle = '#e0313b';
  for (let i = 0; i < 5; i++) { const q = k * 1.5 - i * 0.12; if (!entre(q)) continue; c.globalAlpha = 1 - q; coracao(c, 100 + Math.sin(q * 6 + i * 2) * 14 + (i - 2) * 9, -100 - q * 55, 6); }
  c.globalAlpha = 1;
}

function desenharFogo(c, t, forca) {
  for (const [x, h, f] of [[-13, 34, 0], [13, 32, 4], [0, 50, 2]]) for (const [k, cor] of [[1, '#e8743a'], [0.62, '#f2cc5c'], [0.3, '#fff3c4']]) {
    const alto = (h + Math.sin(t / 110 + f) * 5) * forca * k, m = Math.sin(t / 150 + f) * 5 * k;
    c.beginPath(); c.moveTo(x - 13 * k, -8); c.quadraticCurveTo(x - 15 * k, -8 - alto * 0.5, x + m, -8 - alto); c.quadraticCurveTo(x + 15 * k, -8 - alto * 0.5, x + 13 * k, -8); c.fillStyle = cor; c.fill();
  }
  for (let i = 0; i < 6; i++) { const q = (t / 1700 + i / 6) % 1; c.globalAlpha = 1 - q; bola(c, Math.sin(q * 5 + i * 2) * 16, -30 - q * 80 * forca, 2, '#ffb04a'); }
  c.globalAlpha = 1;
}

// ---------- fogos ----------
// São pintados no CÉU, isto é, na tela e não no mapa: todos veem, estejam onde
// estiverem. A vila escurece junto, senão as luzes sumiriam contra a neve.
export const SHOW = 8200;
export const FOGUETES = [[0, 0.5, 0.26, 0], [650, 0.24, 0.32, 1], [1100, 0.76, 0.3, 2], [1900, 0.38, 0.2, 3], [2300, 0.64, 0.2, 0], [3300, 0.18, 0.24, 2], [3500, 0.82, 0.24, 1], [4400, 0.5, 0.3, 4], [5000, 0.32, 0.26, 0], [5150, 0.68, 0.26, 3]];
export function desenharFogos(c, larg, alt, ms, [ox, oy]) {
  const noite = Math.min(1, ms / 450, (SHOW - ms) / 1100), base = Math.min(larg, alt) * 0.33;
  c.save(); c.fillStyle = `rgba(7,14,38,${0.68 * noite})`; c.fillRect(0, 0, larg, alt);
  c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; // luz soma com luz
  const sx = Math.min(larg - 20, Math.max(20, ox)), sy = Math.min(alt, Math.max(alt * 0.6, oy));
  FOGUETES.forEach(([hora, fx, fy, tipo], i) => {
    const s = ms - hora, tx = fx * larg, ty = fy * alt, cor = CORES[i % 5], cor2 = CORES[(i + 2) % 5];
    if (s < 0) return;
    if (s < 900) { // subindo, com rastro de faíscas
      const onde = (q) => { const e = 1 - (1 - q) ** 2; return [sx + (tx - sx) * e + Math.sin(q * 14 + i) * 4, sy + (ty - sy) * e]; };
      for (let j = 0; j < 16; j++) { const q = s / 900 - j * 0.022; if (q < 0) break; const [x, y] = onde(q); c.globalAlpha = (1 - j / 16) * 0.9; bola(c, x + Math.sin(j * 9 + s / 40) * j * 0.35, y, 4.2 - j * 0.2, j < 3 ? '#fff6d8' : '#ffb04a'); }
      return;
    }
    const k = (s - 900) / 2100; if (k > 1) return;
    const abre = 1 - (1 - k) ** 3.2, cai = k * k * alt * 0.09, some = 1 - k ** 1.8;
    if (k < 0.14) { c.globalAlpha = 1 - k / 0.14; const g = c.createRadialGradient(tx, ty, 0, tx, ty, base * 1.5); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, cor); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(tx - base * 1.5, ty - base * 1.5, base * 3, base * 3); }
    const faisca = (dx, dy, qual, rabo = 0.16) => { // um risco de luz que aponta para o centro
      const x = tx + dx * abre, y = ty + dy * abre + cai; c.globalAlpha = some * (k > 0.55 ? 0.55 + 0.45 * Math.sin(s / 28 + dx) : 1);
      c.strokeStyle = qual; c.lineWidth = 4.2 * (1 - k * 0.6); c.beginPath(); c.moveTo(x - dx * rabo * (1 - k), y - dy * rabo * (1 - k)); c.lineTo(x, y); c.stroke(); const viva = c.globalAlpha; c.globalAlpha = viva * 0.4; bola(c, x, y, 8 * (1 - k * 0.4), qual); c.globalAlpha = viva; bola(c, x, y, 2.6 * (1 - k * 0.5), '#ffffff');
    };
    if (tipo === 3) for (let j = 0; j < 40; j++) { // coração
      const a = (j / 40) * Math.PI * 2; faisca(base * 0.062 * 16 * Math.sin(a) ** 3, -base * 0.062 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)), '#ff5a7a', 0.08);
    } else if (tipo === 4) for (let j = 0; j < 50; j++) { // estrela de Natal
      const lado = (j / 50) * 10, m = lado % 1, v = (n) => { const q = n % 2 ? 0.45 : 1.15, a = -Math.PI / 2 + (n * Math.PI) / 5; return [Math.cos(a) * q, Math.sin(a) * q]; }, p = v(Math.floor(lado)), q = v(Math.floor(lado) + 1);
      faisca((p[0] + (q[0] - p[0]) * m) * base, (p[1] + (q[1] - p[1]) * m) * base, '#ffd24a', 0.08);
    } else {
      const n = tipo === 1 ? 44 : 34;
      for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2, d = base * (tipo === 1 ? 0.75 + (j % 4) * 0.12 : 1); faisca(Math.cos(a) * d, Math.sin(a) * d, tipo === 1 ? '#ffcf6a' : cor, tipo === 1 ? 0.42 : 0.2); }
      if (tipo !== 1) for (let j = 0; j < 18; j++) { const a = (j / 18) * Math.PI * 2 + 0.2; faisca(Math.cos(a) * base * 0.5, Math.sin(a) * base * 0.5, cor2); }
    }
  });
  c.restore();
}

// ---------- montagem ----------
export function criarAtracoes(E, mexidos, estado) {
  const pronto = {
    torre: carimbo(150, 176, 75, 166, E, torreDoSino), sino: carimbo(62, 56, 31, 8, E, sino), treno: carimbo(130, 110, 112, 100, E, (c) => treno(c)), vazio: carimbo(130, 110, 112, 100, E, (c) => treno(c, false)),
    lenha: carimbo(220, 60, 110, 34, E, lenha), lancador: carimbo(90, 104, 45, 98, E, lancador), neve: carimbo(60, 84, 30, 78, E, corpoDeNeve), pinguim: carimbo(44, 62, 22, 56, E, pinguim),
  };
  // Cria o objeto com origem no próprio pé: "desenhar" recebe o tempo e há quantos ms foi mexido.
  const novo = (nome, { x, y }, [esq, dir, cima, baixo], desenhar) => ({
    y, x0: x - esq, x1: x + dir, y0: y - cima, y1: y + baixo,
    desenhar(c, t) { c.save(); c.translate(x, y); desenhar(c, t, t && mexidos[nome] ? performance.now() - mexidos[nome] : 1e9); c.restore(); },
  });
  return [
    novo('sino', SINO, [110, 110, 200, 10], (c, t, ms) => {
      const forca = Math.exp(-ms / 1300), giro = Math.sin(ms / 150) * 0.7 * forca;
      c.save(); c.translate(0, -106); c.rotate(giro); bola(c, Math.sin(ms / 150 - 0.6) * 10 * forca, 44, 5, '#5a3820'); carimbar(c, pronto.sino, 0, 0); c.restore();
      carimbar(c, pronto.torre, 0, 0);
      for (let i = 0; i < 3; i++) { const q = (ms - i * 380) / 1100; if (!entre(q)) continue; c.globalAlpha = (1 - q) * 0.6; c.strokeStyle = '#e8b23a'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, -80, 34 + q * 70, 26 + q * 50, 0, 0, Math.PI * 2); c.stroke(); }
      c.globalAlpha = 1;
    }),
    novo('rena', RENA, [115, 150, 270, 10], (c, t, ms) => {
      if (!estado.voo) { trenoCompleto(c, t, pronto, { carinho: ms / 2000 }); return; }
      const r = rotaDoTreno(estado.voo, performance.now());
      if (!r.embarcando) return; // está voando: quem desenha é o porCima
      trenoCompleto(c, t, pronto, { gente: estado.gente, carinho: ms / 2000 });
      const falta = Math.ceil((estado.voo.t0 + EMBARQUE - performance.now()) / 1000);
      caixa(c, -106, -262, 212, 38, 12, '#f6ecd8');
      c.fillStyle = '#123829'; c.font = '700 15px "DM Sans", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(`Partindo em ${falta}... ${estado.voo.ids.length}/${VAGAS}`, 0, -242);
    }),
    novo('fogueira', FOGUEIRA, [112, 112, 200, 26], (c, t, ms) => {
      carimbar(c, pronto.lenha, 0, 0); desenharFogo(c, t, 1 + 1.1 * Math.exp(-ms / 700));
      for (let i = 0; i < 12; i++) { const q = ms / 1100 - i * 0.02; if (!entre(q)) continue; c.globalAlpha = 1 - q; bola(c, Math.sin(i * 2.1) * 60 * q, -40 - q * (90 + (i % 4) * 22), 2.8, CORES[1]); }
      c.globalAlpha = 1;
    }),
    novo('fogos', FOGOS, [90, 90, 160, 10], (c, t, ms) => {
      carimbar(c, pronto.lancador, ms < 6000 ? Math.sin(ms / 18) * 1.5 : 0, 0);
      for (let i = 0; i < 9; i++) { const q = (ms - i * 600) / 1500; if (!entre(q)) continue; c.globalAlpha = (1 - q) * 0.6; bola(c, Math.sin(i * 3) * 24 * (1 + q), -40 - q * 50, 9 + q * 20, '#e4e9ea'); }
      c.globalAlpha = 1;
    }),
    novo('neve', NEVE, [40, 40, 140, 10], (c, t, ms) => {
      const q = ms / 900, pula = entre(q) ? Math.sin(q * Math.PI) * 26 : 0;
      carimbar(c, pronto.neve, 0, 0);
      c.translate(0, -70 - pula); c.rotate(entre(q) ? Math.sin(q * Math.PI * 2) * 0.5 : 0); caixa(c, -11, -16, 22, 18, 2, '#26302c'); caixa(c, -17, -1, 34, 4, 2, '#26302c');
    }),
  ];
}

// Rena, rédea, trenó e quem estiver dentro. Origem no chão, olhando para a direita.
function trenoCompleto(c, t, pronto, { gente = [], carinho = 9, galope = 0, escala = 1 } = {}) {
  c.strokeStyle = '#5a3820'; c.lineWidth = 2; c.beginPath(); c.moveTo(6, -30); c.quadraticCurveTo(24, -34, 44, -46); c.stroke();
  gente.forEach((p, i) => desenharAvatar(c, p.avatar, -74 + i * 27, -24, { escala, t, semente: p.semente, inclina: galope * -0.05, emote: emoteDe(p, performance.now()), item: p.item, uso: usoDe(p, performance.now()) }));
  carimbar(c, gente.length ? pronto.vazio : pronto.treno, 0, 0);
  desenharRena(c, t, carinho, galope);
}

// O trenó no ar com quem estiver dentro, para quem já sabe onde ele está (o tabuleiro).
export function criarTreno(E) {
  const pronto = { treno: carimbo(130, 110, 112, 100, E, (c) => treno(c)), vazio: carimbo(130, 110, 112, 100, E, (c) => treno(c, false)) };
  return (c, t, x, y, dir, gente, escala) => { c.save(); c.translate(x, y); c.scale(dir, 1); c.rotate(-0.05 + Math.sin(t / 300) * 0.03); trenoCompleto(c, t || 1, pronto, { gente, galope: 1, escala }); c.restore(); };
}

// O que passa por cima de tudo: trenó voando e bolas de neve no ar.
export function criarPorCima(E, estado) {
  const pronto = { treno: carimbo(130, 110, 112, 100, E, (c) => treno(c)), vazio: carimbo(130, 110, 112, 100, E, (c) => treno(c, false)) };
  return (c, t, mundo, escala) => {
    const agora = performance.now();
    if (estado.voo) {
      estado.gente = estado.voo.ids.map((id) => mundo.pessoas.get(id)).filter((p) => p?.voo === estado.voo);
      const r = rotaDoTreno(estado.voo, agora);
      if (r.acabou) estado.voo = null;
      else if (!r.embarcando) {
        bola(c, r.x, r.y, 90, 'rgba(18,56,41,.16)', 16); // a sombra corre pelo chão
        for (let i = 1; i < 26; i++) { // rastro de estrelinhas
          const q = rotaDoTreno(estado.voo, agora - i * 45); if (q.embarcando) break;
          c.globalAlpha = 1 - i / 26; bola(c, q.x - q.dir * 60 + Math.sin(i * 7) * 12, q.y - q.alto - 14 + Math.cos(i * 5) * 12, 3.6 - i * 0.1, i % 2 ? '#ffd24a' : '#fff');
        }
        c.globalAlpha = 1;
        c.save(); c.translate(r.x, r.y - r.alto); c.scale(r.dir, 1); c.rotate(-0.05 + Math.sin(agora / 300) * 0.03); trenoCompleto(c, t || 1, pronto, { gente: estado.gente, galope: 1, escala }); c.restore();
      }
    }
    estado.bolas = estado.bolas.filter((b) => agora < b.t0 + 900);
    for (const b of estado.bolas) {
      const k = (agora - b.t0) / 520, x = b.p.x, y = b.p.y - 62;
      if (k < 1) bola(c, b.x + (x - b.x) * k, b.y + (y - b.y) * k - Math.sin(k * Math.PI) * 46, 8, '#fff');
      else { const q = (k - 1) / 0.73; c.globalAlpha = 1 - q; for (let i = 0; i < 12; i++) bola(c, x + Math.cos(i * 0.52) * q * 38, y + Math.sin(i * 0.52) * q * 30 + q * q * 20, 4.5 * (1 - q * 0.6), '#fff'); c.globalAlpha = 1; }
    }
  };
}

// O pinguim patina pelo relógio do mundo, então todos o veem no mesmo lugar.
// Quando alguém chega perto, ele desvia; e a ordem de desenho segue o pé dele.
export function criarPinguim(E, mexidos) {
  const s = carimbo(44, 62, 22, 56, E, pinguim), eu = { x: LAGO.x, y: LAGO.y, risco: null }; let fx = 0, fy = 0, antes = 0, lado = 1;
  return Object.assign(eu, {
    atualizar(mundo, agora) {
      const a = (Date.now() / 5200) % (Math.PI * 2), bx = LAGO.x + Math.cos(a) * LAGO.rx * 0.68, by = LAGO.y + Math.sin(a) * LAGO.ry * 0.55;
      const suave = 1 - Math.exp(-Math.min(100, agora - antes) / 140); antes = agora;
      let ax = 0, ay = 0; // para onde precisa se afastar
      for (const p of mundo.pessoas.values()) {
        if (p.local || p.voo) continue;
        const dx = bx - p.x, dy = (by - p.y) * 1.5, d = Math.hypot(dx, dy) || 1;
        if (d < 92) { ax += (dx / d) * (92 - d); ay += ((dy / d) * (92 - d)) / 1.5; }
      }
      fx += (ax - fx) * suave; fy += (ay - fy) * suave;
      const x = bx + fx, y = by + fy; if (Math.abs(x - eu.x) > 0.2) lado = x > eu.x ? 1 : -1;
      eu.x = x; eu.y = y;
      if (noGelo(x, y)) mundo.riscar(eu, x, y, agora); else eu.risco = null;
    },
    desenhar(c, t) {
      const q = t && mexidos.pinguim ? (performance.now() - mexidos.pinguim) / 1500 : 2, gira = entre(q);
      bola(c, eu.x, eu.y, 14, 'rgba(18,56,41,.15)', 4);
      c.save(); c.translate(eu.x, eu.y - (gira ? Math.sin(q * Math.PI) * 26 : 0));
      if (gira) c.scale(Math.cos(q * Math.PI * 6) || 0.01, 1); else { c.rotate(lado * 0.12); c.scale(lado, 1); }
      carimbar(c, s, 0, 0); c.restore();
      if (gira) { c.fillStyle = '#e0313b'; c.globalAlpha = 1 - q; coracao(c, eu.x, eu.y - 74 - q * 34, 7); c.globalAlpha = 1; }
    },
  });
}
