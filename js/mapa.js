// MAPA — onde fica cada coisa e como achar caminho entre elas.
// Aqui não há nenhum desenho (isso é o cenario.js): só posições e contas.

export const MUNDO = { largura: 2800, altura: 2050 };
export const PRACA = { x: 1400, y: 1000, rx: 420, ry: 280 };
export const TELAO = { x: 1400, y: 800, largura: 420 };
export const ARVORE = { x: 1400, y: 1070 };
export const ARMANDO = { x: 1655, y: 905 };

// ---------- terrenos ----------
// Fileiras de casas: "y" é a linha do chão da casa, "xs" os centros.
const FILEIRAS = [
  { y: 420,  xs: [300, 575, 850, 1125, 1400, 1675, 1950, 2225, 2500] },
  { y: 760,  xs: [240, 515, 790, 2010, 2285, 2560] },
  { y: 1140, xs: [240, 515, 790, 2010, 2285, 2560] },
  { y: 1510, xs: [240, 515, 790, 2010, 2285, 2560] },
  { y: 1850, xs: [300, 575, 850, 1125, 1675, 1950, 2225, 2500] },
];
// O terreno 0 é o mais perto da praça, o 1 o segundo mais perto, e assim por
// diante. Com pouca gente, a vila fica compacta em vez de espalhada.
export const TERRENOS = FILEIRAS
  .flatMap(({ y, xs }) => xs.map((x) => ({ x, y })))
  .sort((a, b) => distPraca(a) - distPraca(b));

function distPraca(t) { return Math.hypot(t.x - PRACA.x, (t.y - 60 - PRACA.y) * 1.25); }

