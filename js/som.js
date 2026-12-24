// SOM — todo barulho da vila é fabricado aqui, na hora, pelo próprio navegador.
// Nada para baixar e nada com direito autoral. A única exceção são as vozes dos
// lojistas, gravadas por gente do grupo: a lista delas está em vozes.js.
//
// Um som é feito de dois ingredientes, que lembram as cordas e a pele de um tambor:
//   tom     uma onda numa nota (assobio, sino, corneta)
//   chiado  ruído passado por um filtro (neve, vento, papel, prato)
// Quase tudo é uma mistura curta dos dois, com o volume subindo e caindo rápido.
//
// Quem decide QUANDO tocar é o sonoplastia.js. Aqui só se sabe COMO.
//   tocar('moeda', { vol, pan, em, tom })
//     vol 0 a 1; pan -1 esquerda, 1 direita; em: daqui a quantos ms; tom: 2 = uma oitava acima
//
// Os navegadores só deixam sair som depois do primeiro clique ou toque da pessoa.

const { min, max, random, floor } = Math;
let ctx = null, saida, efeitos, trilha, filtroDaTrilha, ruido, vento;
let canal = null, afina = 1; // para onde vai e em que altura sai o som que está sendo montado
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
  filtroDaTrilha = ctx.createBiquadFilter(); filtroDaTrilha.type = 'lowpass'; filtroDaTrilha.frequency.value = 6000;
  trilha = ctx.createGain(); climaDaTrilha = ctx.createGain(); trilha.connect(climaDaTrilha).connect(filtroDaTrilha).connect(saida);
  // um eco discreto deixa a caixinha de música menos seca
  const eco = ctx.createDelay(0.5), volta = ctx.createGain(); eco.delayTime.value = 0.23; volta.gain.value = 0.22; filtroDaTrilha.connect(eco); eco.connect(volta).connect(eco); volta.connect(saida);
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
  if (!ctx) { const Contexto = window.AudioContext ?? window.webkitAudioContext; if (!Contexto) return; montar(new Contexto({ latencyHint: 'interactive' })); }
  if (ctx.state !== 'running') ctx.resume().catch(() => {}); // no iPhone, uma ligação ou a Siri também interrompem
}
if (typeof document !== 'undefined') {
  for (const ev of ['pointerup', 'touchend', 'keydown', 'click']) addEventListener(ev, acordar, { capture: true, passive: true });
  // aba escondida fica muda, para não atrapalhar a conversa de quem saiu dela
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume().catch(() => {}); });
  document.addEventListener('click', (ev) => { if (ev.isTrusted && ev.target.closest?.('button, summary, .opcao, .botao') && !ev.target.closest('#loja-itens, #conjunto')) tocar('clique'); }); // as peças das lojas têm som próprio
}
function suave(param, valor, s = 0.4) { param.cancelScheduledValues(ctx.currentTime); param.setTargetAtTime(valor, ctx.currentTime, s / 3); }
function aplicarVolumes() { if (!ctx) return; suave(saida.gain, volumes.mudo ? 0 : 1, 0.1); suave(efeitos.gain, volumes.sons ** 1.5, 0.1); suave(trilha.gain, volumes.musica ** 1.5 * 0.8, 0.1); }
export function mudarVolume(o) { Object.assign(volumes, o); try { localStorage.setItem('vila-som', JSON.stringify(volumes)); } catch { /* vale até recarregar */ } aplicarVolumes(); }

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
  corneta: (t) => { for (const [d, q] of [[0, 0.16], [0.21, 0.72]]) for (const f of [349, 440, 466]) tom(t + d, f, q, { tipo: 'sawtooth', vol: 0.085, sobe: 0.02, treme: 0.006 }); },
  borracha: (t) => [0, 0.42, 0.84, 1.26, 1.68, 2.1].forEach((d, i) => tom(t + d, i % 2 ? 640 : 470, 0.19, { vol: 0.1, ate: i % 2 ? 470 : 640, sobe: 0.03 })),
  sopro: (t) => chiado(t, 0.24, { f: 700, ate: 2300, q: 1.2, vol: 0.2, sobe: 0.08 }),
  // gestos e poses
  palma: (t) => palma(t),
  ha: (t) => { silaba(t, 370, 0.1, 0.2); chiado(t, 0.05, { f: 1600, vol: 0.05 }); silaba(t + 0.15, 330, 0.1, 0.18); silaba(t + 0.3, 295, 0.11, 0.15); },
  viva: (t) => { tom(t, 330, 0.42, { tipo: 'triangle', vol: 0.2, ate: 720, sobe: 0.05 }); [784, 988, 1175].forEach((f, i) => tom(t + 0.3 + i * 0.05, f, 0.35, { tipo: 'triangle', vol: 0.1 })); },
  brilho: (t) => [1047, 1319, 1568, 2093].forEach((f, i) => tom(t + i * 0.09, f, 0.5, { vol: 0.09 })),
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

