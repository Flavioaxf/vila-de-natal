// SOM — todo barulho da vila é fabricado aqui, na hora, pelo próprio navegador.
// Quase nada para baixar. As exceções são gravações: as vozes dos personagens (a lista
// está em vozes.js), a música de fundo (veja "música", aqui embaixo), o grito da corneta
// e o trecho de música da pose dramática.
//
// Um som é feito de dois ingredientes, que lembram as cordas e a pele de um tambor:
//   tom     uma onda numa nota (assobio, sino, moeda)
//   chiado  ruído passado por um filtro (neve, vento, papel, prato)
// Quase tudo é uma mistura curta dos dois, com o volume subindo e caindo rápido.
//
// Quem decide QUANDO tocar é o sonoplastia.js. Aqui só se sabe COMO.
//   tocar('moeda', { vol, pan, em, tom })
//     vol 0 a 1; pan -1 esquerda, 1 direita; em: daqui a quantos ms; tom: 2 = uma oitava acima
//
// Os navegadores só deixam sair som depois do primeiro clique ou toque da pessoa.

const { min, max, random, floor } = Math;
let ctx = null, saida, efeitos, trilha, filtroDaTrilha, licenca, ruido, vento;
let canal = null, afina = 1; // para onde vai e em que altura sai o som que está sendo montado
const gravado = (nome) => new URL(`../assets/sons/${nome}.mp3`, import.meta.url).href;
const CORNETA = gravado('corneta'), POSE = gravado('pose-dramatica'); // baixam no primeiro toque na tela, para sair na hora
const PADRAO = { sons: 0.75, musica: 0.4, mudo: false };
export const volumes = { ...PADRAO };
try { Object.assign(volumes, JSON.parse(localStorage.getItem('vila-som'))); } catch { /* sem armazenamento: vale o padrão */ }
for (const k of ['sons', 'musica']) if (!(volumes[k] >= 0 && volumes[k] <= 1)) volumes[k] = PADRAO[k];

// ---------- ligar ----------
// Recebe o contexto pronto para que o teste possa "gravar" sem caixa de som.
export function montar(contexto) {
  ctx = contexto;
  const teto = ctx.createDynamicsCompressor(); teto.threshold.value = -8; teto.knee.value = 6; teto.ratio.value = 14; teto.attack.value = 0.003; teto.release.value = 0.2; // muita gente ao mesmo tempo não estoura
  saida = ctx.createGain(); saida.connect(teto).connect(ctx.destination);
  efeitos = ctx.createGain(); efeitos.connect(saida);
  filtroDaTrilha = ctx.createBiquadFilter(); filtroDaTrilha.type = 'lowpass'; filtroDaTrilha.frequency.value = 18000;
  trilha = ctx.createGain(); climaDaTrilha = ctx.createGain(); climaDaTrilha.gain.value = 0; trilha.connect(climaDaTrilha).connect(filtroDaTrilha).connect(licenca = ctx.createGain()).connect(saida); // licenca: a música de fundo baixa enquanto outra toca
  ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
  // o vento é um chiado sem fim, bem baixo, que o "clima" abre e fecha
  const sopro = ctx.createBufferSource(), f = ctx.createBiquadFilter(), vai = ctx.createOscillator(), quanto = ctx.createGain(); sopro.buffer = ruido; sopro.loop = true; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.8; vai.frequency.value = 0.09; quanto.gain.value = 210; vai.connect(quanto).connect(f.frequency);
  vento = ctx.createGain(); vento.gain.value = 0; sopro.connect(f).connect(vento).connect(efeitos); sopro.start(); vai.start();
  aplicarVolumes();
}
let climaDaTrilha;
const ligado = () => ctx?.state === 'running';
function acordar() {
  if (document.hidden) return;
  if (!ctx) { const Contexto = window.AudioContext ?? window.webkitAudioContext; if (!Contexto) return; montar(new Contexto({ latencyHint: 'interactive' })); baixarVoz(CORNETA); baixarVoz(POSE); }
  if (ctx.state !== 'running') ctx.resume().catch(() => {}); // no iPhone, uma ligação ou a Siri também interrompem
  destravar(); girarDisco();
}
if (typeof document !== 'undefined') {
  for (const ev of ['pointerup', 'touchend', 'keydown', 'click']) addEventListener(ev, acordar, { capture: true, passive: true });
  // aba escondida fica muda, para não atrapalhar a conversa de quem saiu dela
  document.addEventListener('visibilitychange', () => { if (!ctx) return; girarDisco(); if (document.hidden) ctx.suspend(); else ctx.resume().catch(() => {}); });
  document.addEventListener('click', (ev) => { if (ev.isTrusted && ev.target.closest?.('button, summary, .opcao, .botao') && !ev.target.closest('#loja-itens, #conjunto')) tocar('clique'); }); // as peças das lojas têm som próprio
}
// Leva o volume em linha reta de um valor a outro, em "dura" segundos: é a subida e a descida
// das músicas. O "de" vem de quem chama porque nem todo navegador sabe dizer o valor de agora.
function rampa(param, de, valor, dura, espera = 0) {
  const t = ctx.currentTime; param.cancelScheduledValues(t);
  param.setValueAtTime(de, t); param.setValueAtTime(de, t + espera); param.linearRampToValueAtTime(valor, t + espera + dura);
}
function suave(param, valor, s = 0.4) { param.cancelScheduledValues(ctx.currentTime); param.setTargetAtTime(valor, ctx.currentTime, s / 3); }
function aplicarVolumes() { if (!ctx) return; suave(saida.gain, volumes.mudo ? 0 : 1, 0.1); suave(efeitos.gain, volumes.sons ** 1.5, 0.1); suave(trilha.gain, volumes.musica ** 1.5 * 0.8, 0.1); }
export function mudarVolume(o) { Object.assign(volumes, o); try { localStorage.setItem('vila-som', JSON.stringify(volumes)); } catch { /* vale até recarregar */ } aplicarVolumes(); girarDisco(); }

