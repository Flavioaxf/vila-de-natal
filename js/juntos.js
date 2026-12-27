// JUNTOS — emotes de dupla e de trio.
//
// Alguém chama, fica esperando com um "+1" em cima da cabeça, e quem quiser participa.
// Quando a turma está completa, todos vão para as suas marcas e começam no mesmo
// instante (o combinado de quem entra fica em main.js; a espera por todos, em mundo.js).
//
// Cada emote daqui vira vários na lista de emotes.js:
//   'toca'     o botão do menu
//   'toca?1'   a espera ("falta 1")
//   'toca/0'   o papel de quem chamou; 'toca/1', 'toca/2' os dos convidados
// Assim o resto da vila não precisa saber que eles são em grupo.
//
//   pessoas   2 ou 3
//   loja      true = à venda na Dona Cômoda. Só quem chama precisa ter comprado
//   longe     distância entre uma pessoa e a do lado
//   papeis    uma pose por pessoa. Todas olham para a FRENTE: quem está do outro lado é
//             espelhado. "avanca" anda para a frente (o "lado" comum é sempre à direita)
//   entre     desenha o que é dos dois ou três. Origem no chão, no MEIO do grupo; vira = 1
//             ou -1 diz para que lado fica quem foi convidado
//   atras     o mesmo, só que por trás de todos
//   cada      desenha algo de cada um (c, ms, lado, papel, dado)
//   sorteia   de quantos resultados sortear um "dado", igual para todos (jogo de mão)

import { bola, risco, fila, letreiro, estrela, trecho, entre as meio, acaso } from './gestos.js';

const { sin, cos, abs, min, max, PI, floor } = Math;
const CORES = ['#ff5a5a', '#ffd24a', '#5ad0ff', '#7dff8a', '#ff9ad5'];
const CHAMA = 15000; // quanto tempo a pessoa espera, em ms

