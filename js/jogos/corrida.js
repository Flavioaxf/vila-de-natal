// CORRIDA NA NEVE — pule, abaixe e vá mais longe que os outros.
//
// Tudo acontece numa pista de números: "d" é quantos pixels a pessoa já correu.
// Os obstáculos têm um d fixo, sorteado com a mesma semente em todo navegador.
// A velocidade cresce com o tempo e despenca num tropeço. Três tropeços e fim.
//
// Os outros aparecem transparentes, no lugar em que estariam na MESMA pista. O
// recado de cada um diz só: até onde fui e em que pontos pulei.

import { desenharAvatar } from '../avatar.js';
import { tocar } from '../som.js';
import { noToque } from '../controles.js';
import { escrever } from '../podio.js';

const DURA = 60000, CORACOES = 3;
const CHAO = 318, ALTURA = 400;          // a cena é pensada com 400 de altura e esticada para a tela
const GRAVIDADE = 2600, PULO = 880, PULINHO = 600; // soltou cedo = pulinho
const CORPO = 15;                        // meia largura de quem corre, um pouco menor que o desenho: na dúvida, passou
const DE_PE = 84, ABAIXADO = 44;         // altura do corpo
const MERGULHO = 9000;                   // abaixar no ar = cair rápido, para emendar um pulo num "abaixa"
export const TIPOS = {
  presente: { meia: 21, alt: 42 }, toco: { meia: 24, alt: 34 }, dupla: { meia: 45, alt: 40 },
  pilha: { meia: 23, alt: 74 },          // só com pulo cheio
  bola: { meia: 20, alt: 40, piso: 100 }, // enfeite pendurado: aqui NÃO se pula
  galho: { meia: 30, piso: 54 },         // galhada baixa: só passa abaixado
  rolando: { meia: 20, alt: 38, rola: 1.35 }, // vem de encontro: chega 35% mais rápido que os parados
};
export const velocidade = (t) => 345 + 320 * Math.min(1, t / 42000);

export function criarPista(sorteio) {
  const lista = []; let d = 900, s = 2.7, antes = ''; // s: os segundos de corrida até ali, sem tropeçar
  while (s < 75) {
    const p = Math.min(1, s / 40), nomes = ['presente', 'toco', ...(s > 5 ? ['galho', 'galho', 'dupla'] : []), ...(s > 10 ? ['bola', 'pilha', 'pilha'] : []), ...(s > 16 ? ['rolando', 'rolando', 'galho'] : [])];
    let tipo = nomes[Math.floor(sorteio() * nomes.length)];
    if (tipo === 'bola' && antes === 'bola') tipo = 'galho';
    lista.push({ d, tipo, cor: Math.floor(sorteio() * 4) }); antes = tipo;
    // o espaço é medido em segundos: dá sempre para cair e pular de novo
    const folga = 0.98 - 0.29 * p + sorteio() * (0.72 - 0.5 * p); d += velocidade(s * 1000) * folga; s += folga;
  }
  return lista;
}
const ARCO = (2 * PULO) / GRAVIDADE; // quanto dura um pulo cheio

