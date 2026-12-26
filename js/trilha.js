// TRILHA — o tabuleiro e as regras dele. Aqui não há desenho nem rede: só contas.
//
// A ideia que sustenta tudo: cada função recebe o estado e uma semente, e devolve
// SEMPRE a mesma resposta. Então o banco guarda pouca coisa (o estado, a semente
// da rodada e a jogada de cada um) e cada navegador calcula sozinho o resto:
// quanto deu o dado, por onde cada um andou, o que comprou e o que aconteceu na casa.
// É por isso que os doze veem a mesma cena sem ninguém mandar a cena pela rede.

import { sorteador } from './mapa.js';

export const PRECO = 10;      // biscoitos por uma estrela
export const MAXIMO = 2;      // estrelas que dá para levar de uma vez
export const COMECO = 10;     // biscoitos de quem começa
export const VOLTA = 5;       // ao passar pela árvore
export const FACES = 10;      // o dado vai de 1 a 10
export const RETA_FINAL = 2;  // nas últimas rodadas, verde e vermelha valem o dobro
export const APOSTA = 4, PREMIO_SINO = 10; // sino: põe 4; acertou, leva 10
export const PATINS = 3;      // casas de graça para quem corta pelo lago
export const DESCANSO = 2, TETO_DESCANSO = 10; // fogueira: biscoitos por passo que faltava, até o teto

// ---------- o mapa ----------
// O tabuleiro tem o próprio mapa, separado da vila. Cada trecho é um risco no chão
// ("pontos") e uma fila de letras espalhadas por ele a distâncias iguais.
//   minúscula = casa, gasta um passo: v verde, r vermelha, p presente, t trenó, m Mamulengo, e evento, i árvore
//   MAIÚSCULA = parada, não gasta passo: quem passa por ela para e decide se quer algo
// "vai" diz qual trecho vem depois. Dois destinos = bifurcação, na última casa do trecho.
export const CAMPO = { largura: 2360, altura: 1730 };
const T = [1180, 330], B = [1180, 1190], R = [2020, 805], A = [1180, 805];
const TRECHOS = {
  oeste: { vai: ['centro', 'leste'], pontos: [B, [400, 1190], [340, 1130], [340, 390], [400, 330], T], fim: true, letras: 'vvrAvpevmvvFptvrvepvrv' },
  // no alto: 0 = pelo meio (curto), 1 = pelas casas (longo)
  centro: { vai: ['arvore'], pontos: [T, A], letras: 'vLrp' },
  arvore: { vai: ['descida'], pontos: [A], letras: 'i' },
  descida: { vai: ['sul'], pontos: [A, B], letras: 'vmv' },
  sul: { vai: ['oeste'], pontos: [B], letras: 'v' },
  leste: { vai: ['ladeira', 'lago'], pontos: [T, [1960, 330], [2020, 390], R], fim: true, letras: 'pverSvptvmv' },
  // na direita: 0 = volta pelo meio, 1 = pela beira do lago
  ladeira: { vai: ['arvore'], pontos: [R, A], letras: 'vprPepv' },
  lago: { vai: ['sul'], pontos: [R, [2020, 1130], [1960, 1190], B], letras: 'vpvtGrepmv' },
  // O terreno de onde todos saem. Nenhum trecho leva para cá: quem saiu não volta.
  largada: { vai: ['sul'], pontos: [[1180, 1500]], letras: 'l' },
};
export const ROTULOS = { centro: ['Pelo meio', 'Curto, passa na loja e na árvore'], leste: ['Pelas casas', 'Longo, com o sino e mais presentes'], ladeira: ['Pela ladeira', 'Tem loja e volta para a árvore'], lago: ['Pelo lago', 'Tem trenó e atalho no gelo'] };

