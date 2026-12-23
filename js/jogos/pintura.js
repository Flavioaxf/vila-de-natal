// QUADRO COLORIDO — cada um pinta o papel por onde passa. Ganha quem tiver mais
// papel da sua cor quando o tempo acabar.
//
// O papel é uma grade de quadradinhos. Cada um guarda DE QUEM é e QUANDO foi
// pintado, e uma pincelada só vale se for mais nova que a que está ali. Por isso
// a ordem em que os recados chegam não importa: o quadro termina igual em todos.
//
// O caminho é anotado 10 vezes por segundo, em passos de 4 pixels, e vira texto:
// 4 letras por ponto (duas para x, duas para y).

import { desenharAvatar } from '../avatar.js';
import { tocar } from '../som.js';

const DURA = 45000, LARG = 960, ALT = 540, CEL = 8, COLS = LARG / CEL, LINS = Math.ceil(ALT / CEL);
const TIQUE = 100, VEL = 235, RAIO = 27, BORDA = 22, TIQUES = DURA / TIQUE;
const hex = (n) => Math.max(0, Math.min(255, Math.round(n / 4))).toString(16).padStart(2, '0');
export const anotar = ({ x, y }) => hex(x) + hex(y);
export function lerCaminho(texto) {
  if (typeof texto !== 'string' || !/^([0-9a-f]{4})*$/.test(texto)) return [];
  return (texto.match(/.{4}/g) ?? []).map((p) => ({ x: parseInt(p.slice(0, 2), 16) * 4, y: parseInt(p.slice(2), 16) * 4 }));
}

export function criarPapel(quantos) {
  const dono = new Int8Array(COLS * LINS).fill(-1), quando = new Int16Array(COLS * LINS).fill(-1), conta = new Array(quantos).fill(0);
  return {
    dono, conta, total: COLS * LINS,
    // Pinta o risco entre dois pontos. aoPintar avisa quais quadradinhos mudaram.
    pintar(quem, a, b, tique, aoPintar) {
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / CEL));
      for (let i = 0; i <= n; i++) {
        const x = a.x + ((b.x - a.x) * i) / n, y = a.y + ((b.y - a.y) * i) / n;
        for (let l = Math.max(0, Math.floor((y - RAIO) / CEL)); l <= Math.min(LINS - 1, Math.floor((y + RAIO) / CEL)); l++) for (let k = Math.max(0, Math.floor((x - RAIO) / CEL)); k <= Math.min(COLS - 1, Math.floor((x + RAIO) / CEL)); k++) {
          if (Math.hypot(k * CEL + CEL / 2 - x, l * CEL + CEL / 2 - y) > RAIO) continue;
          const c = l * COLS + k, outro = dono[c];
          // no mesmo instante, a vez de ganhar roda entre as pessoas
          if (outro === quem || quando[c] > tique || (quando[c] === tique && (outro + tique) % quantos > (quem + tique) % quantos)) { if (outro === quem && quando[c] < tique) quando[c] = tique; continue; }
          if (outro >= 0) conta[outro]--;
          dono[c] = quem; quando[c] = tique; conta[quem]++; aoPintar?.(k, l, quem);
        }
      }
    },
  };
}
const inicio = (i, n) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return { x: Math.round((LARG / 2 + Math.cos(a) * 330) / 4) * 4, y: Math.round((ALT / 2 + Math.sin(a) * 175) / 4) * 4 }; };

