// CAMPO — o cenário do tabuleiro. É um mapa só dele, separado da vila: aqui só
// entra o que serve ao jogo (a trilha, as paradas, a árvore e as casinhas de quem
// está jogando). Os desenhos são os mesmos da vila, postos em outros lugares.
//
// Onde passa a trilha e onde fica cada parada está em trilha.js. Mudou lá, muda aqui.

import { sorteador } from './mapa.js';
import { CAMPO, CASAS, LARGADA, PARADAS, PORTAS, RISCOS, TERRENO, distancia } from './trilha.js';
import { bola, brilho, carimbo, objeto, desenharPinheiro, desenharCasa, desenharArvore, desenharPoste, ENFEITES, pintarLago, luzesCasa, luzesArvore } from './cenario.js';
import { LOJA, ADERECOS, MOVEIS, SINO, FOGUEIRA } from './mapa.js';
import { criarAtracoes } from './atracoes.js';
import { criarBarraca } from './loja.js';
import { criarProvador } from './cabideiro.js';
import { criarSalinha } from './poltrona.js';

export const GELO = { x: 1655, y: 1012, rx: 190, ry: 74 };
const ARVORE = { x: 1022, y: 792 };
// Cada construção fica atrás (ou do lado) do tapete dela.
const LUGAR = {
  A: { x: PARADAS.A.x, y: PARADAS.A.y - 66 }, P: { x: PARADAS.P.x, y: PARADAS.P.y - 66 }, L: { x: PARADAS.L.x + 178, y: PARADAS.L.y + 34 },
  F: { x: PARADAS.F.x + 172, y: PARADAS.F.y + 34 }, S: { x: PARADAS.S.x, y: PARADAS.S.y + 200 },
};
export const noGeloDaqui = (x, y) => ((x - GELO.x) / GELO.rx) ** 2 + ((y - GELO.y) / GELO.ry) ** 2 < 1;

// Tira um objeto da vila do lugar dele e põe aqui.
function levar(o, de, para) {
  const dx = para.x - de.x, dy = para.y - de.y;
  return { y: o.y + dy, x0: o.x0 + dx, x1: o.x1 + dx, y0: o.y0 + dy, y1: o.y1 + dy, desenhar(c, t) { c.save(); c.translate(dx, dy); o.desenhar(c, t); c.restore(); } };
}

// Pontos ao longo de um risco, de tanto em tanto.
function* andarPor(pontos, passo) {
  for (let i = 1; i < pontos.length; i++) {
    const [x0, y0] = pontos[i - 1], [x1, y1] = pontos[i], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / passo);
    for (let k = 0; k <= n; k++) yield [x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n];
  }
}

