// EMOTES — gestos que o boneco faz para os outros verem.
// Um emote é uma função do tempo: recebe há quantos ms começou e devolve a pose
// (onde estão as mãos, quanto pula, que cara faz). Pela rede passa só o nome.
//
// Para criar outro: acrescente aqui. O menu e a rede já o reconhecem.
//   dura   quanto tempo leva (ms)
//   pose   { maos: [esquerda, direita], pulo, inclina, fase, passada, cara }
//          mão = [x, y] a partir do chão, ou null para deixar solta
//   loja   true = precisa comprar na loja (o preço está no banco)
//   solta  desenha o que sai do boneco (confete, notas...)
// As poses de corpo inteiro ficam em poses.js; os gestos mais novos, em gestos.js; os de
// dupla e trio, em juntos.js. Todos entram na mesma lista.

import { UTENSILIOS, ehUtensilio, desenharConfete } from './utensilios.js';
import { POSES } from './poses.js';
import { GESTOS } from './gestos.js';
import { JUNTOS, PAPEIS, esperaDe, desenharTurma } from './juntos.js';

const { sin, cos, abs, min, max, PI } = Math;
const CORES = ['#ff5a5a', '#ffd24a', '#5ad0ff', '#7dff8a', '#ff9ad5'];

function bola(c, x, y, r, cor) { c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fillStyle = cor; c.fill(); }
function nota(c, x, y, cor) {
  c.fillStyle = c.strokeStyle = cor; c.lineWidth = 2.6; c.lineCap = 'round';
  c.beginPath(); c.ellipse(x, y, 5, 3.8, -0.4, 0, PI * 2); c.fill();
  c.beginPath(); c.moveTo(x + 4.4, y - 1); c.lineTo(x + 4.4, y - 18); c.quadraticCurveTo(x + 12, y - 15, x + 10, y - 8); c.stroke();
}
// Repete partículas em fila: chama f(i, k) com k de 0 (nasceu) a 1 (sumiu).
function fila(ms, quantas, intervalo, vida, f) {
  for (let i = 0; i < quantas; i++) { const k = (ms - i * intervalo) / vida; if (k > 0 && k < 1) f(i, k); }
}