// ---------- os dois ingredientes ----------
// t: quando (relógio do áudio). ate: nota em que termina, se escorrega. sobe: tempo até o volume cheio.
function tom(t, f, dura, { tipo = 'sine', vol = 0.3, ate = f, sobe = 0.004, treme = 0, por = canal } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo;
  o.frequency.setValueAtTime(max(20, f * afina), t); if (ate !== f) o.frequency.exponentialRampToValueAtTime(max(20, ate * afina), t + dura);
  if (treme) { const v = ctx.createOscillator(), q = ctx.createGain(); v.frequency.value = 6.5; q.gain.value = f * afina * treme; v.connect(q).connect(o.frequency); v.start(t); v.stop(t + dura + 0.05); }
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + sobe); g.gain.exponentialRampToValueAtTime(0.0006, t + max(dura, sobe + 0.02));
  o.connect(g).connect(por); o.start(t); o.stop(t + max(dura, sobe + 0.02) + 0.03);
}
function chiado(t, dura, { f = 1000, ate = f, q = 1, vol = 0.3, sobe = 0.004, tipo = 'bandpass' } = {}) {
  const o = ctx.createBufferSource(), filtro = ctx.createBiquadFilter(), g = ctx.createGain(); o.buffer = ruido; o.loop = true;
  filtro.type = tipo; filtro.Q.value = q; filtro.frequency.setValueAtTime(f * afina, t); if (ate !== f) filtro.frequency.exponentialRampToValueAtTime(ate * afina, t + dura);
  vol *= 2.4; // o filtro joga fora quase todo o ruído; isto devolve o volume
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + sobe); g.gain.exponentialRampToValueAtTime(0.0006, t + max(dura, sobe + 0.02));
  o.connect(filtro).connect(g).connect(canal); o.start(t, random() * 1.5); o.stop(t + max(dura, sobe + 0.02) + 0.03);
}
// Corta os agudos do que passar por ele (use em "por"): tira a aspereza e deixa o som redondo.
const abafado = (f, q = 1) => { const filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = f * afina; filtro.Q.value = q; filtro.connect(canal); return filtro; };
// Uma nota que não morre aos poucos: segue igual, respirando devagar, até o fim.
function sustenta(t, f, dura, vol, { tipo = 'sine', por = canal } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(), v = ctx.createOscillator(), q = ctx.createGain(); o.type = tipo; o.frequency.value = f * afina; v.frequency.value = 3.1; q.gain.value = vol * 0.16;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.25); g.gain.setValueAtTime(vol, t + dura - 0.25); g.gain.linearRampToValueAtTime(0.0001, t + dura);
  v.connect(q).connect(g.gain); o.connect(g).connect(por); for (const x of [o, v]) { x.start(t); x.stop(t + dura - 0.02); }
}
// Um sino tem notas que não combinam direito entre si: é isso que soa a metal.
const sino = (t, f, dura, vol) => [[0.5, 0.5, 1], [1, 1, 0.8], [1.19, 0.5, 0.6], [2, 0.45, 0.45], [2.74, 0.28, 0.3], [4.07, 0.15, 0.2]].forEach(([k, v, d]) => tom(t, f * k, dura * d, { vol: vol * v }));
// Voz de boneco: uma onda áspera com uma nota só, curtinha.
const silaba = (t, f, dura = 0.075, vol = 0.13) => { tom(t, f, dura, { tipo: 'triangle', vol, ate: f * (0.88 + random() * 0.3), sobe: 0.012 }); tom(t, f * 2.02, dura * 0.8, { vol: vol * 0.35, sobe: 0.012 }); };
const metais = (t, f, dura, vol = 0.09) => { tom(t, f, dura, { tipo: 'sawtooth', vol, sobe: 0.03 }); tom(t, f * 1.006, dura, { tipo: 'sawtooth', vol: vol * 0.7, sobe: 0.03 }); };
const palma = (t, vol = 0.3) => { chiado(t, 0.07, { f: 1300 + random() * 700, q: 1.6, vol, sobe: 0.001 }); chiado(t + 0.012, 0.05, { f: 2400, q: 1, vol: vol * 0.5, sobe: 0.001 }); };

const GUIZOS = [2093, 2349, 2637, 3136, 3520]; // cinco notas que combinam em qualquer ordem
// Uma moedinha de metal: duas notas agudas que não combinam, com um tique no começo.
const moedinha = (t, f, vol = 0.12) => { tom(t, f, 0.16, { tipo: 'triangle', vol }); tom(t, f * 1.53, 0.24, { vol: vol * 0.55 }); chiado(t, 0.012, { f: 6500, q: 1.5, vol: vol * 0.5, sobe: 0.001 }); };
// Sanfona: cada nota é um par levemente desafinado, e é isso que dá o tremidinho.
const sanfona = (t, f, dura, vol = 0.05) => { for (const k of [1, 1.009]) { tom(t, f * k, dura, { tipo: 'square', vol: vol * 0.55, sobe: 0.03 }); tom(t, f * k * 2, dura, { tipo: 'triangle', vol: vol * 0.8, sobe: 0.03 }); } };

