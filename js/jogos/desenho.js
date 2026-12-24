// MÃO FIRME — copie o desenho do modelo. Ganha quem fizer mais parecido.
//
// COMO UM DESENHO GANHA NOTA: o modelo e o seu desenho viram uma fila de pontinhos
// à mesma distância um do outro. Aí são duas perguntas:
//   cobre    quanto do modelo tem um risco seu por perto? (faltou pedaço, cai)
//   preciso  quanto do seu risco está perto do modelo? (rabiscou a mais, cai)
// A nota junta as duas, então encher o papel de rabisco não adianta. Antes de
// medir, o seu desenho é centralizado e ajustado de tamanho: o que vale é a forma.
//
// Pela rede vai só o desenho pronto, uma vez por rodada. Cada navegador dá a nota
// de todos com a mesma conta, por isso ninguém precisa mandar nota.

import { escrever, FONTE } from '../podio.js';
import { tocar } from '../som.js';
import { emPontos } from './comum.js';
import { anotar, lerCaminho } from './pintura.js';

const RODADAS = 3, VER = 2600, RISCAR = 14000, CONFERIR = 2700, MOSTRA = 4700, VOLTA = VER + RISCAR + CONFERIR + MOSTRA;
const LADO = 1000, PASSO = 20, MAXIMO = 420;            // o papel mede 1000 x 1000; no máximo 420 pontos por desenho
const limitar = (v, a, b) => Math.max(a, Math.min(b, v)), suave = (x) => { const k = limitar(x, 0, 1); return k * k * (3 - 2 * k); };

// ---------- os modelos: listas de riscos ----------
const arco = (x, y, rx, ry, de, ate, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const a = de + ((ate - de) * i) / n; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });
const roda = (x, y, r, ry = r) => arco(x, y, r, ry, 0, Math.PI * 2);
const { PI } = Math;
export const MODELOS = [
  { // rodada 1: um risco só dá conta
    estrela: [Array.from({ length: 11 }, (_, i) => { const r = i % 2 ? 165 : 400, a = -PI / 2 + (i * PI) / 5; return [500 + Math.cos(a) * r, 530 + Math.sin(a) * r]; })],
    pinheiro: [[[500, 90], [680, 330], [590, 330], [760, 570], [640, 570], [830, 800], [170, 800], [360, 570], [240, 570], [410, 330], [320, 330], [500, 90]], [[430, 800], [430, 920], [570, 920], [570, 800]]],
    casinha: [[[200, 480], [200, 880], [800, 880], [800, 480]], [[110, 520], [500, 130], [890, 520]], [[420, 880], [420, 640], [580, 640], [580, 880]]],
    bengala: [[[640, 900], [640, 350], ...arco(490, 350, 150, 170, 0, -PI, 20), [340, 420], [440, 420], [440, 350], ...arco(490, 350, 50, 65, PI, PI * 2, 12), [540, 900], [640, 900]]],
  },
  { // rodada 2: mais curvas e partes separadas
    sino: [[[180, 760], [270, 660], [290, 470], ...arco(500, 400, 205, 230, PI, PI * 2, 22), [710, 470], [730, 660], [820, 760], [180, 760]], arco(500, 762, 80, 90, 0, PI, 16), roda(500, 120, 50)],
    meia: [[[330, 270], [330, 590], [220, 680], ...arco(290, 780, 100, 95, -PI * 0.8, -PI * 1.5, 14), [560, 870], [690, 760], [690, 270]], [[290, 120], [730, 120], [730, 270], [290, 270], [290, 120]]],
    vela: [[[390, 420], [390, 800], [610, 800], [610, 420], [390, 420]], [[500, 420], [500, 350]], [[500, 100], [570, 220], [560, 300], [500, 345], [440, 300], [430, 220], [500, 100]], arco(500, 800, 330, 110, 0, PI, 24), [[170, 800], [830, 800]]],
    peixe: [[...arco(430, 500, 310, 210, 0.45, PI * 2 - 0.45, 40), [890, 270], [840, 500], [890, 730], [709, 591]], roda(270, 440, 32), arco(330, 500, 130, 130, -0.8, 0.8, 12)],
  },
  { // rodada 3: a mais difícil, e de cabeça
    presente: [[[190, 460], [190, 890], [810, 890], [810, 460]], [[140, 330], [860, 330], [860, 460], [140, 460], [140, 330]], [[500, 330], [500, 890]], [[500, 330], [400, 170], [270, 140], [230, 230], [320, 310], [500, 330], [600, 170], [730, 140], [770, 230], [680, 310], [500, 330]]],
    boneco: [roda(500, 690, 230, 210), roda(500, 350, 145, 140), [[330, 235], [670, 235]], [[400, 235], [400, 80], [600, 80], [600, 235]], [[285, 610], [130, 470]], [[715, 610], [870, 470]]],
    caneca: [[[230, 330], [230, 800], [290, 880], [610, 880], [670, 800], [670, 330], [230, 330]], arco(670, 560, 170, 150, -PI / 2, PI / 2, 22), [[360, 270], [330, 210], [390, 150], [360, 80]], [[540, 270], [510, 210], [570, 150], [540, 80]]],
    treno: [[[140, 330], [230, 330], [270, 540], [560, 540], [640, 390], [860, 390], [820, 680], [240, 680], [140, 330]], [[110, 840], [800, 840], ...arco(800, 750, 95, 90, PI / 2, -PI / 2, 14)], [[330, 680], [330, 840]], [[700, 680], [700, 840]]],
  },
].map((nivel) => Object.values(nivel).map((riscos) => riscos.map((r) => r.map(([x, y]) => ({ x, y })))));

