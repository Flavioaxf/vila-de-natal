// GAVETINHA — o ajudante da bancada: uma cômoda pequena de gorro verde e braços
// de elástico, que alcançam qualquer canto da mesa.

function caixa(c, x, y, w, h, r, cor) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = cor; c.fill(); }
function bola(c, x, y, r, cor) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = cor; c.fill(); }

// (x, y) é o chão. olhar: ponto para onde os olhos se viram, ou null.
export function desenharGavetinha(c, x, y, { escala = 1, t = 0, olhar = null } = {}) {
  c.save(); c.translate(x, y); c.scale(escala, escala);
  const respira = Math.sin(t / 420) * 0.8;
  c.fillStyle = 'rgba(18,56,41,.22)'; c.beginPath(); c.ellipse(0, 0, 27, 6, 0, 0, Math.PI * 2); c.fill();
  for (const s of [-1, 1]) { caixa(c, s * 12 - 4, -9, 8, 9, 3, '#5a3820'); }
  c.translate(0, respira);
  caixa(c, -23, -52, 46, 45, 5, '#cfa468'); caixa(c, -26, -56, 52, 7, 2, '#9c7540');
  caixa(c, -18, -47, 36, 21, 4, '#e3bd84');
  for (const gy of [-23, -15]) { caixa(c, -18, gy, 36, 6.5, 2, '#e3bd84'); caixa(c, -4, gy + 2, 8, 2, 1, '#c8323a'); }

  // olhos que seguem o trabalho e piscam de vez em quando
  const pisca = t % 3700 < 130, ang = olhar ? Math.atan2(olhar.y - (y - 38 * escala), olhar.x - x) : 0.4;
  for (const ox of [-8, 8]) {
    if (pisca) { caixa(c, ox - 5, -39, 10, 2, 1, '#4a2c18'); continue; }
    bola(c, ox, -38, 5.4, '#fff'); bola(c, ox + Math.cos(ang) * 2.3, -38 + Math.sin(ang) * 2.3, 2.7, '#2a1d14');
  }
  c.strokeStyle = '#5a1e1e'; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.arc(0, -32, 3.6, 0.25, Math.PI - 0.25); c.stroke();
  c.globalAlpha = 0.55; bola(c, -14, -31.5, 2.6, '#ec8f7a'); bola(c, 14, -31.5, 2.6, '#ec8f7a'); c.globalAlpha = 1;

  // gorro pontudo
  c.beginPath(); c.moveTo(-20, -57); c.quadraticCurveTo(-8, -80, 14, -88 + respira); c.quadraticCurveTo(12, -72, 20, -57); c.closePath(); c.fillStyle = '#2f7a4b'; c.fill();
  caixa(c, -23, -61, 46, 7, 3.5, '#c8323a'); bola(c, 15, -88 + respira, 4, '#e8b23a');
  c.restore();
}

// Um braço do ombro até a mão. Recebe pontos da cena, não do boneco.
export function desenharBraco(c, ombro, mao, escala = 1) {
  c.strokeStyle = '#9c7540'; c.lineWidth = 5.5 * escala; c.lineCap = 'round';
  c.beginPath(); c.moveTo(ombro.x, ombro.y);
  c.quadraticCurveTo((ombro.x + mao.x) / 2, Math.max(ombro.y, mao.y) + 16 * escala, mao.x, mao.y); c.stroke();
  bola(c, mao.x, mao.y, 6.5 * escala, '#c8323a'); bola(c, mao.x - 2 * escala, mao.y - 2 * escala, 1.8 * escala, 'rgba(255,255,255,.5)');
}
