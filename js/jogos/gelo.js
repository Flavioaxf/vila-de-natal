// GELO FINO — bate-bate de escorregar. Derrube os outros e não caia na água.
//
// Trombada ao vivo entre 12 pessoas pediria um recado a cada quadro, e a rede
// grátis só deixa um a cada dois segundos. Então o jogo anda em rodadas:
//   mirar      todos escolhem ao mesmo tempo, sem ver a mira dos outros
//   esperar    as miras viajam pela rede
//   deslizar   cada navegador calcula as trombadas com as MESMAS miras
//   bolas      caem onde estava marcado e quebram o gelo
//
// Para a conta sair igual em todos os aparelhos ela só usa + - * / e raiz: seno e
// cosseno podem mudar na última casa de um navegador para outro, e numa trombada
// isso vira uma diferença enorme.
//
// Cada recado leva TODAS as minhas miras até ali. Se um se perder, o próximo
// conserta: no começo de cada rodada a partida inteira é recalculada do zero. O
// resultado oficial (apurar) usa as miras completas de todos.

import { desenharAvatar, normalizarAvatar } from '../avatar.js';
import { escrever } from '../podio.js';
import { tocar } from '../som.js';
import { CONVIDADOS } from './memoria.js';
import { encaixar, emPontos } from './comum.js';

export const RODADAS = 7;
const MIRAR = 5000, ESPERAR = 2500, DESLIZAR = 2600, BOLAS = 1500, VOLTA = MIRAR + ESPERAR + DESLIZAR + BOLAS;
const LARG = 900, ALT = 560, ACHATA = 0.62;            // o gelo é visto de cima, meio de lado
const RAIO = 25, FORTE = 540, ATRITO = 420, PUXAO = 170; // PUXAO: arrastar isto dá a força máxima
const PERTO = 0.9; // no celular, o menor tamanho em que o gelo ainda se enxerga bem
const HEX = 66, FILA = 57, PASSO = 1 / 120, POR_QUADRO = 2, QUADROS = Math.floor(DESLIZAR / 1000 / PASSO / POR_QUADRO);
const VALE_RODADA = 10, VALE_TOMBO = 5, VALE_ULTIMO = 20, MINIMO = 4; // com menos de 4 pessoas, bonecos completam
const SOBRA = [0.88, 0.75, 0.61, 0.47, 0.34, 0.23, 0.14]; // quanto do gelo resta depois de cada rodada

// ---------- as contas ----------
// Uma mira são 4 letras: dx e dy de 0 a 200, com o 100 no meio. '6464' = ficar parado.
const PARADO = '6464', hex = (v) => Math.max(0, Math.min(200, Math.round(v * 100) + 100)).toString(16).padStart(2, '0');
export const escreverMira = ({ x, y }) => hex(x) + hex(y);
export function lerMiras(texto) {
  if (typeof texto !== 'string' || !/^([0-9a-f]{4}){0,7}$/.test(texto)) return [];
  return (texto.match(/.{4}/g) ?? []).map((m) => { let x = (parseInt(m.slice(0, 2), 16) - 100) / 100, y = (parseInt(m.slice(2), 16) - 100) / 100; const d = Math.sqrt(x * x + y * y); if (d > 1) { x /= d; y /= d; } return { x, y }; });
}

