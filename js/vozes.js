// VOZES — as falas dos lojistas gravadas por gente do grupo.
//
// Cada fala tem um código (S01, C05, T12...), o mesmo do documento de dublagem.
// Para uma gravação entrar no jogo:
//   1. salve o áudio como assets/vozes/S01.mp3
//   2. escreva S01 na lista GRAVADAS, aqui embaixo
//   3. escreva em LEGENDAS o que a pessoa diz, com o segundo de cada frase
// Fala que não está na lista continua com o balão e a vozinha de sílabas.
// Outras versões da mesma fala: S19b, S19c... O jogo escolhe a que está há mais
// tempo sem tocar.

import { baixarVoz, tocarVoz, conversar, tocar, calar } from './som.js';

const GRAVADAS = 'C01 C02 C03 C04 C05 C06 C07 C07b C08 C09 C09b C10 C11 C11b C12 C13 C13b C13c C14 C14b C14c C15 C15b C16 C16b C17 C17b C18 C18b C19 C19b C19c C20 C21 C21b C22 C22b'.split(' ').filter(Boolean);

const endereco = (nome) => new URL(`../assets/vozes/${nome}.mp3`, import.meta.url).href;
const versoes = (codigo) => (codigo ? GRAVADAS.filter((x) => x === codigo || x.slice(0, -1) === codigo) : []);
const ESPERA = 1200; // ms que a primeira fala aguarda o áudio chegar da internet

// Baixa de antemão as falas de um lojista: letra é C, S ou T.
export const prepararVozes = (letra) => { for (const x of GRAVADAS) if (x[0] === letra) baixarVoz(endereco(x)); };

// ---------- legendas ----------
// O que é dito em cada gravação, palavra por palavra: [segundo em que começa, frase].
// Para corrigir uma legenda, basta mudar o texto aqui.
const LEGENDAS = {
  C01: [[0, 'Ah, oi! Que bom que você chegou!'], [2.9, 'Vamos, entre!'], [4.2, 'Pode comprar qualquer coisa ou podemos só conversar.']],
  C02: [[0, 'Pode entrar, bem.'], [1.5, 'A loja é pequena, mas a gaveta é funda.']],
  C03: [[0, 'Ah, oi, bem! Pode entrar.'], [2.1, 'Escolhe qualquer coisa aí.']],
  C04: [[0, 'Oi, bem! Voltou rápido!'], [2.4, 'Já gastou tudo ou veio só ver a véia aqui?']],
  C05: [[0, 'Ah, boa compra!']],
  C06: [[0, 'Ah, bem, faltaram moedas.'], [2.3, 'Agora escuta a sua avó:'], [5.3, 'dá uma volta na rua e vê se você não encontra mais algumas.'], [9.4, 'Aí você volta aqui e compra.']],
  C07: [[0, 'Ah, bem, isso aí você já levou.'], [2.7, 'Tá esquecidinho?'], [4.2, '(risadinha)'], [5.4, 'Isso aí já é seu!']],
  C07b: [[0, 'Bem, esse você já levou.'], [2.2, 'Como você tá esquecidinho!']],
  C08: [[0, 'Prontinho, bem! Pode levar!']],
  C09: [[0, 'Prontinho. Agora já é seu.'], [2.6, 'Pode experimentar aqui na loja mesmo.'], [5.2, 'Só cuidado para não derrubar nada,'], [7.6, 'senão vai ter que pagar.']],
  C09b: [[0, 'Prontinho, bem, agora é todinho seu.'], [2.6, 'Pode experimentar aqui mesmo,'], [4.6, 'só não derruba nada, por favor.'], [6.8, 'Vai fazer uma bagunça.']],
  C10: [[0, 'Volte sempre!'], [1.6, 'E fecha a porta quando sair, porque a neve entra.']],
  C11: [[0, 'Ah, essa aí tem história.']],
  C11b: [[0, 'Ah, essa aí...'], [2.5, 'tem história.']],
  C12: [[0, 'Não, bem, esse não está à venda.'], [3.5, 'É de estimação.']],
  C13: [[0, 'Ah, bem, não me pergunte de onde veio não,'], [2.7, 'porque eu também não perguntei.']],
  C13b: [[0, 'Ah, não me pergunte de onde veio não.'], [2.4, 'Eu também não perguntei.']],
  C13c: [[0, 'Ah, bem, não me pergunte de onde veio não,'], [2.7, 'que eu também não perguntei.']],
  C14: [[0, 'Ah, bem, eu só tiro o pó.']],
  C14b: [[0, 'Ah, bem, eu só tiro o pó.']],
  C14c: [[0, 'Ah, bem, e eu só tiro o pó.']],
  C15: [[0, 'Ah, essa dá trabalho! Pode caprichar!']],
  C15b: [[0, 'Essa dá trabalho. Capriche!']],
  C16: [[0, 'Ah, bem, cuidado com a coluna, meu filho!'], [3.7, 'Você vai pegar uma hérnia de disco!']],
  C16b: [[0, 'Ah, bem, cuidado com a coluna!']],
  C17: [[0, 'Eu não entendo muito dessas coisas,'], [2.1, 'mas os jovens entendem, então eu costumo vender.']],
  C17b: [[0, 'É, bem, eu também não entendi muito bem,'], [2.4, 'mas se vende, pode comprar.']],
  C18: [[0, 'Depois dessa, ninguém discute.']],
  C18b: [[0, 'Depois dessa, ninguém discute.']],
  C19: [[0, '(risadinha)']],
  C19b: [[0, '(risadinha)']],
  C19c: [[0, '(risadinha)']],
  C20: [[0, 'Hum...'], [1.2, 'E aí, bem, vai levar o quê?']],
  C21: [[0, 'Ahá! Muito bem, bem!']],
  C21b: [[0, 'Ahá!']],
  C22: [[0, 'Ih...'], [1.3, 'Faltou moeda, bem.']],
  C22b: [[0, 'Ih, hoje não vai dar pra levar nada não, bem.']],
};
let mostrar = () => {}, relogios = [];
// Quem desenha a legenda se apresenta aqui: recebe a frase, ou null para apagar.
export const aoLegendar = (fn) => { mostrar = fn; };
function apagarLegenda() { relogios.forEach(clearTimeout); relogios = []; mostrar(null); }
function legendar(frases, ms) {
  apagarLegenda();
  relogios = frases.map(([s, frase]) => setTimeout(mostrar, s * 1000, frase));
  relogios.push(setTimeout(mostrar, ms + 250, null));
}

