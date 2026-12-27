// MAPA — onde fica cada coisa e como achar caminho entre elas.
// Aqui não há nenhum desenho (isso é o cenario.js): só posições e contas.

export const MUNDO = { largura: 2800, altura: 2050 };
export const PRACA = { x: 1400, y: 1000, rx: 420, ry: 280 };
export const TELAO = { x: 1400, y: 800, largura: 420 };
export const ARVORE = { x: 1400, y: 1070 };
export const ARMANDO = { x: 1655, y: 905 };
// Atrações: ficam em pontos que nunca viram terreno de casa.
export const RENA = { x: 1040, y: 700 };
export const SINO = { x: 1760, y: 700 };
export const FOGUEIRA = { x: 1130, y: 1440 };
export const LAGO = { x: 1690, y: 1425, rx: 170, ry: 78 };
export const FOGOS = { x: 1265, y: 1700 };
export const NEVE = { x: 1135, y: 872 };
export const ARCO = { x: 1400, y: 1350, meia: 62 };
export const LOJA = { x: 1650, y: 1120 };
export const ADERECOS = { x: 1165, y: 1120 }; // a loja do Seu Cabideiro, do outro lado da árvore
export const MOVEIS = { x: 1105, y: 1305 }; // a loja da Tia Poltrona, entre a praça e a fogueira
export const CABANA = { x: 2692, y: 345 }; // no canto da floresta, longe de tudo
// O mural de recordações (mural.js), no canto de cima. Ocupa um terreno que ficou
// vago (LOTE_MURAL): por isso não há moeda embaixo dele.
export const MURAL = { x: 575, y: 412 }, LOTE_MURAL = 21;
// Pequenas referências (recantos.js), em pontos que nunca viram terreno nem tapam moeda.
// "chao" é a pegada: [meia largura, fundo].
export const RECANTOS = {
  toppers: { x: 1510, y: 1680, chao: [32, 14] }, tambor: { x: 970, y: 1440, chao: [24, 14] }, bruto: { x: 2290, y: 960, chao: [30, 16] },
  filosofo: { x: 2670, y: 1840, chao: [26, 14] }, danca: { x: 1810, y: 1660, chao: [36, 16] }, moto: { x: 1352, y: 1942, chao: [48, 18] }, // espiando entre dois pinheiros do sul
};
export const noGelo = (x, y) => ((x - LAGO.x) / LAGO.rx) ** 2 + ((y - LAGO.y) / LAGO.ry) ** 2 < 1;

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

// ---------- moedas ----------
// 70 comuns (valem 1) e 10 estrelas escondidas (valem 5). O número (id) é o que
// o banco guarda, então a posição de cada uma nunca pode depender de quantas
// casas existem: só usamos chão que jamais vira terreno.
export const MOEDAS = (() => {
  const r = sorteador(777), lista = [], pontos = [PRACA, RENA, SINO, FOGUEIRA, FOGOS, { x: 1130, y: 1010 }, ARCO, LOJA, ARMANDO, ARVORE, TELAO];
  const perto = (x, y, folga) => TERRENOS.some((t) => (Math.abs(x - t.x) < folga && y > t.y - 180 && y < t.y + 22) || (y > t.y + 34 && y < t.y + 76)); // casa, e a linha dos postes
  // As 45 primeiras vieram com a Dona Cômoda; as outras, com o Seu Cabideiro.
  // Em duas levas para que as antigas não mudassem de lugar.
  const espalhar = (total, distancia, folga) => { while (lista.length < total) {
    const x = Math.round(110 + r() * (MUNDO.largura - 220)), y = Math.round(225 + r() * (MUNDO.altura - 350));
    if (perto(x, y, folga) || pontos.some((p) => Math.hypot(x - p.x, (y - p.y) * 1.3) < 135) || Math.hypot((x - LAGO.x) / (LAGO.rx + 30), (y - LAGO.y) / (LAGO.ry + 25)) < 1) continue;
    if (Math.abs(x - TELAO.x) < 250 && y > 560 && y < 800) continue; // tapada pelo telão
    if (lista.some((m) => Math.hypot(x - m.x, y - m.y) < distancia)) continue;
    lista.push({ id: lista.length + 1, x, y, valor: 1 });
  } };
  espalhar(40, 120, 135);
  // no meio do gelo, atrás do telão, atrás da loja e em dois cantos da floresta
  [[LAGO.x, LAGO.y], [TELAO.x + 60, 745], [LOJA.x + 20, LOJA.y - 58], [118, 218], [MUNDO.largura - 118, MUNDO.altura - 78]].forEach(([x, y], i) => lista.push({ id: 41 + i, x, y, valor: 5 }));
  espalhar(75, 95, 155); // folga maior: nenhuma atrás de pinheiro
  // atrás da cabana, do provador e do Armando, atrás dos fogos e no canto de baixo
  [[CABANA.x - 4, 262], [ADERECOS.x - 8, ADERECOS.y - 62], [ARMANDO.x, ARMANDO.y - 40], [FOGOS.x, FOGOS.y - 42], [118, MUNDO.altura - 78]].forEach(([x, y], i) => lista.push({ id: 76 + i, x, y, valor: 5 }));
  return lista;
})();

