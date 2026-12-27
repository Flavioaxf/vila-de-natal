// MAIN — junta tudo: tela de entrada -> armário -> vila.

import { api, modoDemo } from './api.js';
import { RedeSupabase, RedeDemo, Orcamento } from './rede.js';
import { criarMapa, acharCaminho, caminhoLivre, seguirDirecao, temNeve, lugarDeChegada, ARMANDO, ARVORE, MUNDO, LOJA, ADERECOS, MOVEIS, CABANA, MURAL } from './mapa.js';
import { criarCenario, porPresentes } from './cenario.js';
import { criarCasa, BANCADA, TAPETE_SAIDA, ENTRADA_CASA } from './casa.js';
import { CASA_PADRAO, normalizarCasa, pecaDaCasa } from './decoracao.js';
import { Mundo, Tela, DURACAO_GESTO } from './mundo.js';
import { OPCOES, AVATAR_PADRAO, MANEQUIM, peca, normalizarAvatar, avatarAleatorio, desenharAvatar } from './avatar.js';
import { normalizarEmbrulho } from './presente.js';
import { montarOpcoes, pintarOpcoes, prepararCanvas } from './opcoes.js';
import { abrirBancada, fecharBancada } from './bancada.js';
import { abrirInventario } from './inventario.js';
import { ATRACOES } from './atracoes.js';
import { EMOTES, ehEmote, emoteDe, criarMenu, criarPlateia } from './emotes.js';
import { JUNTOS, ehJunto, esperaDe, vagasDe } from './juntos.js';
import { silencio, mudo, calarPessoa, calarEmotes } from './silencio.js';
import { UTENSILIOS, ehUtensilio, ALCANCE } from './utensilios.js';
import { criarLoja, criarMoedas } from './loja.js';
import { criarMural } from './mural.js';
import { criarCabana, falaDoMamulengo, falaDaCabanaVazia, LOCAL_CABANA, ENTRADA_CABANA, SAIDA_CABANA, CAVALETE, CANTINHO, LAMPARINA } from './mamulengo.js';
import { criarNoite } from './noite.js';
import { criarSonoplastia, temSom } from './sonoplastia.js';
import { volumes, mudarVolume, tocar } from './som.js';
import { controles, noToque } from './controles.js';
import { criarJogos, JOGOS } from './jogos.js';
import { criarTabuleiro } from './tabuleiro.js';
import { calma, vaiAvisar, mudarCalma } from './calma.js';
import { criarEntrada } from './entrada.js';

const $ = (id) => document.getElementById(id);
const MAX_CHAT = 120;

// Na demonstração cada aba é uma pessoa diferente (sessionStorage); de verdade,
// o aparelho lembra quem você é (localStorage).
const guarda = modoDemo ? sessionStorage : localStorage;
const CHAVE = 'vila-token';

let sessao = null;        // { token, canal, eu }
let participantes = [];
let vila = null;          // preenchido enquanto se está na vila

function mostrar(tela) {
  for (const t of ['entrada', 'armario', 'bancada', 'vila', 'aviso']) $(t).hidden = t !== tela;
  if (tela !== 'vila') controles.pintar({});
}

// ===================== ENTRADA =====================
const portas = criarEntrada();
async function iniciar() {
  mostrar('entrada'); portas.ligar();
  $('demo-dica').hidden = !modoDemo;
  $('entrada-erro').textContent = '';
  $('entrar').disabled = true;
  try {
    participantes = await api.listar();
    const token = guarda.getItem(CHAVE);
    if (token) {
      const r = await api.retomar(token);
      if (r.ok) return aoEntrar(r);
      guarda.removeItem(CHAVE);
    }
  } catch (e) {
    console.error(e);
    $('entrada-erro').textContent = 'Não consegui falar com a vila. Confira a internet e recarregue a página.';
    return;
  }
  $('nome').replaceChildren(new Option('Escolha seu nome', ''), ...participantes.map((p) => new Option(p.nome, p.id)));
  $('entrar').disabled = false;
}

const ERROS = {
  codigo: 'Código errado. Confira a mensagem que você recebeu no privado.',
  bloqueado: 'Muitas tentativas erradas. Espere 2 minutos e tente de novo.',
};

$('form-entrada').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('entrada-erro').textContent = '';
  $('entrar').disabled = true;
  try {
    const r = await api.entrar(Number($('nome').value), $('codigo').value);
    if (r.ok) {
      await portas.abrir();
      $('codigo').value = '';
      const entrando = aoEntrar(r); // a tela seguinte já aparece aqui, por baixo do clarão
      portas.fechar();
      await entrando;
    } else {
      $('entrada-erro').textContent = ERROS[r.erro] ?? 'Não deu para entrar.';
      $('codigo').select(); portas.errou(r.erro === 'codigo' ? 'Esse aí não abriu.' : 'Calma, espera um pouquinho.');
    }
  } catch (e) {
    console.error(e);
    $('entrada-erro').textContent = 'A conexão falhou. Tente de novo.';
  } finally { $('entrar').disabled = false; }
});

// Compras, presente e trocas de roupa são de UMA pessoa. Ao trocar de conta no
// mesmo aparelho tudo isso zera aqui, antes de abrir qualquer tela: quem entra
// pela primeira vez vai direto ao armário, sem passar pela vila.
function esquecerConta() {
  carteira = null; presente = null; semPegarAte = 0; $('saldo').hidden = true;
  for (const parte of Object.keys(antesDaPeca)) delete antesDaPeca[parte];
}
async function aoEntrar(r) {
  esquecerConta();
  sessao = r;
  guarda.setItem(CHAVE, r.token);
  if (r.eu.avatar) { r.eu.avatar = normalizarAvatar(r.eu.avatar); await abrirVila(); }
  else abrirArmario();
}

// ===================== MONTAR O ARMÁRIO =====================
let rascunho = null, guardaRoupa = OPCOES;
// O que fica no lugar de uma peça tirada: o que a pessoa usava antes dela.
const antesDaPeca = {};
const semPeca = (parte) => antesDaPeca[parte] ?? (OPCOES[parte].nenhum ? 'nenhum' : AVATAR_PADRAO[parte]);

// O que posso vestir: tudo o que é de graça e as peças que comprei. (Sem a
// carteira não dá para saber, então fica também o que já estou usando.)
function meuGuardaRoupa(av) {
  return Object.fromEntries(Object.entries(OPCOES).map(([parte, opcoes]) => [parte, Object.fromEntries(Object.entries(opcoes)
    .filter(([valor, op]) => !op.loja || (carteira ? carteira.itens.has(`${parte}-${valor}`) : av[parte] === valor)))]));
}

function abrirArmario() {
  rascunho = { ...(sessao.eu.avatar ?? avatarAleatorio()) };
  guardaRoupa = meuGuardaRoupa(rascunho);
  for (const parte of Object.keys(guardaRoupa)) if (!guardaRoupa[parte][rascunho[parte]]) rascunho[parte] = semPeca(parte);
  $('armario-dica').hidden = !vila || !loja.pronta('cabideiro');
  $('armario-cancelar').hidden = !vila;
  $('armario-erro').textContent = '';
  $('armario-salvar').textContent = vila ? 'Salvar' : 'Ir para a vila';
  montarOpcoes(guardaRoupa, rascunho, pintarPrevia);
  mostrar('armario');
  pintarPrevia(); pintarMiniaturas();
}

function pintar(canvas, larg, alt, zoom, av) {
  const c = prepararCanvas(canvas, larg, alt);
  c.scale(zoom, zoom);
  desenharAvatar(c, av, larg / 2 / zoom, (alt - 8) / zoom, { escala: 2 * zoom });
}
// As escolhas aparecem só no boneco grande. As miniaturas são sempre o mesmo
// manequim com UMA coisa diferente, então basta pintá-las ao abrir o armário.
const pintarPrevia = () => pintar($('previa'), 200, 250, 1.95, rascunho);
function pintarMiniaturas() {
  pintarOpcoes(guardaRoupa, MANEQUIM, (c, av, parte) => {
    // rosto e roupa aparecem de perto: [zoom, altura do boneco que fica no meio]
    const [k, meio] = { rosto: [1.1, 63], roupa: [0.86, 35] }[parte] ?? [0.54, 51];
    c.scale(k, k); desenharAvatar(c, av, 30 / k, 36 / k + meio, { escala: Math.ceil(k) });
  });
}

$('armario-sortear').onclick = () => {
  Object.assign(rascunho, avatarAleatorio()); // muda o mesmo objeto: é nele que os botões mexem
  for (const r of document.querySelectorAll('#armario input')) r.checked = rascunho[r.name] === r.value;
  pintarPrevia();
};
$('armario-cancelar').onclick = () => mostrar('vila');
// Guarda no banco e mostra para todos.
async function vestirAvatar(av) {
  if (!(await api.salvarAvatar(sessao.token, av))) throw new Error('avatar recusado');
  sessao.eu.avatar = { ...av };
  if (!vila) return;
  vila.eu.avatar = sessao.eu.avatar;
  vila.rede.atualizar(cartao());
  vila.rede.enviar('visual', { id: sessao.eu.id, avatar: sessao.eu.avatar });
}
$('armario-salvar').onclick = async () => {
  $('armario-salvar').disabled = true;
  try {
    await vestirAvatar(rascunho);
    if (vila) mostrar('vila'); else await abrirVila();
  } catch (e) {
    console.error(e);
    $('armario-erro').textContent = 'Não consegui salvar. Tente de novo.';
  } finally { $('armario-salvar').disabled = false; }
};

