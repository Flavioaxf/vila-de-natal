// NOITE — em que etapa a festa está, o que cada um vê e os botões do apresentador.
//
// Caminho de um clique do apresentador:
//   1. o botão chama noite_acao no banco, que confere se ele é organizador;
//   2. deu certo, ele avisa os outros navegadores: "a noite mudou";
//   3. cada um pergunta ao banco noite_estado e redesenha a própria tela.
// O aviso não carrega conteúdo. Mesmo um aviso falso não revela nem muda nada.
// Se um aviso se perder, uma pergunta a cada 15 s põe todos em dia.

import { api } from './api.js';
import { Palco, VENCEU, EMPATE, CARTAO, FINAL } from './palco.js';
import { criarEditor } from './premios.js';
import { carregar } from './imagem.js';
import { normalizarAvatar } from './avatar.js';
import { normalizarEmbrulho } from './presente.js';
import { tocar, SOME_NOS_CREDITOS } from './som.js';

const $ = (id) => document.getElementById(id);
const ETAPAS = { chegada: 'Chegada', sorteio: 'Sorteio na árvore', embrulho: 'Hora de embrulhar', abertura: 'Abertura dos presentes', premiacao: 'Premiação', creditos: 'Créditos e tabuleiro', festa: 'Festa livre' };
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// ganchos (o que a noite pede ao main.js):
//   token(), nomes() -> apelidos cadastrados, online() -> [{id, nome}], avisarTodos(versao), irPara('casa' | 'arvore' | 'levar'),
//   emCasa(), presenteOnde() -> null | 'dentro' | 'mao' | 'arvore', aoMudarSorteio(), aoMudarArvore(),
//   abrirTabuleiro() -> true se abriu
const EQUIPE = [['Apresentação', 'Armando'], ['Objetos de cena', 'Dona Cômoda'], ['Figurino', 'Seu Cabideiro'], ['Conforto da plateia', 'Tia Poltrona'],
  ['Dublê de gelo', 'O pinguim'], ['Reflexões', 'Alguém embaixo de uma árvore'], ['Luzes que apagaram sozinhas', 'Não foi o Mamulengo']];
const ORGANIZACAO = ['Flávio de Aguiar', 'Ian Sarinho'];
// Quem emprestou a voz e quem fez a música: [personagem ou papel, nome]. Com o nome
// vazio (''), a linha não aparece nos créditos.
const VOZES = [['Dona Cômoda', 'Marina Ívina'], ['Seu Cabideiro', 'Alan Vicente'], ['Tia Poltrona', 'Júlia Isabela'], ['O Filósofo', 'Hígor Vinícius'], ['O dançarino', 'Ian Sarinho']];
const MUSICA = [['Tema da vila', 'Vinicius Gomes']];

// Categorias com um troféu só delas: [um pedaço do nome da categoria, tipo do troféu em trofeu.js].
const ESPECIAIS = [[/funcion[aá]rio do ano/i, 'protecao']];