// Pegada de um objeto no chão, usada como obstáculo.
export const chao = (x, y, meiaLargura, fundo) => ({ x0: x - meiaLargura, x1: x + meiaLargura, y0: y - fundo, y1: y });

// Monta a vila a partir da lista de participantes [{ id, nome, lote }].
export function criarMapa(participantes) {
  const casas = participantes
    .filter((p) => TERRENOS[p.lote])
    // se um dia o terreno do mural for de alguém, a casa vai para o último de todos
    .map((p) => ({ dono: p.id, nome: p.nome, lote: p.lote, ...TERRENOS[p.lote === LOTE_MURAL ? TERRENOS.length - 1 : p.lote] }));
  const ocupados = new Set([LOTE_MURAL, ...casas.map((c) => c.lote)]);

  const comCasa = FILEIRAS.map((f) => ({ y: f.y + 55, xs: casas.filter((c) => c.y === f.y).map((c) => c.x) })).filter((f) => f.xs.length);
  const caminhos = tracarCaminhos(casas, comCasa);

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
    for (let i = 0; i < 4; i++) {
      const x = t.x - 90 + i * 60 + r() * 30, y = t.y - r() * 90, tamanho = 0.8 + r() * 0.6;
      if (!noCaminho(caminhos, x, y, 26)) plantar(x, y, tamanho);
    }
  });

  // a floresta abre uma clareira para a cabana (some só com os pinheiros de lá)
  for (let i = pinheiros.length - 1; i >= 0; i--) if (Math.abs(pinheiros[i].x - CABANA.x) < 112 && pinheiros[i].y > 175 && pinheiros[i].y < CABANA.y + 85) pinheiros.splice(i, 1);

  const postes = [[1060, 880], [1740, 880], [1040, 1130], [1760, 1130], [1230, 1262], [1570, 1262], [MURAL.x - 142, MURAL.y + 14], [MURAL.x + 142, MURAL.y + 14]].map(([x, y]) => ({ x, y }));
  // e um poste entre cada par de casas vizinhas
  for (const f of comCasa) {
    const xs = [...f.xs].sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) {
      const x = (xs[i - 1] + xs[i]) / 2, y = f.y + 58;
      if (Math.hypot((x - PRACA.x) / (PRACA.rx + 60), (y - PRACA.y) / (PRACA.ry + 50)) > 1 && Math.abs(x - PRACA.x) > 70) postes.push({ x, y });
    }
  }
  const enfeites = espalharEnfeites({ casas, caminhos, postes, pinheiros });

  // Obstáculos: só a "pegada" no chão de cada coisa, não a altura toda.
  // Por isso dá para passar por trás de uma casa.
  const obstaculos = [
    ...casas.map((c) => chao(c.x, c.y, 76, 70)),
    ...pinheiros.map((p) => chao(p.x, p.y, 14, 12)),
    ...postes.map((p) => chao(p.x, p.y, 6, 6)),
    ...enfeites.filter((e) => e.tipo !== 'monte').map((e) => chao(e.x, e.y, 10, 8)),
    chao(NEVE.x, NEVE.y, 24, 16),
    chao(RENA.x - 4, RENA.y, 100, 26), chao(SINO.x, SINO.y, 50, 14), chao(FOGOS.x, FOGOS.y, 36, 20),
    chao(FOGUEIRA.x, FOGUEIRA.y + 10, 38, 26), chao(FOGUEIRA.x - 81, FOGUEIRA.y + 4, 20, 12), chao(FOGUEIRA.x + 81, FOGUEIRA.y + 4, 20, 12),
    chao(ARCO.x - ARCO.meia, ARCO.y, 7, 8), chao(ARCO.x + ARCO.meia, ARCO.y, 7, 8),
    chao(TELAO.x, TELAO.y, TELAO.largura / 2 + 8, 26),
    // a árvore e, na frente, a pilha de presentes. A largura deixa passar dos dois lados,
    // entre ela e as lojas: se aumentar, a passagem fecha e todos dão a volta na praça.
    chao(ARVORE.x, ARVORE.y + 2, 78, 42), chao(ARVORE.x, ARVORE.y + 48, 108, 46),
    chao(ARMANDO.x, ARMANDO.y, 34, 18), chao(LOJA.x, LOJA.y, 98, 38), chao(ADERECOS.x, ADERECOS.y, 78, 36), chao(MOVEIS.x, MOVEIS.y, 80, 34), chao(CABANA.x, CABANA.y, 62, 52), chao(MURAL.x, MURAL.y, 102, 14),
    ...Object.values(RECANTOS).map((p) => chao(p.x, p.y, ...p.chao)),
  ];

  const grade = criarGrade(obstaculos, MUNDO, 170);
  return { casas, caminhos, pinheiros, postes, enfeites, grade, esconderijos: escolherEsconderijos(pinheiros, grade) };
}