const NOMES = { v: 'verde', r: 'vermelha', p: 'presente', t: 'treno', m: 'mamulengo', e: 'evento', i: 'partida', l: 'largada' };
// PARADAS[letra] = { x, y }: onde fica o tapete. CASAS[i] = { x, y, tipo, trecho, vai: [próximas], parada }.
// O número da casa é a posição na lista; "parada" é a letra do tapete que vem logo depois dela.
export const PARADAS = {};
export const RISCOS = Object.values(TRECHOS).map((t) => t.pontos).filter((p) => p.length > 1); // o cenário pinta o caminho por aqui
export const CASAS = (() => {
  const lista = [], inicio = {};
  for (const [nome, { pontos, letras, fim }] of Object.entries(TRECHOS)) {
    inicio[nome] = lista.length;
    const lados = pontos.slice(1).map((q, i) => Math.hypot(q[0] - pontos[i][0], q[1] - pontos[i][1])), total = lados.reduce((a, b) => a + b, 0);
    [...letras].forEach((letra, n) => {
      let d = (total * (n + 1)) / (letras.length + (fim ? 0 : 1)), i = 0;
      while (i < lados.length - 1 && d > lados[i]) d -= lados[i++];
      const p = pontos[i], q = pontos[i + 1] ?? p, k = lados[i] ? d / lados[i] : 0;
      const lugar = { x: Math.round(p[0] + (q[0] - p[0]) * k), y: Math.round(p[1] + (q[1] - p[1]) * k) };
      if (letra === letra.toUpperCase()) { PARADAS[letra] = lugar; lista.at(-1).parada = letra; } else lista.push({ ...lugar, tipo: NOMES[letra], trecho: nome, parada: null });
    });
  }
  lista.forEach((k, i) => { k.vai = lista[i + 1]?.trecho === k.trecho ? [i + 1] : TRECHOS[k.trecho].vai.map((n) => inicio[n]); });
  return lista;
})();
export const PARTIDA = CASAS.findIndex((k) => k.tipo === 'partida');
export const LARGADA = CASAS.findIndex((k) => k.tipo === 'largada');
// Onde cada um espera no terreno da largada, na ordem de jogar: a fila começa perto da saída.
export const TERRENO = { x: CASAS[LARGADA].x, y: CASAS[LARGADA].y, rx: 360, ry: 145 };
export const ESPERA = [[4, -62], [5, 0], [6, 62]].flatMap(([n, dy], f) => Array.from({ length: n }, (_, i) => { const k = (i + 1) >> 1, lado = i % 2 ? 1 : -1; return { x: TERRENO.x + (n % 2 ? k * lado : (k + (i % 2 ? -0.5 : 0.5)) * lado) * [136, 138, 112][f], y: TERRENO.y + dy }; }));
const TRENOS = CASAS.flatMap((k, i) => (k.tipo === 'treno' ? [i] : []));

// ---------- as casinhas ----------
// Cada pessoa tem uma casinha com o nome na beira da trilha. É só cenário: todos saem da largada.
// A lista já vem embaralhada para, com pouca gente, ninguém ficar vizinho.
const norte = (x) => ({ x, y: 262 }), lado = (x, y) => ({ x, y });
export const PORTAS = [lado(176, 800), lado(2184, 800), norte(862), norte(1496), lado(176, 1050), lado(2184, 560), norte(440), norte(1920), lado(176, 560), norte(1284), lado(2184, 1050), norte(651), norte(1708), norte(1073)]
  .map((p) => ({ ...p, casa: CASAS.map((k, i) => ({ i, d: Math.hypot(k.x - p.x, k.y - (p.y > 300 ? p.y : p.y + 68)) })).sort((a, b) => a.d - b.d)[0].i }));

// Quantas casas faltam de "de" até "ate", pelo caminho mais curto.
// O mapa não muda, então a conta é feita uma vez e fica numa tabela.
const TABELA = CASAS.map((_, de) => {
  const linha = Array(CASAS.length).fill(Infinity); linha[de] = 0;
  for (let borda = [de], d = 1; borda.length; d++) { borda = borda.flatMap((i) => CASAS[i].vai).filter((i) => linha[i] === Infinity && (linha[i] = d)); }
  return linha;
});
export const distancia = (de, ate) => TABELA[de][ate];