// soNeve = true: o mapa antes da obra, sem trilha nenhuma.
function pintarChao({ pinheiros, postes, enfeites }, soNeve = false) {
  const img = document.createElement('canvas'), { largura, altura } = CAMPO; img.width = largura; img.height = altura;
  const c = img.getContext('2d'), r = sorteador(31);
  // neve de fim de tarde, azulada: à primeira vista já se sabe que não é a vila
  const ceu = c.createLinearGradient(0, 0, 0, altura); ceu.addColorStop(0, '#a9bcdc'); ceu.addColorStop(0.5, '#c2d2e8'); ceu.addColorStop(1, '#b3c3e0'); c.fillStyle = ceu; c.fillRect(0, 0, largura, altura);
  for (let i = 0; i < 230; i++) bola(c, r() * largura, r() * altura, 40 + r() * 130, r() > 0.45 ? 'rgba(255,255,255,.24)' : 'rgba(96,108,176,.07)', 12 + r() * 26);
  const topo = c.createLinearGradient(0, 0, 0, 200); topo.addColorStop(0, '#1c2550'); topo.addColorStop(0.45, '#3d4a80'); topo.addColorStop(1, 'rgba(169,188,220,0)'); c.fillStyle = topo; c.fillRect(0, 0, largura, 200);
  if (soNeve) return img;

  // caminhos curtos: da porta de cada casinha e de cada parada até a trilha
  const curtos = [...PORTAS.map((p) => [[p.x, p.y + 4], [CASAS[p.casa].x, CASAS[p.casa].y]]), ...Object.entries(LUGAR).map(([l, p]) => [[p.x, p.y + 6], [PARADAS[l].x, PARADAS[l].y]]), [[PARADAS.G.x, PARADAS.G.y], [GELO.x + 120, GELO.y + 60]]], saida = [[TERRENO.x, TERRENO.y], [TERRENO.x, CASAS[LARGADA].y - 300]];
  for (const [cor, sobra] of [['#f1f6fc', 15], ['#d9cfd2', 5], ['#d8c19c', 0]]) {
    for (const k of curtos) for (const [x, y] of andarPor(k, 9)) bola(c, x, y, 19 + sobra, cor, 17 + sobra);
    for (const k of RISCOS) { let i = 0; for (const [x, y] of andarPor(k, 9)) { const g = 47 + Math.sin(i++ * 0.27) * 3.5; bola(c, x, y, g + sobra, cor, (g + sobra) * 0.82); } }
    bola(c, ARVORE.x + 40, ARVORE.y + 14, 205 + sobra, cor, 88 + sobra); bola(c, LUGAR.F.x, LUGAR.F.y + 14, 132 + sobra, cor, 56 + sobra);
    bola(c, TERRENO.x, TERRENO.y, TERRENO.rx + sobra, cor, TERRENO.ry + sobra); for (const [x, y] of andarPor(saida, 9)) bola(c, x, y, 50 + sobra, cor, 40 + sobra); // a largada
  }
  for (const k of RISCOS) for (const [x, y] of andarPor(k, 13)) { // pedrinhas e marcas de quem passou
    const q = r(), a = (r() - 0.5) * 76, b = (r() - 0.5) * 58; if (q < 0.5) bola(c, x + a, y + b, 4 + r() * 9, q < 0.25 ? 'rgba(120,88,60,.13)' : 'rgba(255,250,235,.28)', 2 + r() * 3);
    if (q > 0.8) { const g = 2.4 + r() * 3; bola(c, x + a, y + b, g, '#a89a90', g * 0.7); }
  }
  // o quadriculado da saída, por onde todos passam uma única vez
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#fff6dc' : '#c8323a'; c.fillRect(TERRENO.x - 48 + i * 8, TERRENO.y - TERRENO.ry - 14 + j * 8, 8, 8); }
  brilho(c, TERRENO.x, TERRENO.y, 420, 'rgba(255,205,110,.34)');
  pintarLago(c, GELO);
  for (const p of PORTAS) brilho(c, p.x, p.y + 14, 125, 'rgba(255,196,96,.5)');
  for (const p of postes) brilho(c, p.x, p.y, 130, 'rgba(255,196,96,.5)');
  for (const l of 'APL') brilho(c, LUGAR[l].x, LUGAR[l].y + 10, 170, 'rgba(255,196,96,.5)');
  brilho(c, ARVORE.x, ARVORE.y, 240, 'rgba(255,205,110,.55)'); brilho(c, LUGAR.F.x, LUGAR.F.y, 220, 'rgba(255,150,60,.6)');
  const s = 'rgba(28,37,80,.2)';
  for (const p of pinheiros) bola(c, p.x + 8, p.y, 34 * p.k, s, 10 * p.k); for (const e of enfeites) bola(c, e.x + 4, e.y, 20 * e.k, s, 6 * e.k);
  bola(c, ARVORE.x + 10, ARVORE.y, 100, s, 24); bola(c, LUGAR.S.x + 5, LUGAR.S.y, 62, s, 11);
  return img;
}

