// BATUQUE — quem clica no tambor vai para trás dele, pega as baquetas e toca.
//
// Como nos emotes, tudo é função do tempo: batuque(ms) diz onde está cada mão e
// cada ponta de baqueta. Pela rede só passa "mexeu no tambor", e cada navegador
// faz a mesma batida sozinho.
//
// O segredo para parecer de verdade: a mão não sobe e desce num balanço igual.
// Ela olha a PRÓXIMA nota. Se falta muito, sobe alto; se falta pouco, mal sai do
// couro. Sobe solta e cai rápido, chegando embaixo no instante exato da nota.

const { sin, cos, abs, min, max, PI } = Math;
const suave = (k) => { k = min(1, max(0, k)); return k * k * (3 - 2 * k); };

// ---------- a música ----------
const PASSO = 150, COMPASSO = 16 * PASSO, COMPASSOS = 5; // 100 batidas por minuto
const PEGA = 450, CONTA = [750, 1050, 1350], COMECA = 1800, ACABA = COMECA + COMPASSOS * COMPASSO;
export const DURA = ACABA + 1500;
// Cada nota é [em que passo do compasso, força]. A mão forte marca, a outra responde.
const FORTE = [[0, 1], [3, 0.7], [6, 1], [10, 0.7], [12, 1]], RESPOSTA = [[2, 0.5], [4, 0.7], [8, 0.7], [11, 0.5], [14, 0.7], [15, 0.5]];
const NOTAS = [RESPOSTA, FORTE].map((mao, i) => {
  const lista = [];
  for (let n = 0; n < COMPASSOS - 1; n++) for (const [p, f] of mao) lista.push({ t: COMECA + n * COMPASSO + p * PASSO, f });
  // último compasso: as duas mãos se alternam, cada vez mais forte, e terminam juntas
  for (let p = i ? 0 : 1; p < 16; p += 2) lista.push({ t: ACABA - COMPASSO + p * PASSO, f: 0.45 + p * 0.03 });
  lista.push({ t: ACABA, f: 1 });
  return lista;
});
const TODAS = NOTAS.flat().sort((a, b) => a.t - b.t);
// A mesma partitura para os ouvidos (sonoplastia.js): quando, qual som e com que força.
export const BATIDAS = [...CONTA.map((t) => ({ t, som: 'baqueta', f: 0.6 })), ...NOTAS[0].map((n) => ({ ...n, som: 'ta' })), ...NOTAS[1].map((n) => ({ ...n, som: 'tum' }))].sort((a, b) => a.t - b.t);

// ---------- os movimentos ----------
// Uma posição da mão direita: { x, y } a partir do chão e o ângulo da baqueta.
// A esquerda é o espelho dela.
const BAQUETA = 23;
const SOLTA = { x: 35, y: -25, a: 3.06 }, NO_COURO = { x: 18, y: -24, a: 3.06 };
const misturar = (p, q, k) => ({ x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, a: p.a + (q.a - p.a) * k });

// h: 0 = ponta encostada no couro, 1 = baqueta lá no alto
const batendo = (h) => ({ x: 25 + h * 9, y: -35 - h * 31, a: 2.435 + h * 1.95 });
function altura(notas, ms) {
  const i = notas.findIndex((n) => n.t > ms);
  if (i < 0) return 0;
  const antes = i ? notas[i - 1].t : COMECA - 450, { t, f } = notas[i], falta = t - antes, u = (ms - antes) / falta;
  const alto = min(1, 0.22 + falta / 620) * (0.45 + f * 0.55);
  return alto * (u < 0.62 ? sin((u / 0.62) * PI / 2) : 1 - ((u - 0.62) / 0.38) ** 2);
}
function contando(ms) { // baqueta contra baqueta: tac, tac, tac
  const longe = min(1, min(...CONTA.map((t) => abs(ms - t))) / 130);
  return { x: 17 + longe * 6, y: -64 - longe * 3, a: 3.93 + longe * 0.5 };
}
function posicao(i, ms) {
  if (ms < PEGA) return misturar(SOLTA, NO_COURO, suave(ms / 380));
  if (ms < COMECA - 450) return misturar(NO_COURO, contando(ms), suave((ms - PEGA) / 260));
  if (ms <= ACABA) return misturar(contando(ms), batendo(altura(NOTAS[i], ms)), suave((ms - COMECA + 450) / 260));
  const ergue = { x: 37, y: -84 + sin(ms / 70) * 2, a: 4.75 + sin(ms / 70 + i) * 0.12 }, volta = suave((ms - ACABA - 900) / 300); // braços para o alto
  const p = misturar(misturar(batendo(0), ergue, suave((ms - ACABA - 70) / 200)), NO_COURO, volta);
  return ms > DURA - 300 ? misturar(p, SOLTA, suave((ms - DURA + 300) / 280)) : p;
}

// Quanto o couro afundou agora: 1 na pancada, 0 logo depois.
const pancada = (notas, ms, dura) => notas.reduce((m, n) => (ms >= n.t && ms < n.t + dura ? max(m, n.f * (1 - (ms - n.t) / dura)) : m), 0);

export function batuque(ms) {
  const tocando = ms > COMECA - 450 && ms < ACABA + 200, fim = ms > ACABA + 70 && ms < ACABA + 1000, k = tocando ? suave((ms - COMECA + 450) / 400) : 0;
  return {
    ms, funda: pancada(TODAS, ms, 130),
    // o corpo acompanha: balança de um lado para o outro e desce nas notas fortes
    inclina: sin(((ms - COMECA) / (8 * PASSO)) * PI) * 0.05 * k, agacha: pancada(NOTAS[1], ms, 190) * 2.6 * k,
    pulo: fim ? abs(sin(((ms - ACABA - 70) / 310) * PI)) * 11 : 0,
    maos: [0, 1].map((i) => {
      const lado = i ? 1 : -1, p = posicao(i, ms);
      return { x: lado * p.x, y: p.y, pontaX: lado * (p.x + cos(p.a) * BAQUETA), pontaY: p.y + sin(p.a) * BAQUETA };
    }),
    segura: ms > PEGA - 70 && ms < DURA - 300, // antes e depois, as baquetas ficam no couro
    cara: fim ? 'rindo' : ms > PEGA ? 'feliz' : null,
  };
}

// Os sons escritos que sobem do tambor: chama f(texto, quantas, k de 0 a 1, forte).
export function sons(ms, f) {
  TODAS.forEach((n, i) => { const k = (ms - n.t) / 620; if (n.f >= 0.7 && k >= 0 && k < 1 && TODAS[i - 1]?.t !== n.t) f(n.f === 1 ? 'TUM' : 'tá', i, k, n.f === 1); });
}
