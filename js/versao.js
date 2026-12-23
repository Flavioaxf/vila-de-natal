// VERSÃO — garante que ninguém fique preso numa cópia antiga do site.
//
// O GitHub Pages manda o navegador guardar cada arquivo por 10 minutos. Logo
// depois de uma publicação, dava para alguém ficar sem as novidades ou, pior,
// com metade dos arquivos novos e metade velhos.
//
// A "versão" é a data que o servidor informa para o index.html: muda sozinha a
// cada publicação, sem número para lembrar de trocar. Se ela mudou, baixamos
// tudo de novo e só então abrimos a vila.

const CHAVE = 'vila-versao', RAIZ = new URL('../', import.meta.url);
const ler = (onde, k) => { try { return onde.getItem(k); } catch { return null; } };
const gravar = (onde, k, v) => { try { onde.setItem(k, v); return true; } catch { return false; } };

async function versaoNoAr() {
  try {
    const r = await fetch(new URL('index.html', RAIZ), { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(4000) });
    return r.ok ? r.headers.get('last-modified') : null;
  } catch { return null; } // sem rede: abre com o que tiver
}

// cache: 'reload' ignora a cópia guardada E a substitui. Os módulos são achados
// lendo os "import" de cada um, então não há lista de arquivos para manter.
async function baixarDeNovo() {
  const vistos = new Set();
  const baixar = async (url) => {
    if (vistos.has(url.href)) return;
    vistos.add(url.href);
    const r = await fetch(url, { cache: 'reload' });
    if (!r.ok || !url.pathname.endsWith('.js')) return;
    const imports = [...(await r.text()).matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)];
    await Promise.all(imports.map((m) => baixar(new URL(m[1], url))));
  };
  await Promise.all([location.pathname, 'index.html', 'css/style.css', 'js/versao.js', 'js/main.js'].map((u) => baixar(new URL(u, RAIZ))));
}

async function atualizar(versao) {
  await baixarDeNovo();
  gravar(sessionStorage, CHAVE, Date.now());
  if (gravar(localStorage, CHAVE, versao)) location.reload();
}

const atual = await versaoNoAr();
// a trava de 30 s impede recarregar sem parar se algo der errado
const recarregouAgora = Date.now() - Number(ler(sessionStorage, CHAVE)) < 30000;
if (atual && atual !== ler(localStorage, CHAVE) && !recarregouAgora) {
  await atualizar(atual).catch((e) => console.warn('Não atualizei:', e.message));
}
await import('./main.js');

// Quem deixou a aba aberta desde antes: avisa, mas não recarrega sozinho, para
// não interromper ninguém no meio de um presente.
let avisou = false;
async function conferir() {
  if (avisou || !atual || document.hidden) return;
  const nova = await versaoNoAr();
  if (!nova || nova === atual || avisou) return;
  avisou = true;
  const b = Object.assign(document.createElement('button'), { id: 'nova-versao', type: 'button', className: 'principal', textContent: 'A vila tem novidades. Atualizar' });
  b.onclick = () => { b.disabled = true; atualizar(nova).catch(() => location.reload()); };
  document.body.append(b);
}
setInterval(conferir, 180000);
document.addEventListener('visibilitychange', conferir);
