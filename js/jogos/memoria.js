// SHOW DAS BOLAS — jogo da memória no palco.
//
// Os próprios convidados sobem em bolas de Natal, cada uma com um desenho. As
// bolas viram, e vem a pergunta. As rodadas são montadas todas de uma vez, na
// largada, com a semente: por isso ninguém precisa combinar nada pela rede. O
// único recado é a lista do que já respondi, mostrada só depois que o tempo fecha.

import { desenharAvatar, normalizarAvatar } from '../avatar.js';
import { tocar } from '../som.js';

const RODADAS = 5, VER = [6000, 6000, 6500, 7000, 7500], VIRAR = 1100, PENSAR = 7000, RESPOSTA = 2700;
const COMECOS = VER.map((_, i) => VER.slice(0, i).reduce((s, v) => s + v + VIRAR + PENSAR + RESPOSTA, 0));
const DURA = COMECOS.at(-1) + VER.at(-1) + VIRAR + PENSAR + RESPOSTA;
export const CONVIDADOS = [['Toco', { madeira: 'pinho', gorro: 'cartola' }], ['Pinha', { madeira: 'verde', gorro: 'estrela' }], ['Floco', { madeira: 'branco', gorro: 'azul' }], ['Rosinha', { madeira: 'rosa', gorro: 'rena' }], ['Lenha', { madeira: 'carvalho', gorro: 'verde' }]];
export const DESENHOS = { estrela: 'na estrela', sino: 'no sino', pinheiro: 'no pinheiro', floco: 'no floco de neve', bengala: 'na bengala doce', boneco: 'no boneco de neve', presente: 'no presente', vela: 'na vela' };

