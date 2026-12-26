// API — perguntas ao banco: quem existe, entrar, salvar o avatar.
// Há duas versões com as mesmas funções: a de verdade (Supabase) e a de
// demonstração. O resto do jogo não sabe qual das duas está usando.

import { SUPABASE, DEMO } from './config.js';

export const modoDemo = !SUPABASE.url || !SUPABASE.chave;
export let supabase = null;

async function conectar() {
  if (supabase) return supabase;
  // Versão fixa de propósito: uma atualização da biblioteca não pode quebrar a festa.
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm');
  supabase = createClient(SUPABASE.url, SUPABASE.chave, {
    auth: { persistSession: false, autoRefreshToken: false }, // não usamos o login do Supabase
    // O navegador "adormece" abas escondidas (todo mundo vai alternar com o
    // Discord). Com worker, o sinal de vida da conexão continua batendo.
    realtime: { worker: true },
  });
  return supabase;
}

async function rpc(funcao, parametros) {
  const { data, error } = await (await conectar()).rpc(funcao, parametros);
  if (error) throw Object.assign(new Error(error.message), { code: error.code });
  return data;
}

const real = {
  listar: () => rpc('listar_participantes'),
  entrar: (id, codigo) => rpc('entrar', { p_id: id, p_codigo: codigo }),
  retomar: (token) => rpc('retomar', { p_token: token }),
  sair: (token) => rpc('sair', { p_token: token }),
  salvarAvatar: (token, avatar) => rpc('salvar_avatar', { p_token: token, p_avatar: avatar }),
  meuPresente: (token) => rpc('meu_presente', { p_token: token }),
  meuInventario: (token) => rpc('meu_inventario', { p_token: token }),
  salvarPresente: (token, { embrulho, mensagem, imagem, para }) =>
    rpc('salvar_presente', { p_token: token, p_embrulho: embrulho, p_mensagem: mensagem, p_imagem: imagem, p_para: para }),
  porNaArvore: (token, sim) => rpc('por_na_arvore', { p_token: token, p_sim: sim }),
  presentesDaArvore: (token) => rpc('presentes_da_arvore', { p_token: token }),
  noiteEstado: (token) => rpc('noite_estado', { p_token: token }),
  presenteAberto: (token) => rpc('presente_aberto', { p_token: token }),
  creditosDaNoite: (token) => rpc('creditos_da_noite', { p_token: token }),
  noiteAcao: (token, versao, acao, dados) => rpc('noite_acao', { p_token: token, p_versao: versao, p_acao: acao, p_dados: dados }),
  listarPremios: (token) => rpc('listar_premios', { p_token: token }),
  salvarPremio: (token, ordem, premio) => rpc('salvar_premio', { p_token: token, p_ordem: ordem, p_premio: premio }),
  premioIndicados: (token) => rpc('premio_indicados', { p_token: token }),
  minhaCarteira: (token) => rpc('minha_carteira', { p_token: token }),
  pegarMoeda: (token, moeda) => rpc('pegar_moeda', { p_token: token, p_moeda: moeda }),
  comprar: (token, item) => rpc('comprar', { p_token: token, p_item: item }),
  salvarCasa: (token, decoracao) => rpc('salvar_casa', { p_token: token, p_decoracao: decoracao }),
  casasDecoradas: (token) => rpc('casas_decoradas', { p_token: token }),
  muralLista: (token) => rpc('mural_lista', { p_token: token }),
  muralMinis: (token, ids) => rpc('mural_minis', { p_token: token, p_ids: ids }),
  muralFoto: (token, id) => rpc('mural_foto', { p_token: token, p_id: id }),
  muralPor: (token, { mini, foto, l, a }) => rpc('mural_por', { p_token: token, p_mini: mini, p_foto: foto, p_largura: l, p_altura: a }),
  muralTirar: (token, id) => rpc('mural_tirar', { p_token: token, p_id: id }),
  jogoEstado: (token) => rpc('jogo_estado', { p_token: token }),
  jogoPronto: (token, n) => rpc('jogo_pronto', { p_token: token, p_n: n }),
  jogoResultado: (token, n, pontos, dados) => rpc('jogo_resultado', { p_token: token, p_n: n, p_pontos: pontos, p_dados: dados }),
  jogoConferir: (token) => rpc('jogo_conferir', { p_token: token }),
  jogoApurar: (token, n, pontos) => rpc('jogo_apurar', { p_token: token, p_n: n, p_pontos: pontos }),
  jogoAcao: (token, acao, dados) => rpc('jogo_acao', { p_token: token, p_acao: acao, p_dados: dados }),
  tabEstado: (token) => rpc('tabuleiro_estado', { p_token: token }),
  tabEntrar: (token, n) => rpc('tabuleiro_entrar', { p_token: token, p_n: n }),
  tabJogar: (token, n, rodada, rumo) => rpc('tabuleiro_jogar', { p_token: token, p_n: n, p_rodada: rodada, p_rumo: rumo }),
  tabConferir: (token) => rpc('tabuleiro_conferir', { p_token: token }),
  tabPassar: (token, n, passo, estado, jogo) => rpc('tabuleiro_passar', { p_token: token, p_n: n, p_passo: passo, p_estado: estado, p_jogo: jogo }),
  tabPremiar: (token, n, lugares) => rpc('tabuleiro_premiar', { p_token: token, p_n: n, p_lugares: lugares }),
  tabAcao: (token, acao, dados) => rpc('tabuleiro_acao', { p_token: token, p_acao: acao, p_dados: dados }),
};

