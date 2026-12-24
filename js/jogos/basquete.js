// CESTA FUJONA — você fica parado; quem anda é a cesta.
//
// Segure para carregar a força, solte para arremessar. O ângulo é sempre o mesmo,
// então cada lugar da cesta pede uma força. A bola demora a chegar: é preciso
// mirar onde a cesta VAI estar.
//
// A posição da cesta é uma conta que só depende da hora e da semente: ela está no
// mesmo lugar para todo mundo sem ninguém avisar nada. Pela rede vão só os pontos.

import { desenharAvatar } from '../avatar.js';
import { escrever } from '../podio.js';
import { tocar } from '../som.js';
import { encaixar, segurarTela, pinheiro, estrela, emPontos } from './comum.js';

const DURA = 50000, LARG = 800, ALT = 430, CHAO = 378;
const PES = 92;                                         // onde você fica
export const MAO = { x: PES + 42, y: CHAO - 94 };       // de onde a bola sai: a mão levantada
const ANGULO = Math.PI / 3, GRAVIDADE = 1000, FRACO = 480, FORTE = 900;
const CARGA = 1500;                                     // ms para ir da força mínima à máxima
export const ARO = 34, BOLA = 14;                       // meia largura do aro e raio da bola
const DESCANSO = 380, OURO = 5000;                      // entre um arremesso e outro; duração da cesta dourada
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

export function criarCesta(sorteio) {
  const a = sorteio() * 6.28, b = sorteio() * 6.28, dourada = [9000 + sorteio() * 5000, 23000 + sorteio() * 5000, 40000 + sorteio() * 4000];
  return (t) => {
    const s = Math.max(0, t) / 1000, volta = 0.7 * s + 0.0085 * s * s; // acelera aos poucos
    const lado = 25 + 115 * limitar(s / 24, 0, 1), sobe = 66 * limitar((s - 9) / 14, 0, 1);
    return { x: 540 + lado * Math.sin(volta + a), y: 200 + sobe * Math.sin(volta * 1.37 + b), ouro: dourada.some((d) => t >= d && t < d + OURO) };
  };
}
// Segurando, a força sobe até o máximo e volta a descer.
export const forca = (ms) => { const k = (ms / CARGA) % 2; return k < 1 ? k : 2 - k; };
export function arremessar(p, t) { const v = FRACO + (FORTE - FRACO) * p; return { x: MAO.x, y: MAO.y, vx: v * Math.cos(ANGULO), vy: -v * Math.sin(ANGULO), t, ate: t, tocou: false, feita: 0, gira: 0 }; }

// Um passinho de h segundos. Devolve 'aro', 'tabela', 'chao', 'cesta' ou nada.
export function mover(b, cesta, h) {
  const antes = b.y; let som = '';
  b.vy += GRAVIDADE * h; b.x += b.vx * h; b.y += b.vy * h; b.gira += b.vx * h * 0.03;
  if (b.y > CHAO - BOLA && b.vy > 0) { b.y = CHAO - BOLA; b.vy *= -0.55; b.vx *= 0.7; b.morta ??= b.t; if (b.vy < -60) som = 'chao'; }
  if (b.feita || b.morta !== undefined) return som;
  // a tabela é uma parede; as duas pontas do aro são dois pinos redondos
  const parede = cesta.x + ARO + 9;
  if (b.vx > 0 && b.x + BOLA > parede && b.x < parede + 10 && b.y > cesta.y - 74 && b.y < cesta.y + 14) { b.x = parede - BOLA; b.vx *= -0.45; b.tocou = true; som = 'tabela'; }
  for (const s of [-1, 1]) {
    const dx = b.x - (cesta.x + s * ARO), dy = b.y - cesta.y, d = Math.hypot(dx, dy);
    if (d >= BOLA + 3 || !d) continue;
    const nx = dx / d, ny = dy / d, bate = b.vx * nx + b.vy * ny; b.x += nx * (BOLA + 3 - d); b.y += ny * (BOLA + 3 - d);
    if (bate < 0) { b.vx -= 1.55 * bate * nx; b.vy -= 1.55 * bate * ny; b.tocou = true; if (bate < -50) som = 'aro'; }
  }
  if (b.vy > 0 && antes < cesta.y && b.y >= cesta.y && Math.abs(b.x - cesta.x) < ARO) { b.feita = (b.tocou ? 2 : 3) * (cesta.ouro ? 2 : 1); b.vx *= 0.25; b.vy *= 0.45; return 'cesta'; }
  return som;
}

