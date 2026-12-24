// COMUM — o que mais de um minijogo usa para montar a cena.

export const emPontos = (v) => `${v} ${v === 1 ? 'pt' : 'pts'}`;
// Encaixa um mundo de LARG x ALT na tela, sem cortar nada. No celular ele fica
// entre o joystick e o placar. Devolve { z, x, y }: a escala e onde começa.
export function encaixar(L, A, LARG, ALT, { esq = 0, dir = 0 } = {}, topo = 0) {
  const livre = L - esq - dir, z = Math.min(livre / LARG, (A - topo) / ALT);
  return { z, x: esq + (livre - LARG * z) / 2, y: topo + (A - topo - ALT * z) / 2 };
}
// Segurar o dedo (ou o mouse) em qualquer lugar da tela vale como segurar o botão.
export function segurarTela(jogo, t) {
  const solta = () => { removeEventListener('pointerup', solta); removeEventListener('pointercancel', solta); jogo.soltar(); };
  addEventListener('pointerup', solta); addEventListener('pointercancel', solta); jogo.apertar(t);
}
export function pinheiro(c, x, y, k, a, b) { for (let i = 0; i < 3; i++) { const l = (30 - i * 7) * k, base = y - i * 20 * k; c.fillStyle = i % 2 ? b : a; c.beginPath(); c.moveTo(x - l, base); c.lineTo(x, base - 38 * k); c.lineTo(x + l, base); c.fill(); } }
export function estrela(c, x, y, r, cor, gira = 0) { c.fillStyle = cor; c.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.46 : r, a = gira - Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
export function coracao(c, x, y, cor) { c.save(); c.translate(x, y); c.beginPath(); c.moveTo(0, 9); c.bezierCurveTo(-15, -2, -9, -13, 0, -5); c.bezierCurveTo(9, -13, 15, -2, 0, 9); c.fillStyle = cor; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.stroke(); c.restore(); }
