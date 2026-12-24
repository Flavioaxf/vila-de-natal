// CHUVA DE PRESENTES — a pilha cresce, a água gelada sobe, e você também tem que subir.
//
// A chuva inteira é montada na largada, com a semente: qual presente cai, em que
// coluna e a que horas ele pousa. Por isso a pilha é igual em todos os navegadores,
// e cada um só cuida do próprio boneco. Os outros aparecem um pouco atrasados.
//
// Aqui a altura cresce para CIMA (0 = chão), ao contrário da tela. Só na hora de
// desenhar ela é virada.

import { desenharAvatar } from '../avatar.js';
import { escrever } from '../podio.js';
import { tocar } from '../som.js';
import { anotar, lerCaminho } from './pintura.js';
import { encaixar, pinheiro, estrela, coracao, emPontos } from './comum.js';

const DURA = 55000, CORACOES = 3, PREMIO = 3, TIQUE = 100, TIQUES = DURA / TIQUE;
export const CEL = 48, COLS = 14, LARG = CEL * COLS, ALT = 400;
export const CORPO = { vel: 235, pulo: 640, gravidade: 1750, meia: 12, alto: 40 }; // o pulo vence dois presentes
const AVISO = 1700, ESTRELA = 6500;

export function criarChuva(sorteio) {
  const topo = Array(COLS).fill(0), lista = [], pousou = Array.from({ length: COLS }, () => []); // pousou[coluna][andar] = quando
  let t = 2600;
  while (t < DURA) {
    const p = Math.min(1, t / 45000), w = [1, 2, 2, 3][Math.floor(sorteio() * 4)]; let melhor = null;
    for (let c = 0; c + w <= COLS; c++) {
      const emBaixo = topo.slice(c, c + w), alto = Math.max(...emBaixo), vazio = emBaixo.reduce((s, h) => s + alto - h, 0), nota = alto + vazio * 0.7 + sorteio() * 2.4;
      const degrau = Math.max(alto + 1 - (topo[c - 1] ?? 99), alto + 1 - (topo[c + w] ?? 99)); // paredão de três não dá para pular
      if (alto - Math.min(...emBaixo) > 1 || degrau > 2) continue;
      if (!melhor || nota < melhor.nota) melhor = { nota, c, l: alto };
    }
    if (melhor) { const { c, l } = melhor; for (let k = c; k < c + w; k++) { topo[k] = l + 1; pousou[k][l] = t; } lista.push({ t, c, w, l, v: 200 + 110 * p, cor: Math.floor(sorteio() * 5) }); }
    t += 600 - 260 * p + sorteio() * 130;
  }
  // a cada décimo de segundo: altura média da pilha (a câmera segue) e o nível da água
  const media = [0], agua = [-1.5];
  for (let k = 1; k <= TIQUES + 20; k++) {
    let soma = 0; for (const b of lista) if (b.t <= k * TIQUE) soma += b.w;
    media.push(media.at(-1) + (soma / COLS - media.at(-1)) * 0.07);
    const folga = 2.7 - 1.3 * Math.min(1, k / 450); agua.push(k < 70 ? -1.5 : Math.max(agua.at(-1), Math.min(agua.at(-1) + 0.05, media.at(-1) - folga)));
  }
  const entre = (serie) => (t) => { const q = Math.max(0, Math.min(serie.length - 1.001, t / TIQUE)), i = Math.floor(q); return (serie[i] + (serie[i + 1] - serie[i]) * (q - i)) * CEL; };
  const estrelas = [];
  for (let q = 4500; q < DURA - 3000; q += 3200 + sorteio() * 900) {
    const c = Math.floor(sorteio() * COLS), sobe = sorteio() < 0.45 ? 1.9 : 0.6; let h = 0; while (pousou[c][h] !== undefined && pousou[c][h] <= q || pousou[c].some((x, l) => l > h && x <= q)) h++;
    estrelas.push({ t: q, x: (c + 0.5) * CEL, y: (h + sobe) * CEL });
  }
  return { lista, estrelas, media: entre(media), agua: entre(agua), duro: (c, l, t) => c < 0 || c >= COLS || l < 0 || pousou[c][l] <= t, topoEm: (c, t) => { let h = 0; pousou[c].forEach((x, l) => { if (x <= t) h = l + 1; }); return h; } };
}
export const alturaDo = (b, t) => b.l * CEL + (b.v * Math.max(0, b.t - t)) / 1000; // onde está a base do presente