// ---------- duelo ----------
const GOLPES = [900, 1500, 2050, 2600, 3500]; // em ms: as espadas se encontram (a última trava)
function espada(ms, papel) { // onde a mão está e para onde a lâmina aponta
  const proximo = GOLPES.findIndex((g) => ms < g + 220), i = proximo < 0 ? GOLPES.length - 1 : proximo, alto = i % 2 ? -0.25 : -0.95;
  if (ms > 4700) return { mao: [22, -46], angulo: -PI / 2 }; // o cumprimento do fim
  if (ms > 3300) { const t = ms > 3500 ? sin(ms / 24 + papel) * 0.03 : 0; return { mao: [40, -50], angulo: -0.62 + t }; }
  const bate = trecho(ms, GOLPES[i] - 230, GOLPES[i]) * (1 - trecho(ms, GOLPES[i] + 40, GOLPES[i] + 220));
  return { mao: meio([26, -62], [38, alto < -0.5 ? -52 : -40], bate), angulo: -2 + (alto + 2) * bate };
}
function lamina(c, ms, lado, papel) {
  const { mao: [x, y], angulo } = espada(ms, papel), l = 62 * trecho(ms, 250, 520) * trecho(5150 - ms, 0, 220), cor = papel ? '#ff4a4a' : '#3aa0ff';
  c.scale(lado, 1); const px = x + cos(angulo) * 9, py = y + sin(angulo) * 9, fx = px + cos(angulo) * l, fy = py + sin(angulo) * l;
  if (l > 2) for (const [cor1, g, a] of [[cor, 13, 0.28], [cor, 8, 0.7], ['#fff', 3.6, 1]]) { c.globalAlpha = a; risco(c, [[px, py], [fx, fy]], cor1, g); }
  c.globalAlpha = 1; risco(c, [[x - cos(angulo) * 7, y - sin(angulo) * 7], [px, py]], '#59636a', 6);
}
// ---------- jogo de mão ----------
const VENCE = (a, b) => (a - b + 3) % 3 === 1; // 0 pedra, 1 papel, 2 tesoura
const jogada = (dado, papel) => (papel ? floor(dado / 3) : dado % 3);
function figura(c, qual) {
  if (qual === 0) { c.beginPath(); for (const [x, y] of [[-15, 6], [-12, -8], [-1, -14], [11, -10], [16, 2], [10, 12], [-8, 13]]) c.lineTo(x, y); c.closePath(); c.fillStyle = '#8d9490'; c.fill(); c.strokeStyle = '#5b625e'; c.lineWidth = 2.4; c.lineJoin = 'round'; c.stroke(); risco(c, [[-6, -5], [2, -8]], '#c3c9c5', 2.6); }
  if (qual === 1) { c.save(); c.rotate(-0.12); c.fillStyle = '#fff'; c.fillRect(-11, -15, 22, 30); c.strokeStyle = '#5b625e'; c.lineWidth = 2; c.strokeRect(-11, -15, 22, 30); for (const y of [-8, -2, 4]) risco(c, [[-6, y], [6, y]], '#9db3b8', 2); c.restore(); }
  if (qual === 2) { risco(c, [[-5, 5], [9, -14]], '#8d9490', 4.4); risco(c, [[5, 5], [-9, -14]], '#aeb6b1', 4.4); c.strokeStyle = '#c8323a'; c.lineWidth = 3.4; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 7, 10, 5, 0, PI * 2); c.stroke(); } }
}
// ---------- o ensaio do trio ----------
function passoDeDanca(ms, papel) {
  const b = ms / 500 * PI, vez = floor(ms / 2000) % 4, onda = sin(ms / 330 - papel * 1.1);
  if (vez === 0) return { maos: [[-36, -56 + sin(b) * 20], [36, -56 - sin(b) * 20]], lado: sin(b) * 12, inclina: sin(b) * 0.1, pulo: abs(sin(b)) * 5, fase: b, passada: 0.6, cara: 'feliz' };
  if (vez === 1) return { maos: [[-34, -62 - onda * 26], [34, -62 - onda * 26]], pulo: max(0, onda) * 22, cara: 'rindo' }; // a ola, uma pessoa depois da outra
  if (vez === 2) return { maos: [[-38, -44], [38, -44]], pes: [[-10, 0], sin(b) > 0 ? [30, -22 * sin(b)] : [10, 0]], pulo: abs(sin(b)) * 3, inclina: -0.05, cara: 'feliz' }; // a perna sobe junto
  return { maos: [[-9, -42 + sin(b * 2) * 5], [9, -42 - sin(b * 2) * 5]], cotovelos: [[-38, -44], [38, -44]], vira: sin(b / 2), pulo: abs(sin(b)) * 6, fase: b, passada: 0.6, cara: 'rindo' };
}