// ---------- o catálogo ----------
// Cada som recebe t, a hora de começar. Para criar outro, acrescente aqui.
const SONS = {
  // tela
  clique: (t) => { tom(t, 620, 0.05, { vol: 0.13, ate: 420 }); chiado(t, 0.02, { f: 3000, vol: 0.05 }); },
  balao: (t) => tom(t, 430, 0.09, { vol: 0.16, ate: 800 }),
  chegou: (t) => { tom(t, 659, 0.35, { vol: 0.13 }); tom(t + 0.12, 880, 0.5, { vol: 0.13 }); },
  anuncio: (t) => [523, 659, 784, 1047].forEach((f, i) => sino(t + i * 0.14, f, 1.1, 0.12)),
  tique: (t) => { tom(t, 1500, 0.04, { tipo: 'square', vol: 0.05 }); chiado(t, 0.02, { f: 4000, vol: 0.08 }); },
  negado: (t) => { tom(t, 196, 0.14, { tipo: 'square', vol: 0.07 }); tom(t + 0.15, 147, 0.24, { tipo: 'square', vol: 0.07 }); },
  // andar
  neve: (t) => { chiado(t, 0.09, { f: 1500 + random() * 500, ate: 700, q: 0.9, vol: 0.13, sobe: 0.012 }); chiado(t + 0.035, 0.07, { f: 2600, q: 1.5, vol: 0.06, sobe: 0.01 }); },
  pedra: (t) => { chiado(t, 0.045, { f: 900 + random() * 250, q: 1.5, vol: 0.13 }); tom(t, 150, 0.05, { vol: 0.1, ate: 90 }); },
  tabua: (t) => { tom(t, 170 + random() * 30, 0.08, { vol: 0.2, ate: 95 }); chiado(t, 0.03, { f: 700, q: 2, vol: 0.09 }); },
  gelo: (t) => chiado(t, 0.42, { f: 3200, ate: 5200, q: 2.5, vol: 0.05, sobe: 0.15 }),
  // coisas da vila
  moeda: (t) => { tom(t, 988, 0.09, { tipo: 'triangle', vol: 0.2 }); tom(t + 0.075, 1319, 0.42, { tipo: 'triangle', vol: 0.2 }); },
  estrela: (t) => [988, 1319, 1568, 1976, 2637].forEach((f, i) => tom(t + i * 0.07, f, 0.4, { tipo: 'triangle', vol: 0.15 })),
  porta: (t) => { chiado(t, 0.05, { f: 1800, q: 3, vol: 0.14 }); tom(t + 0.05, 240, 0.28, { tipo: 'sawtooth', vol: 0.035, ate: 370, sobe: 0.08, treme: 0.05 }); tom(t + 0.4, 120, 0.13, { vol: 0.22, ate: 60 }); chiado(t + 0.4, 0.06, { f: 500, vol: 0.2 }); },
  sino: (t) => sino(t, 523, 3.4, 0.2),
  // um punhado de sininhos afinados entre si, que chacoalham quase juntos
  guizo: (t) => { for (let i = 0; i < 7; i++) { const q = t + random() * 0.05, f = GUIZOS[floor(random() * GUIZOS.length)] * (0.996 + random() * 0.008); tom(q, f, 0.2 + random() * 0.12, { vol: 0.038, sobe: 0.002 }); tom(q, f * 2.4, 0.06, { vol: 0.007, sobe: 0.002 }); } chiado(t, 0.06, { f: 6200, q: 0.8, vol: 0.012, sobe: 0.006 }); },
  brisa: (t) => chiado(t, 2.2, { f: 380, ate: 620, q: 0.6, vol: 0.03, sobe: 0.9 }), // o ar passando pelo trenó
  estalo: (t) => { chiado(t, 0.018 + random() * 0.03, { f: 1400 + random() * 2600, q: 2, vol: 0.1 + random() * 0.14, sobe: 0.001 }); },
  labareda: (t) => { chiado(t, 0.75, { f: 260, ate: 900, q: 0.7, vol: 0.32, sobe: 0.12 }); for (let i = 0; i < 9; i++) SONS.estalo(t + random() * 0.8); },
  galho: (t) => { for (let i = 0; i < 5; i++) chiado(t + i * 0.085, 0.09, { f: 2200 + (i % 2) * 900, q: 1, vol: 0.13 * (1 - i * 0.12), sobe: 0.02 }); },
  // basquete: a bola na rede, no aro e no chão
  rede: (t) => { chiado(t, 0.16, { f: 2600, ate: 900, q: 0.8, vol: 0.32, sobe: 0.01 }); chiado(t + 0.05, 0.14, { f: 1500, ate: 600, q: 0.9, vol: 0.2, sobe: 0.02 }); },
  aro: (t) => { tom(t, 415, 0.22, { tipo: 'triangle', vol: 0.18 }); tom(t, 1130, 0.12, { vol: 0.06 }); chiado(t, 0.03, { f: 1800, q: 1, vol: 0.12, sobe: 0.001 }); },
  quique: (t) => { tom(t, 170, 0.12, { vol: 0.34, ate: 75 }); chiado(t, 0.03, { f: 700, q: 0.8, vol: 0.12, sobe: 0.001 }); },
  floco: (t) => { chiado(t, 0.2, { f: 900, ate: 320, q: 0.7, vol: 0.3, sobe: 0.003 }); tom(t, 130, 0.09, { vol: 0.2, ate: 60 }); },
  madeira: (t) => { tom(t, 310, 0.08, { tipo: 'triangle', vol: 0.3, ate: 210 }); chiado(t, 0.025, { f: 1100, q: 3, vol: 0.16 }); },
  pinguim: (t) => [0, 0.16, 0.27].forEach((d, i) => tom(t + d, 620 + i * 90, 0.12, { tipo: 'sawtooth', vol: 0.055, ate: 430, sobe: 0.015 })),
  motor: (t) => { for (let i = 0; i < 9; i++) { tom(t + i * (0.13 - i * 0.004), 68 + i * 2, 0.09, { tipo: 'sawtooth', vol: 0.16 * (1 - i / 12), ate: 44 }); chiado(t + i * (0.13 - i * 0.004), 0.05, { f: 420, vol: 0.13 * (1 - i / 12) }); } chiado(t + 1.15, 0.5, { f: 1900, ate: 700, q: 0.7, vol: 0.09 }); }, // tosse, tosse e não pega
  grunhido: (t) => { tom(t, 118, 0.34, { tipo: 'sawtooth', vol: 0.12, ate: 72, sobe: 0.04, treme: 0.06 }); chiado(t, 0.3, { f: 360, q: 1.5, vol: 0.12, sobe: 0.05 }); },
  achado: (t) => { [220, 208, 196].forEach((f, i) => tom(t + i * 0.16, f, 0.2, { tipo: 'triangle', vol: 0.18 })); [523, 659, 784, 1047, 1319].forEach((f, i) => tom(t + 0.62 + i * 0.07, f, 0.6, { tipo: 'triangle', vol: 0.15 })); },
  // tambor
  tum: (t) => { tom(t, 128, 0.34, { vol: 0.75, ate: 52, sobe: 0.002 }); chiado(t, 0.03, { f: 900, vol: 0.2, sobe: 0.001 }); },
  ta: (t) => { tom(t, 215, 0.17, { vol: 0.42, ate: 120, sobe: 0.002 }); chiado(t, 0.045, { f: 1700, vol: 0.17, sobe: 0.001 }); },
  baqueta: (t) => { tom(t, 1250, 0.045, { tipo: 'triangle', vol: 0.3 }); chiado(t, 0.015, { f: 3200, vol: 0.2, sobe: 0.001 }); },
  prato: (t) => chiado(t, 0.06, { f: 8000, tipo: 'highpass', vol: 0.09, sobe: 0.001 }),
  // fogos
  foguete: (t) => { tom(t, 420, 0.88, { vol: 0.055, ate: 1900, sobe: 0.1, treme: 0.02 }); chiado(t, 0.88, { f: 900, ate: 3000, q: 0.8, vol: 0.08, sobe: 0.1 }); },
  explosao: (t) => { tom(t, 105, 0.75, { vol: 0.5, ate: 34, sobe: 0.002 }); chiado(t, 0.95, { f: 950, ate: 170, q: 0.5, vol: 0.26, sobe: 0.003 }); for (let i = 0; i < 16; i++) chiado(t + 0.28 + random() * 0.95, 0.03, { f: 2600 + random() * 3200, q: 2, vol: 0.09, sobe: 0.001 }); },
  // utensílios
  estouro: (t) => { tom(t, 320, 0.09, { vol: 0.5, ate: 80, sobe: 0.001 }); chiado(t, 0.13, { f: 1900, q: 0.6, vol: 0.45, sobe: 0.001 }); for (let i = 0; i < 8; i++) chiado(t + 0.1 + i * 0.09, 0.05, { f: 5200 + random() * 2000, q: 2, vol: 0.04, sobe: 0.01 }); },
  // gravado: um "FAAAA!" de verdade. Se ainda estiver baixando, sai assim que chegar
  corneta: (t) => gravacao(t, CORNETA, 0.5),
  // A música da pose: uma por vez (a nova cala a anterior), e a de fundo abre espaço.
  dramatica: (t) => {
    calar(posando); const eu = posando = canal; gravacao(t, POSE, 0.55); if (eu.gain.value > 0.3) licenca.gain.setTargetAtTime(0.12, t, 0.08); // longe, não vale calar a vila
    const volta = setTimeout(() => eu.parar(), 4200); eu.parar = () => { clearTimeout(volta); if (posando === eu) { posando = null; suave(licenca.gain, 1, 0.5); } };
  },
  borracha: (t) => [0, 0.42, 0.84, 1.26, 1.68, 2.1].forEach((d, i) => tom(t + d, i % 2 ? 640 : 470, 0.19, { vol: 0.1, ate: i % 2 ? 470 : 640, sobe: 0.03 })),
  sopro: (t) => chiado(t, 0.24, { f: 700, ate: 2300, q: 1.2, vol: 0.2, sobe: 0.08 }),
  // gestos e poses
  palma: (t) => palma(t),
  ha: (t) => { silaba(t, 370, 0.1, 0.2); chiado(t, 0.05, { f: 1600, vol: 0.05 }); silaba(t + 0.15, 330, 0.1, 0.18); silaba(t + 0.3, 295, 0.11, 0.15); },
  viva: (t) => { tom(t, 330, 0.42, { tipo: 'triangle', vol: 0.2, ate: 720, sobe: 0.05 }); [784, 988, 1175].forEach((f, i) => tom(t + 0.3 + i * 0.05, f, 0.35, { tipo: 'triangle', vol: 0.1 })); },
  brilho: (t) => [1047, 1319, 1568, 2093].forEach((f, i) => tom(t + i * 0.09, f, 0.5, { vol: 0.09 })),
  // espada de luz: acende, zumbe na mão, corta o ar, bate, trava na outra e apaga
  luzAcende: (t) => { const f = abafado(1500, 1.4); chiado(t, 0.07, { f: 3400, ate: 1500, q: 0.9, vol: 0.2, sobe: 0.002 }); chiado(t, 0.42, { f: 500, ate: 2600, q: 1.3, vol: 0.11, sobe: 0.1 }); for (const k of [1, 1.012]) tom(t, 44 * k, 0.5, { tipo: 'sawtooth', vol: 0.2, ate: 98 * k, sobe: 0.16, por: f }); tom(t, 180, 0.4, { vol: 0.07, ate: 392, sobe: 0.14 }); },
  luzZumbe: (t) => { const f = abafado(560, 1); for (const [k, v] of [[98, 0.042], [99.4, 0.042], [147.5, 0.022], [196, 0.024]]) sustenta(t, k, 4.5, v, { tipo: 'sawtooth', por: f }); },
  luzCorta: (t) => { const f = abafado(1100, 1.6); for (const k of [1, 1.015]) { tom(t, 96 * k, 0.17, { tipo: 'sawtooth', vol: 0.12, ate: 172 * k, sobe: 0.12, por: f }); tom(t + 0.15, 172 * k, 0.2, { tipo: 'sawtooth', vol: 0.12, ate: 84 * k, sobe: 0.015, por: f }); } chiado(t, 0.3, { f: 500, ate: 1300, q: 1.4, vol: 0.07, sobe: 0.14 }); },
  luzBate: (t) => { const f = abafado(2600, 0.8); chiado(t, 0.05, { f: 2900, q: 0.6, vol: 0.3, sobe: 0.001 }); chiado(t, 0.36, { f: 2100, ate: 800, q: 0.8, vol: 0.2, sobe: 0.003 }); tom(t, 290, 0.34, { tipo: 'sawtooth', vol: 0.15, ate: 104, sobe: 0.002, por: f }); tom(t, 435, 0.22, { tipo: 'sawtooth', vol: 0.08, ate: 210, sobe: 0.002, por: f }); for (let i = 0; i < 6; i++) chiado(t + 0.04 + random() * 0.3, 0.024, { f: 2400 + random() * 2200, q: 2, vol: 0.13, sobe: 0.001 }); },
  luzTrava: (t) => { SONS.luzBate(t); const f = abafado(1700, 1); for (const k of [118, 121, 177]) tom(t + 0.04, k, 1, { tipo: 'sawtooth', vol: 0.065, ate: k * 1.22, sobe: 0.12, treme: 0.03, por: f }); for (let i = 0; i < 26; i++) chiado(t + 0.08 + i * 0.034 + random() * 0.02, 0.028, { f: 1900 + random() * 2300, q: 1.6, vol: 0.05 + random() * 0.07, sobe: 0.001 }); },
  luzApaga: (t) => { const f = abafado(1400, 1.4); for (const k of [1, 1.012]) tom(t, 104 * k, 0.4, { tipo: 'sawtooth', vol: 0.2, ate: 36 * k, sobe: 0.01, por: f }); chiado(t, 0.36, { f: 2300, ate: 380, q: 1.3, vol: 0.12, sobe: 0.03 }); },
  // virar um só: os passinhos sobem a escada, os dedos se tocam, a luz cresce e estoura
  passinho: (t) => { tom(t, 294, 0.16, { tipo: 'triangle', vol: 0.2 }); tom(t, 588, 0.1, { vol: 0.07 }); tom(t, 110, 0.07, { vol: 0.2, ate: 70, sobe: 0.002 }); },
  toqueDeLuz: (t) => { [1175, 1760, 2349].forEach((f, i) => tom(t + i * 0.035, f, 1 - i * 0.15, { vol: 0.09 })); chiado(t, 0.5, { f: 3200, ate: 5200, q: 1.4, vol: 0.025, sobe: 0.02 }); },
  luzCresce: (t) => { const f = abafado(1900, 0.7); [147, 220, 294, 370, 440].forEach((n, i) => { for (const k of [1, 1.007]) tom(t + i * 0.12, n * k, 1.5 - i * 0.12, { tipo: 'triangle', vol: 0.055, ate: n * 2 * k, sobe: 1.1 - i * 0.1, por: f }); }); chiado(t, 1.5, { f: 380, ate: 2600, q: 0.9, vol: 0.07, sobe: 1.3 }); for (let i = 0; i < 11; i++) tom(t + 0.15 + i * (0.17 - i * 0.006), 880 * 1.06 ** i, 0.09, { vol: 0.03 + i * 0.002 }); },
  luzEstoura: (t) => { tom(t, 98, 0.8, { vol: 0.4, ate: 42, sobe: 0.003 }); chiado(t, 0.8, { f: 2200, ate: 380, q: 0.5, vol: 0.13, sobe: 0.004 }); for (const n of [294, 370, 440, 587, 740]) tom(t, n, 1.5, { tipo: 'triangle', vol: 0.075, sobe: 0.012 }); [2349, 1760, 1480, 1175, 1760, 2349].forEach((n, i) => tom(t + 0.16 + i * 0.09, n, 0.45, { vol: 0.045 })); },
  // os outros gestos novos
  tapa: (t) => { chiado(t, 0.09, { f: 1500, q: 0.8, vol: 0.42, sobe: 0.001 }); chiado(t + 0.006, 0.05, { f: 3000, q: 1, vol: 0.16, sobe: 0.001 }); tom(t, 240, 0.09, { vol: 0.3, ate: 110, sobe: 0.001 }); },
  aconchego: (t) => { for (const [d, ns] of [[0, [262, 330, 392]], [0.75, [294, 349, 440, 523]]]) for (const n of ns) tom(t + d, n, 1.25, { tipo: 'triangle', vol: 0.07, sobe: 0.14 }); },
  boing: (t) => { [250, 330, 235, 290, 240].forEach((n, i) => tom(t + i * 0.085, n, 0.13, { tipo: 'triangle', vol: 0.24 * 0.74 ** i, ate: n * (i % 2 ? 0.72 : 1.45), sobe: 0.006 })); },
  fuem: (t) => { const f = abafado(900, 1.2); [[0, 233, 0.26], [0.3, 220, 0.26], [0.6, 208, 0.26], [0.9, 196, 0.8]].forEach(([d, n, q], i) => { for (const k of [1, 1.006]) tom(t + d, n * k, q, { tipo: 'sawtooth', vol: 0.12, ate: i === 3 ? n * 0.93 * k : n * k, sobe: 0.03, treme: i === 3 ? 0.018 : 0, por: f }); }); },
  croc: (t) => { for (let i = 0; i < 5; i++) chiado(t + i * 0.024 + random() * 0.012, 0.022, { f: 1100 + random() * 1300, q: 1.2, vol: 0.2, sobe: 0.001 }); tom(t, 190, 0.05, { vol: 0.1, ate: 110, sobe: 0.002 }); },
  falha: (t) => { [740, 370, 880, 330].forEach((n, i) => tom(t + i * 0.03, n, 0.028, { tipo: 'square', vol: 0.045, sobe: 0.001 })); },
  perdeu: (t) => { [523, 494, 440, 392, 330, 262].forEach((n, i) => tom(t + i * 0.12, n, i === 5 ? 0.6 : 0.13, { tipo: 'triangle', vol: 0.2 })); },
  placa: (t) => { tom(t, 880, 0.1, { tipo: 'triangle', vol: 0.2 }); tom(t + 0.07, 1319, 0.3, { tipo: 'triangle', vol: 0.18 }); chiado(t, 0.1, { f: 1500, ate: 3000, q: 1, vol: 0.09, sobe: 0.02 }); },
  // um compasso de música de baile: baixo nas batidas e acordes no meio delas
  ginga: (t) => { [110, 110, 165, 131].forEach((n, i) => tom(t + i * 0.25, n, 0.22, { tipo: 'triangle', vol: 0.3, sobe: 0.005 })); for (const d of [0.125, 0.625]) for (const n of [440, 523, 659]) tom(t + d, n, 0.12, { tipo: 'triangle', vol: 0.065, sobe: 0.006 }); [880, 1047, 988, 784].forEach((n, i) => tom(t + i * 0.25, n, 0.16, { vol: 0.055 })); },
  soluco: (t) => { tom(t, 560, 0.42, { tipo: 'triangle', vol: 0.15, ate: 330, sobe: 0.05, treme: 0.04 }); },
  apito: (t) => tom(t, 380, 0.75, { vol: 0.15, ate: 1250, sobe: 0.05 }),
  baque: (t) => { tom(t, 95, 0.24, { vol: 0.6, ate: 42, sobe: 0.002 }); chiado(t, 0.11, { f: 420, q: 0.7, vol: 0.28, sobe: 0.002 }); },
  ronco: (t) => { chiado(t, 0.8, { f: 210, ate: 330, q: 5, vol: 0.55, sobe: 0.3 }); tom(t, 62, 0.75, { tipo: 'sawtooth', vol: 0.07, ate: 78, sobe: 0.3 }); tom(t + 1.02, 690, 0.55, { vol: 0.045, ate: 500, sobe: 0.15 }); },
  impacto: (t) => { tom(t, 170, 0.6, { tipo: 'sawtooth', vol: 0.15, ate: 60, sobe: 0.002 }); for (const f of [220, 277, 330]) metais(t, f, 0.55, 0.055); chiado(t, 0.2, { f: 1500, vol: 0.18, sobe: 0.002 }); },
  ameaca: (t) => { tom(t, 58, 0.36, { tipo: 'sawtooth', vol: 0.16, ate: 46, sobe: 0.03 }); tom(t, 61.5, 0.36, { tipo: 'sawtooth', vol: 0.12, ate: 49, sobe: 0.03 }); },
  rangido: (t) => { for (let i = 0; i < 6; i++) tom(t + i * 0.075, 410 + i * 65, 0.05, { tipo: 'sawtooth', vol: 0.05, sobe: 0.01 }); },
  subida: (t) => { chiado(t, 0.9, { f: 350, ate: 3000, q: 0.8, vol: 0.26, sobe: 0.15 }); [392, 523, 659, 784].forEach((f, i) => metais(t + 0.1 + i * 0.13, f, i === 3 ? 0.9 : 0.16, 0.06)); },
  fio: (t) => { chiado(t, 0.17, { f: 4200, ate: 1300, q: 2, vol: 0.28, sobe: 0.004 }); tom(t, 1600, 0.13, { vol: 0.07, ate: 500 }); },
  carga: (t) => { tom(t, 110, 1.7, { tipo: 'sawtooth', vol: 0.09, ate: 640, sobe: 1.1, treme: 0.03 }); chiado(t, 1.7, { f: 420, ate: 3600, q: 1.4, vol: 0.16, sobe: 1.2 }); },
  raio: (t) => { tom(t, 190, 2, { tipo: 'sawtooth', vol: 0.15, ate: 120, sobe: 0.02, treme: 0.07 }); chiado(t, 2.1, { f: 1500, ate: 500, q: 0.5, vol: 0.16, sobe: 0.03 }); SONS.baque(t); },
  faisca: (t) => { for (let i = 0; i < 4; i++) chiado(t + i * 0.034, 0.028, { f: 3200 + random() * 3000, q: 2, vol: 0.18, sobe: 0.001 }); },
  // presente, loja e armário
  papel: (t) => { for (let i = 0; i < 6; i++) chiado(t + i * 0.075 + random() * 0.02, 0.085, { f: 2300 + random() * 2600, q: 0.8, vol: 0.13, sobe: 0.015 }); },
  fita: (t) => { chiado(t, 0.42, { f: 1300, ate: 4600, q: 2, vol: 0.15, sobe: 0.1 }); chiado(t + 0.5, 0.05, { f: 3600, q: 2, vol: 0.2, sobe: 0.002 }); },
  rasgar: (t) => { chiado(t, 0.5, { f: 2100, ate: 5200, q: 0.6, vol: 0.32, sobe: 0.03 }); for (let i = 0; i < 9; i++) chiado(t + i * 0.055, 0.03, { f: 3100 + random() * 2000, vol: 0.18, sobe: 0.001 }); },
  // lojas: na compra, as moedas caem uma a uma, a gaveta corre e o sininho fecha
  // a conta. Aqui "dura" é quantas moedas caem: o que é caro demora mais a cair.
  compra: (t, dura = 4) => {
    let q = t; for (let i = 0; i < dura; i++) { moedinha(q, 1850 + (i % 3) * 240 + random() * 160, 0.13); q += 0.085 - min(0.035, i * 0.006); }
    q += 0.05; chiado(q, 0.12, { f: 420, ate: 900, q: 1, vol: 0.2, sobe: 0.03 }); tom(q + 0.1, 150, 0.12, { vol: 0.32, ate: 80, sobe: 0.002 });
    sino(q + 0.12, 1319, 0.9, 0.13); sino(q + 0.21, 1976, 1.2, 0.12);
  },
  conjunto: (t, dura = 8) => { SONS.compra(t, dura); [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tom(t + 0.95 + i * 0.075, f, 0.55, { tipo: 'triangle', vol: 0.1 })); },
  semmoeda: (t) => { moedinha(t, 1700, 0.1); moedinha(t + 0.13, 1480, 0.07); tom(t + 0.3, 330, 0.17, { tipo: 'triangle', vol: 0.15, ate: 300, sobe: 0.02 }); tom(t + 0.48, 247, 0.32, { tipo: 'triangle', vol: 0.15, ate: 205, sobe: 0.02 }); }, // bolso quase vazio
  gaveta: (t) => { chiado(t, 0.15, { f: 420, ate: 850, q: 1.2, vol: 0.17, sobe: 0.04 }); tom(t + 0.13, 235, 0.09, { tipo: 'triangle', vol: 0.28, ate: 150 }); },
  cabide: (t) => { tom(t, 2350, 0.07, { tipo: 'triangle', vol: 0.09 }); tom(t + 0.03, 3120, 0.13, { vol: 0.06 }); chiado(t + 0.04, 0.2, { f: 2000, ate: 900, q: 0.7, vol: 0.13, sobe: 0.05 }); },
  almofada: (t) => { chiado(t, 0.2, { f: 620, ate: 260, q: 0.6, vol: 0.26, sobe: 0.02 }); tom(t, 165, 0.15, { vol: 0.25, ate: 92, sobe: 0.01 }); },
  ziper: (t) => { for (let i = 0; i < 16; i++) chiado(t + i * 0.017, 0.016, { f: 1700 + i * 190, q: 3, vol: 0.15, sobe: 0.001 }); chiado(t + 0.32, 0.03, { f: 3400, q: 2, vol: 0.2, sobe: 0.001 }); tom(t + 0.32, 900, 0.05, { tipo: 'triangle', vol: 0.1 }); },
  pano: (t) => { chiado(t, 0.17, { f: 2300, ate: 1000, q: 0.7, vol: 0.18, sobe: 0.05 }); chiado(t + 0.14, 0.16, { f: 1500, ate: 650, q: 0.7, vol: 0.13, sobe: 0.04 }); },
  // a entrada de cada loja: sineta na porta, valsinha de sanfona e relógio cuco
  sineta: (t) => [[0, 2093, 0.09], [0.11, 2637, 0.075], [0.24, 2093, 0.05], [0.4, 2637, 0.03]].forEach(([d, f, v]) => sino(t + d, f, 0.8, v)),
  sanfona: (t) => {
    [[0, 220], [0.63, 165]].forEach(([d, f]) => { sanfona(t + d, f, 0.2, 0.07); for (const k of [0.21, 0.42]) for (const n of f > 200 ? [523, 659] : [494, 587]) sanfona(t + d + k, n, 0.13, 0.022); });
    [[0, 880, 0.2], [0.21, 988, 0.2], [0.42, 1047, 0.2], [0.63, 988, 0.4], [1.05, 831, 0.2], [1.26, 880, 0.65]].forEach(([d, f, q]) => sanfona(t + d, f, q, 0.05));
  },
  cuco: (t) => { for (const d of [0, 0.62]) { tom(t + d, 784, 0.19, { vol: 0.2, sobe: 0.02 }); tom(t + d + 0.23, 622, 0.32, { vol: 0.2, sobe: 0.02 }); chiado(t + d, 0.4, { f: 900, q: 1, vol: 0.02, sobe: 0.05 }); } },
  // palco
  cortina: (t) => chiado(t, 1.15, { f: 480, ate: 1100, q: 0.7, vol: 0.18, sobe: 0.3 }),
  rufo: (t, dura = 2.5) => { for (let i = 0, q = 0; q < dura; i++, q += 0.042) chiado(t + q, 0.05, { f: 340 + (i % 2) * 90, q: 0.9, vol: 0.12 + (q / dura) * 0.26, sobe: 0.002 }); },
  fanfarra: (t) => { for (const [d, q, fs] of [[0, 0.13, [392, 523]], [0.16, 0.13, [392, 523]], [0.32, 0.13, [392, 523]], [0.48, 0.42, [523, 659, 784]], [0.94, 0.2, [466, 587, 698]], [1.17, 1.5, [523, 659, 784, 1047]]]) for (const f of fs) metais(t + d, f, q, 0.04); chiado(t + 1.17, 1.3, { f: 6500, tipo: 'highpass', vol: 0.12, sobe: 0.003 }); SONS.tum(t + 1.17); },
  aplausos: (t) => { for (let i = 0; i < 95; i++) { const q = random() ** 0.8 * 4.4; palma(t + q, 0.15 * min(1, q * 3 + 0.3) * (1 - q / 5)); } },
  suspense: (t) => { for (const f of [116.5, 138.6, 164.8]) tom(t, f, 1.8, { tipo: 'sawtooth', vol: 0.07, sobe: 0.02, treme: 0.012 }); SONS.baque(t); },
};
export const nomes = Object.keys(SONS);