// Pinheiros em volta, e enfeites só onde sobra espaço de verdade.
function espalhar() {
  const r = sorteador(1412), { largura: L, altura: A } = CAMPO, pinheiros = [], enfeites = [];
  const pino = (x, y, k) => pinheiros.push({ x: Math.round(x), y: Math.round(y), k });
  for (let x = 10; x < L; x += 74) { pino(x + r() * 24, 62 + r() * 42, 0.85 + r() * 0.4); pino(x + r() * 26, A - 6 - r() * 14, 0.8 + r() * 0.25); }
  for (let y = 190; y < A - 60; y += 92) for (const x of [18, L - 18]) pino(x + (r() - 0.5) * 22, y + r() * 24, 0.8 + r() * 0.35);
  const postes = [[546, 284], [757, 284], [967, 284], [1390, 284], [1602, 284], [1814, 284], [905, 1118], [560, 1118], [1290, 742], [1790, 742], [1296, 1118]].map(([x, y]) => ({ x, y }));
  const pontos = RISCOS.flatMap((k) => [...andarPor(k, 30)]), cheio = [[ARVORE, 230, 300, 120], [GELO, 260, 130, 125], ...Object.values(LUGAR).map((p) => [p, 165, 230, 80]), ...PORTAS.map((p) => [p, 125, 180, 90]), [TERRENO, TERRENO.rx + 70, TERRENO.ry + 90, TERRENO.ry + 70]];
  const tipos = ['arbusto', 'bengala', 'monte', 'pedra', 'neve', 'toco', 'arbusto'];
  for (let i = 0; i < 1400 && enfeites.length < 46; i++) {
    const x = 70 + r() * (L - 140), y = 200 + r() * (A - 330), k = 0.8 + r() * 0.35, tipo = tipos[Math.floor(r() * tipos.length)];
    if (pontos.some(([a, b]) => Math.abs(a - x) < 92 && b - y < 95 && y - b < 112)) continue; // nem em cima da trilha, nem na frente dela
    if (cheio.some(([p, w, cima, baixo]) => Math.abs(x - p.x) < w && y > p.y - cima && y < p.y + baixo)) continue;
    if ([...enfeites, ...pinheiros, ...postes].some((p) => Math.hypot(p.x - x, (p.y - y) * 1.3) < 86)) continue;
    if (enfeites.length % 3 === 2) pino(x, y, 0.75 + r() * 0.25); enfeites.push({ x: Math.round(x), y: Math.round(y), k, tipo: enfeites.length % 3 === 2 ? 'monte' : tipo });
  }
  return { pinheiros, postes, enfeites };
}

// ---------- a largada ----------
// Um arco na saída e uma cerquinha em volta. A cerca só abre para fora: ninguém volta.
function desenharArco(c) {
  c.fillStyle = 'rgba(28,37,80,.2)'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 82 + 4, 1, 15, 5, 0, 0, 7); c.fill(); }
  for (const s of [-1, 1]) { // postes listrados
    c.save(); c.beginPath(); c.roundRect(s * 82 - 7, -128, 14, 129, 6); c.clip(); c.fillStyle = '#fff6dc'; c.fillRect(s * 82 - 8, -130, 16, 132);
    c.fillStyle = '#c8323a'; for (let y = -140; y < 10; y += 24) { c.beginPath(); c.moveTo(s * 82 - 8, y + 12); c.lineTo(s * 82 + 8, y); c.lineTo(s * 82 + 8, y + 12); c.lineTo(s * 82 - 8, y + 24); c.fill(); } c.restore();
    c.fillStyle = '#e8b23a'; c.beginPath(); c.arc(s * 82, -131, 9, 0, 7); c.fill();
  }
  c.fillStyle = '#123829'; c.strokeStyle = '#e8b23a'; c.lineWidth = 3; c.beginPath(); c.roundRect(-92, -124, 184, 38, 9); c.fill(); c.stroke();
  c.fillStyle = '#f6ecd8'; c.font = '600 27px "Crimson Text", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LARGADA', 0, -103);
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-94, -121); c.quadraticCurveTo(-60, -136, -30, -128); c.quadraticCurveTo(10, -138, 44, -128); c.quadraticCurveTo(76, -135, 94, -121); c.closePath(); c.fill();
}
const luzesArco = Array.from({ length: 9 }, (_, i) => [-72 + i * 18, -82 + Math.sin((i / 8) * Math.PI) * 7]);
function desenharEstaca(c) {
  c.fillStyle = 'rgba(28,37,80,.18)'; c.beginPath(); c.ellipse(2, 0, 21, 4, 0, 0, 7); c.fill();
  c.fillStyle = '#8a5a36'; for (const y of [-21, -11]) { c.beginPath(); c.roundRect(-23, y, 46, 5, 2); c.fill(); }
  c.fillStyle = '#a87048'; for (const x of [-14, 6]) { c.beginPath(); c.roundRect(x, -30, 8, 30, 2); c.fill(); }
  c.fillStyle = '#fff'; for (const x of [-10, 10]) { c.beginPath(); c.ellipse(x, -30, 6, 3.4, 0, 0, 7); c.fill(); }
}
function cercar(E) {
  const estaca = carimbo(60, 50, 30, 42, E, desenharEstaca), lista = [objeto(carimbo(220, 160, 110, 150, E, desenharArco), TERRENO.x, TERRENO.y - TERRENO.ry - 4, 1, luzesArco)], n = 40;
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + ((i + 0.5) * 2 * Math.PI) / n, x = TERRENO.x + Math.cos(a) * (TERRENO.rx + 6), y = TERRENO.y + Math.sin(a) * (TERRENO.ry + 6); if (y > TERRENO.y || Math.abs(x - TERRENO.x) > 125) lista.push(objeto(estaca, x, y)); }
  return lista;
}