export const JUNTOS = {
  toca: {
    nome: 'Toca aqui', pessoas: 2, loja: true, longe: 76, dura: 2700,
    papeis: [0, 1].map(() => (ms) => {
      const vai = trecho(ms, 420, 640), volta = trecho(ms, 960, 1250), pulo = ms > 380 && ms < 980 ? sin((ms - 380) / 600 * PI) * 26 : ms > 1300 ? abs(sin(ms / 190)) * 9 : 0;
      return { maos: volta ? [meio([-32, -30], [-35, -82], volta), meio([35, -92], [35, -82], volta)] : [[-32, -30], meio([22, -82], [36, -94], vai)], pulo, inclina: vai * 0.08 * (1 - volta) - 0.06 * (1 - vai), cara: vai ? 'rindo' : 'feliz' };
    }),
    entre(c, ms) {
      const k = (ms - 640) / 520; if (k <= 0 || k >= 1) return; c.globalAlpha = 1 - k * k;
      estrela(c, 0, -118, 18 + k * 34, '#e8b23a', 9, 0.2, 0.55); estrela(c, 0, -118, 11 + k * 20, '#fff8e8', 9, 0.2, 0.55); letreiro(c, 'PÁ!', 0, -150 - k * 14, 20);
    },
  },
  abraco: {
    nome: 'Abraço', pessoas: 2, loja: true, longe: 46, dura: 3800,
    papeis: [0, 1].map((papel) => (ms) => { const k = trecho(ms, 150, 600) * trecho(3700 - ms, 0, 400); return { maos: [meio([-34, -40], [34, -34], k), meio([44, -58], [46, -50], k)], cotovelos: [[4, -30], [38, -56]], avanca: k * 5, inclina: k * (0.07 + sin(ms / 420) * 0.03 * (papel ? -1 : 1)), cara: 'feliz' }; }),
    entre(c, ms) {
      fila(ms - 500, 9, 280, 1500, (i, k) => {
        const r = 5 + (i % 3) * 2.4; c.globalAlpha = 1 - k ** 3; c.save(); c.translate(sin(i * 2.3 + k * 4) * (12 + k * 24), -96 - k * 62); c.scale(min(1, k * 7), min(1, k * 7));
        c.beginPath(); c.moveTo(0, r); c.bezierCurveTo(-r * 1.7, -r * 0.3, -r * 0.7, -r * 1.4, 0, -r * 0.4); c.bezierCurveTo(r * 0.7, -r * 1.4, r * 1.7, -r * 0.3, 0, r); c.fillStyle = ['#e0313b', '#f08ab0', '#ff6b7d'][i % 3]; c.fill(); c.restore();
      });
    },
  },
  duelo: {
    nome: 'Duelo de luz', pessoas: 2, loja: true, longe: 118, dura: 5200,
    papeis: [0, 1].map((papel) => (ms) => {
      const { mao } = espada(ms, papel), trava = trecho(ms, 3300, 3500) * (1 - trecho(ms, 4450, 4700)), fim = ms > 4700;
      return { maos: [fim ? null : [mao[0] - 11, mao[1] + 9], mao], cotovelos: [[2, -34], [36, -38]], pes: fim ? undefined : [[-24, 0], [20, 0]], agacha: fim ? 0 : 4, avanca: trava * (3 + sin(ms / 170 + papel * PI) * 4), inclina: fim ? 0 : 0.05 + trava * 0.07, cara: trava ? 'grito' : fim ? 'feliz' : 'seria' };
    }),
    cada: lamina,
    entre(c, ms) {
      for (const [i, g] of GOLPES.entries()) {
        const vida = i === 4 ? 950 : 260, k = (ms - g) / vida; if (k < 0 || k >= 1) continue;
        const y = i === 4 ? -78 : i % 2 ? -56 : -92; c.globalAlpha = i === 4 ? 0.9 : 1 - k; estrela(c, 0, y, i === 4 ? 16 + sin(ms / 20) * 5 : 12 + k * 18, '#fff3c4', 8, ms / 90, 0.35);
        for (let j = 0; j < 9; j++) { const a = acaso(j + i * 9) * PI * 2, q = i === 4 ? (k * 4 + acaso(j)) % 1 : k; c.globalAlpha = 1 - q; bola(c, cos(a) * q * 44, y + sin(a) * q * 30 + q * q * 22, 2.4, j % 2 ? '#ffd75e' : '#fff'); }
      }
    },
  },
  fusao: {
    nome: 'Virar um só', pessoas: 2, loja: true, longe: 150, dura: 5600, previa: 0.9,
    papeis: [0, 1].map(() => (ms) => {
      const anda = trecho(ms, 200, 1500), gira = trecho(ms, 1500, 2000), toca = trecho(ms, 2100, 2600), fim = ms > 4500, b = ms / 210;
      if (fim) return { maos: [[-37, -84], [37, -84]], avanca: 22, pulo: abs(sin(ms / 170)) * 14, cara: 'rindo' };
      // passinhos com os braços para fora, os braços passam por cima, e os dedos se encontram
      const maos = toca ? [meio([-42, -70], [30, -84], toca), meio([-20, -88], [50, -66], toca)] : [meio([-48, -48], [-42, -70], gira), meio([-22, -52], [-20, -88], gira)];
      return { maos, dedos: toca > 0.8 ? [[0.1], [0.1]] : null, avanca: anda * 14 + toca * 8, fase: anda < 1 ? b : 0, passada: anda < 1 ? 0.6 : 0, inclina: -gira * 0.12 + toca * 0.38, pes: gira ? [[-22, 0], [10, 0]] : undefined, cara: 'seria' };
    }),
    entre(c, ms) {
      if (ms > 2550 && ms < 3000) { c.globalAlpha = 1; estrela(c, 0, -70, 8 + sin(ms / 30) * 5 + (ms - 2550) / 30, '#fff3c4', 8, ms / 200, 0.3); return; }
      const cresce = trecho(ms, 2950, 3350), estoura = (ms - 4450) / 650; if (ms < 2950) return;
      if (estoura < 0) {
        for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + ms / 700; c.globalAlpha = 0.35 * cresce; c.beginPath(); c.moveTo(0, -56); c.lineTo(cos(a) * 170, -56 + sin(a) * 150); c.lineTo(cos(a + 0.16) * 170, -56 + sin(a + 0.16) * 150); c.fillStyle = '#ffd75e'; c.fill(); }
        for (const [cor, r, a] of [['#ffd75e', 98, 0.55], ['#fff3c4', 84, 0.9], ['#fff', 66, 1]]) { c.globalAlpha = a; bola(c, 0, -56, (r + sin(ms / 45) * 4) * cresce, cor, (r * 0.86 + cos(ms / 45) * 4) * cresce); }
      } else if (estoura < 1) { c.globalAlpha = 1 - estoura; c.strokeStyle = '#fff3c4'; c.lineWidth = 12 * (1 - estoura); c.beginPath(); c.arc(0, -56, 80 + estoura * 90, 0, PI * 2); c.stroke(); for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; estrela(c, cos(a) * (60 + estoura * 110), -56 + sin(a) * (50 + estoura * 90), 8, CORES[i % 5], 4, estoura * 3, 0.35); } }
    },
  },
  maos: {
    nome: 'Pedra e papel', pessoas: 2, loja: true, longe: 104, dura: 5400, sorteia: 9,
    papeis: [0, 1].map((papel) => (ms, dado = 0) => {
      if (ms < 2100) { const b = abs(sin(ms / 640 * PI)); return { maos: [[12, -34], [30, -40 - b * 24]], inclina: 0.05, cara: 'seria' }; }
      const eu = jogada(dado, papel), rival = jogada(dado, 1 - papel);
      if (ms < 3100) return { maos: [[-30, -30], [38, -52]], dedos: [null, eu === 1 ? [-0.7, -0.2, 0.3] : eu === 2 ? [-0.5, 0.15] : null], inclina: 0.08, cara: 'seria' };
      if (VENCE(eu, rival)) return { maos: [[-37, -82], [37, -82]], pulo: abs(sin(ms / 160)) * 18, cara: 'rindo' };
      if (VENCE(rival, eu)) return { maos: [[-17, -53], [18, -53]], inclina: sin(ms / 300) * 0.05, agacha: 3, cara: 'triste' };
      return { maos: [[-42, -58], [42, -58]], cotovelos: [[-40, -38], [40, -38]], cara: 'feliz' };
    }),
    cada(c, ms, lado, papel, dado = 0) {
      if (ms < 2100) return; const k = min(1, (ms - 2100) / 180);
      c.save(); c.translate(0, -132); c.scale(k, k); bola(c, 0, 0, 25, '#f6ecd8'); c.strokeStyle = 'rgba(18,56,41,.4)'; c.lineWidth = 2; c.stroke(); figura(c, jogada(dado, papel)); c.restore();
    },
    entre(c, ms, vira, dado = 0) {
      if (ms < 2100) { const n = floor(ms / 640); letreiro(c, ['Pedra...', 'papel...', 'tesoura!', 'tesoura!'][n], 0, -128, 17, '#123829'); }
      else if (ms > 3100 && dado % 4 === 0) letreiro(c, 'Empate!', 0, -96, 17, '#123829');
    },
  },
  esquadrao: {
    nome: 'Esquadrão', pessoas: 3, loja: true, longe: 84, dura: 5200, previa: 0.85,
    papeis: [1250, 250, 750].map((hora, papel) => (ms) => {
      const k = trecho(ms, hora, hora + 260), pulo = ms > hora && ms < hora + 420 ? sin((ms - hora) / 420 * PI) * 26 : 0;
      return papel ? { maos: [meio([-31, -28], [-50, -74], k), meio([31, -28], [50, -46], k)], cotovelos: [[-36, -52], [36, -40]], dedos: k > 0.8 ? [[-2.2], [0]] : null, pes: k ? [meio([-10, 0], [-30, 0], k), meio([10, 0], [19, 0], k)] : undefined, agacha: k * 9, inclina: k * 0.09, pulo, cara: 'seria' }
        : { maos: [meio([-31, -28], [-36, -100], k), meio([31, -28], [36, -100], k)], cotovelos: [[-40, -68], [40, -68]], pes: k ? [meio([-10, 0], [-22, 0], k), meio([10, 0], [22, 0], k)] : undefined, agacha: k * 2, pulo, cara: k ? 'grito' : 'seria' };
    }),
    atras(c, ms) { // o estouro colorido
      const k = (ms - 1750) / 3300; if (k <= 0 || k >= 1) return; const abre = 1 - (1 - min(1, k * 4)) ** 3;
      for (let i = 0; i < 21; i++) { const x = (i - 10) * 15 * abre, y = -30 - acaso(i) * 105 * abre - k * 26; c.globalAlpha = 0.85 * min(1, (1 - k) * 2.2); bola(c, x, y, (17 + acaso(i + 30) * 15) * abre, i < 7 ? '#3aa0ff' : i < 14 ? '#e0313b' : '#ffd24a'); }
      if (k < 0.12) { c.globalAlpha = 1 - k / 0.12; estrela(c, 0, -70, 180, '#fff3c4', 14, 0.1, 0.6); }
    },
    entre(c, ms) { if (ms < 1900) return; const k = min(1, (ms - 1900) / 220); c.globalAlpha = trecho(5100 - ms, 0, 300); c.save(); c.translate(0, -158); c.scale(k, k); letreiro(c, 'ESQUADRÃO ARMÁRIO!', 0, 0, 21); c.restore(); },
  },
  piramide: {
    nome: 'Pirâmide', pessoas: 3, loja: true, longe: 31, dura: 5400, previa: 0.85,
    papeis: [
      (ms) => { const k = trecho(ms, 500, 900) * (1 - trecho(ms, 4700, 5050)), arco = ms > 500 && ms < 900 ? sin((ms - 500) / 400 * PI) * 34 : 0; return { maos: [meio([-30, -30], [-46, -66 + sin(ms / 130) * 9], k), meio([30, -30], [46, -66 - sin(ms / 130) * 9], k)], pulo: k * 91 + arco, inclina: k * sin(ms / 210) * 0.09, cara: k ? 'rindo' : 'feliz' }; },
      ...[0, 1].map((i) => (ms) => { const k = trecho(ms, 300, 600) * (1 - trecho(ms, 4900, 5150)); return { maos: [meio([-31, -28], [-24, -80], k), meio([31, -28], [26, -90], k)], agacha: k * (2 + abs(sin(ms / 230 + i))), inclina: k * 0.04, cara: k ? 'grito' : 'feliz' }; }),
    ],
    entre(c, ms) { if (ms > 1000 && ms < 4700) for (let i = 0; i < 10; i++) { const k = (ms / 1300 + i * 0.27) % 1; c.globalAlpha = 1 - k; c.save(); c.translate(sin(i * 5.3) * 90, -215 + k * 130); c.rotate(k * 7 + i); c.fillStyle = CORES[i % 5]; c.fillRect(-3.5, -2, 7, 4); c.restore(); } },
  },
  ensaio: {
    nome: 'Dança ensaiada', pessoas: 3, loja: true, longe: 80, dura: 8000,
    papeis: [1, 0, 2].map((ordem) => (ms) => passoDeDanca(ms, ordem)),
    entre(c, ms) { fila(ms, 13, 600, 1500, (i, k) => { c.globalAlpha = 1 - k * k; const x = (i % 2 ? 1 : -1) * (40 + (i % 3) * 34), y = -96 - k * 46; c.fillStyle = c.strokeStyle = CORES[i % 5]; c.lineWidth = 2.6; c.beginPath(); c.ellipse(x, y, 5, 3.8, -0.4, 0, PI * 2); c.fill(); c.beginPath(); c.moveTo(x + 4.4, y - 1); c.lineTo(x + 4.4, y - 18); c.lineTo(x + 11, y - 14); c.stroke(); }); },
  },
};
export const ehJunto = (nome) => Object.hasOwn(JUNTOS, nome);
// 'esquadrao?1' -> { id: 'esquadrao', faltam: 1 }, ou null se não for uma espera
export function esperaDe(nome) { const [id, n] = String(nome).split('?'); return n && ehJunto(id) ? { id, faltam: Number(n) } : null; }
// Onde fica cada um, em relação a quem chamou. Dupla: do lado que for; trio: um de cada lado.
export const vagasDe = (id, lado = 1) => (JUNTOS[id].pessoas === 2 ? [[0, 0], [lado * JUNTOS[id].longe, 1]] : [[0, 0], [-JUNTOS[id].longe, 1], [JUNTOS[id].longe, 1]]);

