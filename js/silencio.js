// SILÊNCIO — de quem (e do quê) esta pessoa não quer ouvir o som.
//
// Vale só neste navegador: silenciar alguém não avisa ninguém nem cala a pessoa para
// os outros. Só o som some; os gestos continuam aparecendo. Quem consulta isto é a
// sonoplastia.js, que decide quando cada som toca.

const CHAVE = 'vila-silencio';
export const silencio = { emotes: false, pessoas: new Set(), versao: 0 }; // versao muda a cada troca
try {
  const s = JSON.parse(localStorage.getItem(CHAVE)) ?? {};
  silencio.emotes = s.emotes === true;
  if (Array.isArray(s.pessoas)) silencio.pessoas = new Set(s.pessoas.map(Number).filter((id) => id > 0));
} catch { /* sem nada guardado: ouve todo mundo */ }

function guardar() {
  silencio.versao++;
  try { localStorage.setItem(CHAVE, JSON.stringify({ emotes: silencio.emotes, pessoas: [...silencio.pessoas] })); } catch { /* vale até recarregar */ }
}
export const mudo = (id) => silencio.pessoas.has(id);
export function calarPessoa(id, sim) { if (sim) silencio.pessoas.add(id); else silencio.pessoas.delete(id); guardar(); }
export function calarEmotes(sim) { silencio.emotes = sim; guardar(); }