export function criarNoite(ganchos) {
  const palco = new Palco();
  let ultimoSegundo = -1, jaCorria = false; // para o tique-taque do fim do tempo
  let e = null, vivo = true, emCurso = null, repetir = false, diferenca = 0;
  let fechado = null;           // cena que a pessoa preferiu esconder
  let tirei = null, abertura = null, cartela = null, ocupado = false;
  let creditos = null, conduzo = false, fimDosCreditos = 0; // conduzo: fui eu que apertei o botão dos créditos

  // ===================== estado =====================
  // Pedidos que chegam durante uma pergunta viram mais uma volta no fim dela.
  // Quem espera (await) só segue com o estado mais novo em mãos.
  function atualizar() {
    if (emCurso) { repetir = true; return emCurso; }
    emCurso = (async () => {
      do {
        repetir = false;
        try {
          const novo = await api.noiteEstado(ganchos.token());
          if (vivo && novo && !(e && novo.versao < e.versao)) aplicar(novo);
        } catch (erro) { console.warn('Sem as etapas da noite:', erro.message); }
      } while (repetir && vivo);
      emCurso = null;
    })();
    return emCurso;
  }

  function aplicar(novo) {
    const antes = e; e = novo;
    if (antes && antes.etapa !== e.etapa && !['premiacao', 'creditos'].includes(e.etapa)) tocar('anuncio'); // esses dois já têm a sua fanfarra
    diferenca = novo.agora - Date.now(); // relógio do servidor menos o deste aparelho
    if (antes && (antes.sorteio_n !== e.sorteio_n || (e.mudou && !antes.mudou))) { tirei = null; ganchos.aoMudarSorteio(); }
    if (antes && (antes.abertos !== e.abertos || antes.na_arvore !== e.na_arvore || antes.sorteio_n !== e.sorteio_n)) ganchos.aoMudarArvore();
    if (antes?.etapa === 'creditos' && e.etapa !== 'creditos') { creditos = null; conduzo = false; clearTimeout(fimDosCreditos); }
    // só anima o que aconteceu com a pessoa olhando
    pintar(!!antes && antes.versao !== e.versao);
  }

  function pintar(animar) {
    pintarFaixa(); pintarControle();
    if ($('painel').open) { pintarPessoas(); pintarFases(); }
    const cena = montarCena();
    if (!cena || cena.chave === fechado) { palco.esconder(); $('abrir-palco').hidden = !cena; return; }
    fechado = null; $('abrir-palco').hidden = true;
    palco.mostrar(cena, animar);
    $('palco-fechar').hidden = !!cena.discurso; // durante o discurso, a tela é de quem ganhou
    if (e.etapa !== 'sorteio') $('palco-acao').hidden = true;
  }

  // ===================== qual cena está no palco =====================
  function montarCena() {
    if (e.etapa === 'premiacao') {
      const p = e.premio;
      if (!p) return { chave: 'awards', tipo: 'mestre', teatro: true, titulo: 'Armário Awards', legenda: 'A cerimônia já vai começar.' };
      const base = { teatro: true, sobre: `Categoria ${p.n} de ${e.premios}`, titulo: p.categoria };
      // enquanto as imagens baixam, a cortina fica fechada
      if (cartela?.v !== p.v || cartela.n !== p.n) { buscarCartela(p); return { ...base, chave: `p${p.n}c`, tipo: 'vazio', cortinaFechada: true }; }
      if (!p.revelado) return { ...base, chave: `p${p.n}${p.v}`, tipo: 'vazio', fecharCortina: true, indicados: cartela.lista, legenda: cartela.lista.length ? 'Os indicados são...' : '' };
      // mais de um vencedor = empate: primeiro o susto, depois sobem todos
      const vencedores = (p.vencedores ?? [{ nome: p.vencedor, avatar: p.avatar }]).map((v) => ({ nome: v.nome, avatar: v.avatar && normalizarAvatar(v.avatar), foto: cartela.lista.find((x) => x.nome === v.nome)?.foto }));
      const empate = vencedores.length > 1, nomes = new Intl.ListFormat('pt-BR').format(vencedores.map((v) => v.nome));
      return { ...base, chave: `p${p.n}r`, tipo: 'vencedor', discurso: true, vencedores, trofeu: ESPECIAIS.find(([nome]) => nome.test(p.categoria))?.[1], legenda: 'E o Armário vai para...',
        depois: empate ? [{ ms: VENCEU, legenda: 'Deu empate!', destaque: true }, { ms: VENCEU + EMPATE, legenda: nomes, destaque: true, juntos: true }] : [{ ms: VENCEU, legenda: nomes, destaque: true }] };
    }
    if (e.etapa === 'creditos') {
      if (!creditos) { buscarCreditos(); return { chave: 'creditos0', tipo: 'creditos', discurso: true, linhas: [], rola: 1e9 }; }
      return { chave: 'creditos', tipo: 'creditos', discurso: true, semPular: true, ...creditos };
    }
    if (e.etapa === 'sorteio' && e.sorteados) {
      const base = { chave: `s${e.sorteio_n}`, tipo: 'gorro', nomes: ganchos.online().map((p) => p.nome).slice(0, 14), titulo: 'Sorteio do amigo secreto' };
      if (!e.participo) return { ...base, chave: `${base.chave}fora`, legenda: 'Você ficou fora deste sorteio. Fale com um organizador.', aoMostrar: () => { $('palco-acao').hidden = true; } };
      if (tirei) return { ...base, tirou: tirei.nome, abertoEm: tirei.quando, chave: `${base.chave}t`, titulo: `Você tirou ${tirei.nome}`, legenda: 'Guarde segredo! Na hora de embrulhar, monte o presente na sua casa.' };
      return {
        ...base, aoMostrar: () => { $('palco-acao').hidden = true; },
        depois: { ms: 4700, legenda: 'Só você vai ver. Se estiver transmitindo a tela, pare antes de abrir.', aoMostrar: () => { $('palco-acao').hidden = false; $('palco-acao').textContent = 'Ver quem eu tirei'; } },
      };
    }
    if (e.etapa === 'abertura') {
      const v = e.vez, sobre = `${e.abertos} de ${plural(e.sorteados, 'presente aberto', 'presentes abertos')}`;
      if (!v) return e.abertos === e.sorteados
        ? { chave: 'fim', tipo: 'espera', sobre, titulo: 'Todos os presentes foram abertos!', legenda: 'Feliz Natal! E a noite ainda não acabou...' }
        : { chave: 'inicio', tipo: 'espera', titulo: 'Hora de abrir os presentes', legenda: `${e.na_arvore === e.sorteados ? 'Todos os presentes chegaram! ' : ''}Quem entrega dá as dicas, e a galera adivinha para quem é.` };
      const base = { tipo: 'abertura', sobre, de: normalizarAvatar(v.avatar), emb: v.embrulho && normalizarEmbrulho(v.embrulho) };
      if (!v.aberta) return { ...base, chave: `v${v.id}`, titulo: `${v.nome} vai entregar um presente`, legenda: v.embrulho ? 'Para quem será? Dê as dicas no Discord!' : 'O embrulho não ficou pronto, mas as dicas valem! Para quem será?' };
      if (abertura?.de !== v.id) { buscarAberto(v.id); return { ...base, chave: `v${v.id}`, titulo: `${v.nome} vai entregar um presente`, legenda: 'Abrindo...' }; }
      const a = abertura;
      return { ...base, chave: `v${v.id}a`, aberto: true, foto: a.foto, para: normalizarAvatar(a.avatar), temCarta: !!a.mensagem,
        titulo: `${v.nome} tirou...`, depois: { ms: 2400, titulo: `${v.nome} tirou ${a.nome}!`, legenda: a.mensagem ?? '' } };
    }
    return null;
  }

  // Baixa os indicados da categoria uma vez só e espera as imagens abrirem.
  let buscandoCartela = '';
  async function buscarCartela({ n, v }) {
    const qual = `${n}${v}`;
    if (buscandoCartela === qual) return;
    buscandoCartela = qual;
    let nova = null;
    try {
      const r = await api.premioIndicados(ganchos.token());
      if (r) nova = { n, v: r.v, lista: await Promise.all(r.lista.map(async (x) => ({ ...x, avatar: x.avatar && normalizarAvatar(x.avatar), foto: x.imagem ? await carregar(x.imagem).catch(() => null) : null }))) };
    } catch (erro) { console.warn('Sem os indicados:', erro.message); }
    if (buscandoCartela === qual) buscandoCartela = '';
    if (!vivo) return;
    if (nova?.v === v) { cartela = nova; pintar(true); }
    else setTimeout(() => { if (vivo) atualizar(); }, 1500); // falhou ou a categoria mudou no meio
  }

  // Os créditos: quem venceu cada categoria, quem está na vila e a "equipe". No fim
  // deles, o navegador de quem apertou o botão abre o tabuleiro para todo mundo.
  let buscandoCreditos = false;
  async function buscarCreditos() {
    if (buscandoCreditos) return;
    buscandoCreditos = true;
    let premios = [];
    try { premios = (await api.creditosDaNoite(ganchos.token())) ?? []; } catch (erro) { console.warn('Créditos sem os vencedores:', erro.message); }
    buscandoCreditos = false;
    if (!vivo || e.etapa !== 'creditos') return;
    const juntar = new Intl.ListFormat('pt-BR'), cargo = (papel, ...nomes) => [{ papel }, ...nomes.map((nome) => ({ nome }))];
    const parte = (titulo, lista) => [{ titulo }, ...lista.filter(([, nome]) => nome).flatMap(([papel, nome]) => cargo(papel, nome))];
    const linhas = [{ titulo: 'Armário Awards' },
      ...premios.filter((p) => p.nomes?.length).flatMap((p) => cargo(p.categoria, juntar.format(p.nomes))),
      { titulo: 'Organização' }, ...ORGANIZACAO.map((nome) => ({ nome })),
      { titulo: 'Elenco' }, ...ganchos.nomes().map((nome) => ({ nome })),
      ...parte('Vozes', VOZES), ...parte('Música original', MUSICA), ...parte('Equipe', EQUIPE),
      { papel: 'Nenhum armário foi arrastado durante a cerimônia.' }];
    creditos = { linhas, rola: Math.min(60000, 14000 + linhas.length * 480) }; // ms até a última linha sumir
    pintar(true);
    if (conduzo) fimDosCreditos = setTimeout(abrirTabuleiro, creditos.rola + FINAL.fim);
  }
  // O palco fecha e, em seguida, o tabuleiro chama todos.
  async function abrirTabuleiro() {
    clearTimeout(fimDosCreditos);
    if (!vivo || e.etapa !== 'creditos' || !await agir('etapa', { etapa: 'festa' })) return;
    if (!await ganchos.abrirTabuleiro()) dizer('O tabuleiro não abriu. Abra pelo Moderador.');
  }

  let buscandoAberto = 0;
  async function buscarAberto(id) {
    if (buscandoAberto === id) return;
    buscandoAberto = id;
    try {
      const a = await api.presenteAberto(ganchos.token());
      if (!vivo || !a) return;
      a.foto = null;
      if (a.imagem) { const img = new Image(); img.src = a.imagem; await img.decode().then(() => { a.foto = img; }, () => {}); }
      if (!vivo) return;
      abertura = a; pintar(true);
    } catch (erro) { console.warn('Sem o presente aberto:', erro.message); }
    finally { buscandoAberto = 0; } // se falhou, a próxima pergunta tenta de novo
  }

  $('palco-acao').onclick = async () => {
    $('palco-acao').disabled = true;
    try {
      const r = await api.meuPresente(ganchos.token());
      if (!vivo || !r.para) return;
      tirei = { nome: r.para.nome, quando: performance.now() };
      $('palco-acao').hidden = true;
      pintar(false);
    } catch (erro) { console.error(erro); $('palco-legenda').textContent = 'A conexão falhou. Tente de novo.'; }
    finally { $('palco-acao').disabled = false; }
  };
  $('palco-fechar').onclick = () => { fechado = palco.cena?.chave; pintar(false); };
  $('abrir-palco').onclick = () => { fechado = null; pintar(false); };

  // ===================== faixa de aviso =====================
  function pintarFaixa() {
    let texto = '', botao = null, relogio = '';
    if (e.etapa === 'sorteio' && !e.sorteados) { texto = 'O sorteio vai começar. Todos em volta da árvore!'; botao = ['Ir para a árvore', 'arvore']; }
    if (e.etapa === 'embrulho') {
      const s = Math.max(0, Math.ceil((e.termina - Date.now() - diferenca) / 1000));
      if (s !== ultimoSegundo) { ultimoSegundo = s; if (s && s <= 10) tocar('tique'); if (!s && jaCorria) tocar('sino'); jaCorria = s > 0; }
      relogio = s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Tempo esgotado';
      texto = `${relogio} · ${e.na_arvore} de ${e.sorteados} na árvore`;
      if (e.mudou) texto = `Seu amigo secreto mudou! Refaça o presente. ${relogio}`;
      const onde = ganchos.presenteOnde(); // null = ainda não fez
      if (e.participo && !onde && !ganchos.emCasa()) botao = ['Ir para minha casa', 'casa'];
      if (e.participo && (onde === 'dentro' || onde === 'mao')) botao = ['Levar para a árvore', 'levar'];
    }
    $('bancada-tempo').textContent = relogio;
    $('faixa').hidden = !texto;
    if ($('faixa-texto').textContent !== texto) $('faixa-texto').textContent = texto;
    $('faixa-ir').hidden = !botao;
    if (botao) { $('faixa-ir').textContent = botao[0]; $('faixa-ir').onclick = () => ganchos.irPara(botao[1]); }
  }

  // ===================== apresentador =====================
  // O próximo passo natural da noite: [texto do botão, ação, dados]
  function proximoPasso() {
    const p = e.premio, v = e.vez;
    switch (e.etapa) {
      case 'chegada': return ['Ir para o sorteio', 'etapa', { etapa: 'sorteio' }];
      case 'premiacao':
        if (p && !p.revelado) return ['Revelar vencedor', 'premio_revelar'];
        return (p?.n ?? 0) < e.premios ? ['Próxima categoria', 'premio_proximo'] : ['Passar os créditos', 'etapa', { etapa: 'creditos' }];
      case 'creditos': return ['Abrir o tabuleiro', 'tabuleiro'];
      case 'sorteio': return e.sorteados ? ['Hora de embrulhar', 'etapa', { etapa: 'embrulho' }] : ['Sortear...', 'abrir_painel'];
      case 'embrulho': return ['Começar a abertura', 'etapa', { etapa: 'abertura' }];
      case 'abertura':
        if (v && !v.aberta) return ['Abrir o presente', 'vez_abrir'];
        return e.abertos < e.sorteados ? ['Chamar o próximo', 'vez_proxima'] : ['Começar a premiação', 'etapa', { etapa: 'premiacao' }];
      default: return null;
    }
  }

  function pintarControle() {
    $('teste-aviso').hidden = !e.teste;
    $('controle').hidden = !e.organizador;
    if (!e.organizador) return;
    const passo = proximoPasso();
    $('controle-seguir').hidden = !passo;
    if (passo) $('controle-seguir').textContent = passo[0];
    $('controle-tempo').hidden = e.etapa !== 'embrulho';
  }

  async function agir(acao, dados = {}) {
    if (ocupado) return false;
    ocupado = true; dizer('');
    for (const b of document.querySelectorAll('#controle button, #painel button')) b.disabled = true;
    try {
      const r = await api.noiteAcao(ganchos.token(), e.versao, acao, dados);
      if (r.ok) { ganchos.avisarTodos(); conduzo = dados.etapa === 'creditos'; }
      else dizer(r.erro === 'Etapa inválida' ? 'Falta rodar o 09_final.sql no Supabase.' : r.erro === 'desatualizado' ? 'A noite mudou neste instante. Confira e aperte de novo.' : r.erro);
      await atualizar();
      // segura os botões até o nome aparecer: um clique a mais pularia o discurso
      if (r.ok && acao === 'premio_revelar') await new Promise((ok) => setTimeout(ok, VENCEU + CARTAO + 800));
      return r.ok;
    } catch (erro) { console.error(erro); dizer('A conexão falhou. Tente de novo.'); return false; }
    finally { ocupado = false; for (const b of document.querySelectorAll('#controle button, #painel button')) b.disabled = false; }
  }
  function dizer(texto) { $('controle-erro').textContent = $('painel').open ? '' : texto; $('painel-erro').textContent = texto; }

  $('controle-seguir').onclick = () => {
    const [, acao, dados] = proximoPasso() ?? [];
    if (acao === 'abrir_painel') { abrirPainel(); return; }
    if (acao === 'tabuleiro') { abrirTabuleiro(); return; }
    if (e.etapa === 'embrulho') {
      const faltam = (e.pessoas ?? []).filter((p) => !p.na_arvore).map((p) => p.nome);
      if (faltam.length && !confirm(`Ainda faltam na árvore: ${faltam.join(', ')}.\n\nComeçar mesmo assim?`)) return;
    }
    if (acao) agir(acao, dados);
  };
  $('controle-tempo').onclick = () => agir('mais_tempo');
  // No celular os botões ficam recolhidos num só, para não cobrir o mapa. Abrem
  // com um toque e fecham sozinhos depois de escolher. No palco ficam abertos.
  const recolher = (sim) => { $('controle').classList.toggle('aberto', !sim); $('controle-abrir').setAttribute('aria-expanded', !sim); };
  $('controle-abrir').onclick = () => recolher($('controle').classList.contains('aberto'));
  for (const id of ['controle-seguir', 'controle-tempo', 'controle-painel']) $(id).addEventListener('click', () => recolher(true));
  $('controle-painel').onclick = () => abrirPainel();

  // ----- painel -----
  async function abrirPainel() {
    dizer('');
    refazendo = false; pintarPessoas(true); pintarFases();
    $('painel').showModal();
    $('editor').hidden = true; // só aparece depois de carregar, para não salvar vazio por cima
    try { await editor.carregar(); $('editor').hidden = false; }
    catch (erro) { console.error(erro); dizer('Não consegui carregar as categorias. Feche e abra o painel.'); }
  }
  const editor = criarEditor({
    token: ganchos.token, dizer, nomes: ganchos.nomes,
    aoSalvar() { ganchos.avisarTodos(); return atualizar(); },
  });
  const podeSair = () => $('editor').hidden || editor.podeFechar();
  $('painel-fechar').onclick = () => { if (podeSair()) $('painel').close(); };
  $('painel').oncancel = (ev) => { ev.preventDefault(); $('painel-fechar').click(); }; // tecla Esc

  // As fases viram botões: um toque leva todo mundo para ela.
  const idsOnline = () => ganchos.online().map((p) => p.id);
  $('painel-fases').replaceChildren(...Object.entries(ETAPAS).map(([valor, nome]) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: nome });
    b.dataset.etapa = valor;
    b.onclick = async () => { if (podeSair() && await agir('etapa', { etapa: valor, ids: idsOnline() })) $('painel').close(); };
    return b;
  }));
  function pintarFases() {
    for (const b of $('painel-fases').children) b.setAttribute('aria-pressed', b.dataset.etapa === e.etapa);
    $('painel-voltar').hidden = e.etapa !== 'premiacao' || !e.premio;
    $('painel-teste').textContent = e.teste ? 'Encerrar o teste e limpar tudo' : 'Ligar o modo teste';
    $('painel-teste').classList.toggle('principal', e.teste);
    $('painel-teste-dica').textContent = e.teste
      ? 'Modo teste ligado: pule para qualquer fase quando quiser. Os vencedores são inventados. Encerre antes da festa.'
      : 'Para testar com pouca gente: 5 bonecos entram no sorteio e entregam presentes sozinhos, e os vencedores são inventados.';
  }
  $('painel-teste').onclick = async () => {
    const ligar = !e.teste;
    if (ligar && e.sorteados && !confirm('Já existe um sorteio de verdade. Ligar o modo teste APAGA esse sorteio e os presentes. Continuar?')) return;
    if (await agir('teste', { ligar }) ) { refazendo = false; pintarPessoas(true); dizer(ligar ? 'Modo teste ligado. Escolha uma fase.' : 'Teste encerrado. Tudo limpo.'); }
  };

  let refazendo = false;
  const linha = (nome, ...itens) => { const li = document.createElement('li'), s = document.createElement('span'); s.textContent = nome; li.append(s, ...itens); return li; };

  // Antes do sorteio: quem entra (marcados = quem está na vila agora).
  // Depois: quem já fez o presente, com o botão de tirar.
  let assinatura = '';
  function pintarPessoas(forcar = false) {
    const online = ganchos.online().sort((a, b) => a.nome.localeCompare(b.nome)), escolher = !e.sorteados || refazendo;
    const nova = JSON.stringify([escolher, e.teste, online.map((p) => p.id), e.pessoas]);
    if (nova === assinatura && !forcar) return;
    assinatura = nova;
    if (escolher) {
      const fora = new Set([...document.querySelectorAll('#painel-pessoas input:not(:checked)')].map((i) => i.value));
      $('painel-pessoas').replaceChildren(...online.map((p) => {
        const caixa = Object.assign(document.createElement('input'), { type: 'checkbox', value: p.id, checked: forcar || !fora.has(String(p.id)) });
        const li = document.createElement('li'), r = document.createElement('label'); r.append(caixa, p.nome); li.append(r); return li;
      }));
      $('painel-dica').textContent = `Participa quem está na vila agora. Desmarque quem não vai brincar.${e.teste ? ' Os 5 bonecos entram sozinhos.' : ''}`;
    } else {
      const dentro = new Set((e.pessoas ?? []).map((p) => p.id));
      const botao = (texto, fazer) => Object.assign(document.createElement('button'), { type: 'button', textContent: texto, onclick: fazer });
      const situacao = (p) => Object.assign(document.createElement('small'), { textContent: p.na_arvore ? 'na árvore' : p.feito ? 'presente pronto' : 'ainda não fez' });
      $('painel-pessoas').replaceChildren(
        ...(e.pessoas ?? []).map((p) => linha(p.nome, situacao(p), botao('Tirar', () => {
          if (confirm(`Tirar ${p.nome} do amigo secreto?\n\nQuem tirou ${p.nome} vai receber outra pessoa e refazer o presente.`)) agir('tirar', { id: p.id });
        }))),
        ...online.filter((p) => !dentro.has(p.id)).map((p) => linha(p.nome, Object.assign(document.createElement('small'), { textContent: 'fora do sorteio' }), botao('Incluir', () => agir('incluir', { id: p.id })))),
      );
      $('painel-dica').textContent = 'Tirar ou incluir alguém muda o amigo de uma pessoa só. Os outros seguem iguais.';
    }
    $('painel-sortear').textContent = refazendo ? 'Sortear de novo' : e.sorteados ? 'Refazer o sorteio' : 'Sortear agora';
  }
  $('painel-sortear').onclick = async () => {
    if (e.sorteados && !refazendo) { refazendo = true; pintarPessoas(true); return; }
    const ids = [...document.querySelectorAll('#painel-pessoas input:checked')].map((i) => Number(i.value));
    if (ids.length < 3 && !e.teste) { dizer('Precisa de pelo menos 3 pessoas.'); return; }
    if (refazendo && !confirm('Isso apaga o sorteio e TODOS os presentes já feitos. Continuar?')) return;
    if (await agir('sortear', { ids, refazer: refazendo })) $('painel').close();
  };

  $('painel-voltar').onclick = () => agir('premio_voltar');
  $('painel-zerar').onclick = async () => {
    if (confirm('Apagar o sorteio e todos os presentes, e voltar para a chegada?\n\nAs categorias e os cadastros ficam. Não dá para desfazer.') && await agir('zerar')) $('painel').close();
  };

  // ===================== relógios =====================
  const segundo = setInterval(() => { if (e) pintarFaixa(); }, 1000);
  const ronda = setInterval(atualizar, 15000);
  const aoVoltar = () => { if (!document.hidden) atualizar(); };
  document.addEventListener('visibilitychange', aoVoltar);
  atualizar();

  return {
    atualizar,
    rolando: () => !!creditos && palco.cena?.tipo === 'creditos' && palco.tempo < creditos.rola - SOME_NOS_CREDITOS, // a música toca enquanto os nomes passam e some junto com os últimos
    premiando: () => e?.etapa === 'premiacao',
    agora: () => Date.now() + diferenca, // o relógio do servidor, igual para todos
    fechar() {
      vivo = false; clearTimeout(fimDosCreditos); clearInterval(segundo); clearInterval(ronda); document.removeEventListener('visibilitychange', aoVoltar);
      palco.esconder(); $('painel').close();
      for (const id of ['faixa', 'controle', 'abrir-palco', 'teste-aviso']) $(id).hidden = true;
    },
  };
}