// ---------- a nota ----------
// Troca os pontos de cada risco por outros, todos à mesma distância.
export function pontilhar(riscos) {
  const pontos = [];
  for (const r of riscos) {
    if (!r.length) continue; pontos.push(r[0]); let falta = PASSO;
    for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i], d = Math.hypot(b.x - a.x, b.y - a.y); let s = falta; for (; s <= d; s += PASSO) pontos.push({ x: a.x + ((b.x - a.x) * s) / d, y: a.y + ((b.y - a.y) * s) / d }); falta = s - d; }
  }
  return pontos;
}
const moldura = (p) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of p) { a = Math.min(a, q.x); b = Math.min(b, q.y); c = Math.max(c, q.x); d = Math.max(d, q.y); } return { x: (a + c) / 2, y: (b + d) / 2, w: c - a, h: d - b }; };
// Em média, quanto os pontos de A têm um ponto de B por perto? 1 = colado, 0 = longe.
function perto(A, B) {
  let soma = 0;
  for (const p of A) { let m = 1e9; for (const q of B) { const d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2; if (d < m) m = d; } soma += limitar(1 - (Math.sqrt(m) - 12) / 68, 0, 1); }
  return soma / A.length;
}
// Devolve { nota: 0 a 100, k, x, y }; k, x e y dizem como encaixar o desenho no modelo.
export function avaliar(modelo, riscos) {
  const M = pontilhar(modelo), D = pontilhar(riscos); let melhor = { nota: 0, k: 1, x: 0, y: 0 };
  if (D.length < 6) return melhor;
  const m = moldura(M), d = moldura(D), k = limitar(Math.sqrt((m.w * m.h) / Math.max(1, d.w * d.h)), 0.6, 1.8);
  for (const j of [{ k: 1, x: 0, y: 0 }, { k: 1, x: m.x - d.x, y: m.y - d.y }, { k, x: m.x - d.x * k, y: m.y - d.y * k }]) { // do jeito que está, centralizado, ou centralizado e no tamanho certo
    const T = D.map((p) => ({ x: p.x * j.k + j.x, y: p.y * j.k + j.y })), cobre = perto(M, T), preciso = perto(T, M), nota = Math.round(100 * (cobre * preciso) ** 1.2);
    if (nota > melhor.nota) melhor = { nota, ...j };
  }
  return melhor;
}
// O desenho vira texto: 4 letras por ponto, e um ponto final entre os riscos.
export const guardar = (riscos) => riscos.map((r) => r.map(anotar).join('')).join('.');
export const abrir = (texto) => (typeof texto === 'string' && texto.length <= MAXIMO * 6 ? texto.split('.').map(lerCaminho).filter((r) => r.length) : []);