export const pintura = {
  id: 'pintura', nome: 'Quadro colorido', dura: DURA, joystick: true, acao: '',
  regras: ['O papel começa em branco e cada pessoa tem uma cor.', 'Por onde você anda, o papel fica da sua cor. Pode pintar por cima dos outros!', 'Quem tiver a maior parte do papel no fim vence.'],
  toque: 'Use o joystick para andar.', teclado: 'Setas ou WASD para andar.',
  formato: (v) => `${(v / 10).toFixed(1).replace('.', ',')}%`,
  // A conta oficial, com os caminhos completos de todos. Resposta: { id: milésimos do papel }
  apurar(lista) {
    const papel = criarPapel(lista.length), caminhos = lista.map((p) => lerCaminho(p.dados));
    for (let k = 1; k < TIQUES + 2; k++) caminhos.forEach((c, i) => { if (c[k]) papel.pintar(i, c[k - 1], c[k], k); });
    return Object.fromEntries(lista.map((p, i) => [p.id, Math.round((papel.conta[i] / papel.total) * 1000)]));
  },
  capa(c, L, A, t) { mesa(c, L, A); const m = moldura(L, A); c.save(); c.translate(m.x, m.y); c.scale(m.z, m.z); folha(c); c.lineCap = 'round'; c.lineWidth = 54; ['#e0394a', '#2f7fd6', '#f2b51d', '#2f9e5b'].forEach((cor, i) => { c.strokeStyle = cor; c.beginPath(); for (let k = 0; k <= 40; k++) c.lineTo(60 + k * 21, 90 + i * 115 + Math.sin(k / 5 + i * 2 + t / 900) * 38); c.stroke(); }); c.restore(); },

  criar(arena) {
    const n = arena.jogadores.length, papel = criarPapel(n);
    const tinta = document.createElement('canvas'); tinta.width = COLS * 4; tinta.height = LINS * 4;
    const k = tinta.getContext('2d');
    const marcar = (x, y, quem) => { k.fillStyle = arena.jogadores[quem].cor; k.beginPath(); k.arc(x * 4 + 2, y * 4 + 2, 3.7, 0, 7); k.fill(); }; // pingos redondos: borda de giz, não de escadinha
    const gente = arena.jogadores.map((_, i) => { const p = inicio(i, n); return { ...p, dir: i % 2 ? -1 : 1, fase: 0, passada: 0, trilha: [p] }; });
    const eu = gente[arena.eu]; let texto = anotar(eu), tique = 0, enviado = 0, respingo = 0;
    gente.forEach((p, i) => papel.pintar(i, p, p, 0, marcar));

    // Completa a anotação até o tique pedido (a aba pode ter ficado parada).
    function anotarAte(alvo) {
      while (tique < alvo) {
        tique++; const p = anotar(eu); texto += p; const [novo] = lerCaminho(p);
        papel.pintar(arena.eu, eu.trilha.at(-1), novo, tique, marcar); eu.trilha.push(novo);
      }
    }
    return {
      passo(t, dt) {
        const d = arena.dir(), anda = !!(d.x || d.y);
        eu.x = Math.max(BORDA, Math.min(LARG - BORDA, eu.x + d.x * VEL * dt)); eu.y = Math.max(BORDA, Math.min(ALT - BORDA, eu.y + d.y * VEL * dt));
        if (Math.abs(d.x) > 0.2) eu.dir = d.x > 0 ? 1 : -1;
        eu.passada += ((anda ? 1 : 0) - eu.passada) * Math.min(1, dt * 14); eu.fase += dt * 13 * eu.passada;
        if (t > 0) anotarAte(Math.min(TIQUES, Math.floor(t / TIQUE)));
        if (anda && t > respingo) { respingo = t + 260; tocar('neve', { vol: 0.35, tom: 0.7 }); }
        const antes = (t - arena.atraso) / TIQUE;
        gente.forEach((p, i) => { // os outros caminham sobre a trilha que já chegou
          if (i === arena.eu) return;
          const onde = Math.max(0, Math.min(p.trilha.length - 1, antes)), a = p.trilha[Math.floor(onde)] ?? p, b = p.trilha[Math.ceil(onde)] ?? a, f = onde % 1;
          const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, mexeu = Math.hypot(b.x - a.x, b.y - a.y) > 1;
          if (Math.abs(b.x - a.x) > 2) p.dir = b.x > a.x ? 1 : -1;
          p.passada += ((mexeu ? 1 : 0) - p.passada) * Math.min(1, dt * 14); p.fase += dt * 13 * p.passada; p.x = x; p.y = y;
        });
      },
      // Vão os pontos novos e um pedaço dos já enviados, para cobrir um recado perdido.
      recado() { const de = Math.max(0, enviado - 12); enviado = tique; return { k: de, h: texto.slice(de * 4) }; },
      receber(i, d) {
        const p = gente[i], de = Number(d.k), novos = lerCaminho(d.h);
        if (!Number.isInteger(de) || de < 0 || de + novos.length > TIQUES + 2) return;
        while (p.trilha.length < de) p.trilha.push(p.trilha.at(-1));
        novos.forEach((q, j) => { const t = de + j; p.trilha[t] = q; if (t) papel.pintar(i, p.trilha[t - 1], q, t, marcar); });
      },
      placar: () => papel.conta.map((v, i) => ({ i, v: Math.round((v / papel.total) * 1000) })).sort((a, b) => b.v - a.v),
      resultado() { anotarAte(TIQUES); return { pontos: Math.round((papel.conta[arena.eu] / papel.total) * 1000), dados: texto }; },
      desenhar(c, L, A, t) {
        mesa(c, L, A); const m = moldura(L, A, arena.espaco());
        c.translate(m.x, m.y); c.scale(m.z, m.z); folha(c);
        c.imageSmoothingEnabled = true; c.drawImage(tinta, 0, 0, LARG, LINS * CEL); linhas(c);
        const grande = Math.max(0.62, 0.42 / m.z);
        for (const p of [...gente].sort((a, b) => a.y - b.y)) {
          const i = gente.indexOf(p), j = arena.jogadores[i];
          c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(p.x, p.y, 24 * grande, 8 * grande, 0, 0, 7); c.fill();
          if (i === arena.eu) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.ellipse(p.x, p.y, 34 * grande, 13 * grande, 0, 0, 7); c.stroke(); }
          c.save(); c.translate(p.x, p.y); c.scale(grande, grande); desenharAvatar(c, j.avatar, 0, 0, { fase: p.fase, passada: p.passada, dir: p.dir, t: arena.calma ? 0 : t, semente: i, escala: grande * m.z * 2 }); c.restore();
          c.font = `700 ${13 / Math.max(0.7, m.z)}px "DM Sans", sans-serif`; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = j.cor; c.strokeText(j.nome, p.x, p.y + 17); c.fillStyle = '#fff'; c.fillText(j.nome, p.x, p.y + 17);
        }
      },
    };
  },
};