// Tudo o que é sorteado sai daqui, sempre na mesma ordem.
export function criarMesa(sorteio, pessoas) {
  const total = Math.max(MINIMO, pessoas), raio = 200 + total * 13, casas = [];
  for (let l = -7; l <= 7; l++) for (let k = -8; k <= 8; k++) { const x = k * HEX + (l % 2 ? HEX / 2 : 0), y = l * FILA; if (x * x + y * y <= raio * raio) casas.push({ x, y, l, cai: RODADAS }); }
  // as da beirada tendem a quebrar antes, mas nem sempre
  const fila = casas.map((q) => ({ q, nota: Math.sqrt(q.x * q.x + q.y * q.y) + sorteio() * 190 })).sort((a, b) => b.nota - a.nota);
  let ja = 0; SOBRA.forEach((resta, r) => { const ate = Math.round(casas.length * (1 - resta)); for (; ja < ate; ja++) fila[ja].q.cai = r; }); // cai = a rodada em que a casa quebra
  const giro = sorteio() * 6.28, lugares = Array.from({ length: total }, (_, i) => { const a = giro + (i / total) * 6.2832; return { x: Math.round(Math.cos(a) * (raio - 75)), y: Math.round(Math.sin(a) * (raio - 75)) }; }); // arredondado: igual em todos
  const acaso = Array.from({ length: RODADAS }, () => Array.from({ length: total }, () => [sorteio(), sorteio(), sorteio()]));
  const linhas = new Map(); for (const q of casas) { if (!linhas.has(q.l)) linhas.set(q.l, []); linhas.get(q.l).push(q); }
  function casaEm(x, y) { // a casa de centro mais perto; null = já é água
    const m = Math.round(y / FILA); let melhor = null, d = 40 * 40;
    for (let l = m - 1; l <= m + 1; l++) for (const q of linhas.get(l) ?? []) { const e = (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y); if (e < d) { d = e; melhor = q; } }
    return melhor;
  }
  return { total, raio, casas, lugares, acaso, temGelo: (x, y, r) => { const q = casaEm(x, y); return !!q && q.cai >= r; } }; // r = quantas rodadas já quebraram
}
// Os bonecos: correm para cima do vizinho mais perto, ou voltam para o meio.
function miraDoBoneco(i, gente, [a, b, c]) {
  const p = gente[i]; let alvo = null, d = 1e9;
  for (const q of gente) if (q !== p && q.caiu < 0) { const e = (q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y); if (e < d) { d = e; alvo = q; } }
  const x = a < 0.65 && alvo ? alvo.x - p.x : -p.x, y = a < 0.65 && alvo ? alvo.y - p.y : -p.y, t = Math.sqrt(x * x + y * y) || 1, f = Math.min(1, t / 190) * (0.55 + b * 0.45);
  return { x: (x / t) * f + (c - 0.5) * 0.35, y: (y / t) * f + (b - 0.5) * 0.35 };
}
// Uma rodada. Muda "gente" e devolve o filme dela: a posição de todos a cada
// 1/60 de segundo, e o que aconteceu (batidas e tombos), para desenhar depois.
function jogarRodada(mesa, gente, miras, r) {
  const filme = { quadros: [], eventos: [] }, n = gente.length;
  gente.forEach((p, i) => { p.vx = miras[i].x * FORTE; p.vy = miras[i].y * FORTE; p.por = -1; p.bola = false; });
  const cair = (i, quando) => { const p = gente[i]; p.caiu = r; p.vx = p.vy = 0; if (p.por >= 0) gente[p.por].tombos++; filme.eventos.push({ t: quando, tipo: 'cai', i, por: p.por, x: p.x, y: p.y }); };
  for (let q = 0; q < QUADROS; q++) {
    for (let s = 0; s < POR_QUADRO; s++) {
      for (const p of gente) { if (p.caiu >= 0) continue; const v = Math.sqrt(p.vx * p.vx + p.vy * p.vy), k = v > ATRITO * PASSO ? 1 - (ATRITO * PASSO) / v : 0; p.vx *= k; p.vy *= k; p.x += p.vx * PASSO; p.y += p.vy * PASSO; }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const a = gente[i], b = gente[j]; if (a.caiu >= 0 || b.caiu >= 0) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy; if (d2 >= 4 * RAIO * RAIO || !d2) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, sobe = (2 * RAIO - d) / 2; a.x -= nx * sobe; a.y -= ny * sobe; b.x += nx * sobe; b.y += ny * sobe;
        const bate = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (bate <= 0) continue;
        const forca = bate * 1.06; a.vx -= forca * nx; a.vy -= forca * ny; b.vx += forca * nx; b.vy += forca * ny; a.por = j; b.por = i; // de mola: quem leva sai voando
        if (bate > 40) filme.eventos.push({ t: (q * POR_QUADRO + s) * PASSO * 1000, tipo: 'bate', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, forca: bate });
      }
      for (let i = 0; i < n; i++) if (gente[i].caiu < 0 && !mesa.temGelo(gente[i].x, gente[i].y, r)) cair(i, (q * POR_QUADRO + s) * PASSO * 1000);
    }
    const f = new Float32Array(n * 2); gente.forEach((p, i) => { f[i * 2] = p.x; f[i * 2 + 1] = p.y; }); filme.quadros.push(f);
  }
  gente.forEach((p, i) => { if (p.caiu < 0 && !mesa.temGelo(p.x, p.y, r + 1)) { p.bola = true; cair(i, DESLIZAR + 620); } }); // a bola de neve quebrou o chão dele
  return filme;
}
// Joga as rodadas 0 até "ate" (sem incluí-la). textos[i] = as miras da pessoa i.
export function jogar(mesa, textos, ate) {
  const pessoas = textos.length, miras = textos.map(lerMiras), gente = mesa.lugares.map(({ x, y }) => ({ x, y, vx: 0, vy: 0, caiu: -1, tombos: 0, por: -1 })), filmes = []; let fim = -1;
  for (let r = 0; r < ate && fim < 0; r++) {
    const antes = gente.map((p) => ({ ...p })), daVez = gente.map((p, i) => (i < pessoas ? miras[i][r] ?? { x: 0, y: 0 } : miraDoBoneco(i, antes, mesa.acaso[r][i])));
    const filme = jogarRodada(mesa, gente, daVez, r); filmes.push({ ...filme, antes, daVez });
    if (gente.filter((p) => p.caiu < 0).length <= 1 || gente.slice(0, pessoas).every((p) => p.caiu >= 0)) fim = r; // sobrou um, ou só bonecos
  }
  const vivos = gente.filter((p) => p.caiu < 0);
  const pontos = gente.slice(0, pessoas).map((p) => (p.caiu >= 0 ? p.caiu : fim >= 0 ? RODADAS : filmes.length) * VALE_RODADA + p.tombos * VALE_TOMBO + (p.caiu < 0 && vivos.length === 1 ? VALE_ULTIMO : 0));
  return { gente, filmes, fim, pontos };
}