// ===================== PRESENTE DO AMIGO SECRETO =====================
// Onde está o meu presente: { embrulho, onde: 'dentro' | 'mao' | 'arvore' }.
// "Na mão" vale só enquanto a página está aberta; no banco ele segue guardado.
let presente = null;

async function carregarInventario() {
  const { token } = sessao;
  try {
    const p = await api.meuInventario(token);
    if (sessao?.token !== token) return; // a resposta chegou depois de trocar de conta
    presente = p?.embrulho ? { embrulho: normalizarEmbrulho(p.embrulho), onde: p.na_arvore ? 'arvore' : 'dentro' } : null;
  } catch (e) { console.warn('Sem inventário:', e.message); }
}

// Muda o que estou segurando e conta para todos, que veem a mesma vasculhada.
function segurar(mao, arvore = false) {
  vila.mundo.vasculhar(vila.eu, mao);
  atualizarUsar(); // com o presente na mão, o utensílio é guardado
  vila.orcamento.gastar(-99);
  vila.rede.enviar('mao', { id: sessao.eu.id, mao, arvore });
}

$('abrir-inventario').onclick = () => {
  abrirInventario(sessao.eu.avatar, presente, {
    pegar() { presente.onde = 'mao'; segurar(presente.embrulho); },
    guardar() { presente.onde = 'dentro'; segurar(null); },
    async buscar() {
      if (!(await mandarParaArvore(false))) return;
      presente.onde = 'dentro';
      vila.rede.enviar('mao', { id: sessao.eu.id, mao: null, arvore: true });
      atualizarArvore();
    },
  }, [...(carteira?.itens ?? [])].filter((id) => !peca(id) && !pecaDaCasa(id))); // adereço se veste e móvel vai para a casa
};

// ===================== MOEDAS E LOJA =====================
// { saldo, itens: Set, precos: { id: preço } }. null = a loja ainda não existe
// neste banco (falta rodar o 04_loja.sql): sem moedas, e tudo fica liberado.
let carteira = null;

async function carregarCarteira(tentativas = 4) {
  carteira = null; $('saldo').hidden = true;
  const { token } = sessao;
  try {
    const k = await api.minhaCarteira(token);
    if (!k?.ok || !vila || sessao?.token !== token) return; // saiu, ou já é outra conta
    carteira = { saldo: k.saldo, itens: new Set(k.itens), precos: k.precos };
    // banco de antes do Seu Cabideiro: só conhece as 45 primeiras moedas
    vila.cenario.moedas = criarMoedas(new Set(k.moedas)).filter((m) => m.id <= 45 || loja.pronta('cabideiro'));
    $('saldo').hidden = false; mostrarSaldo();
  } catch (e) {
    console.warn('Sem loja:', e.message);
    // pode ter sido só um soluço da conexão; se a função não existir, desiste
    const deQuem = vila;
    if (tentativas > 1 && e.code !== 'PGRST202') setTimeout(() => { if (vila && vila === deQuem) carregarCarteira(tentativas - 1); }, 5000);
  }
}
const mostrarSaldo = () => { $('saldo').textContent = carteira.saldo; };
const coisa = (id) => EMOTES[id] ?? JUNTOS[id] ?? UTENSILIOS[id];
// Quanto falta pagar para usar isto; null = já pode.
const precoDe = (id) => (carteira && coisa(id)?.loja && !carteira.itens.has(id) ? carteira.precos[id] : null);

// Passou por cima, é sua. A tela responde na hora; se o banco falhar, a moeda volta.
let semPegarAte = 0;
function colherMoedas() {
  const { eu, cenario } = vila, agora = performance.now();
  if (!carteira || eu.local || eu.voo || agora < semPegarAte) return;
  for (const m of cenario.moedas) {
    if (m.pega || Math.abs(m.x - eu.x) > 34 || Math.abs(m.y - eu.y) > 28) continue;
    m.pega = true; m.em = agora; carteira.saldo += m.valor; mostrarSaldo();
    const minha = carteira;
    api.pegarMoeda(sessao.token, m.id).then((r) => { if (!r?.ok) throw new Error(r?.erro); }).catch((e) => {
      console.warn('Moeda não guardada:', e.message);
      m.pega = false; m.em = -1e9; minha.saldo -= m.valor; semPegarAte = performance.now() + 4000;
      if (carteira === minha) { mostrarSaldo(); avisar('A conexão falhou e a moeda voltou para o lugar.'); }
    });
  }
}

const loja = criarLoja({
  avatar: () => sessao.eu.avatar, carteira: () => carteira,
  casa: () => minhaCasa(),
  // mudancas: { parte: valor }, com null para tirar. Um conjunto vai de uma vez só.
  async usar(onde, mudancas) {
    const novo = {};
    for (const [parte, valor] of Object.entries(mudancas)) {
      if (onde === 'casa') { novo[parte] = valor ?? CASA_PADRAO[parte]; continue; }
      const usando = sessao.eu.avatar[parte];
      if (valor && !OPCOES[parte][usando]?.loja) antesDaPeca[parte] = usando;
      novo[parte] = valor ?? semPeca(parte);
    }
    if (onde === 'casa') return decorar({ ...minhaCasa(), ...novo });
    try { await vestirAvatar({ ...sessao.eu.avatar, ...novo }); return true; }
    catch (e) { console.error(e); return false; }
  },
  acharamMamulengo: () => !!vila?.cenario.mamulengo.emCasa,
  async comprar(id) {
    const minha = carteira;
    try {
      const r = await api.comprar(sessao.token, id);
      if (r.ok) { minha.itens.add(id); minha.saldo = r.saldo; if (carteira === minha) mostrarSaldo(); }
      return r;
    } catch (e) { console.error(e); return { ok: false, erro: 'conexao' }; }
  },
});
const mural = criarMural({ token: () => sessao.token, organizador: () => !!sessao?.eu.organizador });
function abrirLoja(qual, onde) {
  virarPara(onde.x);
  if (loja.pronta(qual)) loja.abrir(qual); else avisar('A loja ainda está arrumando as prateleiras. Volte mais tarde!');
}

async function mandarParaArvore(sim) {
  try {
    if (await api.porNaArvore(sessao.token, sim)) return !!vila;
    // o presente sumiu do banco: o amigo secreto mudou e ele foi desfeito
    presente = null;
    if (vila?.eu.mao) segurar(null);
    avisar('Seu amigo secreto mudou. Faça um presente novo na bancada.');
  } catch (e) { console.error(e); avisar('A conexão falhou. Tente de novo.'); }
  return false;
}

async function deixarNaArvore() {
  if (presente?.onde !== 'mao' || !(await mandarParaArvore(true))) return;
  presente.onde = 'arvore';
  vila.eu.mao = null;
  vila.rede.enviar('mao', { id: sessao.eu.id, mao: null, arvore: true });
  atualizarArvore();
  vila.noite.atualizar();
}

// A câmera vai até a mesa, a cortina fecha e a bancada abre.
async function irParaBancada() {
  const esta = vila;
  if (esta.eu.local !== sessao.eu.id) { esta.mundo.falar(esta.lugar.falante, 'Esta bancada é da casa. A sua fica na sua!'); return; }
  let r;
  try { r = await api.meuPresente(sessao.token); if (!r.ok) throw new Error(r.erro); }
  catch (e) { console.error(e); avisar('Não consegui abrir a bancada. Tente de novo.'); return; }
  if (vila !== esta) return;
  if (!r.para) {
    esta.mundo.falar(esta.lugar.falante, r.houve_sorteio ? 'Você não está no amigo secreto. Fale com o Flávio ou o Ian!' : 'O sorteio ainda não aconteceu. Volte depois!');
    return;
  }
  esta.tela.foco = { x: BANCADA.x, y: BANCADA.y - 80 };
  await espera(650);
  await cortina(() => { if (vila === esta) mostrar('bancada'); });
  if (vila !== esta) return;
  const feito = await abrirBancada(r, sessao.eu.avatar, (p) => api.salvarPresente(sessao.token, p));
  if (vila !== esta) return;
  if (feito === 'mudou') { esta.tela.foco = null; mostrar('vila'); avisar('Seu amigo secreto acabou de mudar. Abra a bancada de novo.'); return; }
  await cortina(() => { if (vila === esta) { mostrar('vila'); esta.tela.foco = null; } });
  if (feito && vila === esta) {
    if (presente?.onde === 'arvore') atualizarArvore();
    if (esta.eu.mao) segurar(null);
    presente = { embrulho: feito, onde: 'dentro' };
    esta.mundo.falar(esta.lugar.falante, 'Ficou lindo! Guardei dentro do seu armário.');
  }
}

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
// Escurece, troca o que precisar no escuro e clareia.
async function cortina(trocar) {
  $('cortina').classList.add('fechada');
  await espera(260);
  trocar();
  await espera(60);
  $('cortina').classList.remove('fechada');
}

