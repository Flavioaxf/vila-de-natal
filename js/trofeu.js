// TROFÉU — o armário de ouro que o Armando ergue no desenho original
// (assets/mario-armario.svg). (0, 0) é o meio da base, e ele cresce para cima.
// tipo 'protecao': o troféu especial de uma categoria, uma camisinha dourada.
export function desenharTrofeu(c, x, y, k = 1, tipo = '') {
  const r = (a, b, w, h, raio, cor) => { c.beginPath(); c.roundRect(a, b, w, h, raio); c.fillStyle = cor; c.fill(); };
  c.save(); c.translate(x, y); c.scale(k, k);
  r(-36, -20, 72, 20, 5, '#b8892e'); r(-10, -36, 20, 18, 0, '#c9932a');   // base e haste
  if (tipo === 'protecao') camisinha(c); else {
  r(-32, -124, 64, 90, 3, '#e8b23a'); r(-40, -136, 80, 16, 3, '#f2cc5c'); // corpo e tampo
  c.strokeStyle = '#c9932a'; c.lineWidth = 3; c.strokeRect(-25, -114, 24, 64); c.strokeRect(3, -114, 24, 64);
  c.fillStyle = '#fff3c4'; for (const px of [-5, 7]) { c.beginPath(); c.arc(px, -82, 3, 0, Math.PI * 2); c.fill(); }
  c.strokeStyle = 'rgba(255,243,196,.8)'; c.lineCap = 'round'; c.beginPath(); c.moveTo(-22, -108); c.lineTo(-22, -84); c.stroke();
  }
  // os dois brilhos em volta
  c.fillStyle = '#f2cc5c';
  for (const [bx, by, b] of [[20, -162, 14], [-58, -127, 11]]) {
    c.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? b * 0.4 : b, a = (i * Math.PI) / 4; c.lineTo(bx + Math.cos(a) * q, by + Math.sin(a) * q); } c.fill();
  }
  c.restore();
}

// A camisinha desenrolada: o látex claro e meio transparente, com a pontinha em cima
// e o anel enrolado embaixo, apoiado na haste.
function camisinha(c) {
  c.lineJoin = c.lineCap = 'round';
  c.beginPath(); c.moveTo(-20, -42); c.lineTo(-20, -112); c.bezierCurveTo(-20, -126, -12, -132, -6, -134);
  c.bezierCurveTo(-9, -150, 9, -150, 6, -134); c.bezierCurveTo(12, -132, 20, -126, 20, -112); c.lineTo(20, -42); c.closePath();
  c.fillStyle = 'rgba(255,246,222,.62)'; c.fill(); c.strokeStyle = '#e8b23a'; c.lineWidth = 3; c.stroke();
  c.fillStyle = 'rgba(232,178,58,.35)'; c.fillRect(9, -114, 9, 70); // o lado da sombra
  c.strokeStyle = 'rgba(201,147,42,.8)'; c.lineWidth = 1.8;
  c.beginPath(); c.moveTo(-6, -133); c.quadraticCurveTo(0, -129, 6, -133); // onde começa a pontinha
  for (const y of [-60, -54]) { c.moveTo(-18, y); c.quadraticCurveTo(0, y + 6, 18, y); } c.stroke(); // o látex franzido perto do anel
  c.strokeStyle = '#ffffff'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(-12, -112); c.lineTo(-12, -76); c.moveTo(-12, -67); c.lineTo(-12, -66); c.stroke(); // brilho
  // o anel: um rolinho grosso, com as voltas marcadas
  c.fillStyle = '#f2cc5c'; c.strokeStyle = '#b8892e'; c.lineWidth = 2; c.beginPath(); c.roundRect(-26, -48, 52, 14, 7); c.fill(); c.stroke();
  c.lineWidth = 1.5; c.beginPath(); c.moveTo(-22, -43.5); c.lineTo(22, -43.5); c.moveTo(-22, -39); c.lineTo(22, -39); c.stroke();
}