// ---------- a obra ----------
// No convite, o tabuleiro é construído na frente de todos. Aqui está só o cenário: em
// "fazer(ms)" a trilha aparece no chão a partir da largada e cada coisa cai no lugar.
export const OBRA = { mato: 1500, trilha: 1300, dura: 5200, fim: 9300 }; // em ms; "dura" é a trilha inteira
const LONGE = Math.max(...CASAS.map((_, i) => distancia(LARGADA, i)));
export const quandoCasa = (i) => OBRA.trilha + (distancia(LARGADA, i) / LONGE) * OBRA.dura;
const quicar = (k) => (k >= 1 ? 1 : 1 + 2 ** (-9 * k) * Math.sin((k * 9 - 0.75) * 2.1));

// Devolve um cenário no formato que a Tela (mundo.js) sabe desenhar.
export function criarCampo() {
  const E = Math.min(2, Math.max(1, devicePixelRatio || 1)), mexidos = {}, natureza = espalhar(), fixos = [];
  const pinheiro = carimbo(90, 120, 45, 114, E * 1.2, desenharPinheiro), poste = carimbo(80, 140, 40, 134, E, desenharPoste);
  const enfeite = Object.fromEntries(Object.entries(ENFEITES).map(([nome, f]) => [nome, carimbo(64, 66, 32, 58, E * 1.2, f)]));
  for (const p of natureza.pinheiros) fixos.push(objeto(pinheiro, p.x, p.y, p.k));
  for (const p of natureza.postes) fixos.push(objeto(poste, p.x, p.y));
  for (const e of natureza.enfeites) fixos.push(objeto(enfeite[e.tipo], e.x, e.y, e.k));
  const [sino, , fogueira] = criarAtracoes(E, mexidos, { voo: null, gente: [], bolas: [] });
  fixos.push(levar(sino, SINO, LUGAR.S), levar(fogueira, FOGUEIRA, LUGAR.F), levar(criarBarraca(E), LOJA, LUGAR.L), levar(criarProvador(E), ADERECOS, LUGAR.A), levar(criarSalinha(E), MOVEIS, LUGAR.P));
  fixos.push(objeto(carimbo(220, 290, 110, 282, E, desenharArvore), ARVORE.x, ARVORE.y, 1, luzesArvore), ...cercar(E));
  let casinhas = [], nomes = '';

  const campo = {
    ...CAMPO, chao: pintarChao(natureza), objetos: [], falante: { x: 0, y: 0, balao: null, olhar: null }, falantes: {}, moedas: [], pinguim: null, mamulengo: null, ceu: null, mexidos, peao: 0.82,
    // Quem está jogando ganha uma casinha com o nome; as portas sem dono viram um pinheiro.
    morar(donos) { // [{ porta, nome }]
      const chave = JSON.stringify(donos); if (chave === nomes) return false;
      nomes = chave;
      casinhas = PORTAS.map((p, i) => { const d = donos.find((q) => q.porta === i); return d ? objeto(carimbo(200, 185, 100, 175, E, (c) => desenharCasa(c, { lote: i, nome: d.nome })), p.x, p.y, 1, luzesCasa) : objeto(pinheiro, p.x, p.y - 8, 1.25); });
      return true;
    },
    // extra: o Armando, que muda de lugar
    arrumar(...extra) { campo.objetos = [...fixos, ...casinhas, ...extra].sort((a, b) => a.y - b.y); },
  };
  campo.arrumar();
  // aoCair(objeto): para o som e a nevinha. Devolve { fazer(ms), acabar() }.
  campo.construir = (aoCair) => {
    const pronto = campo.chao, chao = pintarChao(natureza, true), c = chao.getContext('2d'), patches = [];
    // cada pedaço do chão pronto é recortado e colado por cima da neve na sua hora
    const mostrar = (x, y, rx, ry, t) => patches.push({ x, y, rx, ry, t });
    mostrar(TERRENO.x, TERRENO.y, TERRENO.rx + 30, TERRENO.ry + 45, 500);
    CASAS.forEach((k, i) => { for (const j of k.vai) { const q = CASAS[j], t0 = quandoCasa(i), t1 = Math.max(t0, quandoCasa(j)); for (let n = 0; n <= 5; n++) mostrar(k.x + ((q.x - k.x) * n) / 5, k.y + ((q.y - k.y) * n) / 5, 92, 82, t0 + ((t1 - t0) * n) / 5); } });
    const perto = (x, y) => CASAS.reduce((m, k, i) => { const d = Math.hypot(k.x - x, k.y - y); return d < m.d ? { d, i } : m; }, { d: 1e9, i: 0 }).i;
    // árvores do mato primeiro, da borda para dentro; o resto cai quando a trilha chega perto
    const quedas = new Map(campo.objetos.map((o) => {
      const x = (o.x0 + o.x1) / 2, grande = o.x1 - o.x0 > 130, mato = o.x1 - o.x0 < 130 && (o.y < 130 || o.y > CAMPO.altura - 40 || x < 60 || x > CAMPO.largura - 60);
      const t = Math.hypot(x - TERRENO.x, (o.y - TERRENO.y) * 2) < TERRENO.rx * 2.1 && o.y > TERRENO.y - TERRENO.ry - 30 && o.y < TERRENO.y + TERRENO.ry + 30 ? 700 + Math.abs(x - TERRENO.x) * 1.4 : mato ? (Math.abs(x - TERRENO.x) / TERRENO.x) * OBRA.mato : quandoCasa(perto(x, o.y)) + (grande ? 420 : 200);
      if (grande) mostrar(x, o.y, 250, 150, t);
      return [o, { t, x, grande, caiu: false }];
    }));
    patches.push({ x: GELO.x, y: GELO.y, rx: GELO.rx + 40, ry: GELO.ry + 40, t: quandoCasa(CASAS.findIndex((k) => k.parada === 'G')) });
    patches.sort((a, b) => a.t - b.t);
    let agora = 0;
    campo.chao = chao;
    campo.objetos = campo.objetos.map((o) => {
      const q = quedas.get(o);
      return { ...o, desenhar(cc, t) {
        const k = (agora - q.t) / 520; if (k < 0) return;
        if (k >= 1) { o.desenhar(cc, t); return; }
        const z = quicar(k), alto = q.grande ? (1 - Math.min(1, k * 2.4)) ** 2 * 260 : 0;
        cc.save(); cc.translate(q.x, o.y - alto); cc.scale(q.grande ? 1 + (1 - z) * 0.25 : z, z); cc.translate(-q.x, -o.y); o.desenhar(cc, t); cc.restore();
      } };
    });
    return {
      fazer(ms) {
        agora = ms;
        while (patches.length && patches[0].t <= ms) { const { x, y, rx, ry } = patches.shift(); c.save(); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.clip(); const l = Math.max(0, x - rx), a = Math.max(0, y - ry), w = Math.min(CAMPO.largura - l, rx * 2), h = Math.min(CAMPO.altura - a, ry * 2); c.drawImage(pronto, l, a, w, h, l, a, w, h); c.restore(); }
        for (const [o, q] of quedas) if (!q.caiu && ms > q.t + (q.grande ? 210 : 60)) { q.caiu = true; aoCair(o, q); }
      },
      acabar() { campo.chao = pronto; },
    };
  };
  return campo;
}