// As árvores do Mamulengo, na ordem em que ele passa: só as que dá para alcançar
// a pé, cada uma a uma corridinha da anterior. Sorteio com semente = igual para todos.
function escolherEsconderijos(pinheiros, grade) {
  const livre = (x, y) => !grade.bloqueio[celulaDe(grade, x, y)];
  const boas = pinheiros.filter((p) => p.y > 215 && p.y < MUNDO.altura - 70 && livre(p.x - 40, p.y + 8) && livre(p.x + 40, p.y + 8));
  const r = sorteador(9), rota = [];
  let atual = PRACA;
  while (boas.length && rota.length < 60) {
    const longe = (p) => Math.hypot(p.x - atual.x, p.y - atual.y);
    const perto = boas.filter((p) => longe(p) > 170 && longe(p) < 620);
    atual = perto.length ? perto[Math.floor(r() * perto.length)] : boas.reduce((a, b) => (longe(a) < longe(b) ? a : b));
    boas.splice(boas.indexOf(atual), 1); rota.push(atual);
  }
  return rota;
}

// ---------- caminhos ----------
// Cada caminho é uma fila de pontos { x, y, r }, onde r é a meia largura ali.
// O cenario.js pinta uma mancha em cada ponto; juntas, viram uma trilha de
// bordas irregulares, como a que se forma de tanto passar gente.
function trilha(pontos, r, { abre = 0, semente = 0 } = {}) {
  const lista = [];
  for (let i = 1; i < pontos.length; i++) {
    const p0 = pontos[i - 2] ?? pontos[i - 1], p1 = pontos[i - 1], p2 = pontos[i], p3 = pontos[i + 1] ?? p2;
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 9));
    for (let j = i === 1 ? 0 : 1; j <= n; j++) { // curva suave que passa por todos os pontos (Catmull-Rom)
      const t = j / n, f = (a, b, c, d) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
      lista.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]) });
    }
  }
  const fim = lista.length - 1;
  return lista.map((p, i) => ({ ...p, r: r * (1 + 0.1 * Math.sin(i * 0.31 + semente) + 0.07 * Math.sin(i * 0.83 + semente * 2)) + abre * Math.exp(-(fim - i) / 7) }));
}