const rodadaEm = (t) => { const r = Math.min(RODADAS - 1, Math.floor(Math.max(0, t) / VOLTA)), s = Math.max(0, t) - r * VOLTA; return [r, s, s < VER ? 'ver' : s < VER + RISCAR ? 'riscar' : s < VER + RISCAR + CONFERIR ? 'conferir' : 'mostra']; };

export const desenho = {
  id: 'desenho', nome: 'Mão firme', dura: RODADAS * VOLTA, joystick: false, acao: '', placarCurto: true,
  regras: ['Aparece um desenho. Copie no seu papel, o mais parecido que der.', 'São 3 rodadas, cada uma com 14 segundos.', 'Na última o modelo some: é de cabeça!', 'Cada desenho ganha nota de 0 a 100. Rabiscar por cima tira pontos.'],
  toque: 'Desenhe com o dedo no papel.', teclado: 'Segure o botão do mouse e desenhe no papel.',
  formato: emPontos,
  capa(c, L, A, t) { mesa(c, L, A); const z = Math.min(L / 3.4, A * 0.62), f = ((t / 2600) % 1.4); MODELOS.forEach((n, i) => { const x = L * (0.2 + i * 0.3) - z / 2, y = A * 0.5 - z / 2; papel(c, x, y, z); riscar(c, n[0], x, y, z, ['#c8323a', '#2f7a4b', '#3a6fb0'][i], 7, Math.min(1, f)); }); },

  criar(arena) {
    const r = arena.sorteador(), modelos = MODELOS.map((n) => n[Math.floor(r() * n.length)]), n = arena.jogadores.length;
    const feitos = modelos.map(() => new Map()); // por rodada: quem -> { riscos, nota, k, x, y }
    let riscos = [], atual = null, area = null, botoes = [], etapaAntes = '', fechada = -1, repetir = 0, contei = -1;
    const quantos = () => riscos.reduce((s, q) => s + q.length, 0);
    const soma = (i, ate) => feitos.slice(0, ate).reduce((s, m) => s + (m.get(i)?.nota ?? 0), 0);
    function guardarRodada(k) { // acabou o tempo: o que está no papel é o que vale
      const limpos = abrir(guardar(riscos)); feitos[k].set(arena.eu, { riscos: limpos, ...avaliar(modelos[k], limpos) }); fechada = k; repetir = 3; atual = null;
    }
    const noPapel = (x, y) => ({ x: Math.round(((x - area.x) / area.z) * LADO), y: Math.round(((y - area.y) / area.z) * LADO) });
    const dentro = (p) => ({ x: limitar(p.x, 0, LADO), y: limitar(p.y, 0, LADO) });

    return {
      tocar(x, y, t) {
        if (rodadaEm(t)[2] !== 'riscar' || !area) return;
        const b = botoes.find((q) => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h);
        if (b) { tocar('gaveta', { vol: 0.4 }); if (b.id === 'tudo') riscos = []; else riscos.pop(); return; }
        const p = noPapel(x, y); if (p.x < -60 || p.y < -60 || p.x > LADO + 60 || p.y > LADO + 60 || quantos() >= MAXIMO) return;
        atual = [dentro(p)]; riscos.push(atual);
      },
      arrastar(x, y, t) {
        if (!atual || rodadaEm(t)[2] !== 'riscar') return;
        const p = dentro(noPapel(x, y)), u = atual.at(-1); if (Math.hypot(p.x - u.x, p.y - u.y) >= 13 && quantos() < MAXIMO) atual.push(p);
      },
      largar() { if (atual?.length === 1) riscos.pop(); atual = null; }, // só um toque não é risco
      passo(t) {
        const [k, , etapa] = rodadaEm(t);
        if (t <= 0) return;
        if (fechada < k - 1) guardarRodada(k - 1); // a aba ficou parada
        if (etapa + k !== etapaAntes) {
          etapaAntes = etapa + k;
          if (etapa === 'ver') { riscos = []; tocar('brilho'); }
          if (etapa === 'riscar') tocar('apito', { vol: 0.6 });
          if (etapa === 'conferir') tocar('pano', { vol: 0.7 });
          if (etapa === 'mostra') tocar(feitos[k].get(arena.eu)?.nota >= 70 ? 'estrela' : 'moeda');
        }
        if ((etapa === 'conferir' || etapa === 'mostra') && fechada < k) guardarRodada(k);
      },
      recado() { if (repetir < 1) return null; repetir--; return { r: fechada, d: guardar(feitos[fechada].get(arena.eu).riscos) }; }, // vai três vezes: um recado pode se perder
      receber(i, d) { if (!modelos[d.r] || feitos[d.r].has(i)) return; const q = abrir(d.d); feitos[d.r].set(i, { riscos: q, ...avaliar(modelos[d.r], q) }); },
      placar() { return arena.jogadores.map((_, i) => ({ i, v: soma(i, contei) })).sort((a, b) => b.v - a.v); },
      resultado() { if (fechada < RODADAS - 1) guardarRodada(RODADAS - 1); return { pontos: soma(arena.eu, RODADAS) }; },

      desenhar(c, L, A, t) {
        mesa(c, L, A);
        const [k, s, etapa] = rodadaEm(t), modelo = modelos[k], eu = arena.jogadores[arena.eu], decor = k === RODADAS - 1, e = arena.espaco();
        contei = etapa === 'mostra' ? k + 1 : k;
        const z = Math.min(A - 82, (L - e.recorteE - e.recorteD) * 0.5), x = (L - z) / 2, y = 72 + (A - 82 - z) / 2; area = { x, y, z };
        const titulo = { ver: decor ? 'Decore! Este modelo vai sumir.' : 'Olhe bem...', riscar: decor ? 'De cabeça!' : 'Copie o desenho', conferir: 'Comparando...', mostra: `Rodada ${k + 1} de ${RODADAS}` }[etapa];
        escrever(c, titulo, L / 2, 57, 17, '#ffe08a');
        if (etapa === 'mostra') { galeria(c, L, A, feitos[k], arena, modelo, e); return; }

        papel(c, x, y, z);
        const esq = e.recorteE + 8, lado = Math.min(x - esq - 18, 190, A * 0.42);
        if (etapa === 'ver') riscar(c, modelo, x, y, z, '#2b3a4a', 9, arena.calma ? 1 : s / 1300);
        if (etapa === 'riscar') {
          if (!decor) { // o modelo encolhe e vai para o lado do papel
            const f = arena.calma ? 1 : suave(s / 450), mz = z + (lado - z) * f, mx = x + ((x + esq - lado) / 2 - x) * f, my = y + (y + (z - lado) / 2 - y) * f; papel(c, mx, my, mz); riscar(c, modelo, mx, my, mz, '#2b3a4a', 13); if (f === 1) escrever(c, 'Modelo', mx + mz / 2, my - 12, 13, '#fff');
          }
          riscar(c, riscos, x, y, z, eu.cor, 11);
          const falta = 1 - (s - VER) / RISCAR; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(x, y + z + 1, z, 7, 4); c.fill(); c.fillStyle = falta < 0.25 ? '#ff7a6b' : '#ffd75e'; c.beginPath(); c.roundRect(x, y + z + 1, Math.max(7, z * falta), 7, 4); c.fill();
          const bx = x + z + 12, w = Math.min(118, L - e.recorteD - bx - 8); botoes = [['um', 'Desfazer'], ['tudo', 'Apagar tudo']].map(([id, nome], i) => ({ id, nome, x: bx, y: y + z - 100 + i * 52, w, h: 44 }));
          for (const b of botoes) { c.globalAlpha = riscos.length ? 1 : 0.45; c.fillStyle = '#f6ecd8'; c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 10); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; c.stroke(); escrever(c, b.nome, b.x + b.w / 2, b.y + b.h / 2 + 1, 14, '#123829', { borda: null }); } c.globalAlpha = 1;
          if (quantos() >= MAXIMO) escrever(c, 'Acabou o giz!', L / 2, y + 22, 16, '#ffd75e');
        }
        if (etapa === 'conferir') { // o seu desenho desliza para cima do modelo
          const f = feitos[k].get(arena.eu), g = s - VER - RISCAR, q = suave(g / 700); riscar(c, modelo, x, y, z, 'rgba(43,58,74,.38)', 30);
          if (f) { riscar(c, f.riscos, x, y, z, eu.cor, 10, 1, { k: 1 + (f.k - 1) * q, x: f.x * q, y: f.y * q }); escrever(c, String(Math.round(f.nota * suave((g - 500) / 1200))), x + z / 2, y + z - 26, 44, '#ffd75e'); }
        }
      },
    };
  },
};