export const EMOTES = {
  acenar: {
    nome: 'Acenar', dura: 2400,
    pose: (ms) => ({ maos: [null, [42 + sin(ms / 95) * 9, -78 + abs(sin(ms / 95)) * 3]], inclina: -0.05, cara: 'feliz' }),
  },
  aplaudir: {
    nome: 'Aplaudir', dura: 3200,
    pose(ms) { const abre = abs(sin(ms / 85)) * 13; return { maos: [[-5 - abre, -38], [5 + abre, -38]], pulo: abs(sin(ms / 170)) * 2.5, cara: 'feliz' }; },
    solta(c, ms) {
      if (abs(sin(ms / 85)) < 0.4) { c.strokeStyle = '#e8b23a'; c.lineWidth = 2.6; c.lineCap = 'round'; for (const a of [-2.6, -1.95, -1.2, -0.55]) { c.beginPath(); c.moveTo(cos(a) * 15, -38 + sin(a) * 15); c.lineTo(cos(a) * 24, -38 + sin(a) * 24); c.stroke(); } }
    },
  },
  rir: {
    nome: 'Rir', dura: 3000,
    pose: (ms) => ({ maos: [[-13, -31 + sin(ms / 45) * 2], [13, -31 - sin(ms / 45) * 2]], pulo: abs(sin(ms / 75)) * 3.5, inclina: -0.09 + sin(ms / 75) * 0.045, cara: 'rindo' }),
    solta(c, ms) {
      fila(ms, 5, 480, 1100, (i, k) => {
        c.globalAlpha = 1 - k * k; c.font = `800 ${13 + (i % 3) * 3}px "DM Sans", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        const x = (i % 2 ? 1 : -1) * (40 + k * 16), y = -78 - k * 42; c.strokeStyle = '#f6ecd8'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeText('HA', x, y); c.fillStyle = '#c8323a'; c.fillText('HA', x, y);
      });
      fila(ms, 12, 230, 520, (i, k) => { const s = i % 2 ? 1 : -1; c.globalAlpha = 1 - k; bola(c, s * (15 + k * 24), -62 - sin(k * PI) * 13 + k * 22, 2.8, '#5ab4dc'); });
    },
  },
  comemorar: {
    nome: 'Comemorar', dura: 3000,
    pose: (ms) => ({ maos: [[-37 + sin(ms / 60) * 3, -82], [37 - sin(ms / 60) * 3, -82]], pulo: abs(sin(ms / 160)) * 21, cara: 'rindo' }),
    solta(c, ms) {
      for (let i = 0; i < 34; i++) {
        const k = (ms - (i % 3) * 700) / 1500; if (k <= 0 || k >= 1) continue;
        const a = -PI / 2 + sin(i * 12.9) * 1.1, d = (70 + (i % 5) * 16) * (1 - (1 - k) ** 2);
        c.save(); c.globalAlpha = 1 - k ** 3; c.translate(cos(a) * d, -92 + sin(a) * d + k * k * 95); c.rotate(k * 9 + i); c.fillStyle = CORES[i % 5]; c.fillRect(-3.5, -2, 7, 4); c.restore();
      }
    },
  },
  dancar: {
    nome: 'Dançar', dura: 9000,
    pose(ms) { // quatro passos que se repetem, no compasso de 120 batidas por minuto
      const b = ms / 500 * PI, passo = Math.floor(ms / 2000) % 2;
      return passo
        ? { maos: [[-36, -56 + sin(b * 2) * 20], [36, -56 - sin(b * 2) * 20]], pulo: abs(sin(b)) * 6, inclina: sin(b) * 0.13, lado: sin(b) * 9, fase: b, passada: 0.55, cara: 'feliz' }
        : { maos: [[-30 - sin(b) * 9, -40 - abs(sin(b)) * 8], [30 - sin(b) * 9, -40 - abs(sin(b)) * 8]], pulo: abs(sin(b)) * 5, inclina: sin(b) * 0.09, lado: sin(b) * 14, vira: sin(b / 2), fase: b, passada: 0.7, cara: 'feliz' };
    },
    solta(c, ms) { fila(ms, 12, 700, 1500, (i, k) => { c.globalAlpha = 1 - k * k; nota(c, (i % 2 ? 1 : -1) * (38 + k * 12) + sin(k * 7) * 6, -72 - k * 46, CORES[[0, 2, 4][i % 3]]); }); },
  },
  amor: {
    nome: 'Mandar amor', dura: 3000, loja: true,
    pose(ms) { const k = min(1, max(0, (ms - 700) / 350)); return { maos: [[-7, -40], [7 + k * 34, -44 - k * 14]], inclina: k * 0.06, pulo: k ? abs(sin(ms / 240)) * 3 : 0, cara: 'feliz' }; },
    solta(c, ms) {
      fila(ms - 650, 11, 170, 1500, (i, k) => {
        c.globalAlpha = 1 - k ** 3; const r = 5 + (i % 3) * 2.2, x = sin(i * 2.3 + k * 4) * (16 + k * 26), y = -72 - k * 78;
        c.save(); c.translate(x, y); c.rotate(sin(k * 6 + i) * 0.25); c.scale(min(1, k * 7), min(1, k * 7)); c.beginPath(); c.moveTo(0, r); c.bezierCurveTo(-r * 1.7, -r * 0.3, -r * 0.7, -r * 1.4, 0, -r * 0.4); c.bezierCurveTo(r * 0.7, -r * 1.4, r * 1.7, -r * 0.3, 0, r); c.fillStyle = ['#e0313b', '#f08ab0', '#ff6b7d'][i % 3]; c.fill(); c.restore();
      });
    },
  },
  chorar: {
    nome: 'Chorar', dura: 3600, loja: true,
    pose: (ms) => ({ maos: [[-17, -53 + sin(ms / 70) * 1.6], [18, -53 - sin(ms / 70) * 1.6]], inclina: sin(ms / 420) * 0.05, pulo: abs(sin(ms / 110)) * 1.6, cara: 'triste' }),
    solta(c, ms) { // dois chafarizes e a poça que cresce
      c.fillStyle = 'rgba(90,180,220,.5)'; const p = min(1, ms / 2200) * min(1, (3600 - ms) / 500); c.beginPath(); c.ellipse(0, 3, 42 * p, 9 * p, 0, 0, PI * 2); c.fill();
      fila(ms, 40, 82, 640, (i, k) => { const s = i % 2 ? 1 : -1; c.globalAlpha = 1 - k * 0.4; bola(c, s * (13 + k * 34), -64 - sin(k * PI * 0.8) * 26 + k * k * 58, 3.6 - k, '#5ab4dc'); });
    },
  },
  cambalhota: {
    nome: 'Cambalhota', dura: 1900, loja: true,
    pose(ms) { // agacha, gira no ar e cai de braços abertos
      const k = min(1, max(0, (ms - 260) / 760)), caiu = ms > 1020;
      return { maos: caiu ? [[-40, -66], [40, -66]] : [[-15, -38], [15, -38]], pulo: sin(k * PI) * 58, roda: k * k * (3 - 2 * k) * PI * 2 * (k < 1 ? 1 : 0), cara: 'feliz' };
    },
    solta(c, ms) { // poeira de neve na queda e a comemoração
      const k = (ms - 1000) / 520; if (k > 0 && k < 1) { c.globalAlpha = 1 - k; for (const s of [-1, 1]) for (const i of [1, 2, 3]) bola(c, s * (16 + k * 15 * i), -2 - sin(k * PI) * 5 * i, 6 - i, '#fff'); }
      fila(ms - 1020, 5, 60, 720, (i, q) => { c.globalAlpha = 1 - q; const a = -PI / 2 + (i - 2) * 0.55, d = 62 + q * 34; c.save(); c.translate(cos(a) * d, -48 + sin(a) * d); c.rotate(q * 3); c.fillStyle = CORES[i]; for (const g of [0, 1]) { c.rotate(g * PI / 2); c.fillRect(-7, -1.6, 14, 3.2); } c.restore(); });
    },
  },
  cochilar: {
    nome: 'Cochilar', dura: 7000, loja: true,
    pose: (ms) => ({ maos: [null, null], inclina: 0.1 + sin(ms / 620) * 0.05, cara: 'dorme' }),
    solta(c, ms) {
      fila(ms, 9, 760, 1900, (i, k) => { c.globalAlpha = sin(k * PI); c.font = `800 ${12 + k * 13}px "DM Sans", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = '#f6ecd8'; const x = 30 + k * 24 + sin(k * 6) * 5, y = -84 - k * 44; c.strokeText('z', x, y); c.fillStyle = '#2c5a7c'; c.fillText('z', x, y); });
    },
  },
  ...POSES,
  ...GESTOS,
  ...PAPEIS,
};
// Pela rede aceitamos qualquer emote, menos entrar sozinho num papel de dupla ou de trio.
export function ehEmote(nome) {
  const espera = esperaDe(nome);
  return Object.hasOwn(EMOTES, nome) && (espera ? espera.faltam === JUNTOS[espera.id].pessoas - 1 : !nome.includes('/'));
}