function tracarCaminhos(casas, fileiras) {
  const { x: cx, y: cy } = PRACA, lista = [], onda = (x, y) => Math.sin(x / 118 + y) * 9;
  for (const { y, xs } of fileiras) for (const lado of [-1, 1]) {
    const doLado = xs.filter((x) => (x - cx) * lado > 0).sort((a, b) => (b - a) * lado); // da mais longe para a mais perto
    if (!doLado.length) continue;
    const pontos = [[doLado[0] + lado * 26, y - 8]];
    for (const x of doLado) pontos.push([x, y + onda(x, y)], [x - lado * 137, y + onda(x - 137, y)]);
    const naPraca = Math.abs(y - cy) < PRACA.ry - 40, sentido = y < cy ? 1 : -1;
    // fileira ao lado da praça: entra nela em curva. As outras: descem (ou sobem) até a rua do meio.
    const borda = cx + lado * PRACA.rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / PRACA.ry) ** 2));
    const limite = naPraca ? borda + lado * 40 : cx + lado * 215;
    while (pontos.length > 1 && (pontos.at(-1)[0] - limite) * lado < 0) pontos.pop();
    if (naPraca) pontos.push([borda + lado * 18, y + sentido * 8], [borda - lado * 60, y + sentido * 26]);
    else pontos.push([cx + lado * 185, y + sentido * 4], [cx + lado * 70, y + sentido * 42], [cx + lado * 6, y + sentido * 128]);
    lista.push(trilha(pontos, 27, { abre: 16, semente: y + lado }));
  }
  // a rua do meio serpenteia um pouco; para o sul vai sempre, por causa das atrações
  const ys = fileiras.map((f) => f.y), norte = Math.min(...ys, cy), sul = Math.max(...ys, 1690);
  if (norte < cy - PRACA.ry) lista.push(trilha([[cx, norte - 20], [cx + 10, norte + 90], [cx - 8, 660], [cx, 760]], 28, { abre: 14, semente: 3 }));
  lista.push(trilha([[cx - 10, sul + 10], [cx + 16, sul - 110], [cx - 14, 1500], [cx + 12, 1390], [cx, 1300], [cx, 1240]], 29, { abre: 20, semente: 5 }));
  // entrada de cada casa: um caminhinho torto da porta até a rua
  for (const c of casas) { const lado = c.lote % 2 ? 1 : -1; lista.push(trilha([[c.x, c.y + 2], [c.x + lado * 5, c.y + 26], [c.x + lado * 12, c.y + 58]], 15, { abre: 9, semente: c.lote })); }
  // até o mural: continua a rua de cima, da última casa para a esquerda
  const rua = 475, deCima = fileiras.find((f) => f.y === rua)?.xs.filter((x) => x < cx) ?? [], sai = Math.min(cx, ...deCima), ateMural = [];
  for (let x = sai; x > MURAL.x + 190; x -= 137) ateMural.push([x, rua + onda(x, rua)]);
  lista.push(trilha([...ateMural, [MURAL.x + 150, 482], [MURAL.x + 70, 466], [MURAL.x + 4, 452]], 24, { abre: 16, semente: 7 }));
  // trilhas até as atrações, terminando numa clareira de neve pisada
  const ate = (pontos, r = 15) => lista.push(trilha(pontos.reverse(), r, { abre: 10, semente: pontos[0][0] }));
  ate([[1130, 850], [1088, 800], [1082, 765], [1030, 728]]); ate([[1670, 850], [1706, 800], [1696, 755], [1690, 722]]);
  ate([[1398, 1500], [1330, 1512], [1262, 1488], [1200, 1484]], 17); ate([[1398, 1478], [1450, 1482], [1490, 1452], [1522, 1440]], 17);
  ate([[1196, 1200], [1212, 1262], [1186, 1326], [1112, 1334]], 16);
  ate([[1404, 1650], [1362, 1690], [1318, 1738], [1268, 1736]]);
  return lista;
}
export const CLAREIRAS = [{ x: FOGUEIRA.x, y: FOGUEIRA.y + 16, rx: 138, ry: 66 }, { x: RENA.x, y: RENA.y + 8, rx: 128, ry: 38 }, { x: SINO.x - 14, y: SINO.y + 6, rx: 86, ry: 32 }, { x: FOGOS.x, y: FOGOS.y + 16, rx: 66, ry: 34 }, { x: MOVEIS.x, y: MOVEIS.y + 18, rx: 112, ry: 30 }, { x: MURAL.x, y: MURAL.y + 26, rx: 158, ry: 44 }];

// O ponto (x, y) fica a menos de "folga" da beira de algum caminho?
export function noCaminho(caminhos, x, y, folga = 0) {
  return caminhos.some((k) => k.some((p) => Math.abs(p.x - x) < 90 && Math.hypot(p.x - x, p.y - y) < p.r + folga));
}

// O chão em (x, y) é de neve fofa, daquela que marca o pé? Praça, trilhas e
// clareiras são de chão batido, e no lago só há gelo.
export function temNeve({ caminhos }, x, y) {
  const dentro = (o, folga) => ((x - o.x) / (o.rx + folga)) ** 2 + ((y - o.y) / (o.ry + folga)) ** 2 < 1;
  return !dentro(PRACA, 14) && !dentro(LAGO, 12) && !CLAREIRAS.some((k) => dentro(k, 0)) && !noCaminho(caminhos, x, y, 8);
}