export const gelo = {
  id: 'gelo', nome: 'Gelo fino', dura: RODADAS * VOLTA, joystick: false, acao: '', placarCurto: true,
  regras: ['Mire para onde escorregar. Todos se jogam ao mesmo tempo!', 'Trombe nos outros para empurrá-los na água.', 'Depois, bolas de neve quebram o gelo marcado em vermelho.', 'Cada rodada de pé vale 10, cada empurrão na água vale 5, e ser o único em pé vale mais 20.'],
  toque: 'Arraste o dedo para o lado que quer ir. Mais longe, mais força.', teclado: 'Clique e arraste para mirar. Também dá para segurar as setas.',
  formato: emPontos,
  // A conta oficial, com as miras completas de todos.
  apurar(lista, sorteio) { const { pontos } = jogar(criarMesa(sorteio, lista.length), lista.map((p) => p.dados), RODADAS); return Object.fromEntries(lista.map((p, i) => [p.id, pontos[i]])); },
  capa(c, L, A, t) { mar(c, L, A, t); const m = encaixar(L, A, LARG, ALT); capaMesa ??= criarMesa(() => 0.5, 8); c.save(); c.translate(m.x + (LARG / 2) * m.z, m.y + (ALT / 2) * m.z); c.scale(m.z, m.z); pintarGelo(c, capaMesa.casas, 0); c.restore(); },

  criar(arena) {
    const n = arena.jogadores.length, mesa = criarMesa(arena.sorteador(), n), textos = arena.jogadores.map(() => ''), { eu } = arena;
    const elenco = [...arena.jogadores, ...CONVIDADOS.slice(0, Math.max(0, mesa.total - n)).map(([nome, av]) => ({ nome, avatar: normalizarAvatar(av), cor: '#5b6b66' }))];
    let conta = jogar(mesa, textos, 0), mira = { x: 0, y: 0 }, mirando = false, segurou = 0, fechada = -1, repetir = 0, feitas = 0, aberta = 0, etapaAntes = '', ouvi = 0, area = null, agora = 0, placarAte = 0, camera = null, cameraEm = 0;
    const etapaEm = (t) => { const r = Math.min(RODADAS - 1, Math.floor(Math.max(0, t) / VOLTA)), s = Math.max(0, t) - r * VOLTA; return [r, s, s < MIRAR ? 'mirar' : s < MIRAR + ESPERAR ? 'esperar' : s < MIRAR + ESPERAR + DESLIZAR ? 'deslizar' : 'bolas']; };
    const caiuAntes = (i, r) => conta.gente[i].caiu >= 0 && conta.gente[i].caiu < r;
    const noFim = (t) => conta.fim >= 0 && t >= (conta.fim + 1) * VOLTA - 300;
    const meuTombo = (t) => { const r = conta.gente[eu].caiu; if (r < 0 || !conta.filmes[r]) return false; return t >= r * VOLTA + MIRAR + ESPERAR + conta.filmes[r].eventos.find((e) => e.tipo === 'cai' && e.i === eu).t + 500; };
    const jogando = (t) => { const [r, , etapa] = etapaEm(t); return etapa === 'mirar' && t > 0 && !caiuAntes(eu, r) && !noFim(t); };
    function fechar(r) { while (fechada < r) { fechada++; textos[eu] += fechada === r ? escreverMira(mira) : PARADO; } repetir = 4; mirando = false; } // rodada perdida (aba parada) = ficou parado
    function apontar(x, y) {
      const [r] = etapaEm(agora), p = lugar(eu, r, 0); let dx = ((x - area.x) / area.z - p.x) / PUXAO, dy = ((y - area.y) / area.z - p.y * ACHATA) / ACHATA / PUXAO; const d = Math.sqrt(dx * dx + dy * dy);
      if (d > 1) { dx /= d; dy /= d; } mira = d < 0.12 ? { x: 0, y: 0 } : { x: dx, y: dy };
    }
    // Onde está a pessoa i na rodada r, s ms depois do empurrão (s <= 0: ainda parada).
    function lugar(i, r, s) {
      const f = conta.filmes[r]; if (!f) return conta.gente[i]; if (s <= 0) return f.antes[i];
      const q = Math.min(f.quadros.length - 1.001, (s / 1000) * 60), a = f.quadros[Math.floor(q)], b = f.quadros[Math.ceil(q)] ?? a, k = q % 1; return { x: a[i * 2] + (b[i * 2] - a[i * 2]) * k, y: a[i * 2 + 1] + (b[i * 2 + 1] - a[i * 2 + 1]) * k };
    }
    return {
      tocar(x, y, t) { if (!jogando(t) || !area) return; mirando = true; apontar(x, y); },
      arrastar(x, y, t) { if (mirando && jogando(t)) apontar(x, y); },
      largar() { mirando = false; },
      passo(t, dt) {
        agora = t; const [r, s, etapa] = etapaEm(t); if (t <= 0) return;
        if (etapa === 'mirar') {
          if (fechada < r - 1) fechar(r - 1);
          if (aberta < r) { aberta = feitas = r; conta = jogar(mesa, textos, r); mira = { x: 0, y: 0 }; mirando = false; } // rodada nova: mira zerada e tudo recalculado com o que chegou até agora
          const d = arena.dir();
          if ((d.x || d.y) && jogando(t)) { segurou = Math.min(1, segurou + dt * 0.8); const f = 0.25 + 0.75 * segurou; mira = { x: d.x * f, y: d.y * f }; } else segurou = 0;
        } else if (fechada < r) fechar(r);
        if ((etapa === 'deslizar' || etapa === 'bolas') && feitas < r + 1) { conta = jogar(mesa, textos, r + 1); feitas = r + 1; ouvi = 0; }
        if (etapa + r !== etapaAntes) {
          etapaAntes = etapa + r; const parou = conta.fim >= 0 && conta.fim < r;
          if (!parou && etapa === 'mirar') tocar('brilho', { vol: 0.7 }); if (!parou && etapa === 'esperar') tocar('gelo'); if (!parou && etapa === 'deslizar') tocar('apito', { vol: 0.6 }); if (!parou && etapa === 'bolas') tocar('sopro', { vol: 0.7, tom: 0.6 });
        }
        const f = conta.filmes[r], q = s - MIRAR - ESPERAR;
        if (f && q > 0) while (ouvi < f.eventos.length && f.eventos[ouvi].t <= q) { const e = f.eventos[ouvi++]; if (q - e.t > 300) continue; if (e.tipo === 'bate') tocar('baque', { vol: Math.min(0.9, 0.2 + e.forca / 700), tom: 1.2 }); else { tocar('floco'); if (e.i === eu) tocar('soluco', { em: 200 }); else if (e.por === eu) tocar('estrela', { em: 120, vol: 0.7 }); } }
        if (f && q > DESLIZAR + 560 && placarAte < r + 1) { placarAte = r + 1; tocar('baque', { vol: 0.8, tom: 0.6 }); tocar('galho', { vol: 0.7 }); }
      },
      recado() { if (repetir < 1) return null; repetir--; return { m: textos[eu] }; },
      receber(i, d) { if (lerMiras(d.m).length && d.m.length > textos[i].length && d.m.startsWith(textos[i])) textos[i] = d.m; }, // só cresce: mira enviada não volta atrás
      placar() { const { pontos } = placarAte ? jogarAte(placarAte) : { pontos: textos.map(() => 0) }; return pontos.map((v, i) => ({ i, v })).sort((a, b) => b.v - a.v); },
      resultado() { if (fechada < RODADAS - 1 && conta.fim < 0) fechar(RODADAS - 1); const { pontos } = jogar(mesa, textos, RODADAS); return { pontos: pontos[eu], dados: textos[eu] }; },
      saiu: () => (conta.gente[eu].caiu < 0 ? 'Só restou você!' : 'Você caiu na água'),
      acabou: () => meuTombo(agora) || noFim(agora),
      todosFora: () => noFim(agora),

      desenhar(c, L, A, t) {
        const e = arena.espaco(), m = encaixar(L, A, LARG, ALT, { esq: e.recorteE, dir: e.recorteD }, A < 450 ? 62 : 34), perto = A < 480 && m.z < PERTO, [r, s, etapa] = etapaEm(t), q = s - MIRAR - ESPERAR, f = conta.filmes[r], parou = conta.fim >= 0 && conta.fim < r;
        area = { x: m.x + (LARG / 2) * m.z, y: m.y + (ALT / 2 + 12) * m.z, z: m.z }; if (perto) area = acompanhar(L, A, e, m, r, q, parou, t); mar(c, L, A, t);
        c.save(); c.translate(area.x, area.y); c.scale(area.z, area.z);
        const caindo = q - DESLIZAR, quebrou = !parou && caindo > 600, rr = parou ? conta.fim + 1 : r + (quebrou ? 1 : 0);
        pintarGelo(c, mesa.casas, rr);
        if (!parou && !quebrou) for (const b of mesa.casas) if (b.cai === r) { c.fillStyle = `rgba(214,48,58,${0.56 + 0.16 * Math.sin(t / 170)})`; hexagono(c, b.x, b.y, 0.88); c.fill(); }
        // de trás para a frente, para quem está na frente cobrir
        const ordem = elenco.map((j, i) => ({ j, i, p: lugar(i, parou ? conta.fim : r, parou ? DESLIZAR : q) })).sort((a, b) => a.p.y - b.p.y), nomes = [];
        for (const { j, i, p } of ordem) {
          const g = conta.gente[i]; if (caiuAntes(i, parou ? conta.fim + 1 : r)) continue;
          const tombo = f?.eventos.find((x) => x.tipo === 'cai' && x.i === i), queda = tombo && !parou ? q - tombo.t : -1; if (queda > 700) continue;
          const y = p.y * ACHATA, anda = f && q > 0 && q < DESLIZAR ? f.daVez[i] : null, k = Math.max(0, queda) / 700;
          c.save(); c.translate(p.x, y + k * 46); c.globalAlpha = 1 - k;
          if (k === 0) { c.fillStyle = 'rgba(20,60,90,.25)'; c.beginPath(); c.ellipse(0, 2, 24, 9, 0, 0, 7); c.fill(); if (i === eu) { c.strokeStyle = '#ffd75e'; c.lineWidth = 3.5; c.beginPath(); c.ellipse(0, 2, 30, 13, 0, 0, 7); c.stroke(); } }
          c.scale(0.5, 0.5); desenharAvatar(c, j.avatar, 0, 0, { t: arena.calma ? 0 : t, semente: i, escala: area.z, sombra: false, dir: anda?.x < 0 ? -1 : 1, inclina: anda ? Math.min(0.35, Math.abs(anda.x) * 0.4) * Math.max(0, 1 - q / 1300) : k * 1.2, emote: k ? { nome: 'comemorar', ms: 300 } : null }); c.restore();
          if (!k) nomes.push(() => escrever(c, j.nome.slice(0, 12), p.x, y + 17, Math.max(11, 10 / area.z), '#fff', { borda: j.cor }));
          if (g.caiu >= 0 && queda >= 0 && queda < 700) { c.strokeStyle = `rgba(230,247,255,${1 - k})`; c.lineWidth = 4; for (const o of [0.6, 1]) { c.beginPath(); c.ellipse(p.x, y + 16, 60 * k * o + 8, 24 * k * o + 4, 0, 0, 7); c.stroke(); } }
        }
        nomes.forEach((x) => x());
        if ((etapa === 'mirar' || etapa === 'esperar') && !parou && !caiuAntes(eu, r) && t > 0 && (mira.x || mira.y)) seta(c, lugar(eu, r, 0), mira);
        if (f && q > 0 && q < DESLIZAR) { for (let i = 0; i < elenco.length; i++) if (q < 500 && !caiuAntes(i, r) && (f.daVez[i].x || f.daVez[i].y)) { c.globalAlpha = 0.5 * (1 - q / 500); seta(c, f.antes[i], f.daVez[i], elenco[i].cor); } c.globalAlpha = 1; }
        if (f) for (const x of f.eventos) { const k = (q - x.t) / 320; if (x.tipo === 'bate' && k > 0 && k < 1) { c.strokeStyle = `rgba(255,232,140,${1 - k})`; c.lineWidth = 5; for (let i = 0; i < 6; i++) { const a = i * 1.047, d = 14 + k * 30; c.beginPath(); c.moveTo(x.x + Math.cos(a) * d, x.y * ACHATA - 26 + Math.sin(a) * d); c.lineTo(x.x + Math.cos(a) * (d + 10), x.y * ACHATA - 26 + Math.sin(a) * (d + 10)); c.stroke(); } } }
        if (!parou && caindo > 0 && caindo < 1200) for (const b of mesa.casas) if (b.cai === r) { // as bolas de neve
          const k = Math.min(1, caindo / 600), x = b.x, y = b.y * ACHATA;
          if (k < 1) { const h = (1 - k * k) * 420; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y - h - 14, 22, 0, 7); c.fill(); c.strokeStyle = '#8fb3c4'; c.lineWidth = 2.5; c.stroke(); }
          else { const g = (caindo - 600) / 600; c.fillStyle = `rgba(255,255,255,${1 - g})`; for (let i = 0; i < 6; i++) { const a = i * 1.047 + b.x; c.beginPath(); c.arc(x + Math.cos(a) * (12 + g * 42), y + Math.sin(a) * (7 + g * 22) - Math.sin(g * 3.14) * 26, 7 * (1 - g * 0.6), 0, 7); c.fill(); } }
        }
        c.restore();
        if (t <= 0 || parou || noFim(t)) return;
        const vivo = !caiuAntes(eu, r), texto = etapa === 'mirar' ? (vivo ? (mira.x || mira.y ? 'Ajuste até o tempo acabar' : 'Arraste para mirar!') : 'Os outros estão mirando...') : etapa === 'esperar' ? 'Preparar...' : etapa === 'deslizar' ? 'Já!' : 'Cuidado com as bolas!';
        escrever(c, `Rodada ${r + 1} de ${RODADAS} · ${texto}`, L / 2, 58, 17, '#ffe08a');
        if (etapa === 'mirar') { const w = Math.min(300, L * 0.4), k = 1 - s / MIRAR; c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.roundRect(L / 2 - w / 2, 72, w, 8, 4); c.fill(); c.fillStyle = k < 0.3 ? '#ff7a6b' : '#ffd75e'; c.beginPath(); c.roundRect(L / 2 - w / 2, 72, Math.max(8, w * k), 8, 4); c.fill(); }
      },
    };
    // Tela pequena: em vez de mostrar o gelo todo de longe, a câmera chega perto e
    // vai com a pessoa. Mostra tudo na contagem do começo, depois que ela cai e no fim.
    function acompanhar(L, A, e, m, r, q, parou, t) {
      const resta = mesa.casas.filter((b) => b.cai >= r), lado = Math.max(...resta.map((b) => Math.abs(b.x))) + 40, alto = Math.max(...resta.map((b) => Math.abs(b.y))) * ACHATA;
      const longe = t <= 0 || parou || caiuAntes(eu, r) || meuTombo(t), p = lugar(eu, r, q), topo = 70, meio = (e.recorteE + L - e.recorteD - 84) / 2; // 84: o placar, à direita
      const z = longe ? m.z : PERTO, meia = (A - topo) / 2 / z;
      // não passeia além da beirada; se o gelo couber inteiro, fica no meio dele
      const prende = (v, de, ate) => (de > ate ? (de + ate) / 2 : Math.max(de, Math.min(ate, v)));
      const alvo = longe ? { x: -42 / z, y: 0, z } : { x: prende(p.x, meio / z - lado, lado - meio / z), y: prende(p.y * ACHATA - 20, meia - alto - 75, alto + 42 - meia), z };
      const k = camera ? 1 - Math.exp(-Math.min(100, Math.max(0, t - cameraEm)) / 160) : 1; cameraEm = t; camera ??= { ...alvo };
      for (const c of ['x', 'y', 'z']) camera[c] += (alvo[c] - camera[c]) * k;
      return { z: camera.z, x: meio - camera.x * camera.z, y: topo + (A - topo) / 2 - camera.y * camera.z };
    }
    // O placar é pedido a cada quadro: refaz a conta só quando algo mudou.
    function jogarAte(ate) { const chave = `${ate}|${textos.join()}`; if (jogarAte.chave !== chave) { jogarAte.chave = chave; jogarAte.conta = jogar(mesa, textos, ate); } return jogarAte.conta; }
  },
};
let capaMesa;

