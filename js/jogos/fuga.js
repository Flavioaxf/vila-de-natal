// FUGA NA NEVE — três andares, um monte de coisa vindo e três corações.
//
// Tudo o que ameaça sai de uma lista sorteada com a semente, e a posição de cada
// perigo é uma conta que só depende da hora. Por isso a mesma bola de neve passa no
// mesmo lugar em todos os navegadores, e cada um só confere se ELA bateu em si.
//
// Pela rede vai o caminho de cada pessoa, 10 pontos por segundo, no mesmo formato
// do quadro colorido (4 letras por ponto). Os outros aparecem um pouco atrasados.

import { desenharAvatar } from '../avatar.js';
import { escrever } from '../podio.js';
import { tocar } from '../som.js';
import { anotar, lerCaminho } from './pintura.js';
import { encaixar, pinheiro, estrela, coracao, emPontos } from './comum.js';

const DURA = 55000, CORACOES = 3, PREMIO = 3;           // cada estrela vale 3 segundos
const TIQUE = 100, TIQUES = DURA / TIQUE;
export const LARG = 800, ALT = 400, CHAO = 344;
export const ANDARES = [{ x0: 110, x1: 290, y: 250 }, { x0: 510, x1: 690, y: 250 }, { x0: 300, x1: 500, y: 160 }];
const TETO = 78;                                        // o beiral não deixa subir mais que isto
export const FISICA = { vel: 250, pulo: 640, gravidade: 1750, meia: 12, alto: 54 };
const AVISO = 1000;                                     // ms de aviso antes do pingente e do trenó
const ESTRELA = 6500;                                   // quanto tempo uma estrela espera

export function criarPerigos(sorteio) {
  const lista = []; let t = 2200, treno = -1e9, gelo = -1e9;
  while (t < DURA - 1500) {
    const p = Math.min(1, t / 45000), tipos = ['bola', 'bola', ...(t > 6000 ? ['gelo', 'gelo'] : []), ...(t > 13000 ? ['pulona', 'pulona'] : []), ...(t > 20000 ? ['treno'] : [])];
    let tipo = tipos[Math.floor(sorteio() * tipos.length)];
    if ((tipo === 'treno' && t - treno < 4200) || (tipo === 'gelo' && t - gelo < 350)) tipo = 'bola';
    const lado = sorteio() < 0.5 ? 1 : -1, a = sorteio(), b = sorteio();
    if (tipo === 'bola') lista.push({ tipo, t, lado, r: 15 + a * 9 + p * 5, v: 190 + 120 * p + b * 60 });
    if (tipo === 'pulona') lista.push({ tipo, t, lado, r: 15 + a * 4, v: 170 + 70 * p + b * 40, alto: 100 + a * 110, passo: 900 + b * 350 });
    if (tipo === 'gelo') { gelo = t; lista.push({ tipo, t, x: 40 + a * (LARG - 80), r: 10 }); }
    if (tipo === 'treno') { treno = t; lista.push({ tipo, t, lado, r: 17, v: 480, y: [CHAO, 250, 160][Math.floor(a * 3)] - 19 }); }
    t += 1050 - 600 * p + sorteio() * 340;
  }
  return lista;
}
// Onde o perigo está agora. Nulo se ainda não chegou ou já foi; aviso = só ameaçando.
export function ondeEsta(o, t) {
  const s = (t - o.t) / 1000; if (s < 0) return null;
  if (o.tipo === 'gelo') { if (s < AVISO / 1000) return { x: o.x, y: 22, aviso: true }; const q = s - AVISO / 1000, y = 22 + 620 * q * q; return y > CHAO - 6 ? null : { x: o.x, y }; }
  const q = o.tipo === 'treno' ? s - AVISO / 1000 : s, x = o.lado > 0 ? -45 + o.v * Math.max(0, q) : LARG + 45 - o.v * Math.max(0, q);
  if (x < -46 || x > LARG + 46) return null;
  if (o.tipo === 'treno') return { x, y: o.y, aviso: q < 0 };
  if (o.tipo === 'pulona') return { x, y: CHAO - o.r - Math.abs(Math.sin((Math.PI * s * 1000) / o.passo)) * o.alto };
  return { x, y: CHAO - o.r };
}
export function criarEstrelas(sorteio) {
  const lista = [];
  for (let t = 3500; t < DURA - 3000; t += 3300 + sorteio() * 900) { const a = ANDARES[Math.floor(sorteio() * 3)], chao = sorteio() < 0.35; lista.push({ t, x: chao ? 60 + sorteio() * (LARG - 120) : a.x0 + 20 + sorteio() * (a.x1 - a.x0 - 40), y: (chao ? CHAO : a.y) - 26 }); }
  return lista;
}
// Um passinho: anda, cai, pousa. p = { x, y, vy, chao, desce }; y é a sola do pé.
export function andar(p, dx, h) {
  const F = FISICA; p.x = Math.max(F.meia, Math.min(LARG - F.meia, p.x + dx * F.vel * h));
  const antes = p.y; p.vy += F.gravidade * h; p.y += p.vy * h; p.chao = false; if (p.y < TETO) { p.y = TETO; p.vy = Math.max(0, p.vy); }
  if (p.vy < 0) return;
  // cada andar só segura quem vem de cima
  for (const a of ANDARES) if (p.desce !== a.y && antes <= a.y + 0.01 && p.y >= a.y && p.x > a.x0 - 6 && p.x < a.x1 + 6) { p.y = a.y; p.vy = 0; p.chao = true; p.desce = 0; return; }
  if (p.y >= CHAO) { p.y = CHAO; p.vy = 0; p.chao = true; p.desce = 0; }
}
export function bateu(p, o, q) {
  const F = FISICA, dx = Math.max(0, Math.abs(q.x - p.x) - F.meia), dy = q.y < p.y - F.alto ? p.y - F.alto - q.y : q.y > p.y ? q.y - p.y : 0;
  return dx * dx + dy * dy < (o.r - 3) ** 2; // na dúvida, passou
}