// ---------- desenho ----------
function moldura(L, A, espaco) {
  if (espaco?.toque) { // celular: o papel fica entre o joystick e o placar, abaixo do relógio
    const livre = L - espaco.esq - espaco.dir, z = Math.min(livre / LARG, (A - 54) / ALT);
    return { z, x: espaco.esq + (livre - LARG * z) / 2, y: 46 + (A - 54 - ALT * z) / 2 };
  }
  const folga = A > 520 ? 380 : 30; // na tela grande sobra lugar para o placar ao lado do papel
  const z = Math.min((L - folga) / LARG, (A - 26) / ALT); return { z, x: (L - LARG * z) / 2, y: (A - ALT * z) / 2 + 4 };
}
function mesa(c, L, A) {
  c.fillStyle = '#a9713f'; c.fillRect(0, 0, L, A); c.fillStyle = '#9c6536'; for (let y = 0; y < A; y += 62) c.fillRect(0, y, L, 3);
  const giz = (x, y, a, cor) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = cor; c.beginPath(); c.roundRect(-46, -9, 78, 18, 4); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-30, -9, 5, 18); c.fillRect(12, -9, 5, 18); c.fillStyle = cor; c.beginPath(); c.moveTo(32, -8); c.lineTo(50, 0); c.lineTo(32, 8); c.fill(); c.restore(); };
  giz(34, A * 0.3, 1.3, '#c8323a'); giz(30, A * 0.62, 1.8, '#2f7a4b'); giz(L - 36, A * 0.72, 1.45, '#3a6fb0'); giz(L - 30, A * 0.42, 1.9, '#e8b23a');
}
function folha(c) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(6, 9, LARG, ALT); c.fillStyle = '#fdfbf4'; c.fillRect(0, 0, LARG, ALT); }
function linhas(c) { c.fillStyle = 'rgba(60,90,120,.07)'; for (let y = 36; y < ALT; y += 36) c.fillRect(0, y, LARG, 2); c.fillStyle = '#7c8a92'; for (let x = 24; x < LARG; x += 32) { c.beginPath(); c.arc(x, 0, 6, 0, 7); c.fill(); } }