// ===================== CASAS =====================
async function trocarDeLugar(local, ponto) {
  const esta = vila;
  await cortina(() => {
    if (vila !== esta) return;
    esta.mundo.mudarLocal(esta.eu, local, ponto);
    esta.lugar = local === LOCAL_CABANA ? (esta.cabana ??= criarCabana(esta.cenario.mamulengo, () => [...esta.mundo.pessoas.values()])) : local ? criarCasa(esta.decoracao[local]) : esta.cenario;
    esta.tela.cortar();
    esta.movimentoPendente = true;
    const casa = esta.mapa.casas.find((k) => k.dono === local);
    $('lugar').textContent = casa ? `Casa: ${casa.nome}` : local === LOCAL_CABANA ? 'Cabana abandonada' : 'Vila de Natal';
    $('sair-casa').hidden = !local;
    $('decorar').hidden = local !== sessao.eu.id;
  });
}
const entrarNaCasa = (casa) => trocarDeLugar(casa.dono, ENTRADA_CASA);
function sairDaCasa() {
  if (vila.eu.local === LOCAL_CABANA) return trocarDeLugar(0, { x: CABANA.x, y: CABANA.y + 30 });
  const casa = vila.mapa.casas.find((k) => k.dono === vila.eu.local);
  return trocarDeLugar(0, casa ? { x: casa.x, y: casa.y + 30 } : lugarDeChegada(vila.mapa.grade));
}
$('sair-casa').onclick = () => { if (vila.eu.local) sairDaCasa(); };

// ---------- decoração ----------
// vila.decoracao: { id do dono: decoração }. Vem toda do banco ao chegar; depois,
// quem muda a casa avisa os outros.
const minhaCasa = () => normalizarCasa(vila?.decoracao[sessao.eu.id]);
async function carregarCasas() {
  const esta = vila;
  try { const d = await api.casasDecoradas(sessao.token); if (d && vila === esta) { esta.decoracao = d; arrumarSala(); } }
  catch (e) { console.warn('Sem decoração:', e.message); } // banco antigo ou sem rede: casas no padrão
}
// Estou dentro de uma casa que mudou: troca a sala sem me tirar do lugar.
function arrumarSala() {
  const { eu, decoracao } = vila;
  if (eu.local > 0 && vila.lugar !== vila.cenario) vila.lugar = criarCasa(decoracao[eu.local]);
}
async function decorar(casa) {
  const esta = vila;
  try {
    if (!(await api.salvarCasa(sessao.token, casa))) return false;
    if (vila !== esta) return true;
    esta.decoracao[sessao.eu.id] = casa; arrumarSala();
    esta.orcamento.gastar(-99);
    esta.rede.enviar('casa', { id: sessao.eu.id, d: casa });
    return true;
  } catch (e) { console.error(e); return false; }
}
$('decorar').onclick = () => {
  if (!vila || vila.eu.local !== sessao.eu.id || vila.tela.foco) return;
  if (carteira && [...carteira.itens].some(pecaDaCasa)) loja.abrir('poltrona', true);
  else avisar('Você ainda não tem nada para pôr aqui. A Tia Poltrona vende, perto da fogueira.');
};

// ===================== MAMULENGO =====================
// n: a "vez" dele quando a pessoa clicou. Se demorou demais, ele já fugiu.
function pegarMamulengo(n) {
  const { eu, cenario } = vila, m = cenario.mamulengo;
  if (m.emCasa) return;
  if (!m.luz) { vila.mundo.falar(eu, '(Eram dois olhos? Está escuro demais. Sem uma luz, não adianta.)'); return; }
  if (!m.alcancado(n, eu)) { avisar('Quase! A sombra já sumiu.'); return; }
  virarPara(m.x);
  if (m.achado(eu.nome)) { registrar(null, `${eu.nome} achou o Mamulengo!`); vila.contarMamulengo = true; }
}
// A lamparina vale só para quem pegou, enquanto esta aba estiver aberta.
function pegarLamparina() {
  virarPara(LAMPARINA.x); vila.cenario.mamulengo.luz = true;
  try { sessionStorage.setItem('vila-lamparina', sessao.eu.id); } catch { /* sem armazenamento: vale até recarregar */ }
  vila.mundo.falar(vila.eu, '(Uma lamparina ainda acesa. Com ela dá para ver melhor o que se esconde atrás das árvores.)');
}
let falaMamulengo = Math.floor(Math.random() * 7);
function conversarNaCabana() {
  const { eu, lugar, mundo, cenario } = vila;
  virarPara(CANTINHO.x);
  if (!cenario.mamulengo.emCasa) { mundo.falar(eu, falaDaCabanaVazia()); return; }
  const falas = falaDoMamulengo(eu.nome, [...mundo.pessoas.values()].filter((p) => p !== eu).map((p) => p.nome));
  mundo.falar(lugar.falante, falas[falaMamulengo++ % falas.length]);
}

// Enfeite, não essencial: se falhar, a vila abre sem a pilha de presentes.
async function atualizarArvore() {
  try {
    const embrulhos = await api.presentesDaArvore(sessao.token);
    if (vila) porPresentes(vila.cenario, embrulhos);
  } catch (e) { console.warn('Sem presentes na árvore:', e.message); }
}

// ===================== VILA =====================
// "s" identifica esta aba: serve para perceber a mesma pessoa em dois lugares.
const estaAba = Math.random().toString(36).slice(2);
const cartao = () => ({ id: sessao.eu.id, nome: sessao.eu.nome, avatar: sessao.eu.avatar, s: estaAba });

// Jogos e tabuleiro cobrem a vila. No meio do presente ou da premiação, só a faixa avisa.
const podeAbrirJogo = () => !$('vila').hidden && $('palco').hidden;
function aoMudarJogo(aberto) { $('deitar').hidden = true; if (aberto) { controles.pintar({}); menuEmotes.fechar(); conversar(false); loja.fechar(); mural.fechar(); } else convidarADeitar(); }

async function abrirVila() {
  mostrar('vila');
  $('carregando').hidden = false;
  $('conversa').replaceChildren();
  $('chat-erro').textContent = '';
  $('estado').hidden = false;
  $('lugar').textContent = 'Vila de Natal';
  $('sair-casa').hidden = $('decorar').hidden = true;

  const mapa = criarMapa(participantes);
  const cenario = await criarCenario(mapa);
  const mundo = new Mundo(); mundo.temNeve = (x, y) => temNeve(mapa, x, y);
  const eu = mundo.por(sessao.eu.id, { ...sessao.eu, ...lugarDeChegada(mapa.grade) });
  const tela = new Tela($('tela')); tela.coberto = () => (noToque() && emPe.matches ? 268 : 0);
  const rede = modoDemo ? new RedeDemo(sessao.canal) : new RedeSupabase(sessao.canal);

  vila = { mapa, cenario, lugar: cenario, aoChegar: null, mundo, eu, tela, rede, movimentoPendente: false, respostaMarcada: null, vistoEm: new Map(), decoracao: {} };
  vila.orcamento = new Orcamento(() => rede.presentes().size);

  rede.aoReceber = receber;
  rede.aoMudarPresenca = conferirPresenca;
  rede.aoConectar = () => { $('estado').hidden = true; rede.enviar('oi', meuEstado()); conferirPresenca(); vila?.noite.atualizar(); vila?.jogos.atualizar(); vila?.tabuleiro.atualizar(); carregarCasas(); };
  rede.aoCair = () => { $('estado').hidden = false; };
  vila.noite = criarNoite({
    token: () => sessao.token,
    nomes: () => participantes.map((p) => p.nome),
    online: () => [...mundo.pessoas.values()].map(({ id, nome }) => ({ id, nome })),
    avisarTodos() { vila.orcamento.gastar(-99); rede.enviar('noite', { id: sessao.eu.id }); },
    irPara: irParaLugar,
    emCasa: () => eu.local === sessao.eu.id,
    presenteOnde: () => presente?.onde ?? null,
    async aoMudarSorteio() { // o presente antigo não existe mais no banco
      await carregarInventario();
      if (vila && !presente && eu.mao) segurar(null);
    },
    aoMudarArvore: atualizarArvore,
    abrirTabuleiro: () => vila.tabuleiro.comecar(),
  });
  cenario.mamulengo.hora = vila.noite.agora;
  vila.jogos = criarJogos({
    token: () => sessao.token, eu: () => sessao.eu,
    online: () => [...mundo.pessoas.values()].map(({ id, nome }) => ({ id, nome })),
    enviar(tipo, dados) { if (tipo !== 'lance') vila?.orcamento.gastar(-99); rede.enviar(tipo, dados); }, // os lances têm o próprio ritmo
    podeAbrir: () => podeAbrirJogo() && vila.tabuleiro.deixaJogar(),
    aoMudar: aoMudarJogo,
    noTabuleiro: () => !!vila?.tabuleiro?.ativo(), aoMudarFase() { if (vila?.tabuleiro?.ativo()) vila.tabuleiro.atualizar(); },
  });
  vila.tabuleiro = criarTabuleiro({
    token: () => sessao.token, eu: () => sessao.eu, JOGOS, cenario: () => cenario, jogos: () => vila.jogos,
    online: () => [...mundo.pessoas.values()].map(({ id, nome }) => ({ id, nome })),
    enviar(tipo, dados) { vila?.orcamento.gastar(-99); rede.enviar(tipo, dados); },
    podeAbrir: podeAbrirJogo, aoMudar: aoMudarJogo, aoGanhar: carregarCarteira,
  });
  vila.sonoplastia = criarSonoplastia({ mundo, eu, cenario, lugar: () => vila.lugar, palcoAberto: () => !$('palco').hidden, rolando: () => vila.noite.rolando(), jogando, emNeve: (x, y) => temNeve(mapa, x, y) });
  try { cenario.mamulengo.luz = sessionStorage.getItem('vila-lamparina') === String(eu.id); } catch { /* começa sem luz */ }
  rede.entrar(cartao());
  atualizarArvore();
  carregarInventario();
  carregarCarteira();

  vila.relogio = setInterval(() => { mandarMovimento(); conferirPresenca(); }, 1000);
  $('carregando').hidden = true;
  convidarADeitar();
  if (vaiAvisar()) { mudarCalma(false); avisar('Este aparelho pede menos animações, mas a vila fica melhor com elas. Se preferir parado, há um botão no menu.'); } // uma vez só
  let antes = performance.now(), voava = false;
  const quadro = (agora) => {
    if (!vila) return;
    vila.quadro = requestAnimationFrame(quadro); // marca o próximo antes de tudo: um erro aqui não congela a vila
    mundo.avancar(agora);
    if (voava && !eu.voo) vila.movimentoPendente = true; // pousou: conta a todos onde parou
    voava = !!eu.voo;
    guiar(agora);
    if (vila.movimentoPendente) mandarMovimento();
    // recado importante: se não houver ficha agora, tenta de novo no próximo quadro
    if (vila.contarMamulengo && vila.orcamento.gastar()) { vila.contarMamulengo = false; rede.enviar('mexer', { id: sessao.eu.id, o: 'mamulengo' }); }
    if (vila.aoChegar && !eu.caminho.length) { const chegou = vila.aoChegar; vila.aoChegar = null; chegou(); }
    colherMoedas(); cuidarDosChamados(agora);
    if (vila.lugar !== cenario || !$('palco').hidden || jogando()) { cenario.falantes.filosofo.calar(); cenario.falantes.danca.calar(); } // eles não falam por cima da festa
    vila.sonoplastia.quadro(agora);
    if (!$('palco').hidden) { if (loja.aberta()) loja.fechar(); mural.fechar(); } // a premiação começou
    if (vila.jogos.aberto()) vila.jogos.quadro(agora); // o mapa descansa enquanto o jogo está na frente
    else if (vila.tabuleiro.aberto()) vila.tabuleiro.quadro(agora);
    else if (!$('vila').hidden) {
      tela.medir(agora - antes);
      tela.desenhar(mundo, vila.lugar, eu, agora, Math.min(0.1, (agora - antes) / 1000));
    }
    if (!$('palco').hidden) plateia.desenhar(agora);
    antes = agora;
  };
  vila.quadro = requestAnimationFrame(quadro);
}