// ---------- as lojas ----------
// Cada visita: um item ou nenhum. No bolso cabe um só, então comprar outro troca.
// "sozinha": não se usa, funciona quando precisar.
export const ITENS = {
  dobro: { nome: 'Dado em dobro', preco: 5, frase: 'Role dois dados de uma vez.' },
  certeiro: { nome: 'Dado certeiro', preco: 7, frase: 'Escolha o número que vai sair.' },
  surpresa: { nome: 'Caixa surpresa', preco: 3, frase: 'Um item qualquer. Só abre depois de pagar.' },
  botas: { nome: 'Botas ligeiras', preco: 3, frase: 'Ande 4 casas além do dado.' },
  cesta: { nome: 'Cesta grande', preco: 3, frase: 'Casa verde ou presente rende o triplo.' },
  cartola: { nome: 'Cartola', preco: 6, frase: 'Troque de lugar com quem estiver mais perto do Armando.' },
  assobio: { nome: 'Assobio do trenó', preco: 8, frase: 'O trenó deixa você 3 casas antes do Armando.' },
  pote: { nome: 'Pote de vidro', preco: 4, frase: 'Cada pessoa põe 1 biscoito nele.' },
  manta: { nome: 'Manta de lã', preco: 3, frase: 'Protege sozinha da próxima casa vermelha ou do Mamulengo.', sozinha: true },
};
export const LOJAS = {
  L: { nome: 'Loja da Dona Cômoda', itens: ['dobro', 'certeiro', 'surpresa'] },
  A: { nome: 'Barraca do Seu Cabideiro', itens: ['botas', 'cesta', 'cartola'] },
  P: { nome: 'Sala da Tia Poltrona', itens: ['assobio', 'pote', 'manta'] },
};

// ---------- o estado ----------
// { armando: casa, ev: último evento, dobra: o próximo minijogo paga em dobro,
//   gente: { id: { l porta, c casa, b biscoitos, e estrelas, i item no bolso,
//   g ganhos em minijogos, p passos, v verdes, r vermelhas, t trenós, q presentes, k compras } } }
const novato = (l, b = COMECO) => ({ l, c: LARGADA, b, e: 0, i: null, g: 0, p: 0, v: 0, r: 0, t: 0, q: 0, k: 0 });
// Uma cópia em que todo mundo existe. "ordem" é a ordem de chegada: ela decide a porta de
// cada um. Quem entra no meio ganha o mesmo que o mais pobre tem.
export function completar(estado, ordem, semente = 0) {
  const gente = {}, tem = Object.entries(estado?.gente ?? {}), pobre = tem.length ? Math.max(COMECO, Math.min(...tem.map(([, p]) => p.b))) : COMECO, usadas = new Set(tem.map(([, p]) => p.l));
  for (const [id, p] of tem) gente[id] = { ...p };
  let livre = 0;
  for (const id of ordem) if (!gente[id]) { while (usadas.has(livre)) livre++; usadas.add(livre); gente[id] = novato(livre, pobre); }
  return { armando: estado?.armando ?? primeiroLugar(sorteador(semente + 5)), ev: estado?.ev ?? '', dobra: !!estado?.dobra, gente };
}
// No começo ele fica longe: se fosse perto, metade ganharia uma estrela no primeiro dado.
function primeiroLugar(r) {
  const boas = CASAS.flatMap((k, i) => { const d = distancia(LARGADA, i); return k.tipo === 'verde' && d >= 10 && d <= 16 ? [i] : []; });
  return boas[Math.floor(r() * boas.length)];
}
// O Armando para numa casa verde que esteja no caminho de bastante gente: fica entre
// as quatro melhores, e nunca perto de onde ele estava nem no pedaço que o atalho do lago pula.
const ALCANCE = 11; // quantas casas à frente contam como "no caminho"
const PULADAS = (() => { let i = CASAS.findIndex((k) => k.parada === 'G'); return Array.from({ length: PATINS }, () => (i = CASAS[i].vai[0])); })();
function lugarDoArmando(r, antes, onde) {
  const notas = CASAS.flatMap((k, i) => {
    if (k.tipo !== 'verde' || PULADAS.includes(i) || (antes !== null && Math.min(distancia(antes, i), distancia(i, antes)) < 5)) return [];
    return [{ i, n: onde.filter((c) => { const d = distancia(c, i); return d >= 3 && d <= ALCANCE; }).length + r() * 0.9 }];
  });
  return notas.sort((a, b) => b.n - a.n)[Math.floor(r() * 4)].i;
}
// Uma casa n passos antes do Armando, voltando pelo caminho.
function antesDoArmando(armando, n) {
  let i = armando;
  for (; n > 0; n--) i = CASAS.findIndex((k) => k.vai.includes(i));
  return i;
}