export const corrida = {
  id: 'corrida', nome: 'Corrida na neve', dura: DURA, joystick: false, acao: 'Pular',
  regras: ['Seu personagem corre sozinho. Pule o que aparecer no chão.', 'Galhada baixa: abaixe! Bola de enfeite no alto: não pule.', 'O "!" avisa que vem uma bola de neve rolando.', 'Tropeçou, perde velocidade e um coração. No terceiro, acabou.', 'Ganha quem for mais longe em 1 minuto.'],
  toque: 'Lado direito da tela pula, lado esquerdo abaixa. Segurar pula mais alto.', teclado: 'Espaço ou seta para cima pula, seta para baixo (ou S) abaixa. No ar, ela faz cair mais rápido.',
  formato: (v) => `${v} m`,
  capa: (c, L, A, t) => { const z = A / ALTURA; c.save(); c.scale(z, z); cenario(c, L / z, t * 0.12); c.restore(); },

  criar(arena) {
    const pista = criarPista(arena.sorteador()), historia = []; // historia: [t, d] de onde estive, para comparar com os outros
    const eu = { d: 0, y: 0, vy: 0, coracoes: CORACOES, tropecouEm: -1e9, caiuEm: 0, segurando: false, fase: 0, abaixado: false, mergulha: false };
    const outros = arena.jogadores.map(() => ({ pontos: [], pulos: [], coracoes: CORACOES, fora: false }));
    let pulos = [], proximo = 0, querPular = -1e9, neve = [], sobra = 0, setaCima = false, setaBaixo = false, dedoAbaixa = null, camera = 0, larg = 800;
    const abaixar = (sim) => { eu.abaixado = sim; eu.mergulha = sim && eu.y > 0; if (sim && !eu.caiuEm) tocar('gelo', { vol: 0.35 }); };
    const metros = (d) => Math.floor(d / 40);

    function simular(t) { // passos fixos de 5 ms: o pulo tem a mesma altura em qualquer aparelho
      const h = 0.005, sofre = Math.min(1, (t - eu.tropecouEm) / 1500), v = eu.caiuEm ? 0 : velocidade(t) * (0.3 + 0.7 * sofre);
      eu.d += v * h; eu.fase += h * v * 0.036;
      if (eu.y === 0 && t - querPular < 130 && !eu.caiuEm) { // apertou um tiquinho antes de tocar o chão: vale
        eu.vy = PULO; querPular = -1e9; pulos.push(Math.round(eu.d)); tocar('sopro', { vol: 0.4, tom: 1.3 });
      }
      if (eu.vy > PULINHO && !eu.segurando && eu.y > 24) eu.vy = PULINHO;
      if (eu.y > 0 || eu.vy > 0) { eu.vy -= (eu.mergulha ? MERGULHO : GRAVIDADE) * h; eu.y += eu.vy * h; if (eu.y <= 0) { eu.y = eu.vy = 0; eu.mergulha = false; tocar('neve', { vol: 0.5 }); for (let i = 0; i < 5; i++) neve.push({ d: eu.d, t, vx: (i - 2) * 30 }); } }
      while (proximo < pista.length && pista[proximo].d + 60 < eu.d) proximo++;
      if (t - eu.tropecouEm < 1700 || eu.caiuEm) return;
      for (let i = proximo; i < proximo + 2 && i < pista.length; i++) {
        const o = pista[i], k = TIPOS[o.tipo], corpo = eu.abaixado && eu.y < 8 ? ABAIXADO : DE_PE;
        if (Math.abs(o.d - eu.d) * (k.rola ?? 1) > k.meia + CORPO) continue;
        if (k.piso ? eu.y + corpo < k.piso + 8 : eu.y > k.alt - 9) continue; // pendurado: passa por baixo; no chão: passa por cima
        eu.tropecouEm = t; eu.coracoes--; tocar('baque'); tocar('negado', { vol: 0.5, em: 90 });
        if (!eu.coracoes) { eu.caiuEm = t; eu.vy = 0; }
        return;
      }
    }

    return {
      apertar(t) { eu.segurando = true; querPular = t; },
      soltar() { eu.segurando = false; },
      // No celular, metade esquerda abaixa e metade direita pula. Cada dedo solta só o que ele apertou.
      tocar(x, y, t, id) {
        const abaixa = noToque() && x < larg / 2; if (abaixa) { dedoAbaixa = id; abaixar(true); } else this.apertar(t);
        const solta = (ev) => { if (ev.pointerId !== id) return; removeEventListener('pointerup', solta); removeEventListener('pointercancel', solta); if (!abaixa) this.soltar(); else if (dedoAbaixa === id) { dedoAbaixa = null; abaixar(false); } };
        addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
      },
      passo(t, dt) {
        const cima = arena.dir().y < -0.5; // seta para cima também pula
        if (cima !== setaCima) { setaCima = cima; if (cima) this.apertar(t); else this.soltar(); }
        const baixo = arena.dir().y > 0.5; if (baixo !== setaBaixo) { setaBaixo = baixo; abaixar(baixo); }
        sobra += dt; const n = Math.floor(sobra / 0.005); sobra -= n * 0.005;
        for (let i = n; i > 0; i--) simular(t - i * 5);
        if (dt) { historia.push([t, eu.d]); if (historia.length > 500) historia.shift(); }
        neve = neve.filter((f) => t - f.t < 450);
      },
      recado(t) { const r = { t: Math.round(t), d: Math.round(eu.d), v: eu.caiuEm ? 0 : Math.round(velocidade(t)), p: pulos.slice(-8), c: eu.coracoes }; pulos = pulos.slice(-3); return r; },
      receber(i, d) {
        const o = outros[i], n = [Number(d.t), Number(d.d)];
        if (!n.every(Number.isFinite) || (o.pontos.length && n[0] <= o.pontos.at(-1)[0])) return;
        o.pontos.push(n); if (o.pontos.length > 8) o.pontos.shift();
        o.v = Number(d.v) || 0; o.coracoes = Number(d.c) || 0; o.fora = !o.coracoes;
        if (Array.isArray(d.p)) o.pulos = [...new Set([...o.pulos, ...d.p.map(Number)])].slice(-20);
      },
      placar() { return arena.jogadores.map((_, i) => ({ i, v: metros(i === arena.eu ? eu.d : outros[i].pontos.at(-1)?.[1] ?? 0) })).sort((a, b) => b.v - a.v); },
      resultado: () => ({ pontos: metros(eu.d) }),
      acabou: () => !!eu.caiuEm,
      todosFora: () => outros.every((o, i) => i === arena.eu || o.fora),

      desenhar(c, L, A, t) {
        const z = A / ALTURA, W = L / z, px = Math.min(W * 0.22, 230), antes = t - arena.atraso, meu = em(historia, antes, 0);
        // Compara cada um comigo no MESMO instante: o atraso da rede não vira vantagem.
        const onde = outros.map((o, i) => eu.d + em(o.pontos, antes, o.v ?? velocidade(0)) - meu - 8 * i);
        // Sem notícia há muito tempo: fechou o navegador ou caiu a internet.
        const some = outros.map((o, i) => i === arena.eu || o.fora || t - (o.pontos.at(-1)?.[0] ?? 0) > arena.atraso * 2 + 2500);
        // Quem já saiu assiste: a câmera vai até quem está na frente.
        const correndo = onde.filter((_, i) => !some[i]), assiste = eu.caiuEm && t - eu.caiuEm > 1300 && correndo.length;
        camera = assiste ? camera + (Math.max(...correndo) - camera) * 0.09 : eu.d;
        const x0 = camera - px; // que ponto da pista está na beirada esquerda da tela
        larg = L; c.save(); c.scale(z, z); cenario(c, W, camera);
        // os outros, um pouco mais ao fundo
        const corredor = (j, d, y, opcoes) => { c.fillStyle = 'rgba(40,60,80,.2)'; c.beginPath(); c.ellipse(d - x0, CHAO + 2, 22 - y * 0.05, 5, 0, 0, 7); c.fill(); c.save(); c.translate(d - x0, CHAO - y); if (opcoes.abaixado) c.scale(1.15, 0.5); desenharAvatar(c, j.avatar, 0, 0, { escala: z * 2, sombra: false, passada: 1, inclina: 0.1, t: arena.calma ? 0 : t, ...opcoes }); c.restore(); };
        c.save(); c.translate(0, -9); c.globalAlpha = assiste ? 0.85 : 0.36;
        outros.forEach((o, i) => {
          if (some[i]) return;
          const d = onde[i];
          if (d < x0 - 40 || d > x0 + W + 40) return;
          const sob = pista.some((b) => b.tipo === 'galho' && Math.abs(b.d - d) < 80); // passando pela galhada: abaixado
          corredor(arena.jogadores[i], d, sob ? 0 : alturaDe(o, d, pista), { fase: d * 0.036, semente: i, abaixado: sob });
        });
        c.restore();
        for (const o of pista) {
          const rola = TIPOS[o.tipo].rola, x = rola ? px + (o.d - camera) * rola : o.d - x0; if (x > -80 && x < W + 80) obstaculo(c, o, x, t);
          if (rola && x > W - 20 && o.d - camera < velocidade(t) * 1.7 && Math.floor(t / 120) % 2) { c.fillStyle = '#c8323a'; c.beginPath(); c.arc(W - 28, CHAO - 82, 19, 0, 7); c.fill(); escrever(c, '!', W - 28, CHAO - 81, 27, '#fff', { borda: null }); }
        }
        for (const f of neve) { const k = (t - f.t) / 450; c.fillStyle = `rgba(255,255,255,${1 - k})`; c.beginPath(); c.arc(f.d - x0 + f.vx * k, CHAO - 14 * Math.sin(k * 3.1), 4, 0, 7); c.fill(); }
        const doi = t - eu.tropecouEm;
        if (!(doi < 1600 && !eu.caiuEm && Math.floor(doi / 90) % 2)) { // pisca enquanto está protegido
          if (eu.caiuEm) { c.save(); c.translate(eu.d - x0, CHAO); c.rotate(Math.min(1, (t - eu.caiuEm) / 260) * 1.5); desenharAvatar(c, arena.jogadores[arena.eu].avatar, 0, 0, { escala: z * 2, sombra: false }); c.restore(); }
          else corredor(arena.jogadores[arena.eu], eu.d, eu.y, { fase: eu.fase, inclina: doi < 400 ? 0.45 : 0.1, abaixado: eu.abaixado && eu.y < 8 });
        }
        c.restore();
        const borda = arena.espaco?.().recorteE ?? 0;
        if (noToque() && !eu.caiuEm) { const x = borda + 64, y = A - 62; c.globalAlpha = eu.abaixado ? 1 : 0.8; c.fillStyle = '#2f6d9a'; c.strokeStyle = '#e8b23a'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 45, 0, 7); c.fill(); c.stroke(); escrever(c, 'Abaixar', x, y, 15, '#fff', { borda: null }); c.globalAlpha = 1; } // par do botão Pular
        for (let i = 0; i < CORACOES; i++) coracao(c, borda + 100 + i * 28, 25, i < eu.coracoes ? '#e0394a' : 'rgba(11,36,25,.45)');
        c.font = '700 20px "DM Sans", sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineWidth = 4; c.strokeStyle = 'rgba(11,36,25,.8)'; c.strokeText(`${metros(eu.d)} m`, borda + 186, 26); c.fillStyle = '#fff'; c.fillText(`${metros(eu.d)} m`, borda + 186, 26);
      },
    };
  },
};