async function fecharVila() {
  if (!vila) return;
  const { rede, relogio, quadro, respostaMarcada, noite } = vila;
  noite.fechar(); vila.jogos.fechar(); vila.tabuleiro.fechar(); vila.sonoplastia.fechar();
  vila = null;
  fecharBancada(); controles.pintar({}); conversar(false); convidarADeitar();
  $('inventario').close(); loja.fechar(); mural.fechar();
  menuEmotes.fechar(); plateia.limpar(); atualizarUsar();
  turma = []; entrando = null;
  clearInterval(relogio); clearTimeout(respostaMarcada); cancelAnimationFrame(quadro);
  await rede.sair();
}

// ---------- mensagens ----------
// Rota no formato da rede: [[x, y], [x, y], ...], começando por onde estou.
function minhaRota() {
  vila.mundo.avancar();
  return [vila.eu, ...vila.eu.caminho].map((p) => [Math.round(p.x), Math.round(p.y)]);
}
const meuEstado = () => ({ ...cartao(), p: minhaRota(), l: vila.eu.local, mao: vila.eu.mao, i: vila.eu.item, m: vila.cenario.mamulengo.emCasa ? 1 : 0 });
const lerItem = (i) => (ehUtensilio(String(i)) ? String(i) : null);
const lerMao = (m) => (m ? normalizarEmbrulho(m) : null);

function mandarMovimento() {
  if (!vila?.movimentoPendente || !vila.orcamento.gastar()) return;
  vila.movimentoPendente = false;
  vila.rede.enviar('andar', { id: sessao.eu.id, p: minhaRota(), l: vila.eu.local });
}

// Só aceitamos rotas com cara de rota: números de verdade, dentro do mapa.
function lerRota(p) {
  if (!Array.isArray(p) || !p.length || p.length > 60) return null;
  const pontos = p.map((q) => ({ x: Number(q?.[0]), y: Number(q?.[1]) }));
  return pontos.every((q) => q.x >= 0 && q.x <= MUNDO.largura && q.y >= 0 && q.y <= MUNDO.altura) ? pontos : null;
}

function receber(tipo, d) {
  if (!vila || !d) return;
  const id = Number(d.id), { mundo, rede } = vila;

  if (id === sessao.eu.id) {
    // A mesma pessoa abriu a vila em outro lugar: a mais nova fica.
    if (tipo === 'oi' && d.s !== estaAba) outroLugar();
    return;
  }
  if (tipo === 'noite') { vila.noite.atualizar(); return; }
  if (tipo === 'jogo' || tipo === 'lance') { vila.jogos.receber(tipo, id, d); return; }
  if (tipo === 'tab') { vila.tabuleiro.receber(id, d); return; }
  if (tipo === 'casa') { if (id > 0) { vila.decoracao[id] = normalizarCasa(d.d); arrumarSala(); } return; }
  if (tipo === 'mexer') {
    const o = String(d.o), quem = mundo.pessoas.get(id);
    if (o === 'mamulengo') { if (vila.cenario.mamulengo.achado(quem?.nome ?? 'você')) registrar(null, `${quem?.nome ?? 'Alguém'} achou o Mamulengo!`); return; }
    if (o === SO_MEU) return; // veio de uma versão antiga da vila
    if (o === 'armando' || o === 'pinguim' || Object.hasOwn(ATRACOES, o) || /^p\d{1,3}$/.test(o)) vila.cenario.mexer(o, quem, mundo);
    return;
  }
  vila.vistoEm.set(id, performance.now());
  let p = mundo.pessoas.get(id);

  if (tipo === 'oi' || tipo === 'estado' || tipo === 'andar' || tipo === 'gesto' || tipo === 'usar' || tipo === 'junto' || tipo === 'juntos') {
    const rota = lerRota(d.p), local = Number(d.l) || 0;
    if (!rota) return;
    if (!p) {
      const quem = d.nome ? d : rede.presentes().get(id);
      if (!quem) return;
      p = mundo.por(id, { nome: String(quem.nome).slice(0, 24), avatar: normalizarAvatar(quem.avatar), local, mao: lerMao(d.mao), ...rota[0] });
      atualizarPresentes();
      if (tipo === 'oi') registrar(null, `${p.nome} chegou na vila`);
    }
    if (p.local !== local) mundo.mudarLocal(p, local, rota[0]);
    mundo.seguir(p, rota);
    if (d.avatar) p.avatar = normalizarAvatar(d.avatar);
    if (tipo === 'oi') responderOi();
    if (d.m) vila.cenario.mamulengo.emCasa = true; // já tinha sido achado antes de eu chegar
    if (tipo === 'estado') p.item = lerItem(d.i);
    if (tipo === 'usar' && lerItem(d.i)) {
      const item = lerItem(d.i), ate = item === 'neve' ? lerRota([d.a])?.[0] : null;
      if (item === 'neve' && (!ate || Math.hypot(ate.x - p.x, ate.y - p.y) > ALCANCE * 2)) return;
      if (p.item !== item) mundo.pegar(p, item);
      mundo.usar(p, ate);
      if (!$('palco').hidden && item !== 'neve') plateia.reagir(p, item);
    }
    if (tipo === 'gesto' && ehEmote(String(d.e))) mostrarEmote(p, String(d.e));
    if (tipo === 'junto') entrarNaTurma(p, Number(d.com), String(d.e));
    if (tipo === 'juntos') comecarTurma(p, d);
  } else if (tipo === 'visual' && p) {
    p.avatar = normalizarAvatar(d.avatar);
  } else if (tipo === 'item' && p) {
    mundo.pegar(p, lerItem(d.i));
  } else if (tipo === 'mao' && p) {
    if (d.arvore) { p.mao = null; atualizarArvore(); vila.noite.atualizar(); } else mundo.vasculhar(p, lerMao(d.mao));
  } else if (tipo === 'fala' && p) {
    const texto = String(d.t ?? '').trim().slice(0, MAX_CHAT);
    if (texto) { mundo.falar(p, texto); registrar(p.nome, texto); }
  }
}

// Quem chega diz "oi" e cada um responde onde está. Se vários chegam juntos,
// a espera sorteada junta todos os pedidos em uma resposta só.
function responderOi() {
  if (vila.respostaMarcada) return;
  vila.respostaMarcada = setTimeout(() => {
    if (!vila) return;
    vila.respostaMarcada = null;
    vila.rede.enviar('estado', meuEstado());
  }, 200 + Math.random() * 1000);
}

// Remove quem saiu. A tolerância de 5 s evita apagar alguém cujo "oi" chegou
// antes de a lista de presença ficar pronta.
function conferirPresenca() {
  if (!vila) return;
  const presentes = vila.rede.presentes();
  for (const p of vila.mundo.pessoas.values()) {
    if (p === vila.eu || presentes.has(p.id)) continue;
    if (performance.now() - (vila.vistoEm.get(p.id) ?? 0) < 5000) continue;
    vila.mundo.pessoas.delete(p.id);
    registrar(null, `${p.nome} saiu`);
  }
  atualizarPresentes();
}