export const fuga = {
  id: 'fuga', nome: 'Fuga na neve', dura: DURA, joystick: true, acao: 'Pular', saiu: 'Acabaram seus corações',
  regras: ['Fuja das bolas de neve, dos pingentes de gelo e dos trenós.', 'Um "!" avisa de onde vem o trenó. Pingente treme antes de cair.', 'Cada segundo de pé vale 1 ponto. Cada estrela vale 3.', 'São três corações. Perdeu os três, acabou.'],
  toque: 'Joystick para andar, botão para pular. Joystick para baixo desce do andar.', teclado: 'Setas ou WASD para andar. Espaço ou seta para cima pula, seta para baixo desce.',
  formato: emPontos,
  capa(c, L, A, t) { const m = encaixar(L, A, LARG, ALT); fundo(c, L, A, m); c.save(); c.translate(m.x, m.y); c.scale(m.z, m.z); andares(c); for (let i = 0; i < 3; i++) bolaDeNeve(c, ((t * 0.12 + i * 310) % 900) - 50, CHAO - 24, 24, t / 200); c.restore(); },

  criar(arena) {
    const r = arena.sorteador(), perigos = criarPerigos(r), estrelas = criarEstrelas(r).map((e) => ({ ...e, pega: false })), n = arena.jogadores.length;
    const gente = arena.jogadores.map((_, i) => { const x = Math.round((LARG / 2 + (i - (n - 1) / 2) * Math.min(46, 560 / n)) / 4) * 4; return { x, y: CHAO, vy: 0, chao: true, dir: i % 2 ? -1 : 1, fase: 0, passada: 0, trilha: [{ x, y: CHAO }], coracoes: CORACOES, pontos: 0, fora: false }; });
    const eu = gente[arena.eu]; let texto = anotar(eu), tique = 0, enviado = 0, sobra = 0, querPular = -1e9, segurando = false, cima = false, baixo = false, bateuEm = -1e9, caiuEm = 0, pegas = 0, avisos = [], agora = 0, primeiro = 0;
    const soaram = new Set(), meus = (t) => Math.floor((caiuEm || Math.max(0, t)) / 1000) + pegas * PREMIO;

    function simular(t, dx) {
      if (eu.chao && t - querPular < 130) { eu.vy = -FISICA.pulo; eu.chao = false; querPular = -1e9; tocar('sopro', { vol: 0.35, tom: 1.35 }); }
      if (!segurando && eu.vy < -330) eu.vy = -330; // soltou cedo: pulinho
      const voava = !eu.chao; andar(eu, dx, 0.005); if (voava && eu.chao) tocar('neve', { vol: 0.4 });
      for (const e of estrelas) if (!e.pega && t > e.t && t < e.t + ESTRELA && Math.abs(e.x - eu.x) < 26 && Math.abs(e.y - (eu.y - 28)) < 40) { e.pega = true; pegas++; avisos.push({ t, x: e.x, y: e.y - 16, texto: `+${PREMIO}` }); tocar('moeda'); }
      if (t - bateuEm < 1700) return;
      while (primeiro < perigos.length && t - perigos[primeiro].t > 9000) primeiro++;
      for (let i = primeiro; i < perigos.length && perigos[i].t <= t; i++) {
        const q = ondeEsta(perigos[i], t); if (!q || q.aviso || !bateu(eu, perigos[i], q)) continue;
        bateuEm = t; eu.coracoes--; tocar('baque'); tocar('floco', { em: 40 }); if (!eu.coracoes) { caiuEm = t; eu.fora = true; tocar('soluco', { em: 200 }); } return;
      }
    }
    function anotarAte(alvo) { while (tique < alvo) { tique++; const p = anotar(eu); texto += p; eu.trilha.push(lerCaminho(p)[0]); } }
    return {
      apertar(t) { segurando = true; querPular = t; },
      soltar() { segurando = false; },
      passo(t, dt) {
        agora = t; const d = arena.dir();
        // no teclado, a seta para cima também pula; no joystick não, porque sairia sem querer
        const quer = d.y < -0.5 && !arena.espaco().toque; if (quer !== cima) { cima = quer; if (cima) this.apertar(t); else this.soltar(); }
        const desce = d.y > 0.75; if (desce && !baixo && eu.chao && eu.y < CHAO) { eu.desce = eu.y; eu.y += 1; eu.chao = false; } baixo = desce;
        sobra += dt; const k = Math.floor(sobra / 0.005); sobra -= k * 0.005; if (!caiuEm) for (let i = k; i > 0 && !caiuEm; i--) simular(t - i * 5, d.x);
        eu.passada += ((Math.abs(d.x) > 0.15 && eu.chao ? 1 : 0) - eu.passada) * Math.min(1, dt * 14); eu.fase += dt * 14 * eu.passada; if (Math.abs(d.x) > 0.2) eu.dir = d.x > 0 ? 1 : -1;
        if (t > 0 && dt) anotarAte(Math.min(TIQUES, Math.floor(t / TIQUE)));
        for (let i = primeiro; i < perigos.length && perigos[i].t <= t; i++) if (!soaram.has(i) && t > 0) { soaram.add(i); const o = perigos[i]; if (t - o.t < 400) { if (o.tipo === 'treno') tocar('guizo', { vol: 0.9 }); if (o.tipo === 'gelo') tocar('estalo', { vol: 0.8 }); } }
        avisos = avisos.filter((a) => t - a.t < 900);
        const antes = (t - arena.atraso) / TIQUE;
        gente.forEach((p, i) => { // os outros andam sobre a trilha que já chegou
          if (i === arena.eu) return;
          const onde = Math.max(0, Math.min(p.trilha.length - 1, antes)), a = p.trilha[Math.floor(onde)], b = p.trilha[Math.ceil(onde)] ?? a, f = onde % 1;
          if (Math.abs(b.x - a.x) > 2) p.dir = b.x > a.x ? 1 : -1;
          p.passada += ((Math.abs(b.x - a.x) > 2 && a.y === b.y ? 1 : 0) - p.passada) * Math.min(1, dt * 14); p.fase += dt * 14 * p.passada; p.x = a.x + (b.x - a.x) * f; p.y = a.y + (b.y - a.y) * f;
        });
      },
      recado(t) { const de = Math.max(0, enviado - 12); enviado = tique; return { k: de, h: caiuEm && tique * TIQUE - caiuEm > 6000 ? '' : texto.slice(de * 4), c: eu.coracoes, p: meus(t) }; },
      receber(i, d) {
        const p = gente[i], de = Number(d.k), novos = lerCaminho(d.h), c = Number(d.c), v = Number(d.p);
        if (!Number.isInteger(de) || de < 0 || de + novos.length > TIQUES + 2) return;
        while (p.trilha.length < de) p.trilha.push(p.trilha.at(-1));
        novos.forEach((q, j) => { p.trilha[de + j] = q; });
        if (c >= 0 && c <= CORACOES) p.coracoes = c; if (v >= 0 && v < 500) { p.pontos = v; p.em = agora; } p.fora = p.coracoes === 0;
      },
      // quem ainda está de pé segue somando enquanto o próximo recado não chega
      placar: () => gente.map((p, i) => ({ i, v: i === arena.eu ? meus(agora) : p.pontos + (p.fora || p.em === undefined ? 0 : Math.floor(Math.min(2500, agora - p.em) / 1000)) })).sort((a, b) => b.v - a.v),
      resultado: () => ({ pontos: meus(DURA) }),
      acabou: () => !!caiuEm,
      todosFora: () => gente.every((p, i) => i === arena.eu || p.fora),

      desenhar(c, L, A, t) {
        const e = arena.espaco(), m = e.toque ? dePerto(L, A, e, eu.x) : encaixar(L, A, LARG, ALT); fundo(c, L, A, m);
        c.save(); c.translate(m.x, m.y); c.scale(m.z, m.z); andares(c);
        for (const s of estrelas) { const q = t - s.t; if (s.pega || q < 0 || q > ESTRELA || (q > ESTRELA - 1500 && Math.floor(q / 130) % 2)) continue; const y = s.y + Math.sin(t / 260) * 3, k = Math.min(1, q / 220); estrela(c, s.x, y, 15 * k, '#a87412', Math.sin(t / 500) * 0.2); estrela(c, s.x, y - 1, 12.5 * k, '#ffd75e', Math.sin(t / 500) * 0.2); }
        const boneco = (p, i, opcoes) => { c.save(); c.translate(p.x, p.y + 2); c.scale(0.5, 0.5); desenharAvatar(c, arena.jogadores[i].avatar, 0, 0, { fase: p.fase, passada: p.passada, dir: p.dir, t: arena.calma ? 0 : t, semente: i, escala: m.z, sombra: false, ...opcoes }); c.restore(); };
        gente.forEach((p, i) => { if (i === arena.eu || p.fora) return; c.globalAlpha = 0.55; boneco(p, i); c.globalAlpha = 0.9; escrever(c, arena.jogadores[i].nome.slice(0, 12), p.x, p.y - 72, Math.max(10, 10 / m.z), '#fff', { borda: arena.jogadores[i].cor }); }); c.globalAlpha = 1;
        const doi = t - bateuEm;
        if (caiuEm) { const k = Math.min(1, (t - caiuEm) / 900); c.globalAlpha = 1 - k; boneco({ ...eu, y: eu.y - k * 60 }, arena.eu, { inclina: k * 1.4 }); c.globalAlpha = 1; }
        else if (!(doi < 1600 && Math.floor(doi / 90) % 2)) {
          c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(eu.x, eu.y + 1, 19, 5, 0, 0, 7); c.stroke(); boneco(eu, arena.eu, { inclina: eu.chao ? eu.passada * 0.08 : 0.12 });
          c.fillStyle = '#ffd75e'; c.beginPath(); c.moveTo(eu.x - 6, eu.y - 82); c.lineTo(eu.x + 6, eu.y - 82); c.lineTo(eu.x, eu.y - 73); c.fill();
        }
        for (let i = primeiro; i < perigos.length && perigos[i].t <= t; i++) { const q = ondeEsta(perigos[i], t); if (q) perigo(c, perigos[i], q, t, e.toque ? [(e.esq - m.x) / m.z, (L - e.dir - m.x) / m.z] : [0, LARG]); }
        paredes(c, L / m.z);
        for (const a of avisos) { const k = (t - a.t) / 900; c.globalAlpha = 1 - k; escrever(c, a.texto, a.x, a.y - k * 26, 20, '#ffd75e'); } c.globalAlpha = 1;
        c.restore();
        const borda = e.recorteE ?? 0;
        for (let i = 0; i < CORACOES; i++) coracao(c, borda + 100 + i * 28, 25, i < eu.coracoes ? '#e0394a' : 'rgba(11,36,25,.45)');
        escrever(c, emPontos(meus(t)), borda + 186, 26, 20, '#fff', { alinhar: 'left' });
      },
    };
  },
};