// ---------- gravações ----------
let posando = null; // o canal da pose dramática que está tocando
function gravacao(t, url, vol) {
  const sai = canal, altura = afina;
  baixarVoz(url).then((som) => { if (!som) return; const o = ctx.createBufferSource(), g = ctx.createGain(); o.buffer = som; o.playbackRate.value = altura; g.gain.value = vol; o.connect(g).connect(sai); o.start(max(t, ctx.currentTime)); });
}

// ---------- tocar ----------
const LONGOS = { corneta: 3, dramatica: 4.4, rufo: 5, fanfarra: 3, aplausos: 5, raio: 2.5, carga: 2, luzZumbe: 5, luzCresce: 2.4, sino: 3.6, compra: 3, conjunto: 3.4, brisa: 2.6 }; // segundos até poder desmontar
const ultimos = new Map(); let soando = 0;
// Devolve o canal do som, para quem precisar interromper com calar().
export function tocar(nome, { vol = 1, pan = 0, em = 0, tom: altura = 1, dura } = {}) {
  if (!ligado() || volumes.mudo || !SONS[nome] || vol < 0.02) return null;
  const t = ctx.currentTime + max(0, em) / 1000 + 0.004;
  // Dez pessoas pisando no mesmo instante não precisam de dez sons.
  if (Math.abs(t - (ultimos.get(nome) ?? -1)) < 0.03 || soando > 46) return null;
  ultimos.set(nome, t); soando++;
  const g = ctx.createGain(); g.gain.value = min(1, vol);
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = max(-0.8, min(0.8, pan)); g.connect(p).connect(efeitos); } else g.connect(efeitos);
  canal = g; afina = altura; try { SONS[nome](t, dura); } finally { afina = 1; canal = efeitos; }
  setTimeout(() => { soando--; g.disconnect(); }, max(0, em) + (LONGOS[nome] ?? 2) * 1000 + 400);
  return g;
}
export function calar(g) { if (g && ctx) { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, 0.04); g.parar?.(); } }