let ultimaLista = '';
function atualizarPresentes() {
  const gente = [...vila.mundo.pessoas.values()].sort((a, b) => a.nome.localeCompare(b.nome));
  const assinatura = gente.map((p) => `${p.id} ${p.nome} ${mudo(p.id)}`).join('\n');
  if (assinatura === ultimaLista) return;
  ultimaLista = assinatura;
  $('quantos').textContent = gente.length === 1 ? '1 pessoa' : `${gente.length} pessoas`;
  $('presentes').replaceChildren(...gente.map((p) => {
    const li = document.createElement('li'), nome = document.createElement('span'); nome.textContent = p.nome; li.append(nome);
    if (p === vila.eu) return li;
    const b = document.createElement('button'), calada = mudo(p.id); // silencia só para mim, e só o som
    b.type = 'button'; b.setAttribute('aria-pressed', calada); b.title = calada ? `Voltar a ouvir ${p.nome}` : `Silenciar ${p.nome}`; b.setAttribute('aria-label', b.title);
    b.append(document.querySelector('#som svg').cloneNode(true)); li.append(b);
    b.onclick = () => { calarPessoa(p.id, !mudo(p.id)); atualizarPresentes(); $('presentes').querySelector(`[data-id="${p.id}"]`)?.focus(); };
    b.dataset.id = p.id; return li;
  }));
}

async function outroLugar() {
  await fecharVila();
  mostrar('aviso');
}
$('voltar').onclick = () => abrirVila();

// ---------- andar ----------
const FALAS_ARMANDO = [
  'Bem-vindo à Vila de Natal! Pode andar à vontade.',
  'Este troféu? É de ouro. O armário, no caso.',
  'Dia 27 eu abro as portas no telão. Capricha na roupa!',
  'Prenderam meu cachecol na porta de novo...',
  'Lá em cima, à esquerda, tem um mural de recordações. Eu já fui três vezes.',
];
let falaDaVez = 0;

$('tela').addEventListener('pointerdown', (ev) => {
  if (!vila?.tela.camera || !ev.isPrimary || ev.button) return;
  const { tela } = vila;
  if (tela.foco) return; // a câmera está indo para a bancada
  $('mensagem').blur(); // no celular, tocar no mapa fecha o teclado
  if ($('vila').classList.contains('conversando')) { conversar(false); return; }
  const caixa = tela.canvas.getBoundingClientRect();
  irPara(tela.paraMundo(ev.clientX - caixa.left, ev.clientY - caixa.top));
});

// No computador, o cursor vira mãozinha em cima do que dá para mexer.
$('tela').addEventListener('pointermove', (ev) => {
  if (!vila?.tela.camera || ev.pointerType !== 'mouse') return;
  const caixa = vila.tela.canvas.getBoundingClientRect();
  const ponto = vila.tela.paraMundo(ev.clientX - caixa.left, ev.clientY - caixa.top);
  if (quemChamaEm(ponto)) { vila.tela.canvas.style.cursor = 'pointer'; return; }
  if (vila.eu.item === 'neve' && quemEstaEm(ponto)) { vila.tela.canvas.style.cursor = 'crosshair'; return; }
  const alvo = oQueHaEm(ponto);
  vila.tela.canvas.style.cursor = alvo.aoChegar ? 'pointer' : '';
});

// Quem foi clicado, para jogar a bola de neve. A pessoa da frente ganha.
function quemEstaEm({ x, y }) {
  const { eu, mundo } = vila;
  return [...mundo.pessoas.values()].filter((p) => p !== eu && p.local === eu.local && !p.voo && Math.abs(p.x - x) < 34 && y > p.y - 108 && y < p.y + 30).sort((a, b) => b.y - a.y)[0];
}

// Clicou em alguém que espera companhia para um emote (ou no "+1" em cima da cabeça)?
// Devolve quem chamou: no trio, clicar em quem já entrou também vale. Só conta quem está
// esperando, então uma pessoa parada na frente não atrapalha.
function quemChamaEm({ x, y }) {
  const { eu, mundo } = vila; let melhor = null, perto = Infinity;
  for (const p of mundo.pessoas.values()) {
    if (p === eu || p.local !== eu.local || Math.abs(p.x - x) > (p.acao?.dado && y < p.y - 108 ? 74 : 34) || y < p.y - 164 || y > p.y + 30) continue;
    const dono = esperandoCom(p) ? mundo.pessoas.get(esperandoCom(p)) : p;
    if (dono && dono !== eu && !mudo(dono.id) && chamadoDe(dono) && Math.abs(p.x - x) < perto) { melhor = dono; perto = Math.abs(p.x - x); }
  }
  return melhor;
}

function irPara(ponto) {
  if (vila.eu.voo) return; // no trenó, só aproveitar a vista
  const chama = quemChamaEm(ponto); if (chama) { participar(chama); return; } // não precisa ter comprado o emote
  if (vila.eu.item === 'neve') { const alvo = quemEstaEm(ponto); if (alvo) { usarItem(alvo); return; } }
  const { destino, aoChegar } = oQueHaEm(ponto);
  andarAte(destino, aoChegar);
}

// Mexe numa atração. Todos veem; pela rede vai só o nome dela.
// Os fogos são a exceção: tomam a tela inteira e fazem barulho, então cada um solta e vê só os seus.
const SO_MEU = 'fogos';
let ultimoToque = 0;
function mexer(nome) {
  if (!vila.cenario.livre(nome)) { avisar(nome === 'rena' ? 'O trenó está passeando. Já volta!' : 'Espere o céu clarear para soltar mais.'); return; }
  avisar('');
  vila.cenario.mexer(nome, vila.eu, vila.mundo);
  if (nome === SO_MEU) return;
  if (performance.now() - ultimoToque < 900 || !vila.orcamento.gastar()) return;
  ultimoToque = performance.now();
  vila.rede.enviar('mexer', { id: sessao.eu.id, o: nome });
}
// ---------- emotes ----------
const plateia = criarPlateia($('plateia'), desenharAvatar);
const menuEmotes = criarMenu({
  avatar: () => sessao.eu.avatar, item: () => vila?.eu.item, desenharAvatar, preparar: prepararCanvas,
  ficarAberto: () => !$('palco').hidden, // no discurso, aplaudir várias vezes seguidas
  escolher: fazerEmote, chamar: chamarTurma, parceiros: [AVATAR_PADRAO, { ...AVATAR_PADRAO, madeira: 'azul', gorro: 'verde' }], pegar: pegarItem, preco: precoDe,
  trancado: (id) => avisar(`${coisa(id).nome} custa ${precoDe(id)} moedas na Dona Cômoda.`),
});
let ultimoEmote = 0;
// Na premiação, quem fez barulho espera um pouco para fazer outro: assim dá para ouvir
// os discursos. Vale para emotes e itens com som, somados; os silenciosos estão liberados.
const ESPERA_DO_SOM = 5000; let ultimoSom = -Infinity;
function esperarSom(id) { // true = ainda não pode
  if (!vila.noite.premiando() || !temSom(id)) return false;
  const falta = Math.ceil((ultimoSom + ESPERA_DO_SOM - performance.now()) / 1000);
  if (falta > 0) { avisar(`Durante a premiação, espere ${falta} s para fazer outro com som.`); return true; }
  return false;
}
// Devolve true se deu para fazer.
function fazerEmote(nome) {
  if (!vila || $('vila').hidden || vila.tela.foco) return;
  if (!$('estado').hidden) { avisar('Sem conexão. Espere voltar.'); return; }
  if (performance.now() - ultimoEmote < 900 || esperarSom(nome)) return;
  // só até zerar: ficar devendo atrasaria o andar desta pessoa na tela dos outros
  if (!vila.orcamento.gastar()) { avisar('Calma! Espere um pouquinho para o próximo emote.'); return; }
  ultimoEmote = performance.now(); if (temSom(nome)) ultimoSom = ultimoEmote;
  avisar('');
  const { eu, mundo } = vila;
  mundo.avancar();
  if (!eu.voo) { eu.caminho = []; vila.aoChegar = null; } // para onde está e faz o gesto
  mostrarEmote(eu, nome);
  // a posição vai junto: um recado só, e todos me veem parar no lugar certo
  vila.rede.enviar('gesto', { id: sessao.eu.id, e: nome, p: minhaRota(), l: eu.local });
  return true;
}
function mostrarEmote(p, nome) {
  vila.mundo.gesticular(p, nome);
  if (!$('palco').hidden) plateia.reagir(p, nome);
}
// ---------- emotes de dupla e trio ----------
// 1. Alguém chama: é um gesto comum, o de espera, e fica com um "+1" em cima da cabeça.
// 2. Quem quer participar clica nela, anda até o lado e manda "junto".
// 3. Quem chamou confere se ainda há vaga e, com a turma completa, manda "juntos", com a
//    ordem, as marcas e o resultado sorteado. Só ela decide: se dois chegarem ao mesmo
//    tempo, todos os navegadores veem a mesma pessoa entrar.
const PERTO_DO_CHAMADO = 900;
let turma = [], entrando = null; // turma: quem já entrou no MEU chamado; entrando: em qual pedi para entrar