// ---------- a caminhada de uma pessoa ----------
// A jogada é um texto curto com um algarismo por escolha, na ordem em que aparecem:
//   primeiro      0 = só o dado, 1 = usar o item do bolso
//   dado certeiro o número escolhido (0 vale 10)
//   bifurcação    0 ou 1
//   loja          0 = seguir, 1 a 3 = comprar aquele item
//   outra parada  0 = seguir, 1 = aceitar
// O que faltar vale 0. Com "aberta", em vez de supor 0 a conta para ali e devolve a
// pergunta: é assim que a tela anda um pedaço, pergunta, e continua de onde parou.
//
// Devolve { passos, dados, usou, pergunta, pessoa, casa }. "passos" é o roteiro da cena.
export function caminhar(estado, semente, id, jogada = '', aberta = false) {
  const p = { ...estado.gente[id] }, r = sorteDe(semente, id), sorte = sorteDe(semente + 41, id), passos = [], m = { passos, dados: [], usou: null, pergunta: null, pessoa: p, casa: p.c };
  let n = 0, comprou = false;
  const ler = (pergunta) => { if (n < jogada.length) return Number(jogada[n++]); if (aberta) m.pergunta = pergunta; return aberta ? null : 0; };
  const pronto = () => { m.casa = p.c; return m; };

  const comeco = ler({ tipo: 'inicio' }); if (comeco === null) return pronto();
  if (comeco === 1 && p.i && !ITENS[p.i].sozinha) { m.usou = p.i; p.i = null; }
  const um = () => 1 + Math.floor(r() * FACES);
  if (m.usou === 'certeiro') { const q = ler({ tipo: 'numero' }); if (q === null) return pronto(); m.dados = [q || 10]; } else m.dados = m.usou === 'dobro' ? [um(), um()] : [um()];
  let resta = m.dados.reduce((a, b) => a + b, 0) + (m.usou === 'botas' ? 4 : 0);
  passos.push({ dado: m.dados, usou: m.usou, resta });
  if (m.usou === 'assobio') { p.c = antesDoArmando(estado.armando, 3); p.t++; passos.push({ voo: p.c }); }

  const pisar = (casa, extra = {}) => { // chega a uma casa: a árvore e o Armando atendem quem só está passando
    p.c = casa; p.p++; passos.push({ casa, resta, ...extra });
    if (casa === PARTIDA) { p.b += VOLTA; passos.push({ volta: VOLTA }); }
    if (casa === estado.armando && !comprou && p.b >= PRECO) { const q = Math.min(MAXIMO, Math.floor(p.b / PRECO)); comprou = true; p.b -= PRECO * q; p.e += q; passos.push({ estrela: q }); }
  };
  while (resta > 0) {
    const { parada, vai } = CASAS[p.c];
    if (parada) {
      passos.push({ parada, resta });
      const loja = LOJAS[parada];
      if (loja) {
        if (!loja.itens.some((i) => ITENS[i].preco <= p.b)) passos.push({ pobre: true });
        else {
          const q = ler({ tipo: 'loja', parada, resta, biscoitos: p.b, bolso: p.i }); if (q === null) return pronto();
          const item = loja.itens[q - 1];
          if (item && ITENS[item].preco <= p.b) {
            const outros = Object.keys(ITENS).filter((i) => i !== 'surpresa'), veio = item === 'surpresa' ? outros[Math.floor(sorte() * outros.length)] : item;
            p.b -= ITENS[item].preco; p.i = veio; p.k++; passos.push({ compra: veio, preco: ITENS[item].preco, surpresa: item === 'surpresa' });
          }
        }
      } else if (parada === 'F') {
        const ganha = Math.min(TETO_DESCANSO, resta * DESCANSO), q = ler({ tipo: 'fogueira', resta, ganha }); if (q === null) return pronto();
        if (q === 1) { p.b += ganha; p.c = vai[0]; p.p++; m.descansou = true; passos.push({ descanso: ganha, casa: p.c }); break; } // sai do tapete, senão ganharia de novo na rodada seguinte
      } else if (parada === 'S') {
        if (p.b < APOSTA) passos.push({ pobre: true });
        else { const q = ler({ tipo: 'sino', resta }); if (q === null) return pronto(); if (q === 1) { const deu = sorte() < 0.5 ? PREMIO_SINO - APOSTA : -APOSTA; p.b += deu; passos.push({ sino: deu }); } }
      } else if (parada === 'G') {
        const q = ler({ tipo: 'lago', resta }); if (q === null) return pronto();
        if (q === 1) { let i = p.c; for (let k = 0; k < PATINS; k++) i = CASAS[i].vai[0]; p.c = i; p.p += PATINS; passos.push({ gelo: i, resta }); continue; }
      }
    }
    let q = 0;
    if (vai.length > 1) { q = ler({ tipo: 'rumo', casa: p.c, resta }); if (q === null) return pronto(); }
    resta--; pisar(vai[q === 1 ? 1 : 0]);
  }
  return pronto();
}
// Cada pessoa tem o próprio sorteio dentro da rodada.
const sorteDe = (semente, id) => sorteador((semente ^ Math.imul(Number(id) + 1, 2654435761)) | 0);