export function montarRodadas(sorteio, pessoas) {
  const embaralhar = (lista) => { const l = [...lista]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(sorteio() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const tipos = ['quem', 'onde', 'acenou', 'falta', sorteio() < 0.5 ? 'quem' : 'onde'];
  return tipos.map((tipo, r) => {
    const n = [3, 3, 4, 4, 5][r], palco = embaralhar(pessoas).slice(0, n), nomes = embaralhar(Object.keys(DESENHOS)), usados = nomes.slice(0, n), acena = Math.floor(sorteio() * n), alvo = Math.floor(sorteio() * n);
    // a resposta certa e outras duas do mesmo tipo
    const tres = (certa, outras) => { const ops = embaralhar([certa, ...embaralhar(outras).slice(0, 2)]); return { opcoes: ops, certa: ops.indexOf(certa) }; };
    const outrosDe = (lista, i) => lista.filter((_, k) => k !== i);
    if (tipo === 'quem') return { tipo, palco, usados, acena, pergunta: `Quem estava ${DESENHOS[usados[alvo]]}?`, pessoas: true, ...tres(palco[alvo], outrosDe(palco, alvo)) };
    if (tipo === 'onde') return { tipo, palco, usados, acena, pergunta: `Em qual bola estava ${palco[alvo].nome}?`, ...tres(usados[alvo], outrosDe(usados, alvo)) };
    if (tipo === 'acenou') return { tipo, palco, usados, acena, pergunta: 'Quem acenou?', pessoas: true, ...tres(palco[acena], outrosDe(palco, acena)) };
    return { tipo, palco, usados, acena, pergunta: 'Qual desenho não apareceu?', ...tres(nomes[n], usados) };
  });
}
const rodadaEm = (t) => { let r = 0; while (r < RODADAS - 1 && t >= COMECOS[r + 1]) r++; return [r, t - COMECOS[r]]; };

export const memoria = {
  id: 'memoria', nome: 'Show das bolas', dura: DURA, joystick: false, acao: '',
  regras: ['Decore quem está em cada bola e o que cada um faz.', 'As bolas viram e aparece uma pergunta com três respostas.', 'Acertar vale 100 pontos, e responder rápido vale até 50 a mais.', 'São 5 rodadas, cada vez com mais gente no palco.'],
  toque: 'Toque na resposta certa.', teclado: 'Clique na resposta ou use as teclas 1, 2 e 3.',
  formato: (v) => `${v} pts`,
  capa(c, L, A, t) { palco(c, L, A); Object.keys(DESENHOS).slice(0, 5).forEach((d, i) => bola(c, L * (0.12 + i * 0.19), A * 0.72, A * 0.13, d, i, 1, Math.sin(t / 500 + i) * 0.12)); },

  criar(arena) {
    const pessoas = arena.jogadores.map(({ nome, avatar }) => ({ nome, avatar }));
    for (const [nome, av] of CONVIDADOS) if (pessoas.length < 5) pessoas.push({ nome, avatar: normalizarAvatar(av) });
    const rodadas = montarRodadas(arena.sorteador(), pessoas), pontos = arena.jogadores.map(() => 0);
    const respostas = rodadas.map(() => new Map()); // por rodada: quem -> [opção, ganhou]
    const minhas = []; let mudou = false, avisei = '';
    const valor = (r, op, falta) => (op === rodadas[r].certa ? 100 + Math.round((50 * falta) / PENSAR) : 0);
    const caixas = (L, A) => { const w = Math.min(290, (L - 60) / 3, 0.62 * A), h = Math.min(210, A * 0.34); return [0, 1, 2].map((i) => ({ x: L / 2 + (i - 1) * (w + 12) - w / 2, y: A - h - 14, w, h })); };
    let ultima = [900, 400];

    function escolher(op, t) {
      const [r, s] = rodadaEm(t), i0 = VER[r] + VIRAR, falta = i0 + PENSAR - s;
      if (s < i0 || falta <= 0 || respostas[r].has(arena.eu) || !(op in rodadas[r].opcoes)) return;
      respostas[r].set(arena.eu, [op, valor(r, op, falta)]); minhas.push([r, op, Math.round(falta)]); mudou = true; tocar('madeira');
    }
    return {
      escolher,
      tocar(x, y, t) { const op = caixas(...ultima).findIndex((b) => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h); if (op >= 0) escolher(op, t); },
      passo(t) {
        const [r, s] = rodadaEm(t), q = rodadas[r], etapa = s < VER[r] ? 'ver' : s < VER[r] + VIRAR ? 'virar' : s < VER[r] + VIRAR + PENSAR ? 'pensar' : 'resposta';
        if (t <= 0 || avisei === r + etapa) return;
        avisei = r + etapa; if (etapa !== 'pensar') mudou = minhas.length > 0; // repete a lista: um recado pode se perder
        if (etapa === 'virar') tocar('cortina', { vol: 0.8 });
        if (etapa === 'pensar') tocar('brilho');
        if (etapa === 'resposta') { const m = respostas[r].get(arena.eu); tocar(m?.[0] === q.certa ? 'estrela' : 'negado'); }
      },
      recado() { if (!mudou) return null; mudou = false; return { l: minhas }; },
      receber(i, d) {
        if (!Array.isArray(d.l)) return;
        for (const [r, o, falta] of d.l.slice(0, RODADAS)) if (rodadas[r] && [0, 1, 2].includes(o) && !respostas[r].has(i)) respostas[r].set(i, [o, valor(r, o, Math.max(0, Math.min(PENSAR, Number(falta) || 0)))]);
      },
      // os pontos de uma rodada só aparecem depois da resposta: antes seria uma dica
      placar() { return pontos.map((v, i) => ({ i, v })).sort((a, b) => b.v - a.v); },
      resultado: () => ({ pontos: respostas.reduce((s, r) => s + (r.get(arena.eu)?.[1] ?? 0), 0) }),

      desenhar(c, L, A, t) {
        ultima = [L, A]; palco(c, L, A);
        const [r, s] = rodadaEm(t), q = rodadas[r], n = q.palco.length, fimVer = VER[r], perg = fimVer + VIRAR, resp = perg + PENSAR, revela = s >= resp;
        const fechadas = Math.max(0, r - (revela ? 0 : 1)) + (r || revela ? 1 : 0);
        pontos.forEach((_, i) => { pontos[i] = 0; for (let k = 0; k < fechadas; k++) pontos[i] += respostas[k].get(i)?.[1] ?? 0; });
        // no começo a cena é grande; na pergunta ela encolhe para caber as respostas
        const sobe = suave((s - fimVer) / VIRAR), z = Math.min(A / 400, L / 760), raio = (44 - sobe * 15) * z, chao = A * 0.9 + (caixas(L, A)[0].y - 8 - A * 0.9) * sobe, passo = Math.min(L / (n + 0.6), (150 - sobe * 30) * z);
        const virou = revela ? 1 - suave((s - resp) / 500) : sobe; // 0 = desenho à mostra, 1 = de costas
        const some = (q.tipo === 'quem' || q.tipo === 'onde') && !revela ? sobe : 0; // na pergunta, nem a pessoa pode entregar a resposta
        for (let i = 0; i < n; i++) {
          const x = L / 2 + (i - (n - 1) / 2) * passo, entra = arena.calma ? 1 : suave((s - i * 160) / 500), pula = Math.abs(Math.sin(t / 330 + i)) * 4 * z * (1 - sobe), y = chao + (1 - entra) * A * 0.6;
          bola(c, x, y - raio, raio, q.usados[i], i, 1 - virou, Math.sin(t / 700 + i * 2) * 0.12);
          const p = q.palco[i], k = (0.92 - sobe * 0.47) * z, acenando = i === q.acena && s > 1900 && s < 4300;
          c.save(); c.globalAlpha = 1 - some; c.translate(x, y - raio * 2 + 4 - pula); c.scale(k, k); desenharAvatar(c, p.avatar, 0, 0, { t: arena.calma ? 0 : t, semente: i, escala: k * 2, emote: acenando ? { nome: 'acenar', ms: s - 1900 } : null }); c.restore();
          if (some < 0.5) escrever(c, p.nome, x, y - raio * 2 + 14 * z, 12.5, '#fff');
        }
        escrever(c, `Rodada ${r + 1} de ${RODADAS}`, L / 2, 53, 13, '#ffe08a');
        if (s < fimVer) { escrever(c, 'Decore!', L / 2, 78, 22, '#fff'); barra(c, L, 94, 1 - s / fimVer); return; }
        if (s < perg) return;
        escrever(c, q.pergunta, L / 2, 74, Math.min(26, L / 24), '#fff'); if (!revela) barra(c, L, 91, 1 - (s - perg) / PENSAR);
        const minha = respostas[r].get(arena.eu);
        caixas(L, A).forEach((b, i) => {
          const certa = i === q.certa, escolhi = minha?.[0] === i;
          c.fillStyle = revela ? (certa ? '#2f9e5b' : '#5a6b64') : escolhi ? '#c8323a' : '#f6ecd8'; c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 14); c.fill();
          c.strokeStyle = escolhi || (revela && certa) ? '#ffd75e' : 'rgba(0,0,0,.2)'; c.lineWidth = escolhi || (revela && certa) ? 5 : 2; c.stroke();
          const meio = b.x + b.w / 2, k = b.h / 142, op = q.opcoes[i];
          if (q.pessoas) { c.save(); c.translate(meio, b.y + b.h * 0.8); c.scale(k * 0.95, k * 0.95); desenharAvatar(c, op.avatar, 0, 0, { escala: k * 2 }); c.restore(); escrever(c, op.nome, meio, b.y + b.h * 0.9, 14, '#fff'); }
          else bola(c, meio, b.y + b.h * 0.5, b.h * 0.36, op, i, 1, 0);
          escrever(c, String(i + 1), b.x + 16, b.y + 17, 14, '#fff');
          if (revela) [...respostas[r]].filter(([, [o]]) => o === i).forEach(([quem], j) => { const xx = b.x + 14 + (j % 8) * 22, yy = b.y - 14 - Math.floor(j / 8) * 22; c.fillStyle = arena.jogadores[quem].cor; c.beginPath(); c.arc(xx, yy, 10, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); c.font = '700 11px "DM Sans", sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(arena.jogadores[quem].nome[0].toUpperCase(), xx, yy + 1); });
        });
        if (revela) escrever(c, minha ? (minha[1] ? `Acertou! +${minha[1]}` : 'Não foi dessa vez') : 'Sem resposta', L / 2, 98, 17, minha?.[1] ? '#ffd75e' : '#ffc9c0');
      },
    };
  },
};

// ---------- desenho ----------
const suave = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
function escrever(c, t, x, y, px, cor) { c.font = `700 ${px}px "DM Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = Math.max(3, px * 0.24); c.strokeStyle = 'rgba(45,8,16,.9)'; c.strokeText(t, x, y); c.fillStyle = cor; c.fillText(t, x, y); }
function barra(c, L, y, f) { const w = Math.min(320, L * 0.5); c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.roundRect(L / 2 - w / 2, y, w, 8, 4); c.fill(); c.fillStyle = f < 0.3 ? '#ff7a6b' : '#ffd75e'; c.beginPath(); c.roundRect(L / 2 - w / 2, y, Math.max(8, w * f), 8, 4); c.fill(); }
function palco(c, L, A) {
  c.fillStyle = '#6d1420'; c.fillRect(0, 0, L, A); for (let x = 0; x < L; x += 46) { const g = c.createLinearGradient(x, 0, x + 46, 0); g.addColorStop(0, '#5a0f1a'); g.addColorStop(0.5, '#9a2231'); g.addColorStop(1, '#5a0f1a'); c.fillStyle = g; c.fillRect(x, 0, 46.5, A); }
  for (const x of [0.28, 0.72]) { const g = c.createLinearGradient(0, 0, 0, A); g.addColorStop(0, 'rgba(255,236,190,.3)'); g.addColorStop(1, 'rgba(255,236,190,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(L * x - 16, 0); c.lineTo(L * x + 16, 0); c.lineTo(L * 0.5 + (x - 0.5) * -L * 0.2 + 170, A); c.lineTo(L * 0.5 + (x - 0.5) * -L * 0.2 - 170, A); c.fill(); }
  c.fillStyle = '#8a5a34'; c.fillRect(0, A * 0.82, L, A); c.fillStyle = '#734827'; for (let i = 0; i < 6; i++) c.fillRect(0, A * 0.82 + i * i * 3, L, 2);
  ['#2f7a4b', '#e8b23a', '#c8323a', '#f6ecd8'].forEach((cor, k) => { c.fillStyle = cor; for (let i = k; i * 34 < L + 34; i += 4) { c.beginPath(); c.moveTo(i * 34 - 15, 0); c.lineTo(i * 34 + 15, 0); c.lineTo(i * 34, 24); c.fill(); } });
}
const CORES = ['#3a6fb0', '#2f7a4b', '#d08a1e', '#8a4aa0', '#1f8f8a'];
// mostra: 1 = desenho de frente; 0 = de costas, com um ponto de interrogação
function bola(c, x, y, r, desenho, i, mostra, gira) {
  c.save(); c.translate(x, y); c.rotate(gira);
  c.fillStyle = '#d9a62e'; c.fillRect(-r * 0.16, -r * 1.12, r * 0.32, r * 0.2);
  const g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(0.18, CORES[i % 5]); g.addColorStop(1, CORES[i % 5]); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = r * 0.06; c.stroke();
  const larg = Math.abs(mostra * 2 - 1); c.scale(Math.max(0.02, larg), 1); c.fillStyle = '#fdf8ea'; c.beginPath(); c.arc(0, 0, r * 0.7, 0, 7); c.fill();
  if (mostra > 0.5) { c.scale(r / 50, r / 50); simbolo(c, desenho); } else { c.font = `700 ${r}px "DM Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = CORES[i % 5]; c.fillText('?', 0, r * 0.06); }
  c.restore();
}
// Cada desenho cabe num círculo de raio 32.
function simbolo(c, nome) {
  const p = (cor, ...pts) => { c.fillStyle = cor; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); }, o = (cor, x, y, r, ry = r) => { c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, 7); c.fill(); }, q = (cor, x, y, w, h) => { c.fillStyle = cor; c.fillRect(x, y, w, h); };
  c.lineCap = 'round';
  if (nome === 'estrela') p('#f0b429', ...Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 11 : 27, a = -Math.PI / 2 + (i * Math.PI) / 5; return [Math.cos(a) * r, Math.sin(a) * r]; }));
  if (nome === 'sino') { c.fillStyle = '#d99a1f'; c.beginPath(); c.moveTo(-22, 15); c.quadraticCurveTo(-15, 8, -14, -6); c.quadraticCurveTo(-12, -24, 0, -24); c.quadraticCurveTo(12, -24, 14, -6); c.quadraticCurveTo(15, 8, 22, 15); c.fill(); o('#8a5a12', 0, 20, 6); q('#f3cf6a', -20, 12, 40, 4); }
  if (nome === 'pinheiro') { q('#7a4d2c', -4, 16, 8, 11); p('#2f7a4b', [-22, 18], [0, -8], [22, 18]); p('#38905a', [-17, 4], [0, -18], [17, 4]); p('#2f7a4b', [-11, -8], [0, -28], [11, -8]); }
  if (nome === 'floco') { c.strokeStyle = '#3f8fd0'; c.lineWidth = 4.5; for (let i = 0; i < 6; i++) { c.save(); c.rotate((i * Math.PI) / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -26); c.moveTo(-7, -22); c.lineTo(0, -15); c.lineTo(7, -22); c.stroke(); c.restore(); } }
  if (nome === 'bengala') { for (const [cor, traco] of [['#d9323c', []], ['#fff', [7, 8]]]) { c.strokeStyle = cor; c.lineWidth = 9; c.lineCap = traco.length ? 'butt' : 'round'; c.setLineDash(traco); c.beginPath(); c.moveTo(9, 25); c.lineTo(9, -9); c.arc(-2, -9, 11, 0, Math.PI, true); c.stroke(); } c.setLineDash([]); }
  if (nome === 'boneco') { o('#dcebf2', 0, 12, 16); o('#eef6f9', 0, -10, 11.5); o('#23262b', -4, -12, 2); o('#23262b', 4, -12, 2); p('#f0782c', [0, -10], [12, -7], [0, -5]); q('#23262b', -10, -22, 20, 4); q('#23262b', -7, -32, 14, 12); o('#c8323a', 0, 8, 2.4); o('#c8323a', 0, 16, 2.4); }
  if (nome === 'presente') { q('#c8323a', -21, -9, 42, 31); q('#a3242c', -23, -15, 46, 10); q('#ffd75e', -4, -15, 8, 37); o('#ffd75e', -9, -20, 9, 5.5); o('#ffd75e', 9, -20, 9, 5.5); }
  if (nome === 'vela') { q('#f4ead0', -8, -8, 16, 32); q('#c8323a', -8, 2, 16, 6); q('#8a5a12', -17, 22, 34, 6); c.fillStyle = '#f0782c'; c.beginPath(); c.moveTo(0, -30); c.quadraticCurveTo(10, -15, 0, -9); c.quadraticCurveTo(-10, -15, 0, -30); c.fill(); o('#ffd75e', 0, -14, 2.8, 4.5); }
}