// Quem esta pessoa está chamando: { id, faltam } ou null. (Convidado esperando o terceiro não chama ninguém.)
function chamadoDe(p) { const e = p && !p.acao?.com && emoteDe(p, performance.now()); return e ? esperaDe(e.nome) : null; }
// No trio: em qual chamado (o id de quem chamou) esta pessoa já entrou e ainda espera o terceiro.
function esperandoCom(p) { if (p.fila?.com) return p.fila.com; const e = p.acao?.com && emoteDe(p, performance.now()); return e && esperaDe(e.nome) ? p.acao.com : null; }
// As marcas em volta de quem chamou, se couber todo mundo. Na dupla, tenta primeiro o lado de quem vem.
function marcas(p, id, lado = 1) {
  for (const l of JUNTOS[id].pessoas === 2 ? [lado, -lado] : [1]) {
    const v = vagasDe(id, l).map(([dx, dy]) => ({ x: Math.round(p.x + dx), y: Math.round(p.y + dy) }));
    if (v.slice(1).every((q) => caminhoLivre(vila.lugar.grade, p, q))) return v;
  }
  return null;
}
function chamarTurma(id) {
  if (!vila || $('vila').hidden || vila.tela.foco) return;
  const { eu, mundo } = vila;
  if (!$('palco').hidden) { avisar('Em dupla e em trio, só na vila.'); return; }
  if (eu.voo) { avisar('No trenó não há espaço para isso.'); return; }
  if (eu.mao) { avisar('Suas mãos estão com o presente. Guarde-o no armário primeiro.'); return; }
  const outro = chamados().find((p) => chamadoDe(p).id === id);
  if (outro) { participar(outro); return; } // alguém já está chamando para o mesmo: entra direto
  mundo.avancar();
  if (!marcas(eu, id)) { avisar('Aqui está apertado. Chame de um lugar mais aberto.'); return; }
  if (fazerEmote(`${id}?${JUNTOS[id].pessoas - 1}`)) { turma = []; entrando = null; }
}
// Quem está chamando por perto, do mais próximo ao mais longe.
function chamados() {
  const { eu, mundo } = vila, longe = (p) => Math.hypot(p.x - eu.x, p.y - eu.y);
  return [...mundo.pessoas.values()].filter((p) => p !== eu && p.local === eu.local && !mudo(p.id) && longe(p) < PERTO_DO_CHAMADO && chamadoDe(p)).sort((a, b) => longe(a) - longe(b));
}
function participar(p) {
  const { eu } = vila, chamado = chamadoDe(p);
  if (!chamado || eu.voo || jogando() || esperandoCom(eu) === p.id) return; // já estou dentro: é só esperar
  if (eu.mao) { avisar('Suas mãos estão com o presente. Guarde-o no armário primeiro.'); return; }
  const v = marcas(p, chamado.id, eu.x < p.x ? -1 : 1);
  if (!v) { avisar('Não há espaço ao lado de quem chamou.'); return; }
  avisar('');
  const vaga = v.slice(1).sort((a, b) => Math.abs(a.x - eu.x) - Math.abs(b.x - eu.x))[0];
  andarAte(vaga, () => {
    if (chamadoDe(p)?.id !== chamado.id) { avisar('Esse já começou. Chame você!'); return; }
    entrando = { de: p.id, ate: performance.now() + 4000 };
    vila.orcamento.gastar(-99); vila.movimentoPendente = false; // a rota já vai neste recado
    vila.rede.enviar('junto', { id: sessao.eu.id, com: p.id, e: chamado.id, p: minhaRota(), l: eu.local });
    entrarNaTurma(eu, p.id, chamado.id);
  });
}
const continuaAqui = (q) => vila.mundo.pessoas.get(q.id) === q && (q.acao?.com ?? q.fila?.com) === vila.eu.id;
// Alguém (talvez eu) entrou no chamado de outra pessoa.
function entrarNaTurma(p, com, id) {
  const { mundo, eu, orcamento, rede } = vila, dono = mundo.pessoas.get(com), chamado = chamadoDe(dono);
  if (!dono || dono === p || dono.local !== p.local || chamado?.id !== id || esperandoCom(p) === com) return;
  if (chamado.faltam > 1) { // trio: falta mais um, e quem chegou espera junto
    const nome = `${id}?${chamado.faltam - 1}`;
    dono.acao = { ...dono.acao, nome, t0: performance.now() }; mundo.gesticular(p, nome); p.fila.com = com;
    if (dono === eu) turma.push(p);
    return;
  }
  if (dono !== eu) return; // completou: quem chamou é que dá a largada
  turma = turma.filter(continuaAqui);
  if (turma.length < JUNTOS[id].pessoas - 2) return; // quem já esperava desistiu: cuidarDosChamados chama de novo
  const gente = [eu, ...turma, p], v = marcas(eu, id, p.x < eu.x ? -1 : 1); turma = [];
  if (!v) return;
  if (gente.length === 3 && gente[1].x > gente[2].x) gente.push(gente.splice(1, 1)[0]); // cada um fica do lado em que já está
  const dado = JUNTOS[id].sorteia ? Math.floor(Math.random() * JUNTOS[id].sorteia) : 0;
  orcamento.gastar(-99);
  rede.enviar('juntos', { id: eu.id, e: id, g: gente.map((q) => q.id), v: v.map((q) => [q.x, q.y]), d: dado, p: minhaRota(), l: eu.local });
  mundo.comecarJuntos(id, gente, v, dado);
}
// Quem chamou deu a largada. p: quem chamou; d: o recado dela.
function comecarTurma(p, d) {
  const id = String(d.e), { mundo, eu } = vila;
  if (!ehJunto(id) || !Array.isArray(d.g) || d.g.length !== JUNTOS[id].pessoas || Number(d.g[0]) !== p.id || new Set(d.g).size !== d.g.length) return;
  const v = lerRota(d.v), gente = d.g.map((i) => mundo.pessoas.get(Number(i)));
  if (v?.length !== gente.length || v.some((q) => Math.hypot(q.x - p.x, q.y - p.y) > 400)) return;
  if (gente.includes(eu)) { // só começa comigo se eu pedi para entrar
    if (entrando?.de !== p.id || performance.now() > entrando.ate + 15000 || eu.caminho.length) gente[gente.indexOf(eu)] = null;
    else { vila.aoChegar = null; vila.movimentoPendente = false; }
  } else if (entrando?.de === p.id) avisar('Alguém chegou antes. Chame você!');
  if (entrando?.de === p.id) entrando = null;
  mundo.comecarJuntos(id, gente.map((q) => (q && q.local === p.local && !q.voo ? q : null)), v, Math.abs(Number(d.d) | 0) % (JUNTOS[id].sorteia ?? 1));
}
// Cada pessoa que chama tem um balão com "+1" em cima da cabeça, e é nela que se clica.
// Só o balão da que está mais perto de mim se abre e diz o nome do emote: assim, com
// várias pessoas chamando ao mesmo tempo, os nomes não ficam uns por cima dos outros.
const PERTO_PARA_LER = 420; let baloesEm = 0;
function cuidarDosChamados(agora) {
  if (agora - baloesEm < 200) return; baloesEm = agora;
  const { eu, mundo } = vila, meu = emoteDe(eu, agora), minha = meu && esperaDe(meu.nome);
  if (minha && turma.length && !eu.acao.com && !turma.every(continuaAqui) && fazerEmote(`${minha.id}?${JUNTOS[minha.id].pessoas - 1}`)) turma = []; // um convidado foi embora
  const lista = chamados(), aberto = minha || !lista.length || Math.hypot(lista[0].x - eu.x, lista[0].y - eu.y) > PERTO_PARA_LER ? null : lista[0];
  for (const p of mundo.pessoas.values()) if (p.acao?.tipo === 'emote' && esperaDe(p.acao.nome)) p.acao.dado = p === aberto ? 1 : 0;
}

// ---------- utensílios ----------
function pegarItem(item) {
  if (!vila || $('vila').hidden || vila.tela.foco) return;
  if (item && vila.eu.mao) { avisar('Suas mãos estão com o presente. Guarde-o no armário primeiro.'); return; }
  if (!$('estado').hidden) { avisar('Sem conexão. Espere voltar.'); return; }
  if (!vila.orcamento.gastar()) { avisar('Calma! Espere um pouquinho.'); return; }
  avisar(item === 'neve' ? 'Clique em alguém para jogar a bola de neve.' : '');
  vila.mundo.pegar(vila.eu, item);
  atualizarUsar();
  vila.rede.enviar('item', { id: sessao.eu.id, i: item });
}
// O botão de usar só existe enquanto há algo na mão.
function atualizarUsar() {
  const item = vila?.eu.item;
  $('usar-item').hidden = !item;
  if (item) $('usar-item').textContent = UTENSILIOS[item].verbo;
}
$('usar-item').onclick = () => usarItem();
addEventListener('keydown', (ev) => {
  if (ev.key !== ' ' || !vila?.eu.item || jogando() || ev.target.closest?.('input, textarea, select, button, summary, dialog') || document.querySelector('dialog[open]')) return;
  ev.preventDefault();
  if (!ev.repeat) usarItem();
});

// alvo: em quem jogar a neve. Sem alvo, vai em quem estiver mais perto.
function usarItem(alvo = null) {
  if (!vila?.eu.item || $('vila').hidden || vila.tela.foco || jogando()) return; // no tabuleiro e nos minijogos, o que está na mão descansa
  const { eu, mundo } = vila, item = eu.item, noPalco = !$('palco').hidden;
  if (eu.uso && performance.now() - eu.uso.t0 < UTENSILIOS[item].dura) return; // termina um antes do outro
  if (!$('estado').hidden) { avisar('Sem conexão. Espere voltar.'); return; }
  let ate = null;
  if (item === 'neve') {
    if (noPalco || eu.voo) { avisar(noPalco ? 'Na plateia não! Guarde a neve para a vila.' : 'Do trenó não dá para mirar.'); return; }
    mundo.avancar();
    const longe = (p) => Math.hypot(p.x - eu.x, p.y - eu.y);
    alvo ??= [...mundo.pessoas.values()].filter((p) => p !== eu && p.local === eu.local && !p.voo && longe(p) < ALCANCE).sort((a, b) => longe(a) - longe(b))[0];
    if (alvo && longe(alvo) > ALCANCE) { avisar('Longe demais. Chegue mais perto.'); return; }
    ate = alvo ? mundo.mirar(eu, alvo) : { x: eu.x + eu.dir * 260, y: eu.y };
    ate = { x: Math.round(Math.min(MUNDO.largura, Math.max(0, ate.x))), y: Math.round(ate.y) };
  }
  if (esperarSom(item)) return;
  if (!vila.orcamento.gastar()) { avisar('Calma! Espere um pouquinho.'); return; }
  if (temSom(item)) ultimoSom = performance.now();
  avisar('');
  mundo.usar(eu, ate);
  if (noPalco) plateia.reagir(eu, item);
  vila.movimentoPendente = false; // a rota já vai neste recado
  vila.rede.enviar('usar', { id: sessao.eu.id, i: item, a: ate && [ate.x, ate.y], p: minhaRota(), l: eu.local });
}
const virarPara = (x) => { if (x !== vila.eu.x) vila.eu.dir = x > vila.eu.x ? 1 : -1; };