// ---------- desenho ----------
// No celular o mundo inteiro entre o joystick e o placar ficava pequeno demais.
// Aqui a câmera chega perto (sobra só um palmo de chão embaixo) e acompanha a
// pessoa: na ponta esquerda do mundo ela aparece logo depois do joystick; na
// direita, logo antes do placar; no meio do caminho, é proporcional.
function dePerto(L, A, { esq, dir }, x) {
  const topo = A * 0.1, z = (A - topo) / (CHAO + 24), sobra = L - dir - esq - LARG * z; // em cima ficam os corações
  return { z, x: esq + (sobra > 0 ? sobra / 2 : sobra * (x / LARG)), y: topo };
}
function fundo(c, L, A, { z, x: anda, y }) {
  const chao = y + CHAO * z, g = c.createLinearGradient(0, 0, 0, chao); g.addColorStop(0, '#1b3353'); g.addColorStop(1, '#7fa9bd'); c.fillStyle = g; c.fillRect(0, 0, L, chao);
  c.fillStyle = '#a3c0ce'; for (let i = -1; i * 210 * z < L; i++) { const x = i * 210 * z, h = (170 + ((Math.abs(i) * 53) % 70)) * z; c.beginPath(); c.moveTo(x - 60 * z, chao); c.lineTo(x + 105 * z, chao - h); c.lineTo(x + 270 * z, chao); c.fill(); }
  c.fillStyle = 'rgba(214,230,236,.75)'; c.fillRect(0, chao - 30 * z, L, 34 * z); for (let i = 0; i * 82 * z < L + 60; i++) pinheiro(c, i * 82 * z, chao - 14 * z, (0.8 + ((i * 37) % 10) / 14) * z, '#35675f', '#3f756b');
  c.fillStyle = '#eef6f8'; c.fillRect(0, chao, L, A); c.fillStyle = '#cfe0e6'; for (let i = Math.floor(-anda / (95 * z)) - 1; anda + i * 95 * z < L + 60; i++) { c.beginPath(); c.ellipse(anda + i * 95 * z, chao + (16 + (Math.abs(i) % 3) * 13) * z, 30 * z, 4 * z, 0, 0, 7); c.fill(); }
  // o beiral de gelo, de onde caem os pingentes
  c.fillStyle = '#d7e9f0'; c.fillRect(0, 0, L, y + 12 * z); for (let i = Math.floor(-anda / (26 * z)) - 1; anda + i * 26 * z < L; i++) { const x = anda + i * 26 * z; c.beginPath(); c.moveTo(x, y + 11 * z); c.lineTo(x + 22 * z, y + 11 * z); c.lineTo(x + 11 * z, y + (18 + ((Math.abs(i) * 7) % 5) * 2.4) * z); c.fill(); }
}
function andares(c) {
  for (const { x0, x1, y } of ANDARES) {
    c.fillStyle = 'rgba(20,50,70,.16)'; c.beginPath(); c.ellipse((x0 + x1) / 2, CHAO + 5, (x1 - x0) / 2, 6, 0, 0, 7); c.fill();
    c.fillStyle = '#7a4d2c'; c.beginPath(); c.roundRect(x0, y, x1 - x0, 17, 6); c.fill(); c.fillStyle = '#5d3820'; for (let x = x0 + 24; x < x1 - 8; x += 30) c.fillRect(x, y + 3, 2.5, 13);
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x0 - 5, y - 2, x1 - x0 + 10, 8, 4); c.fill(); for (let x = x0 + 8; x < x1; x += 27) { c.beginPath(); c.ellipse(x, y + 5, 10, 5.5, 0, 0, 7); c.fill(); }
  }
}
// Tela mais larga que o mundo: barrancos de neve dos dois lados, de onde saem as bolas.
function paredes(c, larg) {
  for (const [x, s] of [[-2, -1], [LARG + 2, 1]]) {
    c.fillStyle = '#c3d9e3'; c.strokeStyle = '#93b5c4'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + s * larg, -200); c.lineTo(x, -200); for (let y = -200; y < CHAO; y += 34) c.quadraticCurveTo(x + s * 13, y + 17, x, y + 34); c.lineTo(x + s * larg, CHAO + 8); c.closePath(); c.fill(); c.stroke();
  }
}
function bolaDeNeve(c, x, y, r, gira) {
  c.save(); c.translate(x, y); c.rotate(gira); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.strokeStyle = '#8fb3c4'; c.lineWidth = 2.5; c.stroke();
  c.strokeStyle = '#c3dae4'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, r * 0.6, 0.3, 1.9); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.35, 3, 4.8); c.stroke(); c.fillStyle = '#7a4d2c'; c.fillRect(r * 0.3, -r * 0.5, 4, 9); c.restore();
}
function perigo(c, o, { x, y, aviso }, t, [de, ate]) { // de, ate: o pedaço do mundo que está à vista
  if (o.tipo === 'bola' || o.tipo === 'pulona') { c.fillStyle = 'rgba(20,50,70,.22)'; c.beginPath(); c.ellipse(x, CHAO + 4, o.r * 0.9, 5, 0, 0, 7); c.fill(); bolaDeNeve(c, x, y, o.r, (o.lado * (t - o.t) * o.v) / 1000 / o.r); }
  if (o.tipo === 'gelo') {
    const treme = aviso ? Math.sin(t / 22) * 2.4 : 0; if (aviso) { c.fillStyle = 'rgba(200,50,58,.28)'; c.beginPath(); c.ellipse(x, CHAO + 4, 17, 5, 0, 0, 7); c.fill(); }
    c.fillStyle = '#e9f8ff'; c.strokeStyle = '#4f9cc4'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - 11 + treme, y - 18); c.lineTo(x + 11 + treme, y - 18); c.lineTo(x + treme, y + 20); c.closePath(); c.fill(); c.stroke();
  }
  if (o.tipo === 'treno') {
    if (aviso) { if (Math.floor(t / 130) % 2) { const bx = o.lado > 0 ? Math.max(0, de) + 24 : Math.min(LARG, ate) - 24; c.fillStyle = '#c8323a'; c.beginPath(); c.arc(bx, o.y, 17, 0, 7); c.fill(); escrever(c, '!', bx, o.y + 1, 25, '#fff', { borda: null }); } return; }
    c.save(); c.translate(x, y); c.scale(o.lado, 1); c.fillStyle = '#c8323a'; c.beginPath(); c.moveTo(-30, -14); c.quadraticCurveTo(-24, 8, -8, 8); c.lineTo(20, 8); c.quadraticCurveTo(32, 6, 30, -10); c.lineTo(20, -6); c.lineTo(-14, -4); c.closePath(); c.fill();
    c.fillStyle = '#2f7a4b'; c.fillRect(-12, -20, 15, 16); c.fillStyle = '#3a6fb0'; c.fillRect(5, -16, 12, 11); c.fillStyle = '#ffd75e'; c.fillRect(-6.5, -20, 4, 16); c.strokeStyle = '#ffd75e'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-28, 17); c.lineTo(24, 17); c.quadraticCurveTo(37, 16, 34, 4); c.stroke(); c.lineWidth = 2.5; for (const q of [-14, 14]) { c.beginPath(); c.moveTo(q, 8); c.lineTo(q, 17); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; for (const q of [-8, 2, 12]) { c.beginPath(); c.moveTo(-38, q); c.lineTo(-62 - q, q); c.stroke(); } c.restore();
  }
}