// Onde a pessoa estava no instante t, a partir dos pontos conhecidos.
function em(pontos, t, v) {
  if (!pontos.length) return Math.max(0, t / 1000) * v;
  if (t <= pontos[0][0]) return pontos[0][1] * Math.max(0, t / (pontos[0][0] || 1));
  for (let i = pontos.length - 1; i >= 0; i--) if (pontos[i][0] <= t) {
    const [ta, da] = pontos[i], b = pontos[i + 1];
    return b ? da + ((b[1] - da) * (t - ta)) / (b[0] - ta) : da + (v * Math.min(3000, t - ta)) / 1000;
  }
  return 0;
}
// A altura de um "fantasma" neste ponto da pista. Se ainda não sabemos se ele
// pulou ali, supomos que sim: ninguém atravessa um presente.
function alturaDe(o, d, pista) {
  const v = o.v || 330, arco = (inicio) => { const s = (d - inicio) / v; return s > 0 && s < ARCO ? s * PULO - (GRAVIDADE * s * s) / 2 : 0; };
  let y = 0;
  for (const p of o.pulos) y = Math.max(y, arco(p));
  if (!y && d > (o.pontos.at(-1)?.[1] ?? 0)) for (const b of pista) if (!TIPOS[b.tipo].piso && Math.abs(b.d - d) < 400) y = Math.max(y, arco(b.d - (v * ARCO) / 2));
  return y;
}

