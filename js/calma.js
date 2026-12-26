// CALMA — um lugar só decide se as animações rodam ou ficam paradas.
//
// Alguns aparelhos pedem "menos movimento" a todo site: é o que acontece quando
// os efeitos de animação do Windows estão desligados, às vezes sem a pessoa saber.
// A vila obedecia calada, e aí a neve, o envelope da premiação e a caminhada do
// vencedor sumiam. Agora as animações vêm ligadas para todos, quem estiver num
// aparelho assim recebe um aviso, e cada um escolhe no menu.

const CHAVE = 'vila-calma';
const ler = () => { try { return localStorage.getItem(CHAVE); } catch { return null; } };

// Quem importa `calma` enxerga sempre o valor de agora: se mudar aqui, muda lá.
export let calma = ler() === 'sim';
// O aparelho pede menos movimento e a pessoa ainda não escolheu nada.
export const vaiAvisar = () => ler() === null && matchMedia('(prefers-reduced-motion: reduce)').matches;

const marcar = () => document.documentElement.classList.toggle('calma', calma); // o CSS olha esta classe
export function mudarCalma(sim) {
  calma = sim; marcar();
  try { localStorage.setItem(CHAVE, sim ? 'sim' : 'nao'); } catch { /* vale até recarregar */ }
}
marcar();