// Sorteio com semente: parece aleatório, mas dá sempre a mesma sequência.
// Precisa ser assim para todos verem as árvores nos mesmos lugares.
export function sorteador(semente) {
  return () => {
    semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pegada de um objeto no chão, usada como obstáculo.
export const chao = (x, y, meiaLargura, fundo) => ({ x0: x - meiaLargura, x1: x + meiaLargura, y0: y - fundo, y1: y });

// Monta a vila a partir da lista de participantes [{ id, nome, lote }].
export function criarMapa(participantes) {
  const casas = participantes
    .filter((p) => TERRENOS[p.lote])
    .map((p) => ({ dono: p.id, nome: p.nome, lote: p.lote, ...TERRENOS[p.lote] }));
  const ocupados = new Set(casas.map((c) => c.lote));

  // Ruas só até a última casa ocupada de cada fileira.
  const ruas = [];
  const comCasa = FILEIRAS.map((f) => ({ y: f.y + 55, xs: casas.filter((c) => c.y === f.y).map((c) => c.x) })).filter((f) => f.xs.length);
  for (const f of comCasa) ruas.push([Math.min(...f.xs, PRACA.x), f.y, Math.max(...f.xs, PRACA.x), f.y]);
  if (comCasa.length) {
    const ys = comCasa.map((f) => f.y);
    ruas.push([PRACA.x, Math.min(...ys, PRACA.y), PRACA.x, Math.max(...ys, PRACA.y)]);
  }

  // Pinheiros: nas bordas do mundo e nos terrenos ainda vazios.
  const r = sorteador(2512);
  const pinheiros = [];
  const plantar = (x, y, tamanho) => pinheiros.push({ x: Math.round(x), y: Math.round(y), tamanho });
  for (let x = 20; x < MUNDO.largura; x += 85) {
    plantar(x + r() * 30, 90 + r() * 60, 0.9 + r() * 0.5);
    plantar(x + r() * 30, MUNDO.altura - 8 - r() * 22, 0.8 + r() * 0.4);
  }
  for (let y = 210; y < MUNDO.altura - 60; y += 95) {
    plantar(20 + r() * 50, y + r() * 30, 0.9 + r() * 0.5);
    plantar(MUNDO.largura - 20 - r() * 50, y + r() * 30, 0.9 + r() * 0.5);
  }
  TERRENOS.forEach((t, lote) => {
    if (ocupados.has(lote)) return;
    for (let i = 0; i < 4; i++) plantar(t.x - 90 + i * 60 + r() * 30, t.y - r() * 90, 0.8 + r() * 0.6);
  });

  const postes = [[1060, 880], [1740, 880], [1040, 1130], [1760, 1130], [1230, 1262], [1570, 1262]].map(([x, y]) => ({ x, y }));
  const bonecosDeNeve = [{ x: 1130, y: 1010 }];

  // Obstáculos: só a "pegada" no chão de cada coisa, não a altura toda.
  // Por isso dá para passar por trás de uma casa.
  const obstaculos = [
    ...casas.map((c) => chao(c.x, c.y, 76, 70)),
    ...pinheiros.map((p) => chao(p.x, p.y, 14, 12)),
    ...postes.map((p) => chao(p.x, p.y, 6, 6)),
    ...bonecosDeNeve.map((p) => chao(p.x, p.y, 24, 16)),
    chao(TELAO.x, TELAO.y, TELAO.largura / 2 + 8, 26),
    chao(ARVORE.x, ARVORE.y + 48, 118, 88), // a árvore e a pilha de presentes na frente dela
    chao(ARMANDO.x, ARMANDO.y, 34, 18),
  ];

  return { casas, ruas, pinheiros, postes, bonecosDeNeve, grade: criarGrade(obstaculos, MUNDO, 170) };
}

// Onde a pessoa aparece ao chegar: na praça, em frente à árvore.
export function lugarDeChegada(grade) {
  const x = PRACA.x + (Math.random() - 0.5) * 460, y = PRACA.y + 130 + Math.random() * 90;
  return centro(grade, celulaLivre(grade, celulaDe(grade, x, y)));
}

// ---------- achar caminho (A*) ----------
// O mundo vira um tabuleiro de quadradinhos: 1 = bloqueado, 0 = livre.
const CEL = 20;

// "topo" é até onde vai a parte de cima que não se pisa (pinheiros ou parede).
export function criarGrade(obstaculos, { largura, altura }, topo) {
  const cols = Math.ceil(largura / CEL), lins = Math.ceil(altura / CEL);
  const bloqueio = new Uint8Array(cols * lins);
  for (let l = 0; l < lins; l++) for (let c = 0; c < cols; c++) {
    const x = c * CEL + CEL / 2, y = l * CEL + CEL / 2;
    const fora = x < 40 || x > largura - 40 || y < topo || y > altura - 40;
    // a folga é a largura do boneco: ele não encosta a barriga na parede
    if (fora || obstaculos.some((o) => x > o.x0 - 18 && x < o.x1 + 18 && y > o.y0 - 8 && y < o.y1 + 12)) bloqueio[l * cols + c] = 1;
  }
  return { cols, lins, bloqueio };
}
function celulaDe(g, x, y) {
  const c = Math.min(g.cols - 1, Math.max(0, Math.floor(x / CEL)));
  const l = Math.min(g.lins - 1, Math.max(0, Math.floor(y / CEL)));
  return l * g.cols + c;
}
function centro(g, i) { return { x: (i % g.cols) * CEL + CEL / 2, y: Math.floor(i / g.cols) * CEL + CEL / 2 }; }

// Clicou dentro de uma parede? Usa o quadradinho livre mais próximo.
function celulaLivre(g, i) {
  if (!g.bloqueio[i]) return i;
  const a = centro(g, i); let melhor = i, menor = Infinity;
  for (let j = 0; j < g.bloqueio.length; j++) {
    if (g.bloqueio[j]) continue;
    const b = centro(g, j), d = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
    if (d < menor) { menor = d; melhor = j; }
  }
  return melhor;
}

// Dá para ir em linha reta de a até b sem bater em nada?
function caminhoLivre(g, a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6);
  for (let i = 1; i <= n; i++) {
    if (g.bloqueio[celulaDe(g, a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)]) return false;
  }
  return true;
}

// A*: explora primeiro os quadradinhos com menor (custo até aqui + distância em
// linha reta até o destino). Devolve a lista de pontos a visitar, sem o inicial.
export function acharCaminho(g, de, para) {
  const inicio = celulaLivre(g, celulaDe(g, de.x, de.y));
  const alvoBruto = celulaDe(g, para.x, para.y), alvo = celulaLivre(g, alvoBruto);
  const fim = alvo === alvoBruto ? { x: para.x, y: para.y } : centro(g, alvo);
  if (caminhoLivre(g, de, fim)) return [fim];

  const { cols, bloqueio } = g, total = bloqueio.length;
  const custo = new Float32Array(total).fill(Infinity);
  const veioDe = new Int32Array(total).fill(-1);
  const fechado = new Uint8Array(total);
  const h = (i) => Math.hypot((i % cols) - (alvo % cols), Math.floor(i / cols) - Math.floor(alvo / cols));
  const fila = new Heap();
  custo[inicio] = 0; fila.por(inicio, h(inicio));
  let perto = inicio; // se o alvo for inalcançável, vai até o mais perto dele

  while (fila.tamanho) {
    const i = fila.tirar();
    if (fechado[i]) continue;
    fechado[i] = 1;
    if (h(i) < h(perto)) perto = i;
    if (i === alvo) break;
    for (let dl = -1; dl <= 1; dl++) for (let dc = -1; dc <= 1; dc++) {
      // as bordas do mundo são sempre bloqueadas, então i±1 nunca "dá a volta"
      const j = i + dl * cols + dc;
      if (j === i || j < 0 || j >= total || bloqueio[j] || fechado[j]) continue;
      if (dl && dc && (bloqueio[i + dc] || bloqueio[i + dl * cols])) continue; // não corta quina
      const novo = custo[i] + (dl && dc ? Math.SQRT2 : 1);
      if (novo < custo[j]) { custo[j] = novo; veioDe[j] = i; fila.por(j, novo + h(j)); }
    }
  }

  const pontos = [];
  for (let i = perto; i !== -1; i = veioDe[i]) pontos.push(centro(g, i));
  pontos.reverse();
  if (perto === alvo) pontos.push(fim);

  // O A* anda em "escadinha". Pulamos todo ponto que dá para cortar em linha
  // reta: o andar fica natural e a mensagem de rede fica curtinha.
  const liso = []; let atual = de, k = 0;
  while (k < pontos.length) {
    let longe = k;
    for (let j = pontos.length - 1; j > k; j--) if (caminhoLivre(g, atual, pontos[j])) { longe = j; break; }
    atual = pontos[longe]; liso.push(atual); k = longe + 1;
  }
  return liso;
}

// Fila de prioridade: entrega sempre o item de menor nota, bem rápido.
class Heap {
  itens = []; notas = [];
  get tamanho() { return this.itens.length; }
  #troca(a, b) {
    [this.itens[a], this.itens[b]] = [this.itens[b], this.itens[a]];
    [this.notas[a], this.notas[b]] = [this.notas[b], this.notas[a]];
  }
  por(item, nota) {
    let i = this.itens.push(item) - 1; this.notas.push(nota);
    while (i > 0) { const pai = (i - 1) >> 1; if (this.notas[pai] <= this.notas[i]) break; this.#troca(i, pai); i = pai; }
  }
  tirar() {
    this.#troca(0, this.itens.length - 1);
    const item = this.itens.pop(); this.notas.pop();
    for (let i = 0; ;) {
      const e = 2 * i + 1, d = e + 1; let m = i;
      if (e < this.itens.length && this.notas[e] < this.notas[m]) m = e;
      if (d < this.itens.length && this.notas[d] < this.notas[m]) m = d;
      if (m === i) break; this.#troca(i, m); i = m;
    }
    return item;
  }
}