// ---------- desenho ----------
function coracao(c, x, y, cor) { c.save(); c.translate(x, y); c.beginPath(); c.moveTo(0, 9); c.bezierCurveTo(-15, -2, -9, -13, 0, -5); c.bezierCurveTo(9, -13, 15, -2, 0, 9); c.fillStyle = cor; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.stroke(); c.restore(); }
function pinheiro(c, x, y, k, a, b) { for (let i = 0; i < 3; i++) { const l = (30 - i * 7) * k, base = y - i * 20 * k; c.fillStyle = i % 2 ? b : a; c.beginPath(); c.moveTo(x - l, base); c.lineTo(x, base - 38 * k); c.lineTo(x + l, base); c.fill(); } }
function cenario(c, W, d) {
  const ceu = c.createLinearGradient(0, 0, 0, CHAO); ceu.addColorStop(0, '#16324f'); ceu.addColorStop(0.65, '#4d7f98'); ceu.addColorStop(1, '#e9b98f'); c.fillStyle = ceu; c.fillRect(0, 0, W, CHAO);
  c.fillStyle = '#fdf3d6'; c.beginPath(); c.arc(W * 0.78, 74, 24, 0, 7); c.fill();
  // cada camada anda numa velocidade: quanto mais longe, mais devagar
  const camada = (vel, passo, pintar) => { const des = d * vel; for (let i = Math.floor(des / passo) - 1; i * passo - des < W + passo; i++) pintar(i * passo - des, Math.abs((i * 7919) % 97) / 97, i); };
  camada(0.06, 260, (x, k) => { c.fillStyle = '#a9c4d2'; c.beginPath(); c.moveTo(x - 210, CHAO); c.lineTo(x, 130 + k * 70); c.lineTo(x + 210, CHAO); c.fill(); c.fillStyle = '#eef5f7'; const y = 130 + k * 70; c.beginPath(); c.moveTo(x - 38, y + 34); c.lineTo(x, y); c.lineTo(x + 38, y + 34); c.lineTo(x + 14, y + 26); c.lineTo(x, y + 38); c.lineTo(x - 16, y + 25); c.fill(); });
  c.fillStyle = '#cfe0e6'; c.fillRect(0, CHAO - 34, W, 40);
  camada(0.22, 74, (x, k) => pinheiro(c, x + k * 40, CHAO - 26, 0.75 + k * 0.4, '#2c5f58', '#336a62'));
  camada(0.45, 330, (x, k, i) => {
    if (i % 2) { pinheiro(c, x, CHAO - 4, 1.35, '#1f5a41', '#26694c'); return; }
    const y = CHAO - 6; c.fillStyle = ['#8d3b34', '#3f6d4f', '#4b5f86'][Math.abs(i / 2) % 3]; c.fillRect(x - 44, y - 54, 88, 54); c.fillStyle = '#ffd98a'; c.fillRect(x - 30, y - 38, 20, 20); c.fillRect(x + 10, y - 38, 20, 20);
    c.fillStyle = '#f7fbfc'; c.beginPath(); c.moveTo(x - 58, y - 50); c.lineTo(x, y - 96); c.lineTo(x + 58, y - 50); c.quadraticCurveTo(x, y - 60, x - 58, y - 50); c.fill();
  });
  c.fillStyle = '#eaf3f5'; c.fillRect(0, CHAO - 8, W, 100); c.fillStyle = '#d9b98a'; c.fillRect(0, CHAO + 6, W, 26); c.fillStyle = '#c9a673'; camada(1, 90, (x, k) => { c.beginPath(); c.ellipse(x + k * 50, CHAO + 12 + k * 14, 15 + k * 8, 4, 0, 0, 7); c.fill(); });
  c.fillStyle = '#f7fbfc'; c.fillRect(0, CHAO + 32, W, 60); c.fillStyle = '#d5e5ea'; camada(1, 140, (x, k) => { c.beginPath(); c.ellipse(x, CHAO + 50 + k * 22, 26, 3.5, 0, 0, 7); c.fill(); });
}
const CORES = [['#c8323a', '#ffe08a'], ['#2f7a4b', '#fff'], ['#3a6fb0', '#ffe08a'], ['#8a4aa0', '#fff']];
function caixa(c, x, y, w, h, [cor, fita]) { c.fillStyle = cor; c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, 4); c.fill(); c.fillStyle = fita; c.fillRect(x - 4, y - h, 8, h); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x - w / 2, y - h + 9, w, 3); }
function laco(c, x, y, cor) { c.fillStyle = cor; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * 8, y - 5, 9, 5, s * -0.5, 0, 7); c.fill(); } }
function obstaculo(c, o, x, t) {
  const y = CHAO + 4, cores = CORES[o.cor];
  if (!TIPOS[o.tipo].piso) { c.fillStyle = 'rgba(40,60,80,.2)'; c.beginPath(); c.ellipse(x, y, TIPOS[o.tipo].meia + 8, 5, 0, 0, 7); c.fill(); }
  if (o.tipo === 'presente') { caixa(c, x, y, 44, 40, cores); laco(c, x, y - 39, cores[1]); }
  if (o.tipo === 'dupla') { caixa(c, x - 23, y, 42, 40, cores); caixa(c, x + 23, y, 42, 34, CORES[(o.cor + 1) % 4]); laco(c, x - 23, y - 39, cores[1]); }
  if (o.tipo === 'pilha') { caixa(c, x, y, 48, 42, cores); caixa(c, x, y - 42, 38, 32, CORES[(o.cor + 2) % 4]); laco(c, x, y - 73, CORES[(o.cor + 2) % 4][1]); }
  if (o.tipo === 'toco') { c.fillStyle = '#7a4d2c'; c.beginPath(); c.roundRect(x - 23, y - 30, 46, 30, 4); c.fill(); c.fillStyle = '#5d3820'; for (const s of [-12, 2, 13]) c.fillRect(x + s, y - 24, 2.5, 20); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y - 30, 25, 7, 0, 0, 7); c.fill(); }
  if (o.tipo === 'rolando') {
    c.save(); c.translate(x, y - 21); c.rotate(-x / 21); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 21, 0, 7); c.fill(); c.strokeStyle = '#6f9db3'; c.lineWidth = 3; c.stroke(); c.strokeStyle = '#a9c9d6'; c.beginPath(); c.arc(0, 0, 12, 0.3, 2); c.stroke(); c.beginPath(); c.arc(0, 0, 8, 3, 5); c.stroke(); c.fillStyle = '#7a4d2c'; c.fillRect(7, -11, 4, 9); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3; for (const q of [8, 20, 32]) { c.beginPath(); c.moveTo(x + 28, y - q); c.lineTo(x + 46 + q / 2, y - q); c.stroke(); }
  }
  if (o.tipo === 'galho') { // uma cortina de pinheiro que desce do alto e termina em pingentes
    const base = CHAO - 54, m = TIPOS.galho.meia; c.fillStyle = '#5d3820'; c.fillRect(x - 4, 0, 8, base - 20);
    for (let i = 0; i < 5; i++) { const q = base - 14 - i * 30, l = m + 6 - (i % 2) * 6; c.fillStyle = i % 2 ? '#2f7a4b' : '#235c38'; c.beginPath(); c.moveTo(x, q - 36); c.lineTo(x + l, q); c.lineTo(x - l, q); c.fill(); c.fillStyle = '#f7fbfc'; c.beginPath(); c.ellipse(x, q - 30, 11, 4, 0, 0, 7); c.fill(); }
    c.fillStyle = '#dff4ff'; c.strokeStyle = '#4f9cc4'; c.lineWidth = 2; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * 13 - 6, base - 15); c.lineTo(x + i * 13 + 6, base - 15); c.lineTo(x + i * 13, base + (i % 2 ? -3 : 2)); c.closePath(); c.fill(); c.stroke(); }
    c.lineCap = c.lineJoin = 'round'; for (const [cor, w] of [['#0b2419', 12], ['#ffd75e', 6]]) { c.strokeStyle = cor; c.lineWidth = w; c.beginPath(); c.moveTo(x, base - 74); c.lineTo(x, base - 36); c.moveTo(x - 13, base - 49); c.lineTo(x, base - 36); c.lineTo(x + 13, base - 49); c.stroke(); } // seta: por baixo!
  }
  if (o.tipo === 'bola') {
    const bx = x + Math.sin(t / 420 + o.d) * 3, by = CHAO - 122; c.strokeStyle = '#e8d9a8'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 0); c.lineTo(bx, by - 20); c.stroke();
    c.fillStyle = '#d9a62e'; c.fillRect(bx - 5, by - 27, 10, 8); c.fillStyle = cores[0]; c.beginPath(); c.arc(bx, by, 21, 0, 7); c.fill(); c.strokeStyle = cores[1]; c.lineWidth = 4; c.beginPath(); c.arc(bx, by - 26, 34, 0.98, 2.16); c.stroke(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(bx - 7, by - 8, 5, 0, 7); c.fill();
  }
}