// Fala de personagem: sílabas sem palavra, uma para cada pedacinho do texto.
export function conversar(altura, texto, { vol = 1, pan = 0 } = {}) {
  if (!ligado() || volumes.mudo || vol < 0.02) return null;
  const g = ctx.createGain(); g.gain.value = min(1, vol); let sai = g;
  if (ctx.createStereoPanner) { sai = ctx.createStereoPanner(); sai.pan.value = max(-0.8, min(0.8, pan)); g.connect(sai); } sai.connect(efeitos);
  canal = g; const n = min(16, Math.ceil(texto.length / 5)); let t = ctx.currentTime + 0.02;
  for (let i = 0; i < n; i++) { silaba(t, altura * (0.9 + random() * 0.28) * (i === n - 1 && texto.endsWith('?') ? 1.3 : 1)); t += random() < 0.16 ? 0.15 : 0.082; }
  canal = efeitos; setTimeout(() => g.disconnect(), n * 120 + 600);
  return g; // para calar() quando outra fala começar por cima
}

// ---------- vozes gravadas ----------
// Baixa uma vez e guarda já pronta para tocar. Resolve em null se não der certo:
// quem pediu usa então a fala de sílabas.
const gravacoes = new Map();
export function baixarVoz(url) {
  if (!ctx) return Promise.resolve(null);
  if (!gravacoes.has(url)) gravacoes.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).catch((e) => { console.warn('Voz não carregada:', url, e.message); gravacoes.delete(url); return null; }));
  return gravacoes.get(url);
}
let voltaDaTrilha = 0;
export function tocarVoz(gravacao, { vol = 1 } = {}) {
  if (!ligado() || volumes.mudo || !gravacao) return null;
  const o = ctx.createBufferSource(), g = ctx.createGain(); o.buffer = gravacao; g.gain.value = min(1, vol); o.connect(g).connect(efeitos); o.onended = () => g.disconnect(); o.start();
  // cortada no meio: para de vez e devolve a música (se vier outra fala, ela abaixa de novo)
  g.parar = () => { o.stop(ctx.currentTime + 0.25); clearTimeout(voltaDaTrilha); voltaDaTrilha = setTimeout(aplicarVolumes, 400); };
  // a música abaixa enquanto a pessoa fala
  suave(trilha.gain, volumes.musica ** 1.5 * 0.25, 0.2); clearTimeout(voltaDaTrilha); voltaDaTrilha = setTimeout(aplicarVolumes, gravacao.duration * 1000 + 150);
  return g;
}

