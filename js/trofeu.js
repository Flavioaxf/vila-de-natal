// TROFÉU — o armário de ouro que o Armando ergue no desenho original
// (assets/mario-armario.svg). (0, 0) é o meio da base, e ele cresce para cima.
export function desenharTrofeu(c, x, y, k = 1) {
  const r = (a, b, w, h, raio, cor) => { c.beginPath(); c.roundRect(a, b, w, h, raio); c.fillStyle = cor; c.fill(); };
  c.save(); c.translate(x, y); c.scale(k, k);
  r(-36, -20, 72, 20, 5, '#b8892e'); r(-10, -36, 20, 18, 0, '#c9932a');   // base e haste
  r(-32, -124, 64, 90, 3, '#e8b23a'); r(-40, -136, 80, 16, 3, '#f2cc5c'); // corpo e tampo
  c.strokeStyle = '#c9932a'; c.lineWidth = 3; c.strokeRect(-25, -114, 24, 64); c.strokeRect(3, -114, 24, 64);
  c.fillStyle = '#fff3c4'; for (const px of [-5, 7]) { c.beginPath(); c.arc(px, -82, 3, 0, Math.PI * 2); c.fill(); }
  c.strokeStyle = 'rgba(255,243,196,.8)'; c.lineCap = 'round'; c.beginPath(); c.moveTo(-22, -108); c.lineTo(-22, -84); c.stroke();
  // os dois brilhos em volta
  c.fillStyle = '#f2cc5c';
  for (const [bx, by, b] of [[20, -162, 14], [-58, -127, 11]]) {
    c.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? b * 0.4 : b, a = (i * Math.PI) / 4; c.lineTo(bx + Math.cos(a) * q, by + Math.sin(a) * q); } c.fill();
  }
  c.restore();
}