// ---------- os eventos ----------
// Quem para numa casa de evento mexe com a partida inteira. Um evento por rodada, e
// nunca o mesmo duas vezes seguidas. Cada um recebe o que precisa e anota o que fez em
// ev: ganhos { id: biscoitos }, itens { id: item }. Quem mudar de "c" muda de casa.
// Para criar outro: acrescente aqui e ele já entra no sorteio.
export const EVENTOS = {
  chuva: { nome: 'Chuva de biscoitos', frase: 'Todo mundo pega 3. Quem chamou a chuva pega 6.', faz({ ids, quem, ganhar }) { for (const id of ids) ganhar(id, id === quem ? 6 : 3); } },
  fornada: { nome: 'Fornada dupla', frase: 'O minijogo desta rodada paga em dobro!', faz({ estado }) { estado.dobra = true; } },
  ventania: { nome: 'Ventania', frase: 'O vento empurrou todo mundo 3 casas para a frente.', faz({ soltos, gente }) { for (const id of soltos) for (let k = 0; k < 3; k++) gente[id].c = CASAS[gente[id].c].vai[0]; } },
  ciranda: { nome: 'Ciranda', frase: 'Cada um foi parar no lugar de outra pessoa.', serve: ({ soltos }) => soltos.length > 2, faz({ soltos, gente }) { const casas = soltos.map((id) => gente[id].c); soltos.forEach((id, i) => { gente[id].c = casas[(i + 1) % casas.length]; }); } },
  vaquinha: { nome: 'Vaquinha', frase: 'Quem tem mais biscoitos deu 6 para quem tem menos.', serve: ({ ids, gente }) => new Set(ids.map((id) => gente[id].b)).size > 1,
    faz({ ids, gente, ganhar }) { const l = [...ids].sort((a, b) => gente[b].b - gente[a].b || a - b); ganhar(l.at(-1), -ganhar(l[0], -6)); } },
  mudanca: { nome: 'O Armando saiu correndo', frase: 'Ele lembrou de uma coisa e mudou de casa.', serve: ({ ultima }) => !ultima, faz({ ev }) { ev.muda = true; } },
  feira: { nome: 'Feira grátis', frase: 'Quem estava de bolso vazio ganhou um item.', serve: ({ ids, gente }) => ids.some((id) => !gente[id].i), faz({ ids, gente, ev, r }) { const l = ['dobro', 'certeiro', 'botas', 'cesta', 'manta']; for (const id of ids) if (!gente[id].i) ev.itens[id] = gente[id].i = l[Math.floor(r() * l.length)]; } },
};
const ATRASADO = 4; // já houve um evento nesta rodada: quem parou na casa leva biscoitos
function acontecer({ estado, ids, quem, r, ultima, ganhar }) {
  const { gente } = estado, ev = { nome: '', quem, ganhos: {}, itens: {}, muda: false, antes: Object.fromEntries(ids.map((id) => [id, gente[id].c])) }, soltos = ids.filter((id) => gente[id].c !== LARGADA);
  const mesa = { estado, gente, ids, soltos, quem, r, ultima, ev, ganhar(id, n) { const real = ganhar(id, n); if (real) ev.ganhos[id] = (ev.ganhos[id] ?? 0) + real; return real; } };
  const lista = Object.keys(EVENTOS).filter((k) => k !== estado.ev && (EVENTOS[k].serve?.(mesa) ?? true));
  ev.nome = estado.ev = lista[Math.floor(r() * lista.length)]; EVENTOS[ev.nome].faz(mesa);
  return ev;
}

