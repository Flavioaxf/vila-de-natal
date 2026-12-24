// PÓDIO — a cena dos três primeiros, usada no fim de cada minijogo e do tabuleiro.
// Aqui também moram as pecinhas que os dois usam: o retrato das listas e o texto
// com contorno, que se lê em cima de qualquer desenho.

import { desenharAvatar, normalizarAvatar } from './avatar.js';
import { prepararCanvas } from './opcoes.js';

// Cria um elemento da página: el('p', { textContent: 'oi' }, ...filhos).
export const el = (tag, props = {}, ...filhos) => { const x = Object.assign(document.createElement(tag), props); x.append(...filhos); return x; };
// O retratinho que aparece nas listas.
export function rosto(av, px = 44) {
  const k = el('canvas', { className: 'rosto' }), d = prepararCanvas(k, px, px * 1.15), z = px / 104;
  k.style.width = `${px}px`; d.scale(z, z); desenharAvatar(d, normalizarAvatar(av), 52, 116, { escala: z * 2 }); return k;
}

// Uma cor por pessoa, fáceis de distinguir entre si.
export const CORES = ['#e0394a', '#2f7fd6', '#f2b51d', '#2f9e5b', '#8d55c7', '#f0782c', '#20b5b0', '#ec6fae', '#7a5230', '#8fc93a', '#26406e', '#9aa5ad', '#c9a227', '#b01e6d', '#5b8c85', '#3d3d3d'];
export const FONTE = '"DM Sans", system-ui, sans-serif', TITULO = '"Crimson Text", Georgia, serif';

export function escrever(c, t, x, y, px, cor, { borda = 'rgba(11,36,25,.85)', alinhar = 'center', fonte = FONTE, peso = 700 } = {}) {
  c.font = `${peso} ${px}px ${fonte}`; c.textAlign = alinhar; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (borda) { c.strokeStyle = borda; c.lineWidth = Math.max(3, px * 0.16); c.strokeText(t, x, y); }
  c.fillStyle = cor; c.fillText(t, x, y);
}

const papel = Array.from({ length: 70 }, (_, i) => ({ x: (i * 0.618) % 1, v: 40 + ((i * 37) % 50), f: i * 1.7, cor: CORES[i % 9] }));
export function confete(c, L, A, agora) {
  for (const q of papel) { const y = ((agora / 1000) * q.v + q.f * 90) % (A + 40) - 20; c.save(); c.translate(q.x * L + Math.sin(agora / 600 + q.f) * 14, y); c.rotate(agora / 400 + q.f); c.fillStyle = q.cor; c.fillRect(-4, -2.5, 8, 5); c.restore(); }
}

// podio: [{ nome, avatar, lugar }] do melhor para o pior. t: ms desde que a cena abriu.
export function desenharPodio(c, L, A, podio, t, agora, calma) {
  const ceu = c.createLinearGradient(0, 0, 0, A); ceu.addColorStop(0, '#0b2a3f'); ceu.addColorStop(1, '#1d5a48'); c.fillStyle = ceu; c.fillRect(0, 0, L, A);
  const meio = L * 0.27, chao = A * 0.94, z = Math.min(1.15, A / 420);
  c.fillStyle = '#e8f1f2'; c.beginPath(); c.ellipse(meio, chao + 30, L * 0.42, 60, 0, 0, 7); c.fill();
  if (podio) [[1, 0, 96], [0, -1, 132], [2, 1, 68]].sort((a, b) => b[0] - a[0]).forEach(([lugar, lado, alt]) => {
    const p = podio[lugar]; if (!p) return;
    const sobe = calma ? 1 : Math.min(1, Math.max(0, (t - (2 - lugar) * 550) / 420)), h = alt * z * (1 - (1 - sobe) ** 3), x = meio + lado * 98 * z, w = 92 * z;
    c.fillStyle = ['#e8b23a', '#b9c4ca', '#c07f4a'][lugar]; c.beginPath(); c.roundRect(x - w / 2, chao - h, w, h + 14, 6); c.fill(); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x - w / 2, chao - h, w, 7 * z);
    if (h > 30) escrever(c, `${p.lugar}º`, x, chao - h / 2, 26 * z, '#fff', { fonte: TITULO, peso: 600 });
    if (sobe > 0) { const festa = sobe === 1 && t > 1500; c.save(); c.translate(x, chao - h); c.scale(z, z); desenharAvatar(c, p.avatar, 0, 0, { t: calma ? 0 : agora, semente: lugar, escala: z * 2, emote: festa && !calma ? { nome: lugar ? 'aplaudir' : 'comemorar', ms: (t - 1500) % 3000 } : null, trofeu: false }); c.restore(); escrever(c, p.nome.slice(0, 14), x, chao - h - 122 * z, 14, '#fff'); }
  });
  if (!calma) confete(c, L, A, agora);
}