// Um passinho de h segundos contra a pilha já pousada. p = { x, a, va, chao }; a = altura do pé.
export function andar(p, dx, h, t, chuva) {
  const { meia, alto, vel, gravidade } = CORPO, linha = (a) => Math.floor(a / CEL), col = (x) => Math.floor(x / CEL);
  p.x = Math.max(meia, Math.min(LARG - meia, p.x + dx * vel * h));
  if (dx) { const c = col(p.x + Math.sign(dx) * meia); for (let l = linha(p.a + 1); l <= linha(p.a + alto - 1); l++) if (c >= 0 && c < COLS && chuva.duro(c, l, t)) { p.x = dx > 0 ? c * CEL - meia - 0.01 : (c + 1) * CEL + meia + 0.01; break; } }
  p.va -= gravidade * h; p.a += p.va * h; p.chao = false;
  for (let c = col(p.x - meia + 1); c <= col(p.x + meia - 1); c++) {
    if (p.va <= 0 && chuva.duro(c, linha(p.a), t)) { p.a = (linha(p.a) + 1) * CEL; p.va = 0; p.chao = true; }
    else if (p.va > 0 && chuva.duro(c, linha(p.a + alto), t)) { p.a = linha(p.a + alto) * CEL - alto - 0.01; p.va = 0; }
  }
}
// Encontrou um presente no ar? 'cima' = pousou nele; 'cabeca' = levou na cabeça.
export function esbarrar(p, b, t) {
  const { meia, alto } = CORPO, base = alturaDo(b, t), e = b.c * CEL, d = e + b.w * CEL;
  if (p.x + meia <= e || p.x - meia >= d || p.a >= base + CEL || p.a + alto <= base) return '';
  if (p.a > base + CEL * 0.5 && p.va <= 0) { p.a = base + CEL; p.va = -b.v; p.chao = true; return 'cima'; }
  const dentroE = p.x + meia - e, dentroD = d - p.x + meia;
  if (Math.min(dentroE, dentroD) < 10) { p.x = dentroE < dentroD ? e - meia : d + meia; return 'lado'; } // só de raspão: escapa
  return 'cabeca';
}