// A turma inteira num desenho pequeno: o botão do menu e o cartão da loja.
export function desenharTurma(desenharAvatar, c, id, avatares, ms, t) {
  const { pessoas, longe, previa = 1 } = JUNTOS[id], z = min(0.42, 62 / (longe * (pessoas - 1) + 74)) * previa;
  c.save(); c.scale(z, z);
  for (let i = 0; i < pessoas; i++) {
    const x = pessoas === 2 ? (i - 0.5) * longe : [0, -longe, longe][i], emote = ms < JUNTOS[id].dura ? { nome: `${id}/${i}`, ms, dado: 1 } : null;
    desenharAvatar(c, avatares[i], x, 0, { escala: 1, t, semente: i, dir: (pessoas === 2 ? i === 1 : i === 2) ? -1 : 1, emote });
  }
  c.restore();
}

// O "+1" que pula em cima de quem espera. aberto: diz também o nome do emote.
function chamando(c, ms, faltam, nome, aberto) {
  const y = -132 - abs(sin(ms / 260)) * 7; c.globalAlpha = trecho(ms, 0, 250) * trecho(CHAMA - ms, 0, 400);
  c.font = '800 15px "DM Sans", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const texto = aberto ? `${nome}  +${faltam}` : `+${faltam}`, l = max(16, c.measureText(texto).width / 2 + (aberto ? 11 : 4));
  for (const [borda, cor] of [[3, '#f6ecd8'], [0, '#c8323a']]) { c.beginPath(); c.roundRect(-l - borda, y - 16 - borda, (l + borda) * 2, 32 + borda * 2, 16 + borda); c.fillStyle = cor; c.fill(); }
  c.beginPath(); c.moveTo(-6, y + 17); c.lineTo(0, y + 26); c.lineTo(6, y + 17); c.fillStyle = '#f6ecd8'; c.fill();
  c.fillStyle = '#fff'; c.fillText(texto, 0, y + 1);
}