// ---------- música ----------
// Composta por um amigo do grupo. São quatro minutos: aberta de uma vez na memória
// ela ocuparia uns 80 MB, por isso toca por uma <audio>, que vai baixando aos poucos.
// O som dela passa pelos mesmos botões de volume e pelo mesmo clima do resto.
// Para trocar de música: ponha outro mp3 no lugar deste.
const MUSICA = new URL('../assets/musica/vila.mp3', import.meta.url).href;
const FORCA = 0.42; // a gravação é bem mais forte que os outros sons da vila
let disco = null, parando = 0, destravado = false;
// Toca ou para, conforme o lugar, o volume e a aba. Pode ser chamada à vontade.
function girarDisco() {
  if (!ctx || typeof Audio === 'undefined') return;
  const quer = tocandoTrilha && !volumes.mudo && volumes.musica > 0 && !document.hidden;
  if (quer) {
    if (!disco) criarDisco();
    clearTimeout(parando); parando = 0;
    if (disco.paused) disco.play().then(() => { destravado = true; }, () => {}); // recusado? O próximo toque na tela tenta de novo
  } else if (disco && !disco.paused && !parando) parando = setTimeout(() => { parando = 0; disco.pause(); }, document.hidden ? 0 : descida * 1000 + 300); // dá tempo de o volume descer
}
function criarDisco() {
  disco = new Audio(MUSICA); disco.loop = true; disco.preload = 'auto';
  const g = ctx.createGain(); g.gain.value = FORCA; ctx.createMediaElementSource(disco).connect(g).connect(trilha);
}
// O iPhone só libera uma música que tenha começado dentro de um toque da pessoa.
// Então, no primeiro toque, ela começa (sem volume) e para logo em seguida.
function destravar() {
  if (destravado || !ctx) return;
  destravado = true; if (!disco) criarDisco();
  disco.play().then(girarDisco, () => { destravado = false; });
}
// ---------- a música frenética ----------
// Toca do "AGORA!" até o tabuleiro ficar pronto. É escrita aqui mesmo: oito compassos em
// lá menor, bem rápidos, que se repetem. Cada linha é um compasso de 16 notinhas, em
// semitons acima do lá (null = silêncio); BAIXO diz a nota grave de cada um.
const BATIDA = 60 / 176 / 4, BAIXO = [0, 0, -4, -5, 5, 0, -5, 0];
const CORRERIA = [
  [0, 3, 7, 12, 7, 3, 0, 3, 7, 12, 15, 12, 7, 3, 7, 12],
  [15, 14, 12, 11, 12, 7, 8, 7, 3, 7, 3, 2, 0, 2, 3, 7],
  [8, 12, 15, 20, 15, 12, 8, 12, 15, 20, 15, 12, 8, 7, 5, 3],
  [7, 11, 14, 19, 14, 11, 7, 11, 14, 19, 20, 19, 17, 16, 14, 11],
  [5, 8, 12, 17, 12, 8, 5, 8, 12, 17, 20, 17, 12, 8, 5, 8],
  [12, 11, 12, 15, 12, 11, 12, 7, 8, 7, 8, 12, 8, 7, 3, 0],
  [11, 14, 16, 17, 16, 14, 11, 14, 16, 17, 19, 20, 19, 17, 16, 14],
  [12, null, 12, null, 15, 14, 12, 11, 12, null, 12, null, 19, null, 24, null],
];
const semitom = (base, n) => base * 2 ** (n / 12);
function notinha(t, n) { // n: a contagem de notinhas desde o começo
  const c = floor(n / 16) % 8, i = n % 16, nota = CORRERIA[c][i], grave = semitom(110, BAIXO[c]);
  if (nota !== null) { tom(t, semitom(440, nota), 0.13, { tipo: 'square', vol: 0.075 }); if (n >= 128) tom(t, semitom(880, nota), 0.1, { tipo: 'triangle', vol: 0.06 }); } // na repetição, dobra em cima
  if (i % 2 === 0) { tom(t, i % 4 ? grave * 2 : grave, 0.14, { tipo: 'sawtooth', vol: 0.13 }); chiado(t, 0.03, { f: 7000, vol: 0.06 }); }
  if (i % 4 === 0) tom(t, 120, 0.14, { vol: 0.4, ate: 45, sobe: 0.002 });
  if (i % 8 === 4 || (c === 7 && i > 11)) chiado(t, 0.09, { f: 1900, q: 0.7, vol: 0.16, sobe: 0.002 });
}
// Ela chega crescendo e vai embora diminuindo: além do volume, um filtro abre os agudos
// na chegada e os fecha na saída, como se a banda se aproximasse e depois se afastasse.
const CHEGA = 1.8, VAI = 3.6;
let correria = null; // { g, filtro, relogio, fim } enquanto toca
export function frenesi(sim) {
  if (!sim) {
    if (!correria) return; const { g, filtro, relogio, fim, forte, desde } = correria; correria = null; clearTimeout(fim);
    rampa(g.gain, forte * min(1, (ctx.currentTime - desde) / CHEGA), 0, VAI); filtro.frequency.cancelScheduledValues(ctx.currentTime); filtro.frequency.setTargetAtTime(500, ctx.currentTime, VAI / 3);
    setTimeout(() => { clearInterval(relogio); g.disconnect(); }, VAI * 1000 + 200); // as notas continuam até o volume chegar a zero
    entrada = { espera: VAI * 0.5, dura: 4 }; return; // a música da vila entra quando esta já está indo embora
  }
  if (correria || !ligado()) return;
  const g = ctx.createGain(), filtro = ctx.createBiquadFilter(); g.gain.value = 0; filtro.type = 'lowpass'; filtro.frequency.value = 500; filtro.connect(g).connect(saida);
  const forte = volumes.musica ** 1.5 * 1.6; rampa(g.gain, 0, forte, CHEGA); filtro.frequency.setTargetAtTime(18000, ctx.currentTime, CHEGA / 2);
  let n = 0, t = ctx.currentTime + 0.05;
  const tocarMais = () => { const antes = canal; canal = filtro; if (t < ctx.currentTime) t = ctx.currentTime + 0.05; for (; t < ctx.currentTime + 0.35; t += BATIDA) notinha(t, n++); canal = antes; };
  correria = { g, filtro, forte, desde: ctx.currentTime, relogio: setInterval(tocarMais, 120), fim: setTimeout(() => frenesi(false), 40000) }; tocarMais(); // nunca passa de 40 s, mesmo que o tabuleiro não abra
}