// ---------- a rodada ----------
// jogaram: { id: jogada }. ausentes: quem sumiu faz tempo e fica parado.
// Devolve { gente: { id: caminhada + efeito }, estado, estrelas: [ids], evento, armando: { de, para } }.
export function rodar({ estado: bruto, semente, ordem, jogaram, ausentes = [], rodada, rodadas }) {
  const estado = completar(bruto, ordem, semente), { gente } = estado, ids = ordem.map(Number).sort((a, b) => a - b);
  const dobro = rodada > rodadas - RETA_FINAL ? 2 : 1, movimentos = {}, estrelas = [], naTrilha = (id) => gente[id].c !== LARGADA;
  const andam = ids.filter((id) => jogaram[id] !== undefined || !ausentes.includes(id));

  // 1. cada um anda por conta própria: nada aqui depende dos outros. É por isso que
  // dá para mostrar a caminhada na hora em que a pessoa joga, sem esperar a rodada fechar
  for (const id of andam) { const m = caminhar(estado, semente, id, jogaram[id] ?? ''); movimentos[id] = m; if (m.pessoa.e > gente[id].e) estrelas.push(id); }
  for (const id of andam) gente[id] = { ...movimentos[id].pessoa };

  // 2. a casa onde cada um parou, em ordem de cadastro
  let chamou = null; // quem parou primeiro numa casa de evento
  const ganhar = (id, n) => { const real = Math.max(-gente[id].b, n); gente[id].b += real; return real; };
  const voar = (id, para) => { gente[id].c = para; gente[id].t++; return para; };
  for (const id of andam) {
    const p = gente[id], m = movimentos[id], r = sorteDe(semente + 77, id), sorte = r(), { tipo } = CASAS[m.casa], cesta = m.usou === 'cesta' ? 3 : 1;
    if (m.descansou) { m.efeito = { tipo: 'descanso' }; continue; }
    if (p.i === 'manta' && (tipo === 'vermelha' || tipo === 'mamulengo')) { p.i = null; m.efeito = { tipo, manta: true }; }
    else if (tipo === 'verde') { p.v++; m.efeito = { tipo, n: ganhar(id, 3 * dobro * cesta) }; }
    else if (tipo === 'vermelha') { p.r++; m.efeito = { tipo, n: ganhar(id, -3 * dobro) }; }
    else if (tipo === 'treno') m.efeito = { tipo, para: voar(id, TRENOS[(TRENOS.indexOf(m.casa) + 1) % TRENOS.length]) };
    else if (tipo === 'presente') {
      p.q++;
      if (sorte < 0.34 || cesta > 1) m.efeito = { tipo, n: ganhar(id, 5 * cesta) };
      else if (sorte < 0.54) m.efeito = { tipo, n: ganhar(id, 8) };
      else if (sorte < 0.8) { if (p.i) m.efeito = { tipo, n: ganhar(id, 5) }; else { const l = ['dobro', 'botas', 'manta', 'certeiro']; p.i = l[Math.floor(r() * l.length)]; m.efeito = { tipo, item: p.i }; } }
      else m.efeito = { tipo, para: voar(id, antesDoArmando(estado.armando, 2 + Math.floor(r() * 3))) };
    } else if (tipo === 'mamulengo') {
      const outros = ids.filter((x) => x !== id), menor = Math.min(...outros.map((x) => gente[x].b));
      if (sorte < 0.42 && outros.length && p.b > 0) { // tira de um e esconde no bolso de quem tem menos
        const pobres = outros.filter((x) => gente[x].b === menor), quem = pobres[Math.floor(r() * pobres.length)], n = -ganhar(id, -5);
        gente[quem].b += n; m.efeito = { tipo, n: -n, quem };
      } else if (sorte < 0.76 && outros.some(naTrilha)) { // troca os dois de lugar (nunca com quem ainda está na largada)
        const l = outros.filter(naTrilha), quem = l[Math.floor(r() * l.length)]; [p.c, gente[quem].c] = [gente[quem].c, p.c]; m.efeito = { tipo, troca: quem };
      } else m.efeito = { tipo, n: ganhar(id, 7) };
    } else if (tipo === 'evento') { if (chamou === null) { chamou = id; m.efeito = { tipo }; } else m.efeito = { tipo, n: ganhar(id, ATRASADO) }; }
    else m.efeito = { tipo }; // a árvore: os biscoitos já entraram na passagem
  }
  // os dois itens que mexem com os outros ficam por último
  for (const id of andam) {
    const m = movimentos[id], outros = ids.filter((x) => x !== id);
    if (m.usou === 'pote') { let n = 0; for (const x of outros) if (gente[x].b > 0) { gente[x].b--; n++; } gente[id].b += n; m.pote = n; }
    if (m.usou === 'cartola') {
      const longe = (x) => distancia(gente[x].c, estado.armando), quem = outros.filter(naTrilha).sort((a, b) => longe(a) - longe(b) || a - b)[0];
      if (quem !== undefined && longe(quem) < longe(id)) { [gente[id].c, gente[quem].c] = [gente[quem].c, gente[id].c]; m.cartola = quem; } else { m.cartola = null; gente[id].b += ITENS.cartola.preco; } // já era o mais perto: devolve
    }
  }

  // por último, o evento: ele mexe com todo mundo, onde quer que cada um tenha parado
  const evento = chamou === null ? null : acontecer({ estado, ids, quem: chamou, r: sorteador(semente + 501), ultima: rodada >= rodadas, ganhar });

  // 3. vendeu estrela, ou já passou todo mundo? O Armando recolhe as coisas e muda de lugar
  // (quem ainda não tem estrela conta por três: ele prefere ir para onde essa pessoa vai passar)
  const de = estado.armando, onde = ids.flatMap((id) => Array(gente[id].e ? 1 : 3).fill(gente[id].c));
  if (rodada < rodadas && (evento?.muda || estrelas.length || !onde.some((c) => distancia(c, de) <= ALCANCE))) estado.armando = lugarDoArmando(sorteador(semente + 13), de, onde);
  return { gente: movimentos, estado, estrelas, evento, armando: { de, para: estado.armando } };
}