// ---------- desenho ----------
function mar(c, L, A, t) {
  const g = c.createLinearGradient(0, 0, 0, A); g.addColorStop(0, '#0f3a5c'); g.addColorStop(1, '#1d6a8f'); c.fillStyle = g; c.fillRect(0, 0, L, A);
  c.strokeStyle = 'rgba(190,230,245,.22)'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 34; i++) { const x = ((i * 0.618) % 1) * (L + 80) - 40 + Math.sin(t / 900 + i) * 9, y = ((i * 0.377) % 1) * A; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 13, y - 6, x + 26, y); c.stroke(); }
}
function hexagono(c, x, y, k = 1) { const a = (HEX / 2) * k, b = 19 * ACHATA * k, d = 38 * ACHATA * k; y *= ACHATA; c.beginPath(); c.moveTo(x, y - d); c.lineTo(x + a, y - b); c.lineTo(x + a, y + b); c.lineTo(x, y + d); c.lineTo(x - a, y + b); c.lineTo(x - a, y - b); c.closePath(); }
function pintarGelo(c, casas, r) { // primeiro a grossura do gelo, depois o tampo
  const tem = casas.filter((q) => q.cai >= r); c.save(); c.translate(0, 15); c.fillStyle = '#5ea3c4'; for (const q of tem) { hexagono(c, q.x, q.y, 1.02); c.fill(); } c.restore();
  c.strokeStyle = 'rgba(120,180,208,.55)'; c.lineWidth = 1.6; tem.forEach((q) => { c.fillStyle = (q.l * 3 + Math.round(q.x / 33)) % 4 ? '#e4f4fa' : '#d3ebf5'; hexagono(c, q.x, q.y, 1.01); c.fill(); c.stroke(); });
}
function seta(c, p, m, cor = '#ffd75e') { // aponta para onde vai, no comprimento da força
  const x = p.x, y = p.y * ACHATA, dx = m.x * PUXAO, dy = m.y * PUXAO * ACHATA, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, a = x + ux * 24, b = y + uy * 14, fx = x + dx + ux * 14, fy = y + dy + uy * 10;
  c.lineCap = c.lineJoin = 'round'; for (const [q, w] of [['rgba(11,36,25,.8)', 13], [cor, 8]]) { c.strokeStyle = c.fillStyle = q; c.lineWidth = w; c.beginPath(); c.moveTo(a, b); c.lineTo(fx, fy); c.moveTo(fx - ux * 17 - uy * 13, fy - uy * 17 + ux * 13); c.lineTo(fx, fy); c.lineTo(fx - ux * 17 + uy * 13, fy - uy * 17 - ux * 13); c.stroke(); }
}