// Nas referências do mapa: ou o personagem puxa assunto, ou quem clicou pensa alto.
let pensamento = 0;
function ouvir(nome, { pensa }) {
  if (nome !== 'danca') vila.cenario.falantes[nome]?.puxar(); // ele já respondeu ao toque (cenario.js), e duas vezes pularia uma fala
  if (pensa) vila.mundo.falar(vila.eu, pensa[pensamento++ % pensa.length]);
}

// Descobre em que a pessoa clicou: até onde andar e o que fazer ao chegar.
function oQueHaEm(destino) {
  const { eu, mundo, lugar } = vila;
  let aoChegar = null;
  const perto = (o, meiaLargura, acima, abaixo = 0) => Math.abs(destino.x - o.x) < meiaLargura && destino.y > o.y - acima && destino.y < o.y + abaixo;

  if (eu.local === LOCAL_CABANA) {
    if (perto(SAIDA_CABANA, 64, 30, 60)) { destino = { ...SAIDA_CABANA }; aoChegar = sairDaCasa; }
    else if (!vila.cenario.mamulengo.luz && perto(LAMPARINA, 24, 50, 10)) { destino = { x: LAMPARINA.x, y: LAMPARINA.y + 26 }; aoChegar = pegarLamparina; }
    else if (perto(CANTINHO, 60, 130, 24)) { destino = { x: CANTINHO.x - 62, y: CANTINHO.y + 34 }; aoChegar = conversarNaCabana; }
    else if (perto(CAVALETE, 92, 200, 8)) { destino = { x: CAVALETE.x + 20, y: CAVALETE.y + 34 }; aoChegar = () => mundo.falar(eu, '(Um armário? Uma pista? Quem desenhou isso?)'); }
  } else if (eu.local) {
    const movel = lugar.moveis.find((m) => perto(m, m.meia, m.altura, 8));
    if (movel) destino = { x: destino.x, y: movel.y + 24 };
    else if (perto(BANCADA, 118, 150, 6)) { destino = { x: BANCADA.x, y: BANCADA.y + 26 }; aoChegar = irParaBancada; }
    else if (perto(TAPETE_SAIDA, 76, 32, 60)) { destino = { ...TAPETE_SAIDA }; aoChegar = sairDaCasa; }
  } else {
    // Clicar em qualquer parte de uma casa leva até a porta e entra. (A da frente ganha.)
    const [mam] = vila.cenario.mamulengo.aqui();
    const casa = vila.mapa.casas.filter((k) => perto(k, 86, 146)).sort((a, b) => b.y - a.y)[0];
    if (mam && !mam.balao && perto(mam, 40, 104, 14)) { const n = mam.vez(); destino = { x: mam.x + (mam.lado || 1) * 66, y: mam.y + 18 }; aoChegar = () => pegarMamulengo(n); }
    else if (perto(CABANA, 78, 140, 8)) { destino = { x: CABANA.x, y: CABANA.y + 26 }; aoChegar = () => trocarDeLugar(LOCAL_CABANA, ENTRADA_CABANA); }
    else if (casa) { destino = { x: casa.x, y: casa.y + 24 }; aoChegar = () => entrarNaCasa(casa); }
    else if (perto(LOJA, 100, 165, 8)) { destino = { x: Math.min(LOJA.x + 60, Math.max(LOJA.x - 60, eu.x)), y: LOJA.y + 34 }; aoChegar = () => abrirLoja('comoda', LOJA); }
    else if (perto(ADERECOS, 84, 200, 8)) { destino = { x: Math.min(ADERECOS.x + 50, Math.max(ADERECOS.x - 50, eu.x)), y: ADERECOS.y + 34 }; aoChegar = () => abrirLoja('cabideiro', ADERECOS); }
    else if (perto(MOVEIS, 84, 158, 8)) { destino = { x: Math.min(MOVEIS.x + 50, Math.max(MOVEIS.x - 50, eu.x)), y: MOVEIS.y + 32 }; aoChegar = () => abrirLoja('poltrona', MOVEIS); }
    else if (perto(MURAL, 122, 185, 8)) { destino = { x: Math.min(MURAL.x + 70, Math.max(MURAL.x - 70, eu.x)), y: MURAL.y + 36 }; aoChegar = () => mural.abrir(); }
    else if (perto(ARMANDO, 50, 130)) {
      // para do lado de onde você veio; ele olha, dá tchau e fala
      destino = { x: ARMANDO.x + (eu.x < ARMANDO.x ? -72 : 72), y: ARMANDO.y + 24 };
      aoChegar = () => { virarPara(ARMANDO.x); mexer('armando'); mundo.falar(lugar.falante, FALAS_ARMANDO[falaDaVez++ % FALAS_ARMANDO.length]); };
    } else if (eu.mao && perto(ARVORE, 115, 250, 55)) { destino = { x: ARVORE.x, y: ARVORE.y + 72 }; aoChegar = deixarNaArvore; }
    else if (perto(vila.cenario.pinguim, 24, 62, 6)) { destino = { x: destino.x + (eu.x < destino.x ? -70 : 70), y: destino.y + 12 }; aoChegar = () => { virarPara(vila.cenario.pinguim.x); mexer('pinguim'); }; }
    else {
      const [nome, a] = Object.entries(ATRACOES).find(([, o]) => perto(o, ...o.alcance, 14)) ?? [];
      const pinheiro = a ? -1 : vila.mapa.pinheiros.findLastIndex((p) => perto(p, 24 * p.tamanho, 100 * p.tamanho));
      if (a) { destino = { ...(typeof a.para === 'function' ? a.para(eu, [...mundo.pessoas.values()]) : a.para) }; aoChegar = () => { virarPara(a.x); mexer(nome); ouvir(nome, a); }; }
      else if (pinheiro >= 0) {
        const p = vila.mapa.pinheiros[pinheiro];
        destino = { x: p.x + (eu.x < p.x ? -34 : 34), y: p.y + 6 };
        aoChegar = () => { if (Math.hypot(eu.x - p.x, eu.y - p.y) < 160) { virarPara(p.x); mexer(`p${pinheiro}`); } };
      }
    }
  }
  return { destino, aoChegar };
}

// ---------- joystick e teclas ----------
// Quem segura o joystick anda "até onde der" naquela direção, e a cada quadro a
// conta é refeita. Pela rede vai a mesma rota de sempre, e só quando a direção
// muda de verdade: seguir reto pela praça inteira custa um recado.
let guia = null, ofertaEm = 0;
const podeGuiar = () => !vila.eu.voo && !vila.tela.foco && !$('vila').hidden && $('palco').hidden && !$('cortina').classList.contains('fechada') && !document.querySelector('dialog[open]') && !jogando();
function guiar(agora) {
  const { eu, tela, lugar, orcamento } = vila, { x, y } = controles.dir, pode = podeGuiar();
  if (pode && (x || y)) {
    const angulo = Math.atan2(y, x), alvo = seguirDirecao(lugar.grade, eu, angulo);
    vila.aoChegar = null; eu.fila = null; tela.marca = null; vila.movimentoPendente = false;
    if (Math.abs(x) > 0.3) eu.dir = x > 0 ? 1 : -1;
    eu.caminho = alvo ? [alvo] : [];
    const mudou = !guia || !guia.alvo !== !alvo || (alvo && (Math.abs(Math.atan2(Math.sin(angulo - guia.angulo), Math.cos(angulo - guia.angulo))) > 0.3 || Math.hypot(alvo.x - guia.alvo.x, alvo.y - guia.alvo.y) > 90));
    // deixa sempre uma ficha guardada para o recado de "parei"
    if (!guia || (mudou && agora - guia.em > 250 && orcamento.gastar(2))) { guia = { angulo, alvo, em: agora }; vila.rede.enviar('andar', { id: sessao.eu.id, p: minhaRota(), l: eu.local }); }
  } else if (guia) {
    guia = null;
    if (pode) { eu.caminho = []; vila.movimentoPendente = true; }
  }
  if (agora - ofertaEm > 140) { ofertaEm = agora; oferecer(pode); }
}