// O emote que a pessoa está fazendo agora: { nome, ms, dado } ou null.
export function emoteDe(p, agora) {
  if (p.acao?.tipo !== 'emote') return null;
  const ms = agora - p.acao.t0;
  return ms < EMOTES[p.acao.nome].dura ? { nome: p.acao.nome, ms, dado: p.acao.dado } : null;
}

// As partículas ficam fora do espelhamento do boneco: "HA" não sai ao contrário.
// quando: 'fundo' = o que vai atrás do boneco; 'solta' = o que vai na frente.
export function soltarEmote(c, emote, dir = 1, quando = 'solta') {
  const desenhar = EMOTES[emote.nome][quando];
  if (!desenhar) return;
  c.save(); desenhar(c, emote.ms, dir < 0 ? -1 : 1, emote.dado); c.restore();
}

// ---------- plateia ----------
// Com o palco aberto a vila fica escondida, então quem reage sobe pelas laterais
// da tela, na frente das cortinas.
export function criarPlateia(canvas, desenharAvatar) {
  const VIDA = 3400; let reacoes = [], vez = 0;
  return {
    // nome: um emote ou um utensílio
    reagir(p, nome) {
      reacoes = reacoes.filter((r) => r.p !== p); // cada um aparece uma vez só
      reacoes.push({ p, nome, t0: performance.now(), vaga: vez++ });
      if (reacoes.length > 14) reacoes.shift();
    },
    limpar() { reacoes = []; },
    desenhar(agora) {
      if (!reacoes.length && !canvas.dataset.suja) return;
      const l = canvas.clientWidth, a = canvas.clientHeight, d = Math.min(2, devicePixelRatio || 1), W = Math.round(l * d), H = Math.round(a * d);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      const c = canvas.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, l, a);
      reacoes = reacoes.filter((r) => agora - r.t0 < VIDA);
      canvas.dataset.suja = reacoes.length ? '1' : '';
      const k = l < 700 ? 0.55 : 0.85, margem = 52 * k + 6, colunas = l < 700 ? 1 : 2;
      for (const r of reacoes) {
        const q = (agora - r.t0) / VIDA, lado = r.vaga % 2, coluna = (r.vaga >> 1) % colunas, dentro = margem + coluna * 96 * k;
        c.save(); c.globalAlpha = Math.min(1, q * 12, (1 - q) * 5);
        c.translate(lado ? l - dentro : dentro, a * 0.84 - (1 - (1 - q) ** 2) * a * 0.34 - ((r.vaga >> 2) % 3) * 46 * k); c.scale(k, k);
        const ms = agora - r.t0, dir = lado ? -1 : 1, usando = ehUtensilio(r.nome);
        desenharAvatar(c, r.p.avatar, 0, 0, { escala: k * d, t: agora, dir, ...(usando ? { item: r.nome, uso: ms < UTENSILIOS[r.nome].dura ? ms : -1 } : { item: r.p.item, emote: { nome: r.nome, ms: ms % EMOTES[r.nome].dura } }) });
        if (r.nome === 'confete') { const a0 = c.globalAlpha; for (const chao of [true, false]) desenharConfete(c, dir, ms - 260, chao); c.globalAlpha = a0; }
        c.font = '700 15px "DM Sans", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        const w = Math.min(120, c.measureText(r.p.nome).width + 14); c.fillStyle = 'rgba(18,56,41,.9)'; c.beginPath(); c.roundRect(-w / 2, 8, w, 22, 8); c.fill(); c.fillStyle = '#f6ecd8'; c.fillText(r.p.nome, 0, 19.5, 108);
        c.restore();
      }
    },
  };
}