// O minijogo acabou: os biscoitos da colocação entram no tabuleiro.
export function pagar(bruto, ganhos, ordem) {
  const estado = completar(bruto, ordem), vezes = estado.dobra ? 2 : 1; estado.dobra = false;
  for (const [id, valor] of Object.entries(ganhos ?? {})) { const n = valor * vezes; if (estado.gente[id]) { estado.gente[id].b += n; estado.gente[id].g += n; } }
  return estado;
}
// Qual jogo vem agora: todos passam uma vez antes de algum repetir.
export function jogoDaRodada(n, rodada, jogos) {
  const r = sorteador(n * 131), fila = [];
  while (fila.length < rodada) {
    const l = [...jogos]; for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; }
    if (l.length > 1 && l[0] === fila.at(-1)) l.push(l.shift()); // nunca o mesmo duas vezes seguidas
    fila.push(...l);
  }
  return fila[rodada - 1];
}

// ---------- o fim ----------
// Moedas para as lojas da vila. Quem paga é o banco (09_final.sql): aqui é só para mostrar.
export const premioDe = (lugar) => [150, 100, 75][lugar - 1] ?? 50;
const SURPRESAS = [
  { campo: 'g', nome: 'Mão boa', frase: 'Quem mais ganhou biscoitos nos minijogos' },
  { campo: 'p', nome: 'Sola gasta', frase: 'Quem andou mais casas' },
  { campo: 'v', nome: 'Dedo verde', frase: 'Quem mais parou em casas verdes' },
  { campo: 'r', nome: 'Pé-frio', frase: 'Quem mais parou em casas vermelhas' },
  { campo: 't', nome: 'Cabeça nas nuvens', frase: 'Quem mais viajou de trenó' },
  { campo: 'k', nome: 'Sacola cheia', frase: 'Quem mais comprou nas lojas' },
  { campo: 'q', nome: 'Curiosidade', frase: 'Quem mais abriu presentes no caminho' },
];
// Três prêmios sorteados, e cada um vale uma estrela. Empatou, todos levam.
export function encerrar(bruto, semente, ids) {
  const estado = completar(bruto, ids), { gente } = estado, r = sorteador(semente + 31), lista = SURPRESAS.filter(({ campo }) => ids.some((id) => gente[id][campo] > 0)), premios = [];
  while (premios.length < 3 && lista.length) {
    const s = lista.splice(Math.floor(r() * lista.length), 1)[0], maior = Math.max(...ids.map((id) => gente[id][s.campo])), quem = ids.filter((id) => gente[id][s.campo] === maior);
    premios.push({ ...s, valor: maior, quem });
  }
  for (const { quem } of premios) for (const id of quem) gente[id].e++;
  return { premios, lugares: classificar(gente, ids) };
}
// Vale mais estrela; empatou em estrela, vale mais biscoito; empatou nos dois, dividem o lugar.
export function classificar(gente, ids) {
  const nota = (id) => gente[id].e * 10000 + gente[id].b;
  return [...ids].sort((a, b) => nota(b) - nota(a) || a - b).map((id) => ({ id, e: gente[id].e, b: gente[id].b, lugar: 1 + ids.filter((x) => nota(x) > nota(id)).length }));
}