// Preenche os vazios com enfeites pequenos. Sorteia pontos e joga fora os que
// cairiam em cima de rua, casa, atração ou outro enfeite.
function espalharEnfeites({ casas, caminhos, postes, pinheiros }) {
  const r = sorteador(1225), lista = [], TIPOS = ['arbusto', 'arbusto', 'bengala', 'pedra', 'monte', 'toco', 'neve'];
  const atracoes = [RENA, SINO, FOGUEIRA, FOGOS, LAGO, CABANA, MOVEIS, MURAL];
  for (let i = 0; i < 1500 && lista.length < 90; i++) {
    const x = 90 + r() * (MUNDO.largura - 180), y = 250 + r() * (MUNDO.altura - 320), tipo = TIPOS[Math.floor(r() * TIPOS.length)], k = r();
    const livre = Math.hypot((x - PRACA.x) / (PRACA.rx + 50), (y - PRACA.y) / (PRACA.ry + 45)) > 1
      && !noCaminho(caminhos, x, y, 30)
      && !casas.some((c) => Math.abs(x - c.x) < 125 && y > c.y - 175 && y < c.y + 70)
      && !atracoes.some((a) => Math.abs(x - a.x) < 200 && Math.abs(y - a.y) < 105)
      && !Object.values(RECANTOS).some((a) => Math.abs(x - a.x) < 120 && y > a.y - 110 && y < a.y + 60)
      && !MOEDAS.some((m) => Math.hypot(x - m.x, (y - m.y) * 1.4) < 60)
      && ![...postes, ...pinheiros, ...lista].some((p) => Math.hypot(x - p.x, (y - p.y) * 1.4) < 72);
    if (livre) lista.push({ x: Math.round(x), y: Math.round(y), tipo, tamanho: 0.85 + k * 0.4 });
  }
  return lista;
}

// Onde a pessoa aparece ao chegar: na praça, em frente à árvore.
export function lugarDeChegada(grade) {
  const x = PRACA.x + (Math.random() - 0.5) * 460, y = PRACA.y + 130 + Math.random() * 90;
  return centro(grade, celulaLivre(grade, celulaDe(grade, x, y)));
}

// ---------- achar caminho (A*) ----------
// O mundo vira um tabuleiro de quadradinhos: 1 = bloqueado, 0 = livre.
// Com 10 de lado, ainda se acha passagem num vão estreito entre duas coisas.
const CEL = 10;

// "topo" é até onde vai a parte de cima que não se pisa (pinheiros ou parede).
export function criarGrade(obstaculos, { largura, altura }, topo) {
  const cols = Math.ceil(largura / CEL), lins = Math.ceil(altura / CEL);
  const bloqueio = new Uint8Array(cols * lins);
  for (let l = 0; l < lins; l++) for (let c = 0; c < cols; c++) {
    const x = c * CEL + CEL / 2, y = l * CEL + CEL / 2;
    const fora = x < 40 || x > largura - 40 || y < topo || y > altura - 40;
    // a folga é a largura do boneco: ele não encosta a barriga na parede
    if (fora || obstaculos.some((o) => x > o.x0 - 14 && x < o.x1 + 14 && y > o.y0 - 8 && y < o.y1 + 12)) bloqueio[l * cols + c] = 1;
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
export function caminhoLivre(g, a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4);
  for (let i = 1; i <= n; i++) {
    if (g.bloqueio[celulaDe(g, a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)]) return false;
  }
  return true;
}

// Joystick: até onde dá para ir, em linha reta, nesta direção? Encostou numa
// parede de lado, desliza por ela em vez de travar. null = não há para onde ir.
export function seguirDirecao(g, de, angulo, alcance = 520) {
  const aqui = celulaDe(g, de.x, de.y);
  if (g.bloqueio[aqui]) return centro(g, celulaLivre(g, aqui)); // parou colado em algo: primeiro desencosta
  for (const desvio of [0, 0.35, 0.7, 1]) {
    let melhor = null, maior = 14;
    for (const a of desvio ? [angulo + desvio, angulo - desvio] : [angulo]) {
      let d = 0; const cx = Math.cos(a), cy = Math.sin(a);
      while (d < alcance && !g.bloqueio[celulaDe(g, de.x + cx * (d + 4), de.y + cy * (d + 4))]) d += 4;
      if (d >= maior) { maior = d; melhor = { x: de.x + cx * d, y: de.y + cy * d }; }
    }
    if (melhor) return melhor;
  }
  return null;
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