// ---------- tocar ----------
const LONGOS = { rufo: 3, fanfarra: 3, aplausos: 5, raio: 2.5, carga: 2, sino: 3.6, compra: 3, conjunto: 3.4, brisa: 2.6 }; // segundos até poder desmontar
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
// Cantigas de Natal com mais de cem anos, já de domínio público, em caixinha de
// música. "E5/1.5" é a nota mi da quinta oitava durando um tempo e meio; "-" é pausa.
export const CANTIGAS = [
  { nome: 'Bate o sino', bpm: 168, compasso: 4, sobe: 0, acordes: 'C C C C F C D G C C C C F C G C',
    notas: 'E5 E5 E5/2 E5 E5 E5/2 E5 G5 C5/1.5 D5/.5 E5/4 F5 F5 F5/1.5 F5/.5 F5 E5 E5 E5/.5 E5/.5 E5 D5 D5 E5 D5/2 G5/2 E5 E5 E5/2 E5 E5 E5/2 E5 G5 C5/1.5 D5/.5 E5/4 F5 F5 F5/1.5 F5/.5 F5 E5 E5 E5/.5 E5/.5 G5 G5 F5 D5 C5/4' },
  { nome: 'Noite feliz', bpm: 88, compasso: 3, sobe: -3, acordes: 'C C C C G G C C F F C C F F C C G G C C C G C C',
    notas: 'G5/1.5 A5/.5 G5 E5/3 G5/1.5 A5/.5 G5 E5/3 D6/2 D6 B5/3 C6/2 C6 G5/3 A5/2 A5 C6/1.5 B5/.5 A5 G5/1.5 A5/.5 G5 E5/3 A5/2 A5 C6/1.5 B5/.5 A5 G5/1.5 A5/.5 G5 E5/3 D6/2 D6 F6/1.5 D6/.5 B5 C6/3 E6/3 C6 G5 E5 G5/1.5 F5/.5 D5 C5/3 -/3' },
  { nome: 'Enfeitem os salões', bpm: 156, compasso: 4, sobe: 0, acordes: 'C C G C C C G C G C C G C C F C',
    notas: 'G5/1.5 F5/.5 E5 D5 C5 D5 E5 C5 D5/.5 E5/.5 F5/.5 D5/.5 E5/1.5 D5/.5 C5 B4 C5/2 G5/1.5 F5/.5 E5 D5 C5 D5 E5 C5 D5/.5 E5/.5 F5/.5 D5/.5 E5/1.5 D5/.5 C5 B4 C5/2 D5/1.5 E5/.5 F5 D5 E5/1.5 F5/.5 G5 D5 E5/.5 F#5/.5 G5 A5/.5 B5/.5 C6 B5 A5 G5/2 G5/1.5 F5/.5 E5 D5 C5 D5 E5 C5 A5/.5 A5/.5 A5/.5 A5/.5 G5/1.5 F5/.5 E5 D5 C5/2' },
  { nome: 'O pinheirinho', bpm: 96, compasso: 3, sobe: 0, acordes: '- F F C F F F C F F C C F F F C F',
    notas: '-/2.5 C5/.5 F5/.75 F5/.25 F5/1.5 G5/.5 A5/.75 A5/.25 A5/1.5 A5/.5 G5/.5 A5/.5 A#5 E5 G5 F5 -/.5 C5/.5 F5/.75 F5/.25 F5/1.5 G5/.5 A5/.75 A5/.25 A5/1.5 A5/.5 G5/.5 A5/.5 A#5 E5 G5 F5 -/.5 C6/.5 C6/.5 A5/.5 D6/1.5 C6/.5 C6/.5 A#5/.5 A#5/1.5 A#5/.5 A#5/.5 G5/.5 C6/1.5 A#5/.5 A#5/.5 A5/.5 A5 -/.5 C5/.5 F5/.75 F5/.25 F5/1.5 G5/.5 A5/.75 A5/.25 A5/1.5 A5/.5 G5/.5 A5/.5 A#5 E5 G5 F5 -' },
  { nome: 'Desejamos um feliz Natal', bpm: 160, compasso: 3, sobe: 0, acordes: '- G C A D B Em D G G D A D G D D G',
    notas: '-/2 D5 G5 G5/.5 A5/.5 G5/.5 F#5/.5 E5 E5 E5 A5 A5/.5 B5/.5 A5/.5 G5/.5 F#5 D5 D5 B5 B5/.5 C6/.5 B5/.5 A5/.5 G5 E5 D5/.5 D5/.5 E5 A5 F#5 G5/2 D5 G5 G5 G5 F#5/2 F#5 G5 F#5 E5 D5/2 A5 B5 A5 G5 D6 D5 D5/.5 D5/.5 E5 A5 F#5 G5/3' },
];
const ORDEM = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], freq = (n) => 440 * 2 ** ((n - 69) / 12);
// "E5/1.5" -> { n: número da nota no piano (null = pausa), d: quantos tempos }
export const lerNotas = (texto) => texto.split(' ').map((x) => { const [nota, d = 1] = x.split('/'), m = nota.match(/^([A-G]#?)(\d)$/); return { n: m ? ORDEM.indexOf(m[1]) + (Number(m[2]) + 1) * 12 : null, d: Number(d) }; });
function caixinha(t, n, vol, dura = 1.5) { const f = freq(n); afina = 1; tom(t, f, dura, { vol, por: trilha, sobe: 0.003 }); tom(t, f * 3.01, dura * 0.32, { vol: vol * 0.22, por: trilha, sobe: 0.002 }); }
// A música inteira vira uma lista de { t, n, vol } em segundos.
export function partitura({ notas, acordes, bpm, compasso, sobe }) {
  const s = 60 / bpm, lista = []; let q = 0;
  for (const { n, d } of lerNotas(notas)) { if (n !== null) lista.push({ t: q * s, n: n + sobe, vol: 0.2 }); q += d; }
  acordes.split(' ').forEach((a, i) => {
    if (a === '-') return; const menor = a.endsWith('m'), base = ORDEM.indexOf(a.replace('m', '')) + 48 + sobe, t = i * compasso;
    lista.push({ t: t * s, n: base < 48 ? base + 12 : base, vol: 0.13 }); for (let k = 1; k < compasso; k++) lista.push({ t: (t + k) * s, n: base + 12 + [7, menor ? 3 : 4, 7][k - 1], vol: 0.055 });
  });
  return { lista: lista.sort((a, b) => a.t - b.t), dura: q * s };
}
let relogio = 0, fila = [], livreEm = 0, faixa = Math.floor(random() * CANTIGAS.length);
function compor() { // de quarto em quarto de segundo, agenda o próximo pedaço
  if (!ligado() || volumes.mudo) return;
  const agora = ctx.currentTime;
  if (!fila.length && agora > livreEm - 0.5) { const c = CANTIGAS[faixa++ % CANTIGAS.length], p = partitura(c), t0 = max(agora + 0.3, livreEm); fila = p.lista.map((x) => ({ ...x, t: x.t + t0 })); livreEm = t0 + p.dura + 7; } // sete segundos só de vento entre uma e outra
  while (fila.length && fila[0].t < agora + 0.7) { const x = fila.shift(); if (x.t > agora - 0.05 && tocandoTrilha) caixinha(x.t, x.n, x.vol); }
}
// O clima do lugar: [volume da música, abafado em quantos Hz, vento]
const CLIMAS = { vila: [1, 6000, 0.1], casa: [0.75, 1500, 0.012], cabana: [0, 700, 0.2], palco: [0, 6000, 0], jogo: [1, 6000, 0], mudo: [0, 6000, 0] };
let clima = 'mudo', aplicado = '', tocandoTrilha = false;
export function mudarClima(novo) {
  clima = novo; if (!ctx || aplicado === novo) return; aplicado = novo;
  const [vol, corte, v] = CLIMAS[novo]; tocandoTrilha = vol > 0;
  suave(climaDaTrilha.gain, vol, 0.9); suave(filtroDaTrilha.frequency, corte, 0.7); suave(vento.gain, v, 1);
  if (!relogio && novo !== 'mudo') relogio = setInterval(compor, 250);
  if (novo === 'mudo') { clearInterval(relogio); relogio = 0; fila = []; livreEm = 0; }
}