export const basquete = {
  id: 'basquete', nome: 'Cesta fujona', dura: DURA, joystick: false, acao: '', placarCurto: true,
  regras: ['Você fica parado. Quem anda é a cesta!', 'Segure para carregar a força e solte para arremessar.', 'Cesta vale 2 pontos. Direta, sem encostar em nada, vale 3.', 'Quando a cesta fica dourada, vale o dobro.'],
  toque: 'Segure o dedo em qualquer lugar da tela e solte.', teclado: 'Segure a barra de espaço (ou o botão do mouse) e solte.',
  formato: emPontos,
  capa(c, L, A, t) { const m = encaixar(L, A, LARG, ALT); quadra(c, L, A, m); c.save(); c.translate(m.x, m.y); c.scale(m.z, m.z); cestaAtras(c, { x: 560 + Math.sin(t / 900) * 90, y: 170 }); cestaFrente(c, { x: 560 + Math.sin(t / 900) * 90, y: 170 }, 0); c.restore(); },

  criar(arena) {
    const cesta = criarCesta(arena.sorteador()), outros = arena.jogadores.map(() => ({ p: 0, c: 0, festa: -1e9, ganhou: 0 }));
    let bolas = [], pontos = 0, cestas = 0, desde = null, livreEm = 0, jogouEm = -1e9, balanco = -1e9, avisos = [], ouro = false, mudou = false, repetir = false, agora = 0;
    const eu = arena.jogadores[arena.eu];
    return {
      apertar(t) { if (desde === null) desde = Math.max(t, livreEm); },
      soltar(t = agora) {
        if (desde === null) return; const p = forca(t - desde), cedo = t < desde + 60; desde = null;
        if (cedo || t >= DURA) return; // toque sem querer não gasta a bola
        bolas.push(arremessar(p, t)); jogouEm = t; livreEm = t + DESCANSO; tocar('sopro', { vol: 0.5 });
      },
      tocar(x, y, t) { segurarTela(this, t); },
      passo(t) {
        agora = t;
        // Cada bola avança de 5 em 5 ms até alcançar o relógio. Se o aparelho engasgar,
        // ela recupera o atraso: o mesmo arremesso dá o mesmo resultado em qualquer um.
        for (const b of bolas) while (b.ate + 5 <= t) {
          b.ate += 5; const q = b.ate, alvo = cesta(q), som = mover(b, alvo, 0.005);
          if (som === 'cesta') { pontos += b.feita; cestas++; mudou = true; balanco = q; avisos.push({ t: q, x: alvo.x, y: alvo.y - 40, texto: b.tocou ? `+${b.feita}` : `Direta! +${b.feita}`, ouro: alvo.ouro }); tocar('rede'); tocar(b.tocou ? 'moeda' : 'estrela', { vol: 0.8, em: 60 }); }
          else if (som) tocar({ aro: 'aro', tabela: 'madeira', chao: 'quique' }[som], { vol: som === 'chao' ? 0.35 : 0.7 });
          if (som === 'chao' && b.morta === b.t) b.morta = q + 0.5;
        }
        bolas = bolas.filter((b) => b.x < LARG + 200 && b.x > -200 && !(b.morta !== undefined && t - b.morta > 900)); avisos = avisos.filter((a) => t - a.t < 1100);
        const o = cesta(t).ouro; if (o && !ouro && t > 0) tocar('brilho'); ouro = o;
      },
      recado() { if (!mudou) return null; const r = { p: pontos, c: cestas }; mudou = repetir = !repetir; return r; }, // cada novidade vai duas vezes: um recado pode se perder
      receber(i, d) { const o = outros[i], p = Number(d.p), n = Number(d.c); if (!Number.isInteger(p) || !Number.isInteger(n) || n <= o.c || p > 2000) return; Object.assign(o, { ganhou: p - o.p, p, c: n, festa: agora }); },
      placar: () => arena.jogadores.map((_, i) => ({ i, v: i === arena.eu ? pontos : outros[i].p })).sort((a, b) => b.v - a.v),
      resultado: () => ({ pontos }),

      desenhar(c, L, A, t) {
        const m = encaixar(L, A, LARG, ALT), alvo = cesta(t); quadra(c, L, A, m);
        c.save(); c.translate(m.x, m.y); c.scale(m.z, m.z);
        // a torcida: os outros jogadores, que pulam quando acertam
        const banco = arena.jogadores.map((j, i) => [j, i]).filter(([, i]) => i !== arena.eu), vao = Math.min(56, 500 / Math.max(1, banco.length));
        if (banco.length) { c.fillStyle = '#7a4d2c'; c.beginPath(); c.roundRect(236, CHAO - 22, vao * banco.length + 8, 12, 4); c.fill(); c.fillStyle = '#5d3820'; for (const x of [246, 222 + vao * banco.length]) c.fillRect(x, CHAO - 12, 8, 14); }
        banco.forEach(([j, i], k) => {
          const o = outros[i], f = t - o.festa, festa = f < 1000, x = 240 + vao * (k + 0.5), y = CHAO - 20 - (festa ? Math.abs(Math.sin(f / 160)) * 16 : 0);
          c.save(); c.translate(x, y); c.scale(0.46, 0.46); desenharAvatar(c, j.avatar, 0, 0, { t: arena.calma ? 0 : t, semente: i, escala: m.z, sombra: false, emote: festa ? { nome: 'comemorar', ms: f } : null }); c.restore();
          escrever(c, j.nome.slice(0, 12), x, CHAO + 7 + (k % 2) * 13, Math.max(10.5, 10 / m.z), '#fff', { borda: j.cor }); if (festa) escrever(c, `+${o.ganhou}`, x, y - 66 - f * 0.012, 15, '#ffd75e');
        });
        cestaAtras(c, alvo);
        const carrega = desde !== null && t >= desde, p = carrega ? forca(t - desde) : 0;
        if (carrega) { // por onde a bola vai começar a voar
          const b = arremessar(p, t); for (let i = 1; i <= 9; i++) { const s = i * 0.062; c.globalAlpha = 1 - i * 0.085; c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x + b.vx * s, b.y + b.vy * s + (GRAVIDADE * s * s) / 2, 5 - i * 0.3, 0, 7); c.fill(); } c.globalAlpha = 1;
        }
        const solto = t - jogouEm;
        c.fillStyle = 'rgba(20,50,70,.25)'; c.beginPath(); c.ellipse(PES, CHAO + 3, 34, 7, 0, 0, 7); c.fill();
        c.save(); c.translate(PES, CHAO); desenharAvatar(c, eu.avatar, 0, 0, { t: arena.calma ? 0 : t, semente: arena.eu, escala: m.z * 2, sombra: false, inclina: carrega ? -0.05 - p * 0.1 : solto < 260 ? 0.12 : 0, emote: carrega || solto < 420 || t >= livreEm - 140 ? { nome: 'acenar', ms: 0 } : null }); c.restore();
        if (t >= livreEm - 140) bolaDeBasquete(c, MAO.x - (carrega ? p * 10 : 0), MAO.y + (carrega ? p * 5 : 0), 0);
        for (const b of bolas) { c.globalAlpha = b.morta === undefined ? 1 : limitar((900 - (t - b.morta)) / 400, 0, 1); bolaDeBasquete(c, b.x, b.y, b.gira); } c.globalAlpha = 1;
        cestaFrente(c, alvo, t - balanco);
        if (carrega) { // a barra de força, ao lado de quem joga
          const x = 16, y = 214, h = 150; c.fillStyle = 'rgba(11,36,25,.8)'; c.beginPath(); c.roundRect(x - 4, y - 4, 26, h + 8, 13); c.fill();
          const g = c.createLinearGradient(0, y + h, 0, y); g.addColorStop(0, '#5fd38a'); g.addColorStop(0.6, '#ffd75e'); g.addColorStop(1, '#ff6b5a'); c.fillStyle = g; c.beginPath(); c.roundRect(x, y + h * (1 - Math.max(0.12, p)), 18, h * Math.max(0.12, p), 9); c.fill();
        }
        for (const a of avisos) { const k = (t - a.t) / 1100; c.globalAlpha = 1 - k * k; escrever(c, a.texto, a.x, a.y - k * 46, 27, a.ouro ? '#ffd75e' : '#fff'); } c.globalAlpha = 1;
        if (!cestas && t < 9000 && t > 0 && !carrega && !bolas.length) escrever(c, 'Segure e solte!', MAO.x + 40, MAO.y - 50, 19, '#ffd75e');
        if (alvo.ouro) escrever(c, 'Vale o dobro!', 400, 62, 20, '#ffd75e');
        c.restore();
        escrever(c, emPontos(pontos), arena.espaco().recorteE + 100, 27, 22, '#ffd75e', { alinhar: 'left' }); // ao lado do botão Sair
      },
    };
  },
};