// ---------- menu ----------
// Emotes, poses e utensílios. Cada botão mostra o SEU boneco fazendo
// aquilo. A animação só roda com o menu aberto.
// chamar(id): convida para um emote de dupla ou trio; parceiros: quem aparece no desenho deles
// preco(id): quanto custa, ou null se a pessoa já pode usar
export function criarMenu({ avatar, item, preco, trancado, escolher, chamar, parceiros, pegar, ficarAberto, desenharAvatar, preparar }) {
  const botao = document.getElementById('abrir-emotes'), menu = document.getElementById('emotes');
  const TECLAS = [...Object.keys(EMOTES).filter((id) => !EMOTES[id].loja && !(id in GESTOS) && !(id in PAPEIS)), ...Object.keys(UTENSILIOS)]; // 1 a 5 e 6 a 9
  const criar = (lista, clicar, posePara) => Object.entries(lista).map(([id, e]) => {
    const b = document.createElement('button'), cv = document.createElement('canvas'), nome = document.createElement('span');
    const tecla = TECLAS.indexOf(id) + 1;
    b.type = 'button'; nome.textContent = e.nome; b.title = tecla ? `${e.nome} (tecla ${tecla})` : e.nome; b.append(cv, nome);
    b.onclick = () => { if (preco(id)) { trancado(id); abrir(false); } else clicar(id); };
    return { id, b, cv, nome, e, posePara };
  });
  const gestos = criar(Object.fromEntries(Object.entries(EMOTES).filter(([id]) => !(id in PAPEIS))), (id) => { escolher(id); if (!ficarAberto()) abrir(false); }, (id, ms) => ({ emote: { nome: id, ms: ms % EMOTES[id].dura } }));
  const objetos = criar(UTENSILIOS, (id) => { pegar(item() === id ? null : id); abrir(false); }, (id, ms) => { const k = ms % (UTENSILIOS[id].dura + 900); return { item: id, uso: k < UTENSILIOS[id].dura ? k : -1 }; });
  const juntos = criar(JUNTOS, (id) => { abrir(false); chamar(id); });
  const telas = [...gestos, ...juntos, ...objetos];
  const fileira = (titulo, lista) => { const h = document.createElement('h3'), div = document.createElement('div'); h.textContent = titulo; div.append(...lista.map((t) => t.b)); return [h, div]; };
  const ehPose = (t) => t.id in POSES;
  menu.replaceChildren(...fileira('Emotes', gestos.filter((t) => !ehPose(t))), ...fileira('Em dupla', juntos.filter((t) => t.e.pessoas === 2)), ...fileira('Em trio', juntos.filter((t) => t.e.pessoas === 3)), ...fileira('Para segurar', objetos), ...fileira('Poses', gestos.filter(ehPose)));

  function abrir(sim) {
    menu.hidden = !sim; botao.setAttribute('aria-expanded', sim);
    if (!sim) return;
    for (const t of objetos) { const meu = item() === t.id; t.b.setAttribute('aria-pressed', meu); t.nome.textContent = meu ? 'Guardar' : t.e.nome; }
    for (const t of telas) { const p = preco(t.id); t.b.classList.toggle('trancado', !!p); if (p) { const n = document.createElement('b'); n.className = 'preco'; n.textContent = p; t.nome.replaceChildren(n); } else if (!objetos.includes(t)) t.nome.textContent = t.e.nome; }
    const inicio = performance.now(), prontas = telas.map((t) => ({ ...t, c: preparar(t.cv, 64, 72) }));
    const lugares = prontas.map(({ b }) => [b.offsetTop, b.offsetTop + b.offsetHeight]);
    let vez = 0;
    const quadro = (agora) => {
      if (menu.hidden) return;
      vez++;
      const topo = menu.scrollTop - 20, fim = menu.scrollTop + menu.clientHeight + 20;
      for (const [i, { id, c, e, posePara }] of prontas.entries()) {
        if (lugares[i][1] < topo || lugares[i][0] > fim || (vez > 1 && (i + vez) % 2)) continue; // só o que está à vista, e metade por quadro: leve em celular
        c.clearRect(0, 0, 64, 72); c.save(); c.translate(32, 66);
        if (e.pessoas) { desenharTurma(desenharAvatar, c, id, [avatar(), ...parceiros], Math.max(0, agora - inicio) % e.dura, agora); c.restore(); continue; }
        const z = 0.46 * (e.previa ?? 1); c.scale(z, z);
        desenharAvatar(c, avatar(), 0, 0, { escala: 1, t: agora, ...posePara(id, Math.max(0, agora - inicio)) }); c.restore();
      }
      requestAnimationFrame(quadro);
    };
    requestAnimationFrame(quadro);
  }
  botao.onclick = () => abrir(menu.hidden);
  addEventListener('pointerdown', (ev) => { if (!menu.hidden && !menu.contains(ev.target) && !botao.contains(ev.target)) abrir(false); });
  addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { abrir(false); return; }
    // teclas 1, 2, 3...: só quando não se está escrevendo nem com janela aberta
    if (ev.repeat || ev.ctrlKey || ev.altKey || ev.metaKey || ev.target.closest?.('input, textarea, select, dialog') || document.querySelector('dialog[open]')) return;
    const id = /^[1-9]$/.test(ev.key) && TECLAS[ev.key - 1], t = id && telas.find((x) => x.id === id);
    if (!t) return;
    if (preco(id)) trancado(id); else if (gestos.includes(t)) escolher(id); else t.b.click();
  });
  return { fechar: () => abrir(false) };
}
