// CONTROLES — o joystick e o botão de ação do celular, e as teclas do computador.
//
// Os dois mundos (a vila e os minijogos) leem daqui a mesma coisa:
//   controles.dir       { x, y } para onde a pessoa quer ir; 0, 0 = parada
//   controles.aoApertar chamado no instante em que o botão (ou espaço) desce
//   controles.aoSoltar  chamado quando ele sobe (pulo alto = segurar)
//   controles.aoAgir    chamado no clique completo do botão (ou tecla E)
// O botão de ação só aparece em tela de toque: no computador bastam a tecla E e o mouse.
//
// girado: nos minijogos a tela é sempre deitada. Se o celular estiver em pé (ou
// com a rotação travada), a página se desenha virada 90 graus. O dedo continua
// medindo no aparelho em pé, então a direção precisa ser virada também.

const $ = (id) => document.getElementById(id);
export const noToque = () => matchMedia('(pointer: coarse)').matches;
const FOLGA = 0.22; // o miolo do joystick não anda: evita tremida

export const controles = { dir: { x: 0, y: 0 }, girado: false, teclado: false, aoApertar: null, aoSoltar: null, aoAgir: null, pintar, soltarTudo };

const base = $('joystick'), pino = $('joystick-pino'), botao = $('acao');
let dedo = null, temAcao = false; // qual dedo está no joystick; há algo para fazer aqui perto?
function apontar(ev) {
  const caixa = base.getBoundingClientRect(), raio = caixa.width / 2;
  let x = (ev.clientX - caixa.left - raio) / (raio * 0.72), y = (ev.clientY - caixa.top - caixa.height / 2) / (raio * 0.72);
  if (controles.girado) [x, y] = [y, -x];
  const d = Math.hypot(x, y);
  if (d > 1) { x /= d; y /= d; }
  pino.style.translate = `${x * raio * 0.55}px ${y * raio * 0.55}px`;
  controles.dir = d < FOLGA ? { x: 0, y: 0 } : { x: x / Math.min(1, d), y: y / Math.min(1, d) };
}
function largar() { dedo = null; pino.style.translate = ''; controles.dir = { x: 0, y: 0 }; base.classList.remove('usando'); }
base.addEventListener('pointerdown', (ev) => {
  if (dedo !== null) return;
  ev.preventDefault(); dedo = ev.pointerId; base.setPointerCapture(dedo); base.classList.add('usando'); controles.teclado = false;
  document.activeElement?.blur?.(); apontar(ev);
});
base.addEventListener('pointermove', (ev) => { if (ev.pointerId === dedo) apontar(ev); });
for (const fim of ['pointerup', 'pointercancel', 'lostpointercapture']) base.addEventListener(fim, (ev) => { if (ev.pointerId === dedo) largar(); });
// Segurar o dedo não pode abrir o menu de "copiar" nem dar zoom.
for (const e of [base, botao]) e.addEventListener('contextmenu', (ev) => ev.preventDefault());
for (const e of [base, botao]) e.addEventListener('touchstart', (ev) => { if (controles.aoApertar || e === base) ev.preventDefault(); }, { passive: false });

botao.addEventListener('pointerdown', (ev) => { if (ev.button) return; botao.classList.add('usando'); controles.aoApertar?.(); });
for (const fim of ['pointerup', 'pointercancel', 'pointerleave']) botao.addEventListener(fim, () => { botao.classList.remove('usando'); controles.aoSoltar?.(); });
botao.addEventListener('click', () => controles.aoAgir?.());

// ---------- teclado ----------
const TECLAS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
const apertadas = new Set();
const escrevendo = (ev) => ev.target.closest?.('input, textarea, select, dialog, .menu-painel, #emotes') || document.querySelector('dialog[open]');
function somarTeclas() {
  let x = 0, y = 0;
  for (const k of apertadas) { x += TECLAS[k][0]; y += TECLAS[k][1]; }
  const d = Math.hypot(x, y) || 1;
  if (dedo === null) controles.dir = { x: x / d, y: y / d };
}
addEventListener('keydown', (ev) => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey || escrevendo(ev)) return;
  if (TECLAS[ev.code]) { ev.preventDefault(); controles.teclado = true; apertadas.add(ev.code); somarTeclas(); }
  if (ev.code === 'Space' && controles.aoApertar && !ev.target.closest?.('button')) { ev.preventDefault(); if (!ev.repeat) controles.aoApertar(); }
  if (ev.code === 'KeyE' && !ev.repeat && temAcao) controles.aoAgir?.();
});
addEventListener('keyup', (ev) => {
  if (apertadas.delete(ev.code)) somarTeclas();
  if (ev.code === 'Space') controles.aoSoltar?.();
});
function soltarTudo() { apertadas.clear(); largar(); controles.aoSoltar?.(); }
addEventListener('blur', soltarTudo); // trocou de janela com a tecla apertada
document.addEventListener('visibilitychange', () => { if (document.hidden) soltarTudo(); });

// Jogos e tabuleiro são sempre deitados. Com o aparelho em pé, estas partes da
// página são giradas, e largura e altura trocam de papel. Devolve o tamanho e
// quanto o recorte da câmera come de cada lado (já no sentido girado).
export function deitarTela(...ids) {
  const w = document.documentElement.clientWidth, h = innerHeight, girar = noToque() && h > w, regua = getComputedStyle($('jogo-recorte'));
  for (const id of ids) $(id).classList.toggle('girado', girar);
  const [cima, direita, baixo, esquerda] = ['Top', 'Right', 'Bottom', 'Left'].map((l) => parseFloat(regua[`padding${l}`]) || 0);
  // de lado, a esquerda do jogo é o topo do aparelho
  const t = { girar, L: girar ? h : w, A: girar ? w : h, esq: girar ? cima : esquerda, dir: girar ? baixo : direita, baixo: girar ? esquerda : baixo };
  for (const [nome, v] of [['jogo-l', t.L], ['jogo-a', t.A], ['recorte-e', t.esq], ['recorte-d', t.dir], ['recorte-b', t.baixo]]) document.documentElement.style.setProperty(`--${nome}`, `${v}px`);
  return t;
}

// O que aparece na tela agora. acao: o texto do botão, ou nada para escondê-lo.
function pintar({ joystick = false, acao = '' }) {
  const toque = noToque();
  if (base.hidden === (joystick && toque)) { base.hidden = !(joystick && toque); if (base.hidden && dedo !== null) largar(); }
  temAcao = !!acao; botao.hidden = !acao || !toque;
  if (acao && botao.textContent !== acao) botao.textContent = acao;
}

const marcarToque = () => document.body.classList.toggle('toque', noToque());
matchMedia('(pointer: coarse)').addEventListener('change', marcarToque); marcarToque();
