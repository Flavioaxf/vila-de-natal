// PRÊMIOS — o editor de categorias dentro do Painel do apresentador.
// Cada categoria tem nome, indicados (nome + imagem) e quem venceu. Dois ou mais
// marcados = empate, e todos levam o prêmio.
// "Importar" lê um arquivo .json com todas de uma vez:
//   [{ "categoria": "...", "indicados": [{ "nome": "...", "imagem": "data:...", "apelido": "..." }] }]
// (o apelido é opcional: liga a pessoa ao armário dela na vila)

import { api } from './api.js';
import { prepararImagem } from './imagem.js';

const $ = (id) => document.getElementById(id);

// ganchos: token(), dizer(texto), aoSalvar(), nomes() -> apelidos cadastrados
// Os vencedores de uma categoria. O banco antigo (e um .json) pode trazer só um.
const quemVenceu = (p) => p?.vencedores ?? (p?.vencedor ? [p.vencedor] : []);
const situacao = (n) => (n > 1 ? ` (empate de ${n})` : n ? '' : ' (sem vencedor)');

export function criarEditor(ganchos) {
  let lista = [], atual = 0, rascunho = null, sujo = false;

  async function carregar(manter = atual) {
    lista = (await api.listarPremios(ganchos.token())) ?? [];
    $('apelidos').replaceChildren(...ganchos.nomes().map((n) => new Option(n, n)));
    abrir(Math.min(manter, lista.length));
  }

  function abrir(i) {
    atual = i; sujo = false;
    const p = lista[i];
    rascunho = p ? structuredClone(p) : { categoria: '', indicados: [{ nome: '', imagem: null }, { nome: '', imagem: null }] };
    for (const x of rascunho.indicados) x.venceu = quemVenceu(p).includes(x.nome);
    $('premio-qual').replaceChildren(
      ...lista.map((x, n) => new Option(`${n + 1}. ${x.categoria}${situacao(quemVenceu(x).length)}`, n, false, n === i)),
      new Option('+ Nova categoria', lista.length, false, i === lista.length));
    $('premio-nome').value = rascunho.categoria;
    $('premio-apagar').hidden = !p;
    pintar();
  }

  function pintar() {
    $('premio-indicados').replaceChildren(...rascunho.indicados.map((ind, i) => {
      const li = document.createElement('li');
      const foto = document.createElement('label'); foto.className = 'premio-foto'; foto.title = 'Escolher imagem';
      const arquivo = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', className: 'escondido' });
      arquivo.setAttribute('aria-label', `Imagem de ${ind.nome || `indicado ${i + 1}`}`);
      foto.append(arquivo);
      if (ind.imagem) foto.append(Object.assign(new Image(), { src: ind.imagem, alt: '' })); else foto.append('+ foto');
      arquivo.onchange = async () => {
        if (!arquivo.files[0]) return;
        try { ind.imagem = await prepararImagem(arquivo.files[0]); sujo = true; ganchos.dizer(''); pintar(); }
        catch { ganchos.dizer('Este aparelho não abre esse tipo de imagem. Tire um print dela e use o print.'); }
      };
      const nome = Object.assign(document.createElement('input'), { value: ind.nome, maxLength: 60, placeholder: 'Indicado' });
      nome.setAttribute('list', 'apelidos'); nome.setAttribute('aria-label', `Nome do indicado ${i + 1}`);
      const marca = Object.assign(document.createElement('input'), { type: 'checkbox', checked: !!ind.venceu });
      nome.oninput = () => { ind.nome = nome.value.trim(); sujo = true; };
      marca.onchange = () => { ind.venceu = marca.checked; sujo = true; };
      const venceu = document.createElement('label'); venceu.className = 'premio-venceu'; venceu.append(marca, 'Venceu');
      const tirar = Object.assign(document.createElement('button'), { type: 'button', textContent: '×', title: 'Tirar indicado' });
      tirar.setAttribute('aria-label', `Tirar ${ind.nome || `indicado ${i + 1}`}`);
      tirar.onclick = () => { rascunho.indicados.splice(i, 1); sujo = true; pintar(); };
      li.append(foto, nome, venceu, tirar);
      return li;
    }));
    $('premio-mais').hidden = rascunho.indicados.length >= 15;
  }

  async function salvar(ordem, premio) {
    // o banco de antes do empate só entende "vencedor"; o novo prefere a lista
    const r = await api.salvarPremio(ganchos.token(), ordem, premio && { ...premio, vencedor: premio.vencedores[0] ?? null });
    if (!r.ok) throw Object.assign(new Error(r.erro), { doBanco: true });
  }
  // Trava os botões, mostra o erro e recarrega a lista no fim.
  async function tentar(fazer) {
    const botoes = document.querySelectorAll('#editor button, #editor select, #premio-importar');
    for (const b of botoes) b.disabled = true;
    try { ganchos.dizer(await fazer()); }
    catch (e) { console.error(e); ganchos.dizer(e.doBanco ? e.message : 'Não consegui salvar. Tente de novo.'); }
    finally { for (const b of botoes) b.disabled = false; }
  }

  const podeTrocar = () => !sujo || confirm('Há mudanças não salvas nesta categoria. Descartar?');
  $('premio-qual').onchange = () => { if (podeTrocar()) abrir(Number($('premio-qual').value)); else $('premio-qual').value = atual; };
  $('premio-nome').oninput = () => { rascunho.categoria = $('premio-nome').value.trim(); sujo = true; };
  $('premio-mais').onclick = () => { rascunho.indicados.push({ nome: '', imagem: null }); pintar(); $('premio-indicados').lastChild.querySelector('input:not([type])').focus(); };
  $('premio-salvar').onclick = () => tentar(async () => {
    // linhas totalmente vazias são ignoradas
    const linhas = rascunho.indicados.filter((x) => x.nome || x.imagem), vencedores = linhas.filter((x) => x.venceu).map((x) => x.nome);
    await salvar(atual + 1, { categoria: rascunho.categoria, vencedores, indicados: linhas.map(({ venceu, ...x }) => x) });
    await carregar(); await ganchos.aoSalvar();
    return 'Categoria salva.';
  });
  $('premio-apagar').onclick = () => {
    if (!confirm(`Apagar a categoria "${lista[atual].categoria}"?`)) return;
    tentar(async () => { await salvar(atual + 1, null); await carregar(Math.max(0, atual - 1)); await ganchos.aoSalvar(); return 'Categoria apagada.'; });
  };

  $('premio-importar').onchange = (ev) => {
    const arquivo = ev.target.files[0]; ev.target.value = '';
    if (!arquivo) return;
    tentar(async () => {
      let novas;
      try { novas = JSON.parse(await arquivo.text()); if (!Array.isArray(novas) || !novas.length) throw 0; }
      catch { throw Object.assign(new Error('Esse arquivo não tem uma lista de categorias.'), { doBanco: true }); }
      if (lista.length && !confirm(`Trocar as ${lista.length} categorias atuais pelas ${novas.length} do arquivo?`)) return '';
      const antigas = lista;
      for (const [i, n] of novas.entries()) {
        ganchos.dizer(`Importando ${i + 1} de ${novas.length}...`);
        const indicados = [];
        for (const x of n.indicados ?? []) indicados.push({ nome: x.nome, apelido: x.apelido, imagem: x.imagem ? await prepararImagem(await (await fetch(x.imagem)).blob()) : null });
        // se a categoria já existia com vencedores marcados, eles continuam
        const marcados = quemVenceu(n).length ? quemVenceu(n) : quemVenceu(antigas.find((a) => a.categoria === n.categoria));
        await salvar(i + 1, { categoria: n.categoria, vencedores: marcados.filter((v) => indicados.some((x) => x.nome === v)), indicados });
      }
      for (let i = antigas.length; i > novas.length; i--) await salvar(i, null);
      await carregar(0); await ganchos.aoSalvar();
      return `${novas.length} categorias importadas.`;
    });
  };

  return { carregar, podeFechar: podeTrocar };
}