const demoLista = DEMO.map((nome, i) => ({ id: i + 1, nome, lote: i }));
const demoSessao = (id) => {
  const p = demoLista.find((x) => x.id === Number(id));
  if (!p) return { ok: false, erro: 'sessao' };
  const avatar = JSON.parse(localStorage.getItem(`vila-demo-avatar-${p.id}`) || 'null');
  return { ok: true, token: String(p.id), canal: 'vila-demo', eu: { ...p, organizador: p.id <= 2, avatar } };
};
const demoPresente = (token) => JSON.parse(localStorage.getItem(`vila-demo-presente-${token}`) || 'null');
const guardarDemo = (token, p) => localStorage.setItem(`vila-demo-presente-${token}`, JSON.stringify(p));
// a loja da demonstração mora no navegador; a de verdade, no banco
const PRECOS_DEMO = { confete: 8, corneta: 10, mao: 12, amor: 6, chorar: 6, cambalhota: 8, cochilar: 5, 'pose-t': 4, 'pose-ninja': 6, 'pose-apontar': 8, 'pose-dramatica': 8, 'pose-envergar': 8, 'pose-voar': 10, 'pose-pouso': 10, 'pose-teia': 10, 'pose-energia': 12, 'pose-poder': 12, 'roupa-paleto': 10, 'roupa-couro': 10, 'roupa-noel': 12, 'roupa-vestido': 10, 'roupa-jaleco': 8, 'roupa-camisa10': 8, 'roupa-quimono': 12, 'roupa-nuvens': 14, 'roupa-colegial': 14, 'roupa-heroi': 12, 'gorro-aureola': 6, 'gorro-unicornio': 8, 'gorro-pirata': 8, 'gorro-mago': 10, 'gorro-pinheirinho': 10, 'gorro-astronauta': 14, 'acessorio-perolas': 6, 'acessorio-monoculo': 6, 'acessorio-faixa': 8, 'acessorio-capa': 12, 'acessorio-asas': 14, 'madeira-metal': 14, 'madeira-gelo': 16, 'madeira-fogo': 20, 'madeira-terra': 14, 'gorro-capitao': 8, 'gorro-quepe': 10, 'gorro-pinguim': 8, 'gorro-embrulho': 6, 'gorro-iglu': 10, 'gorro-seta': 10, 'acessorio-torcida': 8, 'acessorio-relogio': 12, 'acessorio-esqui': 8, 'acessorio-bolas': 6, 'acessorio-mascara': 14, 'acessorio-meia': 6, 'gorro-boina': 8, 'acessorio-coracao': 8, 'acessorio-galante': 10, 'gorro-roqueiro': 10, 'gorro-doutora': 8, 'acessorio-granada': 12, 'acessorio-manopla': 16, 'parede-noite': 8, 'parede-bengala': 6, 'parede-floral': 8, 'piso-xadrez': 8, 'piso-carpete': 6, 'piso-gelo': 10, 'tapete-estrela': 6, 'tapete-biscoito': 8, 'tapete-persa': 8, 'sofa-florido': 10, 'sofa-balanco': 8, 'sofa-pufes': 6, 'canto-piano': 14, 'canto-aquario': 10, 'canto-fliperama': 14, 'quadro-retrato': 6, 'quadro-cuco': 8, 'luz-pisca': 6, 'luz-globo': 14, 'parede-quadrinho': 8, 'parede-codigo': 8, 'parede-blocos': 10, 'piso-tatame': 6, 'piso-grama': 8, 'piso-nave': 10, 'tapete-controle': 8, 'tapete-radar': 8, 'tapete-circulo': 10, 'sofa-kotatsu': 10, 'sofa-gamer': 12, 'sofa-trono': 14, 'canto-espadao': 10, 'canto-estante': 12, 'canto-setup': 14, 'canto-portal': 16, 'quadro-procurado': 6, 'quadro-vidas': 6, 'quadro-katanas': 8, 'luz-lanternas': 8, 'luz-neon': 10, 'luz-esferas': 14 };
const lojaDemo = (token) => JSON.parse(localStorage.getItem(`vila-demo-loja-${token}`) || '{"moedas":[],"itens":[]}');
const saldoDemo = (k) => k.moedas.reduce((s, m) => s + ((m > 40 && m < 46) || m > 75 ? 5 : 1), 0) - k.itens.reduce((s, i) => s + PRECOS_DEMO[i], 0);
const guardarLoja = (token, k) => { localStorage.setItem(`vila-demo-loja-${token}`, JSON.stringify(k)); return { ok: true, saldo: saldoDemo(k) }; };
const muralDemo = []; // o mural da demonstração some ao recarregar
const demo = {
  muralLista: async () => muralDemo.map(({ id, l, a }) => ({ id, l, a })),
  muralMinis: async (_, ids) => muralDemo.filter((f) => ids.includes(f.id)).map(({ id, mini }) => ({ id, mini })),
  muralFoto: async (_, id) => muralDemo.find((f) => f.id === id)?.foto,
  muralPor: async (_, f) => { const repetida = muralDemo.some((x) => x.foto === f.foto); if (!repetida) muralDemo.push({ ...f, id: (muralDemo.at(-1)?.id ?? 0) + 1 }); return { ok: true, repetida }; },
  muralTirar: async (_, id) => { muralDemo.splice(muralDemo.findIndex((f) => f.id === id), 1); return { ok: true }; },
  salvarCasa: async (token, d) => { localStorage.setItem('vila-demo-casas', JSON.stringify({ ...(await demo.casasDecoradas()), [token]: d })); return true; },
  casasDecoradas: async () => JSON.parse(localStorage.getItem('vila-demo-casas') || '{}'),
  minhaCarteira: async (token) => { const k = lojaDemo(token); return { ok: true, ...k, saldo: saldoDemo(k), precos: PRECOS_DEMO }; },
  pegarMoeda: async (token, m) => { const k = lojaDemo(token); if (!k.moedas.includes(m)) k.moedas.push(m); return guardarLoja(token, k); },
  comprar: async (token, item) => { const k = lojaDemo(token); if (saldoDemo(k) < PRECOS_DEMO[item]) return { ok: false, erro: 'saldo' }; if (!k.itens.includes(item)) k.itens.push(item); return guardarLoja(token, k); },
  listar: async () => demoLista,
  entrar: async (id, codigo) => (codigo === '0000' ? demoSessao(id) : { ok: false, erro: 'codigo' }),
  retomar: async (token) => demoSessao(token),
  sair: async () => {},
  salvarAvatar: async (token, avatar) => { localStorage.setItem(`vila-demo-avatar-${token}`, JSON.stringify(avatar)); return true; },
  // na demonstração, cada um "tirou" o próximo da lista
  meuPresente: async (token) => {
    const { id, nome } = demoLista[Number(token) % demoLista.length];
    return { ok: true, mudou: false, houve_sorteio: true, para: { id, nome }, ...demoPresente(token) };
  },
  meuInventario: async (token) => demoPresente(token),
  salvarPresente: async (token, { embrulho, mensagem, imagem }) => { guardarDemo(token, { embrulho, mensagem, imagem, na_arvore: false }); return { ok: true }; },
  porNaArvore: async (token, sim) => { const p = demoPresente(token); if (p) guardarDemo(token, { ...p, na_arvore: sim }); return !!p; },
  presentesDaArvore: async () => demoLista.map((p) => demoPresente(p.id)).filter((p) => p?.na_arvore).map((p) => p.embrulho),
  jogoEstado: async () => null, // na demonstração, só o treino
  tabEstado: async () => null,
  noiteEstado: async () => null, // as etapas da noite só existem com o banco de verdade
};

export const api = modoDemo ? demo : real;
