// VOZES — as falas dos lojistas gravadas por gente do grupo.
//
// Cada fala tem um código (S01, C05, T12...), o mesmo do documento de dublagem.
// Para uma gravação entrar no jogo:
//   1. salve o áudio como assets/vozes/S01.mp3
//   2. escreva S01 na lista GRAVADAS, aqui embaixo
// Fala que não está na lista continua com o balão e a vozinha de sílabas.
// Duas versões da mesma fala: S19a e S19b (o jogo sorteia uma).

import { baixarVoz, tocarVoz, conversar, tocar, calar } from './som.js';

const GRAVADAS = ''.split(' ').filter(Boolean);

const endereco = (nome) => new URL(`../assets/vozes/${nome}.mp3`, import.meta.url).href;
const versoes = (codigo) => (codigo ? GRAVADAS.filter((x) => x === codigo || x.slice(0, -1) === codigo) : []);
const ESPERA = 1200; // ms que a primeira fala aguarda o áudio chegar da internet

// Baixa de antemão as falas de um lojista: letra é C, S ou T.
export const prepararVozes = (letra) => { for (const x of GRAVADAS) if (x[0] === letra) baixarVoz(endereco(x)); };

let atual = null, vez = 0; // uma fala por vez: a nova cala a anterior
export function calarVoz() { vez++; calar(atual); atual = null; }

// Fala com a gravação ou, sem ela, com o som de reserva ou as sílabas.
//   texto: null = só a voz gravada interessa (sem ela, silêncio)
//   aoComecar(ms): avisa quanto dura, para mexer a boca do boneco
export async function falar({ codigo, texto, som, altura = 300, vol = 1, atraso = 0, aoComecar = () => {} }) {
  calarVoz();
  const minha = vez, opcoes = versoes(codigo), nome = opcoes[Math.floor(Math.random() * opcoes.length)];
  const [gravacao] = await Promise.all([
    nome ? Promise.race([baixarVoz(endereco(nome)), new Promise((ok) => setTimeout(ok, ESPERA + atraso, null))]) : null,
    atraso ? new Promise((ok) => setTimeout(ok, atraso)) : null,
  ]);
  if (minha !== vez) return; // enquanto baixava, já veio outra fala
  if (gravacao) { atual = tocarVoz(gravacao, { vol }); aoComecar(gravacao.duration * 1000); }
  else if (som) atual = tocar(som, { vol: vol * 0.6 });
  else if (texto) { atual = conversar(altura, texto, { vol: vol * 0.75 }); aoComecar(500 + texto.length * 38); }
}