// ---------- não repetir ----------
// Lembra quando cada gravação tocou, para a loja não virar disco riscado.
const tocouEm = new Map(), DESCANSO = 40000; // ms até a mesma gravação poder voltar
const ultima = (nome) => tocouEm.get(nome) ?? -Infinity;
const maisDescansada = (lista) => { const cedo = Math.min(...lista.map(ultima)), iguais = lista.filter((x) => ultima(x) === cedo); return iguais[Math.floor(Math.random() * iguais.length)]; };
// Entre várias falas [texto, código], devolve a que está há mais tempo sem ser ouvida.
export function escolherFala(falas) {
  const quando = falas.map(([, codigo]) => { const v = versoes(codigo); return v.length ? Math.min(...v.map(ultima)) : -Infinity; });
  const cedo = Math.min(...quando), iguais = falas.filter((_, i) => quando[i] === cedo);
  return iguais[Math.floor(Math.random() * iguais.length)];
}

// ---------- falar ----------
// Uma fala por vez: a nova corta a que estiver no meio, com a legenda junto.
let atual = null, vez = 0, terminaEm = 0;
const RESPIRO = 160; // ms de silêncio depois de um corte, para uma fala não atropelar a outra
export function calarVoz() { vez++; calar(atual); atual = null; terminaEm = 0; apagarLegenda(); }

// Fala com a gravação ou, sem ela, com o som de reserva ou as sílabas.
//   texto: null = só a voz gravada interessa (sem ela, silêncio)
//   aoComecar(ms): avisa quanto dura, para mexer a boca do boneco
export async function falar({ codigo, texto, som, altura = 300, vol = 1, atraso = 0, aoComecar = () => {} }) {
  const espera = Math.max(atraso, performance.now() < terminaEm ? RESPIRO : 0);
  calarVoz();
  const minha = vez, opcoes = versoes(codigo), nome = maisDescansada(opcoes), frases = LEGENDAS[nome];
  if (nome && performance.now() - ultima(nome) < DESCANSO) { aoComecar(0); return; } // acabou de dizer isso: fica quieta, só a descrição muda
  const [gravacao] = await Promise.all([
    nome ? Promise.race([baixarVoz(endereco(nome)), new Promise((ok) => setTimeout(ok, ESPERA + espera, null))]) : null,
    espera ? new Promise((ok) => setTimeout(ok, espera)) : null,
  ]);
  if (minha !== vez) return; // enquanto baixava, já veio outra fala
  // sem a gravação (internet lenta), as sílabas dizem o que está na legenda
  const dito = frases?.map((f) => f[1]).join(' ') ?? texto;
  let ms = 0;
  if (gravacao) { ms = gravacao.duration * 1000; atual = tocarVoz(gravacao, { vol }); }
  else if (som) { atual = tocar(som, { vol: vol * 0.6 }); return; }
  else if (dito) { ms = Math.max(500 + dito.length * 38, frases ? frases.at(-1)[0] * 1000 + 1800 : 0); atual = conversar(altura, dito, { vol: vol * 0.75 }); }
  else return;
  if (nome) tocouEm.set(nome, performance.now());
  terminaEm = performance.now() + ms; aoComecar(ms);
  if (frases) legendar(frases, ms); // vale também com o som desligado
}