// Transforma cada um nos emotes de verdade. O que é do grupo todo é desenhado por UMA
// pessoa só: "atras" pela primeira (que o mundo desenha antes) e "entre" pela última.
export const PAPEIS = {};
for (const [id, j] of Object.entries(JUNTOS)) {
  for (let faltam = 1; faltam < j.pessoas; faltam++) PAPEIS[`${id}?${faltam}`] = {
    nome: j.nome, dura: CHAMA, livre: true,
    pose: (ms) => ({ maos: [null, [40 + sin(ms / 150) * 7, -76 + abs(sin(ms / 150)) * 4]], pulo: abs(sin(ms / 260)) * 3, cara: 'feliz' }),
    solta: (c, ms, lado, aberto) => chamando(c, ms, faltam, j.nome, aberto),
  };
  // do lugar da pessoa até o meio do grupo. lado: para onde ela olha
  const meioDe = (papel, lado) => (j.pessoas === 2 ? lado * j.longe / 2 : papel === 1 ? j.longe : papel === 2 ? -j.longe : 0);
  j.papeis.forEach((pose, papel) => {
    const ultimo = papel === j.pessoas - 1;
    const doGrupo = (desenhar) => (c, ms, lado, dado) => { c.save(); c.translate(meioDe(papel, lado) - (pose(ms, dado).avanca ?? 0) * lado, 0); desenhar(c, ms, j.pessoas === 2 && papel ? -lado : lado, dado); c.restore(); };
    PAPEIS[`${id}/${papel}`] = {
      nome: j.nome, dura: j.dura, livre: true, pose,
      fundo: j.atras && papel === 0 ? doGrupo(j.atras) : undefined,
      solta: (c, ms, lado, dado) => { if (j.cada) { c.save(); j.cada(c, ms, lado, papel, dado); c.restore(); } if (ultimo && j.entre) doGrupo(j.entre)(c, ms, lado, dado); },
    };
  });
}