export const presentes = {
  id: 'presentes', nome: 'Chuva de presentes', dura: DURA, joystick: true, acao: 'Pular', saiu: 'Acabaram seus corações',
  regras: ['Está chovendo presente! Suba na pilha antes que a água gelada chegue.', 'O contorno pisca onde o próximo vai cair. Saia de baixo!', 'Cada segundo de pé vale 1 ponto. Cada estrela vale 3.', 'São três corações. Presente na cabeça ou banho gelado custa um.'],
  toque: 'Joystick para andar, botão para pular.', teclado: 'Setas ou WASD para andar. Espaço ou seta para cima pula.',
  formato: emPontos,
  capa(c, L, A, t) { const m = encaixar(L, A, LARG, ALT); fundo(c, L, A, 0); c.save(); c.translate(m.x, m.y); c.scale(m.z, m.z); for (let i = 0; i < 9; i++) caixa(c, i * 80 - 10, 352 - (i % 3 === 1 ? 48 : 0), 1 + (i % 2), i % 5); for (let i = 0; i < 5; i++) caixa(c, 40 + i * 135, ((t * 0.08 + i * 170) % 520) - 100, 1 + (i % 3 === 0), (i * 2) % 5); c.restore(); },

  criar(arena) {
    const chuva = criarChuva(arena.sorteador()), n = arena.jogadores.length, estrelas = chuva.estrelas.map((e) => ({ ...e, pega: false }));
    const gente = arena.jogadores.map((_, i) => { const x = Math.round((LARG / 2 + (i - (n - 1) / 2) * Math.min(44, 560 / n)) / 4) * 4; return { x, a: 0, va: 0, chao: true, dir: i % 2 ? -1 : 1, fase: 0, passada: 0, trilha: [{ x, y: 0 }], coracoes: CORACOES, pontos: 0, fora: false }; });
    const eu = gente[arena.eu], noPapel = () => anotar({ x: eu.x, y: eu.a });
    let texto = noPapel(), tique = 0, enviado = 0, sobra = 0, querPular = -1e9, segurando = false, cima = false, doeuEm = -1e9, caiuEm = 0, pegas = 0, avisos = [], agora = 0, soaram = 0;
    const meus = (t) => Math.floor((caiuEm || Math.max(0, t)) / 1000) + pegas * PREMIO;

    function perder(t) { doeuEm = t; eu.coracoes--; tocar('baque'); if (!eu.coracoes) { caiuEm = t; eu.fora = true; tocar('soluco', { em: 200 }); } }
    function simular(t, dx) {
      const pulando = eu.chao && t - querPular < 130;
      if (pulando) { eu.va = CORPO.pulo; querPular = -1e9; tocar('sopro', { vol: 0.35, tom: 1.35 }); }
      if (!segurando && eu.va > 330) eu.va = 330; // soltou cedo: pulinho
      const voava = !eu.chao && !pulando; andar(eu, dx, 0.005, t, chuva);
      for (const b of chuva.lista) {
        if (b.t <= t || b.t - t > 4000) continue;
        if (esbarrar(eu, b, t) !== 'cabeca') continue;
        eu.a = alturaDo(b, t) + CEL; eu.va = 0; eu.chao = true; // vai parar em cima dele: ninguém fica preso embaixo
        if (t - doeuEm > 1700) { perder(t); if (caiuEm) return; }
      }
      if (voava && eu.chao) tocar('neve', { vol: 0.35 });
      for (const e of estrelas) if (!e.pega && t > e.t && t < e.t + ESTRELA && Math.abs(e.x - eu.x) < 28 && Math.abs(e.y - eu.a - 22) < 38) { e.pega = true; pegas++; avisos.push({ t, x: e.x, y: e.y, texto: `+${PREMIO}` }); tocar('moeda'); }
      if (eu.a + 12 < chuva.agua(t)) { // caiu na água: volta no alto da pilha
        tocar('floco'); if (t - doeuEm > 900) { perder(t); if (caiuEm) return; }
        let alto = 0; for (let c = 1; c < COLS; c++) if (chuva.topoEm(c, t) > chuva.topoEm(alto, t)) alto = c;
        eu.x = (alto + 0.5) * CEL; eu.a = chuva.topoEm(alto, t) * CEL + 70; eu.va = 0; eu.chao = false; doeuEm = Math.max(doeuEm, t);
      }
    }
    function anotarAte(alvo) { while (tique < alvo) { tique++; const p = noPapel(); texto += p; eu.trilha.push(lerCaminho(p)[0]); } }
    return {
      apertar(t) { segurando = true; querPular = t; },
      soltar() { segurando = false; },
      passo(t, dt) {
        agora = t; const d = arena.dir(), quer = d.y < -0.5 && !arena.espaco().toque;
        if (quer !== cima) { cima = quer; if (cima) this.apertar(t); else this.soltar(); }
        sobra += dt; const k = Math.floor(sobra / 0.005); sobra -= k * 0.005; for (let i = k; i > 0 && !caiuEm; i--) simular(t - i * 5, d.x);
        eu.passada += ((Math.abs(d.x) > 0.15 && eu.chao ? 1 : 0) - eu.passada) * Math.min(1, dt * 14); eu.fase += dt * 14 * eu.passada; if (Math.abs(d.x) > 0.2) eu.dir = d.x > 0 ? 1 : -1;
        if (t > 0 && dt) anotarAte(Math.min(TIQUES, Math.floor(t / TIQUE)));
        while (soaram < chuva.lista.length && chuva.lista[soaram].t <= t) { if (t - chuva.lista[soaram].t < 200) tocar('madeira', { vol: 0.28, tom: 0.7 + chuva.lista[soaram].cor * 0.06 }); soaram++; }
        avisos = avisos.filter((a) => t - a.t < 900);
        const antes = (t - arena.atraso) / TIQUE;
        gente.forEach((p, i) => { // os outros andam sobre a trilha que já chegou
          if (i === arena.eu) return;
          const onde = Math.max(0, Math.min(p.trilha.length - 1, antes)), a = p.trilha[Math.floor(onde)], b = p.trilha[Math.ceil(onde)] ?? a, f = onde % 1;
          if (Math.abs(b.x - a.x) > 2) p.dir = b.x > a.x ? 1 : -1;
          p.passada += ((Math.abs(b.x - a.x) > 2 && a.y === b.y ? 1 : 0) - p.passada) * Math.min(1, dt * 14); p.fase += dt * 14 * p.passada; p.x = a.x + (b.x - a.x) * f; p.a = a.y + (b.y - a.y) * f;
        });
      },
      recado(t) { const de = Math.max(0, enviado - 12); enviado = tique; return { k: de, h: caiuEm && tique * TIQUE - caiuEm > 6000 ? '' : texto.slice(de * 4), c: eu.coracoes, p: meus(t) }; },
      receber(i, d) {
        const p = gente[i], de = Number(d.k), novos = lerCaminho(d.h), c = Number(d.c), v = Number(d.p);
        if (!Number.isInteger(de) || de < 0 || de + novos.length > TIQUES + 2) return;
        while (p.trilha.length < de) p.trilha.push(p.trilha.at(-1));
        novos.forEach((q, j) => { p.trilha[de + j] = q; });
        if (c >= 0 && c <= CORACOES) p.coracoes = c; if (v >= 0 && v < 500) { p.pontos = v; p.em = agora; } p.fora = p.coracoes === 0;
      },
      placar: () => gente.map((p, i) => ({ i, v: i === arena.eu ? meus(agora) : p.pontos + (p.fora || p.em === undefined ? 0 : Math.floor(Math.min(2500, agora - p.em) / 1000)) })).sort((a, b) => b.v - a.v),
      resultado: () => ({ pontos: meus(DURA) }),
      acabou: () => !!caiuEm,
      todosFora: () => gente.every((p, i) => i === arena.eu || p.fora),

      desenhar(c, L, A, t) {
        const e = arena.espaco(), m = encaixar(L, A, LARG, ALT, e.toque ? e : {}, e.toque ? 30 : 0), cam = Math.max(0, chuva.media(t) - 105), Y = (a) => ALT - 46 - (a - cam); // Y: da altura para a tela
        fundo(c, L, A, cam); c.save(); c.translate(m.x, m.y); c.scale(m.z, m.z);
        if (Y(0) < ALT + 200) { c.fillStyle = '#eef6f8'; c.fillRect(-2000, Y(0), 5000, 400); c.fillStyle = '#cfe0e6'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(i * 84 + 20, Y(0) + 14 + (i % 3) * 9, 26, 4, 0, 0, 7); c.fill(); } }
        for (const b of chuva.lista) {
          if (b.t <= t) { if (Y(b.l * CEL) > -20 && Y((b.l + 1) * CEL) < ALT + 60) caixa(c, b.c * CEL, Y((b.l + 1) * CEL), b.w, b.cor); }
          else if (b.t - t < AVISO) { const k = 1 - (b.t - t) / AVISO; c.fillStyle = `rgba(255,215,94,${0.08 + 0.2 * k})`; c.fillRect(b.c * CEL + 4, Y((b.l + 1) * CEL) + 4, b.w * CEL - 8, CEL - 8); c.globalAlpha = 0.6 + 0.4 * k * Math.sin(t / 70); c.strokeStyle = '#ffd75e'; c.lineWidth = 3.5; c.setLineDash([8, 6]); c.strokeRect(b.c * CEL + 4, Y((b.l + 1) * CEL) + 4, b.w * CEL - 8, CEL - 8); c.setLineDash([]); c.globalAlpha = 1; }
        }
        for (const s of estrelas) { const q = t - s.t; if (s.pega || q < 0 || q > ESTRELA || (q > ESTRELA - 1500 && Math.floor(q / 130) % 2) || chuva.duro(Math.floor(s.x / CEL), Math.floor(s.y / CEL), t)) continue; const y = Y(s.y) + Math.sin(t / 260) * 3, k = Math.min(1, q / 220); estrela(c, s.x, y, 15 * k, '#a87412', Math.sin(t / 500) * 0.2); estrela(c, s.x, y - 1, 12.5 * k, '#ffd75e', Math.sin(t / 500) * 0.2); }
        const boneco = (p, i, opcoes) => { c.save(); c.translate(p.x, Y(p.a) + 1); c.scale(0.4, 0.4); desenharAvatar(c, arena.jogadores[i].avatar, 0, 0, { fase: p.fase, passada: p.passada, dir: p.dir, t: arena.calma ? 0 : t, semente: i, escala: m.z, sombra: false, ...opcoes }); c.restore(); };
        gente.forEach((p, i) => { if (i === arena.eu || p.fora) return; c.globalAlpha = 0.55; boneco(p, i); c.globalAlpha = 0.9; escrever(c, arena.jogadores[i].nome.slice(0, 12), p.x, Y(p.a) - 57, Math.max(9.5, 9.5 / m.z), '#fff', { borda: arena.jogadores[i].cor }); }); c.globalAlpha = 1;
        const doi = t - doeuEm;
        if (caiuEm) { const k = Math.min(1, (t - caiuEm) / 900); c.globalAlpha = 1 - k; boneco({ ...eu, a: eu.a + k * 60 }, arena.eu, { inclina: k * 1.4 }); c.globalAlpha = 1; }
        else {
          if (!(doi < 1600 && Math.floor(doi / 90) % 2)) boneco(eu, arena.eu, { inclina: eu.chao ? eu.passada * 0.08 : 0.12 });
          c.fillStyle = '#ffd75e'; c.strokeStyle = 'rgba(11,36,25,.8)'; c.lineWidth = 2; const y = Y(eu.a) - 66; c.beginPath(); c.moveTo(eu.x - 8, y - 10); c.lineTo(eu.x + 8, y - 10); c.lineTo(eu.x, y + 2); c.closePath(); c.stroke(); c.fill();
        }
        for (const b of chuva.lista) if (b.t > t) { const y = Y(alturaDo(b, t) + CEL); if (y > -CEL - 4) caixa(c, b.c * CEL, y, b.w, b.cor); }
        const nivel = Y(chuva.agua(t)); // a água, na frente de tudo
        if (nivel < ALT + 80) { c.fillStyle = 'rgba(38,112,160,.74)'; c.beginPath(); c.moveTo(-4, ALT + 200); for (let x = -4; x <= LARG + 4; x += 12) c.lineTo(x, nivel + Math.sin(x / 34 + t / 330) * 3.5); c.lineTo(LARG + 4, ALT + 200); c.fill(); c.strokeStyle = '#d9f3ff'; c.lineWidth = 3; c.beginPath(); for (let x = -4; x <= LARG + 4; x += 12) c.lineTo(x, nivel + Math.sin(x / 34 + t / 330) * 3.5); c.stroke(); for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(235,249,255,.85)'; c.fillRect(((i * 131 + t * 0.012 * (i % 2 ? 1 : -1)) % LARG + LARG) % LARG, nivel - 3 + Math.sin(i + t / 330) * 3, 22, 7); } }
        for (const [x, s] of [[-2, -1], [LARG + 2, 1]]) { // barrancos dos lados
          c.fillStyle = '#c3d9e3'; c.strokeStyle = '#93b5c4'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + s * 2000, -300); c.lineTo(x, -300); const des = cam % 34; for (let y = -300 + des; y < ALT + 260; y += 34) c.quadraticCurveTo(x + s * 13, y + 17, x, y + 34); c.lineTo(x + s * 2000, ALT + 300); c.closePath(); c.fill(); c.stroke();
        }
        for (const a of avisos) { const k = (t - a.t) / 900; c.globalAlpha = 1 - k; escrever(c, a.texto, a.x, Y(a.y) - 14 - k * 26, 20, '#ffd75e'); } c.globalAlpha = 1;
        c.restore();
        const borda = e.recorteE ?? 0;
        for (let i = 0; i < CORACOES; i++) coracao(c, borda + 100 + i * 28, 25, i < eu.coracoes ? '#e0394a' : 'rgba(11,36,25,.45)');
        escrever(c, emPontos(meus(t)), borda + 182, 26, L < 720 ? 16 : 20, '#fff', { alinhar: 'left' });
      },
    };
  },
};