// ---------- desenho ----------
// Pinta os riscos num quadrado de lado z. ate = quanto já apareceu (0 a 1).
function riscar(c, riscos, x, y, z, cor, grossura, ate = 1, j = { k: 1, x: 0, y: 0 }) {
  const e = z / LADO; let resta = ate >= 1 ? 1e9 : Math.floor(riscos.reduce((s, r) => s + r.length, 0) * Math.max(0, ate));
  c.save(); c.translate(x, y); c.scale(e, e); c.translate(j.x, j.y); c.scale(j.k, j.k); c.strokeStyle = cor; c.lineWidth = Math.max(grossura * 2, 2.6 / e) / j.k; c.lineCap = c.lineJoin = 'round';
  c.beginPath(); for (const r of riscos) { if (resta <= 0) break; r.slice(0, resta).forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); if (r.length === 1) c.lineTo(r[0].x + 1, r[0].y); resta -= r.length; } c.stroke(); c.restore();
}
function papel(c, x, y, z) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + 4, y + 6, z, z); c.fillStyle = '#fdfbf4'; c.fillRect(x, y, z, z); c.fillStyle = 'rgba(60,90,120,.09)'; for (let i = 1; i < 10; i++) { c.fillRect(x + (z * i) / 10, y, 1, z); c.fillRect(x, y + (z * i) / 10, z, 1); } }
function mesa(c, L, A) { c.fillStyle = '#8a5a34'; c.fillRect(0, 0, L, A); c.fillStyle = '#7d5030'; for (let y = 30; y < A; y += 58) c.fillRect(0, y, L, 3); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(0, 0, L, 48); }
// Todos os desenhos da rodada, do mais parecido para o menos.
function galeria(c, L, A, feitos, arena, modelo, e) {
  const lista = arena.jogadores.map((j, i) => ({ j, i, f: feitos.get(i) })).sort((a, b) => (b.f?.nota ?? -1) - (a.f?.nota ?? -1)), n = lista.length;
  const x0 = e.recorteE + 14, larg = L - x0 - e.recorteD - (n > 1 ? (A < 450 ? 106 : 188) : 14), alt = A - 82; let melhor = { z: 0 }; // o placar ao vivo mora na direita
  for (let cols = 1; cols <= n; cols++) { const lins = Math.ceil(n / cols), z = Math.min(larg / cols - 10, alt / lins - 24); if (z > melhor.z) melhor = { z, cols, lins }; }
  const { z, cols, lins } = melhor;
  lista.forEach(({ j, i, f }, q) => {
    const linha = Math.floor(q / cols), nesta = Math.min(cols, n - linha * cols), x = x0 + larg / 2 + ((q % cols) - (nesta - 1) / 2) * (z + 10) - z / 2, y = 76 + (alt - lins * (z + 24)) / 2 + linha * (z + 24);
    papel(c, x, y, z); riscar(c, modelo, x, y, z, 'rgba(43,58,74,.15)', 26); if (f) riscar(c, f.riscos, x, y, z, j.cor, 14, 1, f);
    if (!q && f?.nota || i === arena.eu) { c.strokeStyle = !q ? '#ffd75e' : '#fff'; c.lineWidth = 4; c.strokeRect(x, y, z, z); }
    escrever(c, f ? String(f.nota) : '...', x + z - 5, y + 13, Math.min(20, 9 + z * 0.09), f ? '#ffd75e' : '#fff', { alinhar: 'right' });
    c.save(); c.font = `700 12px ${FONTE}`; const cabe = Math.max(3, Math.floor(z / 7)); escrever(c, j.nome.length > cabe ? `${j.nome.slice(0, cabe - 1)}.` : j.nome, x + z / 2, y + z + 10, 12, '#fff'); c.restore();
  });
}