// ---------- desenho ----------
function quadra(c, L, A, { z, y }) {
  const chao = y + CHAO * z, g = c.createLinearGradient(0, 0, 0, chao); g.addColorStop(0, '#142c4c'); g.addColorStop(0.7, '#3b6a8c'); g.addColorStop(1, '#8fb4c4'); c.fillStyle = g; c.fillRect(0, 0, L, chao);
  c.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 46; i++) c.fillRect(((i * 0.618) % 1) * L, ((i * 0.377) % 1) * chao * 0.6, 2, 2);
  for (let i = 0; i * 64 * z < L + 60; i++) pinheiro(c, i * 64 * z, chao - 22 * z, (0.9 + ((i * 37) % 10) / 16) * z, '#1f4d4a', '#275b54');
  c.fillStyle = '#eaf3f5'; c.beginPath(); c.moveTo(0, chao - 24 * z); c.quadraticCurveTo(L * 0.3, chao - 44 * z, L * 0.55, chao - 26 * z); c.quadraticCurveTo(L * 0.8, chao - 14 * z, L, chao - 34 * z); c.lineTo(L, A); c.lineTo(0, A); c.fill();
  c.fillStyle = '#c98f56'; c.fillRect(0, chao, L, A); c.fillStyle = '#b57c46'; for (let x = -1; x * 70 * z < L; x++) c.fillRect(x * 70 * z, chao, 2.5 * z, A); c.fillStyle = '#f7efe0'; c.fillRect(0, chao, L, 4 * z);
  // varal de luzes: é por ele que a cesta corre
  c.strokeStyle = '#0f2a22'; c.lineWidth = 3 * z; c.beginPath(); c.moveTo(0, y + 14 * z); c.lineTo(L, y + 14 * z); c.stroke(); for (let i = 0; i * 34 * z < L; i++) { c.fillStyle = ['#ff6b5a', '#ffd75e', '#7ed0ff', '#8be39a'][i % 4]; c.beginPath(); c.arc(i * 34 * z, y + 20 * z, 4 * z, 0, 7); c.fill(); }
}
function cestaAtras(c, { x, y, ouro }) {
  const lado = x + ARO + 9;
  c.strokeStyle = '#e8d9a8'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(lado + 4, 14); c.lineTo(lado + 4, y - 70); c.stroke(); c.fillStyle = '#26302c'; c.beginPath(); c.arc(lado + 4, 14, 7, 0, 7); c.fill();
  if (ouro) { const g = c.createRadialGradient(x, y, 6, x, y, 96); g.addColorStop(0, 'rgba(255,220,110,.75)'); g.addColorStop(1, 'rgba(255,220,110,0)'); c.fillStyle = g; c.fillRect(x - 100, y - 100, 200, 200); }
  c.fillStyle = '#7a4d2c'; c.beginPath(); c.roundRect(lado, y - 76, 11, 92, 4); c.fill(); c.fillStyle = '#c8323a'; c.fillRect(lado, y - 46, 11, 26); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(lado + 5, y - 76, 10, 5, 0, 0, 7); c.fill();
  c.strokeStyle = ouro ? '#c9921a' : '#b8431f'; c.lineWidth = 5; c.beginPath(); c.ellipse(x, y, ARO, 8, 0, Math.PI, 0); c.stroke();
}
function cestaFrente(c, { x, y, ouro }, balanco) {
  const estica = balanco < 420 ? Math.sin((balanco / 420) * Math.PI) * 12 : 0;
  c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = 1.8; for (let i = 0; i <= 6; i++) { const a = -1 + i / 3; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + a * ARO, y + Math.sqrt(Math.max(0, 1 - a * a)) * 8); c.lineTo(x + limitar(a + s * 0.33, -1, 1) * ARO * 0.8, y + 24 + estica * 0.5); c.lineTo(x + limitar(a, -1, 1) * ARO * 0.58, y + 46 + estica); c.stroke(); } }
  c.strokeStyle = ouro ? '#ffd23f' : '#f0642c'; c.lineWidth = 5; c.beginPath(); c.ellipse(x, y, ARO, 8, 0, 0, Math.PI); c.stroke();
  if (ouro) for (const [dx, dy, r] of [[-46, -24, 7], [-20, -44, 5], [18, 62, 6]]) estrela(c, x + dx, y + dy, r, '#fff3c0');
}
function bolaDeBasquete(c, x, y, gira) {
  c.save(); c.translate(x, y); c.rotate(gira); c.fillStyle = '#e8782c'; c.beginPath(); c.arc(0, 0, BOLA, 0, 7); c.fill(); c.strokeStyle = '#6b2f10'; c.lineWidth = 1.7; c.stroke();
  c.beginPath(); c.moveTo(-BOLA, 0); c.lineTo(BOLA, 0); c.moveTo(0, -BOLA); c.lineTo(0, BOLA); c.stroke(); for (const s of [-1, 1]) { c.beginPath(); c.arc(s * BOLA * 1.25, 0, BOLA * 0.95, s > 0 ? 2.25 : -0.9, s > 0 ? 4.03 : 0.9); c.stroke(); } c.restore();
  c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x - 5, y - 6, 3.5, 0, 7); c.fill();
}