// O botão de ação: o que há de mais perto para fazer. Mostra o verbo e, ao
// apertar, faz o mesmo que um clique ali.
const VERBOS = { sino: 'Tocar o sino', rena: 'Andar de trenó', fogueira: 'Assar marshmallow', fogos: 'Soltar fogos', neve: 'Cutucar', toppers: 'Olhar a árvore', tambor: 'Batucar', bruto: 'Chegar perto', filosofo: 'Conversar', danca: 'Conversar', moto: 'Olhar a moto' };
function coisasPorPerto() {
  const { eu, lugar, mapa, cenario } = vila;
  if (eu.local === LOCAL_CABANA) return [[SAIDA_CABANA, 'Sair', 0], !cenario.mamulengo.luz && [LAMPARINA, 'Pegar', -10], [CANTINHO, 'Conversar', -40], [CAVALETE, 'Olhar', -60]];
  if (eu.local) return [[TAPETE_SAIDA, 'Sair', 0], [BANCADA, 'Usar a bancada', -60]];
  return [
    ...mapa.casas.map((k) => [k, k.dono === sessao.eu.id ? 'Entrar em casa' : 'Entrar', -30]),
    [CABANA, 'Entrar', -40], [LOJA, 'Entrar na loja', -60], [ADERECOS, 'Entrar na loja', -60], [MOVEIS, 'Entrar na loja', -60], [MURAL, 'Ver as fotos', -60],
    [ARMANDO, 'Falar', -50], eu.mao && [ARVORE, 'Pôr na árvore', -40], [cenario.pinguim, 'Brincar', -20],
    ...Object.entries(ATRACOES).map(([nome, a]) => [a, VERBOS[nome] ?? 'Ver de perto', -12]),
  ];
}
let oferta = null;
function oferecer(pode) {
  const { eu } = vila; oferta = null; let menor = 96;
  if (pode && (noToque() || controles.teclado)) for (const c of coisasPorPerto()) {
    if (!c) continue;
    const [o, verbo, sobe] = c;
    if (Math.hypot(o.x - eu.x, o.y - eu.y) > 190) continue;
    const ponto = { x: o.x, y: o.y + sobe }, { destino, aoChegar } = oQueHaEm(ponto);
    const d = Math.hypot(destino.x - eu.x, destino.y - eu.y);
    if (aoChegar && d < menor) { menor = d; oferta = { ponto, verbo }; }
  }
  if (!jogando()) controles.pintar({ joystick: pode && !$('vila').classList.contains('conversando'), acao: $('vila').classList.contains('conversando') ? '' : oferta?.verbo });
}
const jogando = () => !!(vila?.jogos?.aberto() || vila?.tabuleiro?.aberto());
controles.aoAgir = () => {
  if (!vila || !oferta || !podeGuiar()) return;
  const { destino, aoChegar } = oQueHaEm(oferta.ponto);
  if (aoChegar) andarAte(destino, aoChegar);
};

// No celular o campo de texto fica guardado: o botão Chat abre e fecha.
function conversar(sim) {
  $('vila').classList.toggle('conversando', sim); $('abrir-chat').setAttribute('aria-expanded', sim); ofertaEm = 0;
  if (sim) { $('mensagem').focus(); $('conversa').scrollTop = $('conversa').scrollHeight; } else $('mensagem').blur();
}
$('abrir-chat').onclick = () => conversar(!$('vila').classList.contains('conversando'));

// Celular em pé: convida a deitar, uma vez por visita.
let ficaEmPe = false;
const emPe = matchMedia('(orientation: portrait)');
// largura da tela do aparelho, e não da janela: o teclado aberto não conta
const convidarADeitar = () => { $('deitar').hidden = jogando() || ficaEmPe || !vila || !noToque() || !emPe.matches || Math.min(screen.width, screen.height) > 600 || $('vila').hidden; };
emPe.addEventListener('change', convidarADeitar);
$('deitar-nao').onclick = () => { ficaEmPe = true; convidarADeitar(); };

function andarAte(destino, aoChegar = null) {
  const { tela, eu, mundo, lugar } = vila;
  mundo.avancar();
  if (eu.voo) Object.assign(eu, { voo: null, alto: 0 }); // chamado da noite no meio do passeio: desce
  eu.fila = null;
  eu.caminho = acharCaminho(lugar.grade, eu, destino);
  const fim = eu.caminho.at(-1);
  if (fim) tela.marca = { ...fim, t: performance.now() };
  vila.aoChegar = aoChegar;
  vila.movimentoPendente = true; // sai já no próximo quadro, se houver ficha
}

// Os atalhos da faixa: ir para casa, ir para a árvore ou levar o presente até ela.
async function irParaLugar(onde) {
  const esta = vila;
  if (esta.tela.foco) return;
  if (onde === 'levar' && presente?.onde === 'dentro') { presente.onde = 'mao'; segurar(presente.embrulho); await espera(DURACAO_GESTO); }
  if (vila !== esta) return;
  if (esta.eu.local) await sairDaCasa();
  if (vila !== esta) return;
  const casa = esta.mapa.casas.find((k) => k.dono === sessao.eu.id);
  if (onde === 'casa' && casa) andarAte({ x: casa.x, y: casa.y + 24 }, () => entrarNaCasa(casa));
  if (onde === 'levar') andarAte({ x: ARVORE.x, y: ARVORE.y + 72 }, deixarNaArvore);
  if (onde === 'arvore') { // cada um para num ponto diferente da roda
    const volta = (sessao.eu.id * 2.4) % (Math.PI * 2);
    andarAte({ x: ARVORE.x + Math.cos(volta) * 210, y: ARVORE.y + 40 + Math.sin(volta) * 95 });
  }
}

// ---------- conversar ----------
let limparAviso = 0;
const avisar = (texto) => { // some sozinho: no celular ele fica por cima dos botões
  $('chat-erro').textContent = texto; clearTimeout(limparAviso);
  if (texto) limparAviso = setTimeout(() => { $('chat-erro').textContent = ''; }, 2500 + texto.length * 45);
};
let ultimaFala = 0;
$('form-chat').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const texto = $('mensagem').value.trim().slice(0, MAX_CHAT);
  if (!texto || !vila) return;
  if (!$('estado').hidden) { $('chat-erro').textContent = 'Sem conexão. Espere voltar para mandar.'; return; }
  if (Date.now() - ultimaFala < 700 || !vila.orcamento.gastar(-4)) { $('chat-erro').textContent = 'Calma! Espere um pouquinho para mandar outra.'; return; }
  ultimaFala = Date.now();
  $('chat-erro').textContent = '';
  $('mensagem').value = '';
  vila.mundo.falar(vila.eu, texto);
  registrar(vila.eu.nome, texto);
  if (noToque()) conversar(false);
  vila.rede.enviar('fala', { id: sessao.eu.id, t: texto });
});

// textContent (e nunca innerHTML): o que alguém digita jamais vira código.
function registrar(nome, texto) {
  const li = document.createElement('li');
  if (nome) { const b = document.createElement('b'); b.textContent = `${nome}: `; li.append(b); } else li.className = 'sistema';
  li.append(texto);
  const lista = $('conversa');
  lista.append(li);
  while (lista.children.length > 60) lista.firstChild.remove();
  lista.scrollTop = lista.scrollHeight;
}

// Enter foca o chat, como nos jogos antigos.
addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' && vila && !$('vila').hidden && !jogando() && document.activeElement === document.body) { ev.preventDefault(); $('mensagem').focus(); }
  if (ev.key === 'Escape' && document.activeElement === $('mensagem')) $('mensagem').blur();
});

$('conversa-botao').onclick = () => {
  const aberta = $('vila').classList.toggle('conversa-aberta');
  $('conversa-botao').setAttribute('aria-expanded', aberta);
  $('conversa').scrollTop = $('conversa').scrollHeight;
};
$('abrir-armario').onclick = () => { $('menu').open = false; abrirArmario(); };
$('sair').onclick = async () => {
  const { token } = sessao;
  $('menu').open = false;
  guarda.removeItem(CHAVE);
  await fecharVila();
  sessao = null; esquecerConta();
  api.sair(token).catch(console.error);
  iniciar();
};

// ---------- som ----------
function pintarSom() {
  for (const [id, k] of [['som-musica', 'musica'], ['som-sons', 'sons']]) $(id).value = Math.round(volumes[k] * 100);
  $('som-mudo').textContent = volumes.mudo ? 'Ligar o som' : 'Silenciar tudo';
  $('som').setAttribute('aria-pressed', volumes.mudo); $('som').title = $('som-mudo').textContent; $('som').setAttribute('aria-label', $('som-mudo').textContent);
}
for (const [id, k] of [['som-musica', 'musica'], ['som-sons', 'sons']]) {
  $(id).oninput = () => { mudarVolume({ [k]: $(id).value / 100, mudo: false }); pintarSom(); };
  $(id).onchange = () => { if (k === 'sons') tocar('moeda'); }; // uma amostra do volume novo
}
$('som').onclick = $('som-mudo').onclick = () => { mudarVolume({ mudo: !volumes.mudo }); pintarSom(); };
pintarSom();
const pintarEmotesMudos = () => { $('som-emotes').textContent = silencio.emotes ? 'Ouvir os emotes' : 'Silenciar emotes'; $('som-emotes').title = 'O som dos emotes, da corneta e dos outros itens, de todos'; $('som-emotes').setAttribute('aria-pressed', silencio.emotes); };
$('som-emotes').onclick = () => { calarEmotes(!silencio.emotes); pintarEmotesMudos(); };
pintarEmotesMudos();

// ---------- animações ----------
const pintarCalma = () => { $('animacoes').textContent = calma ? 'Ligar animações' : 'Reduzir animações'; };
$('animacoes').onclick = () => { mudarCalma(!calma); pintarCalma(); };
pintarCalma();

// ---------- tamanho da tela ----------
// visualViewport é a parte realmente visível: encolhe quando o teclado do
// celular abre, e assim o campo de texto nunca fica escondido atrás dele.
function ajustarTela() {
  document.documentElement.style.setProperty('--altura', `${visualViewport?.height ?? innerHeight}px`);
  scrollTo(0, 0);
}
visualViewport?.addEventListener('resize', ajustarTela);
ajustarTela();
new ResizeObserver(() => { if (vila && !$('vila').hidden) vila.tela.ajustar(); }).observe($('tela'));

iniciar();