// ---------- desenho ----------
function fundo(c, L, A, cam) { // quanto mais alto, mais noite
  const g = c.createLinearGradient(0, 0, 0, A); g.addColorStop(0, '#132747'); g.addColorStop(1, '#4b7c98'); c.fillStyle = g; c.fillRect(0, 0, L, A);
  c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 60; i++) c.fillRect(((i * 0.618) % 1) * L, (((i * 0.377) % 1) * A + cam * 0.12) % A, 2, 2);
  const y = A * 0.88 + cam * 0.55; if (y - 90 < A) for (let i = 0; i * 74 < L + 60; i++) pinheiro(c, i * 74, y, 1.1 + ((i * 37) % 10) / 14, '#1f4d4a', '#275b54');
}
const CORES = [['#c8323a', '#ffe08a', '#a3242c'], ['#2f7a4b', '#ffffff', '#235c38'], ['#3a6fb0', '#ffe08a', '#2b5588'], ['#8a4aa0', '#ffffff', '#6b377d'], ['#d9892b', '#fff4d6', '#b06b1b']];
function caixa(c, x, y, w, cor) {
  const [a, fita, b] = CORES[cor], larg = w * CEL; c.fillStyle = b; c.beginPath(); c.roundRect(x + 1, y + 1, larg - 2, CEL - 2, 5); c.fill(); c.fillStyle = a; c.beginPath(); c.roundRect(x + 1, y + 1, larg - 2, CEL - 8, 5); c.fill();
  c.fillStyle = fita; c.fillRect(x + larg / 2 - 4, y + 1, 8, CEL - 2); c.fillRect(x + 1, y + 20, larg - 2, 6); for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + larg / 2 + s * 8, y + 16, 8, 5, s * -0.5, 0, 7); c.fill(); } c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x + 5, y + 4, larg - 10, 3);
}