export const SOME_NOS_CREDITOS = 4000; // em ms: quanto a música leva para sumir no fim dos nomes
// O clima do lugar: [volume da música, abafado em quantos Hz, vento]
const CLIMAS = { vila: [1, 18000, 0.1], casa: [0.75, 1500, 0.012], cabana: [0, 700, 0.2], creditos: [1, 18000, 0], palco: [0, 18000, 0], jogo: [1, 18000, 0], mudo: [0, 18000, 0] };
let clima = 'mudo', aplicado = '', tocandoTrilha = false;
let entrada = null, descida = 0.9; // entrada: { espera, dura } de uma subida especial, em segundos
export function mudarClima(novo) {
  clima = novo; if (correria) novo = 'mudo'; if (!ctx || aplicado === novo) return; // a correria toca sozinha
  const creditos = novo === 'creditos' || aplicado === 'creditos', de = CLIMAS[aplicado]?.[0] ?? 0; aplicado = novo; // nos créditos, a música chega e sai bem devagar
  const [vol, corte, v] = CLIMAS[novo]; tocandoTrilha = vol > 0; descida = creditos ? SOME_NOS_CREDITOS / 1000 : 0.9;
  if (vol && entrada) rampa(climaDaTrilha.gain, de, vol, entrada.dura, entrada.espera); else if (creditos) rampa(climaDaTrilha.gain, de, vol, descida); else suave(climaDaTrilha.gain, vol, 0.9);
  if (vol) entrada = null;
  suave(filtroDaTrilha.frequency, corte, 0.7); suave(vento.gain, v, 1);
  girarDisco();
}
