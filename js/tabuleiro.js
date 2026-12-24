// TABULEIRO — um jogo de trilha num mapa só dele: cada um joga o dado, anda, compra
// e, a cada rodada, todos disputam um minijogo.
//
// Quem é quem:
//   trilha.js            as regras e as contas (nada de tela)
//   campo.js, itens.js   o desenho do mapa e dos itens
//   06_tabuleiro.sql     em que etapa a partida está
//   este arquivo         mostra tudo e avisa o banco quando uma etapa acaba
//   jogos.js             toca o minijogo de cada rodada, como sempre
//
// A RODADA NA TELA. Cada um joga e o próprio boneco já sai andando: a caminhada não
// depende dos outros. Num tapete (loja, fogueira, sino, lago) ele para, a pessoa
// escolhe e ele segue com os passos que sobraram. Quando todos jogaram, o banco diz
// "andar": quem ainda está a caminho termina, e aí acontece o efeito das casas, igual
// para todos, porque sai de rodar(). No fim, o primeiro da fila entrega a conta ao
// banco; os outros esperam um pouco e só entregam se ele tiver sumido.

import { api } from './api.js';
import { desenharAvatar, normalizarAvatar } from './avatar.js';
import { criarTreno } from './atracoes.js';
import { desenharMamulengo } from './mamulengo.js';
import { ARMANDO } from './mapa.js';
import { criarCampo, noGeloDaqui, GELO } from './campo.js';
import { figura } from './itens.js';
import { Mundo, Tela } from './mundo.js';
import { noToque, deitarTela } from './controles.js';
import { CORES, TITULO, escrever, desenharPodio, confete, el, rosto } from './podio.js';
import { tocar } from './som.js';
import { CASAS, PARADAS, PARTIDA, PRECO, FACES, RETA_FINAL, APOSTA, PREMIO_SINO, PATINS, ROTULOS, LOJAS, ITENS, PORTAS, distancia, completar, caminhar, rodar, pagar, jogoDaRodada, encerrar, classificar } from './trilha.js';

const $ = (id) => document.getElementById(id);
const PRAZO = 45000, PASSO = 340;            // ms para jogar, andar e comprar; velocidade dos peões
const LIMITE = 14000;                        // rodada fechada: quem não chegou até aqui aparece no destino
const MUDANCA = 3400;                        // o Armando se mudando
const PLACAR = 9000;                         // quanto tempo o resultado do minijogo fica na tela
const ABRE = 2600, PREMIO = 5200;            // cerimônia do fim
const COR = { verde: '#2f9e5b', vermelha: '#c8323a', presente: '#e0a21f', treno: '#2f7fd6', mamulengo: '#33264a', partida: '#f6ecd8' };
const { min, max, sin, hypot, floor, ceil } = Math;
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const faltam = (n) => (n > 1 ? `Faltam ${n} casas` : 'Falta 1 casa');
const biscoitos = (n) => plural(n, 'biscoito', 'biscoitos');

// ganchos: token(), eu(), online(), enviar(tipo, dados), podeAbrir(), aoMudar(aberto),
//   cenario(), jogos() -> { atualizar, aberto, pintarFaixa }, JOGOS
export function criarTabuleiro(ganchos) {
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let e = null, vivo = true, semBanco = false, diferenca = 0, emCurso = null, repetir = false, perguntou = 0, mandando = false, ocupado = false;
  let aberto = false, dispensei = 0, tela = null, medida = { L: 0, A: 0, esq: 0, dir: 0 }, ultimo = 0;
  let mundo = null, campo = null;     // os peões, e o mapa onde eles andam
  let cena = null, cenaFim = 0, guardado = null, jogada = null, conta = null, carteira = {}, voando = [], notas = [], placarEm = 0, cartao = '', fim = null, treno = null;
  const andando = new Map();          // id -> a caminhada que está na tela
  const casaDe = new Map();           // id -> { casa, vaga } de quem está parado

  // ===================== falar com o banco =====================
  function atualizar() {
    if (semBanco) return Promise.resolve();
    if (emCurso) { repetir = true; return emCurso; }
    emCurso = (async () => {
      do {
        repetir = false; perguntou = performance.now();
        try { const novo = await api.tabEstado(ganchos.token()); if (vivo && novo) aplicar(novo); }
        catch (erro) { if (erro.code === 'PGRST202') semBanco = true; console.warn('Sem tabuleiro:', erro.message); }
      } while (repetir && vivo && !semBanco);
      emCurso = null;
    })();
    return emCurso;
  }
  const avisarTodos = () => ganchos.enviar('tab', { id: meuId() });
  const meuId = () => ganchos.eu().id;
  const ids = () => e.ordem;
  const participo = () => !!e?.jogam.some((p) => p.id === meuId());
  const emJogo = () => !!e && !['nada', 'convite', 'final'].includes(e.fase);
  const desde = () => performance.now() + (e.desde - Date.now() - diferenca); // o começo da etapa, no relógio daqui
  const nomeDe = (id) => e.jogam.find((p) => p.id === Number(id))?.nome ?? 'alguém';
  const corDe = (id) => CORES[e.jogam.findIndex((p) => p.id === id) % CORES.length];

  function aplicar(novo) {
    if (e && (novo.n < e.n || (novo.n === e.n && novo.passo < e.passo))) return; // resposta antiga que chegou depois
    const antes = e, mudou = !antes || antes.n !== novo.n || antes.passo !== novo.passo;
    // no meio da cena, a novidade espera os peões pararem
    if (cena && mudou && antes.n === novo.n && novo.fase !== 'nada') { guardado = novo; return; }
    guardado = null; if (mudou) { cena = null; cenaFim = 0; }
    e = novo; diferenca = e.agora - Date.now();
    if (mudou) { conta = null; placarEm = 0; if (!antes || antes.n !== e.n || antes.rodada !== e.rodada) jogada = null; }
    if (e.fase !== 'nada' && dispensei !== e.n && !aberto && ganchos.podeAbrir() && (e.fase === 'convite' || participo())) abrir();
    if (aberto && e.fase === 'nada') fechar();
    if (aberto) {
      if (mudou && e.fase === 'andar') comecarCena();
      else if (!cena) arrumar(mudou);
    }
    if (mudou && e.fase === 'jogo' && !cena) ganchos.jogos().atualizar();
    ganchos.jogos().pintarFaixa(); pintarFaixa(); pintarPainel();
  }

  async function agir(acao, extra = {}) {
    if (ocupado) return false;
    ocupado = true; dizer('');
    try {
      const r = await api.tabAcao(ganchos.token(), acao, extra);
      if (r.ok) { avisarTodos(); if (acao === 'pular' || acao === 'encerrar') { ganchos.enviar('jogo', { id: meuId() }); ganchos.jogos().atualizar(); } } else dizer(r.erro);
      await atualizar(); return r.ok;
    } catch (erro) { console.error(erro); dizer(erro.code === 'PGRST202' ? 'Falta rodar o 06_tabuleiro.sql no Supabase.' : 'A conexão falhou. Tente de novo.'); return false; }
    finally { ocupado = false; }
  }
  const dizer = (texto) => { $('jogos-erro').textContent = texto; $('tab-erro').textContent = texto; };

  // A rodada inteira, calculada uma vez só.
  function fazerConta() {
    if (conta) return conta;
    const res = rodar({ estado: e.estado, semente: e.semente, ordem: ids(), jogaram: e.jogaram, ausentes: e.ausentes, rodada: e.rodada, rodadas: e.rodadas }), lista = Object.values(res.gente);
    const anda = max(0, ...lista.map((m) => m.passos.reduce((t, q) => t + (q.casa !== undefined ? 330 : 900), 0))), mostra = lista.some((m) => m.usou === 'pote' || m.usou === 'cartola') ? 4200 : 3000, mudou = res.armando.de !== res.armando.para;
    conta = { res, mostra, fim: min(LIMITE, anda) + 500 + mostra + (mudou ? MUDANCA : 0) }; // fim: só uma estimativa, para quem está com o tabuleiro fechado
    return conta;
  }

  // ===================== o andamento da partida =====================
  // Em que lugar da fila estou para avisar o banco. O primeiro avisa na hora.
  function minhaVez() { const aqui = new Set(ganchos.online().map((p) => p.id)); return max(0, ids().filter((id) => aqui.has(id)).sort((a, b) => a - b).indexOf(meuId())); }
  async function passar(estado, jogo = null) {
    mandando = true; const { n, passo } = e;
    try { if (await api.tabPassar(ganchos.token(), n, passo, estado, jogo)) { avisarTodos(); if (!jogo) ganchos.enviar('jogo', { id: meuId() }); } }
    catch (erro) { console.warn('Etapa não entregue:', erro.message); await new Promise((ok) => setTimeout(ok, 1500)); }
    mandando = false; if (!jogo) ganchos.jogos().atualizar(); atualizar();
  }
  async function conferir() {
    mandando = true;
    try { if (await api.tabConferir(ganchos.token())) { avisarTodos(); if (e.fase === 'jogo') ganchos.enviar('jogo', { id: meuId() }); } } catch (erro) { console.warn('Tabuleiro:', erro.message); }
    if (e.fase === 'jogo') ganchos.jogos().atualizar();
    await atualizar(); setTimeout(() => { mandando = false; }, 1200);
  }
  const ronda = setInterval(() => {
    if (!e || semBanco || !vivo) return;
    const agora = performance.now(), passou = agora - desde(), vez = minhaVez();
    if (participo() && !mandando) {
      if (e.fase === 'dado' && jogada?.j && !jogada.enviada && passou > PRAZO - 1500) { jogada.acabou = true; seguirJogada(); } // parei para pensar demais: vai o que já escolhi
      if (e.fase === 'dado' && passou > PRAZO + 300 + vez * 400) { conferir(); return; }
      if (e.fase === 'andar' && (cenaFim ? agora > cenaFim + vez * 700 : passou > fazerConta().fim + (aberto ? 9000 : 2000) + vez * 700)) {
        const jogo = ganchos.JOGOS[jogoDaRodada(e.n, e.rodada, Object.keys(ganchos.JOGOS))], aqui = new Set(ganchos.online().map((p) => p.id));
        passar(conta.res.estado, { jogo: jogo.id, dura: jogo.dura, apura: !!jogo.apurar, ids: ids().filter((id) => aqui.has(id) && !(e.ausentes.includes(id) && e.jogaram[id] === undefined)) }); return;
      }
      if (e.fase === 'jogo' && ['placar', 'nada'].includes(e.jogo_fase)) {
        placarEm ||= agora;
        if (agora - placarEm > (e.jogo_fase === 'placar' ? PLACAR : 1200) + vez * 700) { passar(pagar(e.estado, e.ganhos, ids())); return; }
      } else if (e.fase === 'jogo' && e.jogo_fase === 'regras' && passou > 40300 + vez * 500 && agora - perguntou > 3000) { conferir(); return; }
    }
    const cada = { nada: 15000, convite: 4000, dado: 5000, andar: conta && passou > conta.fim ? 2500 : 9000, jogo: 6000, final: 15000 }[e.fase];
    if (agora - perguntou > cada) atualizar();
  }, 400);

  // ===================== abrir e fechar =====================
  function abrir() {
    aberto = true; ultimo = 0; $('tabuleiro').hidden = false; document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    treno ??= criarTreno(min(2, devicePixelRatio || 1));
    mundo = new Mundo(); mundo.temNeve = () => false; mundo.noGelo = noGeloDaqui;
    campo = Object.assign(criarCampo(), { noChao: desenharTrilha, porCima: desenharPorCima }); armandoEm = null;
    ganchos.aoMudar(true); medida = deitarTela('tabuleiro');
    tela = new Tela($('tab-tela'), () => ({ width: medida.L, height: medida.A }));
    cena = null; cartao = ''; notas = []; andando.clear(); casaDe.clear(); pintarNotas(); pintarFaixa();
    if (e.fase === 'andar') comecarCena(); else arrumar(true);
  }
  function fechar() {
    if (!aberto) return;
    aberto = false; cena = null; tela = null; mundo = null; campo = null; andando.clear(); casaDe.clear(); if (jogada && !jogada.enviada && jogada.j) { jogada.acabou = true; enviarJogada(); } $('tabuleiro').hidden = true; $('tabuleiro').classList.remove('girado');
    ganchos.aoMudar(false); pintarFaixa();
  }
  function sair() { dispensei = e.n; fechar(); }
  const aoRedimensionar = () => { if (aberto) { medida = deitarTela('tabuleiro'); tela.ajustar(); } };
  addEventListener('resize', aoRedimensionar);
  $('tab-sair').onclick = () => { if (e.fase === 'final' || e.fase === 'convite' || !participo() || confirm('Sair do tabuleiro? Seu lugar fica guardado, e dá para voltar pela faixa.')) sair(); };

  // ===================== peões =====================
  // Várias pessoas na mesma casa: a primeira fica no meio e cada uma que chega pega o
  // próximo cantinho livre. Ninguém que já estava parado precisa sair do lugar.
  const VAGAS = [[0, 3], [52, -5], [-52, -5], [28, 23], [-28, 23], [78, 18], [-78, 18], [0, -19]];
  function ocupar(id, casa) {
    let meu = casaDe.get(id);
    if (meu?.casa !== casa) {
      const cheias = new Set([...casaDe].filter(([x, q]) => x !== id && q.casa === casa).map(([, q]) => q.vaga)); let vaga = 0; while (cheias.has(vaga)) vaga++;
      meu = { casa, vaga }; casaDe.set(id, meu);
    }
    const [dx, dy] = VAGAS[meu.vaga] ?? [((meu.vaga % 5) - 2) * 32, 34 + floor((meu.vaga - 8) / 5) * 14];
    return { x: CASAS[casa].x + dx, y: CASAS[casa].y + dy };
  }
  // O nome aparece para quem está sozinho na casa, e sempre para mim: doze nomes juntos não se leem.
  function porNomes() {
    const quantos = {}; for (const { casa } of casaDe.values()) quantos[casa] = (quantos[casa] ?? 0) + 1;
    for (const { id, nome } of e.jogam) { const p = mundo.pessoas.get(id); if (p) p.nome = id === meuId() || quantos[casaDe.get(id)?.casa] === 1 ? nome : ''; }
  }
  const estadoDaqui = () => completar(e.estado, ids(), e.semente);
  // Põe tudo onde o banco diz que está, e solta quem já jogou nesta rodada.
  function posicionar() {
    const estado = estadoDaqui(), novos = !mundo.pessoas.size; andando.clear();
    for (const p of e.jogam) {
      const q = estado.gente[p.id], av = normalizarAvatar(p.avatar), peao = mundo.pessoas.get(p.id), lugar = ocupar(p.id, q.c);
      if (!peao) mundo.por(p.id, { nome: '', avatar: av, ...lugar });
      else if (hypot(peao.x - lugar.x, peao.y - lugar.y) > 60) Object.assign(peao, lugar, { caminho: [] }); else peao.caminho = [lugar];
      Object.assign(mundo.pessoas.get(p.id), { avatar: av, vel: PASSO, oculto: false });
    }
    for (const id of mundo.pessoas.keys()) if (id !== 'plateia' && !ids().includes(id)) { mundo.pessoas.delete(id); casaDe.delete(id); }
    carteira = Object.fromEntries(ids().map((id) => { const { b, e: est, i } = estado.gente[id]; return [id, { b, e: est, i }]; }));
    if (campo.morar(e.jogam.map((p) => ({ porta: estado.gente[p.id].l, nome: p.nome })).filter((d) => d.porta < PORTAS.length))) armandoEm = null;
    porArmando(estado.armando); tela.foco = null; porNomes();
    if (!participo()) mundo.pessoas.get('plateia') ?? Object.assign(mundo.por('plateia', { nome: '', avatar: normalizarAvatar(null), x: CASAS[PARTIDA].x, y: CASAS[PARTIDA].y }), { oculto: true });
    if (e.fase === 'dado') soltarQuemJogou(novos);
  }
  // Os outros: assim que chega a jogada de alguém, o boneco dessa pessoa sai andando.
  function soltarQuemJogou(jaChegaram = false) {
    const estado = estadoDaqui();
    for (const id of ids()) {
      const j = e.jogaram[id]; if (j === undefined || andando.has(id)) continue;
      andando.set(id, { j, m: caminhar(estado, e.semente, id, j), i: 0, espera: 0 }); if (jaChegaram) pularPara(id);
    }
  }
  // Mostra o que esta etapa pede.
  function arrumar(mudou) {
    if (!aberto) return;
    if (mudou || e.fase === 'convite' || !mundo.pessoas.size) posicionar(); else if (e.fase === 'dado') soltarQuemJogou();
    if (e.fase === 'convite') { mostrarConvite(mudou); return; }
    if (e.fase === 'final') { if (mudou || !fim) fim = { ...encerrar(e.estado, e.semente, ids()), t0: desde(), vi: -1 }; cartao = ''; $('tab-cartao').hidden = true; avisar('', ''); notas = []; pintarNotas(); pintarAcoes(); return; }
    $('tab-cartao').hidden = true; cartao = '';
    if (e.fase === 'dado' && mudou) {
      const resta = e.rodadas - e.rodada, final = e.rodada > e.rodadas - RETA_FINAL;
      avisar(`Rodada ${e.rodada} de ${e.rodadas}`, resta === 0 ? 'A última! Casas verdes e vermelhas valem o dobro.' : final ? 'Reta final: casas verdes e vermelhas valem o dobro.' : e.rodada === 1 ? 'Chegue até o Armando com biscoitos para ganhar estrelas.' : '');
      tocar('anuncio', { vol: 0.8 });
    }
    if (e.fase === 'jogo') avisar(e.jogo_fase === 'placar' ? 'Contando os biscoitos...' : 'Minijogo em andamento', '');
    pintarAcoes();
  }
  const eu = () => mundo.pessoas.get(meuId()) ?? mundo.pessoas.get('plateia') ?? mundo.pessoas.values().next().value;

  // O Armando é o mesmo da praça da vila, desenhado ao lado da casa em que ele está.
  let armandoEm = null;
  function porArmando(casa) {
    if (armandoEm?.casa === casa) return;
    const { mascote, falante } = ganchos.cenario(), k = CASAS[casa], x = k.x + 60, y = k.y - 9;
    armandoEm = { casa, x, y };
    campo.arrumar({ y, x0: x - 75, x1: x + 65, y0: y - 160, y1: y + 12, desenhar(c, t) {
      falante.olhar = { x: eu().x - x + ARMANDO.x, y: eu().y - y + ARMANDO.y }; // ele segue o meu peão com os olhos
      c.fillStyle = 'rgba(28,37,80,.22)'; c.beginPath(); c.ellipse(x + 2, y, 40, 10, 0, 0, 7); c.fill();
      c.save(); c.translate(x - ARMANDO.x, y - ARMANDO.y); mascote.desenhar(c, t); c.restore();
    } });
  }

  // ===================== minha vez: o dado, o caminho e as paradas =====================
  // jogada.j guarda as minhas escolhas, um algarismo por pergunta. A cada resposta,
  // caminhar() refaz a conta e devolve o roteiro até a pergunta seguinte: o boneco anda
  // esse pedaço, para e a pergunta aparece. Sem mais perguntas, a jogada vai para o banco.
  const possoJogar = () => e.fase === 'dado' && participo() && e.jogaram[meuId()] === undefined && !jogada?.enviada;
  function responder(algarismo) {
    if (!possoJogar()) return;
    if (!jogada) { jogada = { j: '' }; avisar('', ''); } jogada.j += algarismo; seguirJogada();
  }
  function seguirJogada() {
    const m = caminhar(estadoDaqui(), e.semente, meuId(), jogada.j, !jogada.acabou), w = andando.get(meuId()) ?? { i: 0, espera: 0 };
    jogada.pergunta = m.pergunta; Object.assign(w, { j: jogada.j, m, perguntando: false, fim: false }); if (aberto) { andando.set(meuId(), w); tela.foco = null; }
    if (!m.pergunta) enviarJogada();
    pintarAcoes();
  }
  async function enviarJogada() {
    const minha = jogada, { n, rodada } = e; if (minha.enviada) return; minha.enviada = true; pintarAcoes();
    for (let i = 0; i < 5 && vivo && e.n === n && e.rodada === rodada && e.fase === 'dado'; i++) {
      try {
        const r = await api.tabJogar(ganchos.token(), n, rodada, minha.j);
        if (r.ok && !r.mudou) { if (e.n === n && e.rodada === rodada) e.jogaram[meuId()] = minha.j; ganchos.enviar('tab', { id: meuId(), fez: [n, rodada, minha.j] }); pintarAcoes(); return; }
        if (r.ok) avisarTodos();
        atualizar(); return;
      } catch (erro) { console.warn('Dado não entregue:', erro.message); await new Promise((ok) => setTimeout(ok, 900)); }
    }
  }
  // Os botões do rodapé, conforme a etapa.
  function pintarAcoes() {
    if (!aberto) return;
    const lista = [], botao = (texto, onclick, className = 'principal', extra = '') => { const b = el('button', { type: 'button', className, onclick }, texto); if (extra) b.append(el('small', { textContent: extra })); lista.push(b); return b; };
    const escolher = (d, som = 'clique') => () => { tocar(som); responder(String(d)); };
    let frase = '', tipo = '';
    if (!cena && e.fase === 'dado') {
      const quem = e.jogam.filter((p) => e.jogaram[p.id] === undefined && !e.ausentes.includes(p.id) && p.id !== meuId()).map((p) => p.nome), q = jogada?.pergunta;
      if (!participo()) { if (e.chegando) frase = 'Você entra na próxima rodada.'; else botao('Entrar no tabuleiro', entrar); }
      else if (possoJogar() && !jogada) {
        const item = ITENS[estadoDaqui().gente[meuId()].i]; tipo = 'inicio';
        botao('Jogar o dado', escolher(0, 'madeira'));
        if (item && !item.sozinha) botao(`Usar: ${item.nome}`, escolher(1, 'brilho'), '', item.frase);
      } else if (possoJogar() && andando.get(meuId())?.perguntando) {
        tipo = q.tipo;
        if (q.tipo === 'numero') { frase = 'Que número vai sair?'; for (let n = 1; n <= FACES; n++) botao(String(n), escolher(n % 10, 'madeira'), 'numero'); }
        if (q.tipo === 'rumo') {
          frase = `${faltam(q.resta)}. Por onde vai?`; const { armando } = estadoDaqui();
          CASAS[q.casa].vai.forEach((k, i) => { const [nome, dica] = ROTULOS[CASAS[k].trecho], d = 1 + distancia(k, armando); botao(nome, escolher(i), 'principal', d <= 20 ? `Armando a ${plural(d, 'casa', 'casas')}` : dica); });
        }
        if (q.tipo === 'loja') {
          const loja = LOJAS[q.parada]; frase = q.bolso ? `${loja.nome}. No bolso cabe um só: comprar troca ${ITENS[q.bolso].nome.toLowerCase()}.` : `${loja.nome}. Leve um item, se quiser.`;
          loja.itens.forEach((i, n) => { const { nome, preco, frase: faz } = ITENS[i], b = botao('', escolher(n + 1, 'moeda'), 'item'); b.disabled = preco > q.biscoitos; b.append(figura(i, 38), el('b', { textContent: nome }), el('span', { className: 'biscoito', textContent: preco }), el('small', { textContent: faz })); });
          botao('Seguir andando', escolher(0), 'principal', faltam(q.resta));
        }
        if (q.tipo === 'fogueira') { frase = 'A fogueira está acesa.'; botao('Parar para descansar', escolher(1), 'principal', `Ganha ${biscoitos(q.ganha)} e para por aqui`); botao('Seguir andando', escolher(0), 'principal', faltam(q.resta)); }
        if (q.tipo === 'sino') { frase = 'Bata com força: se o sino tocar, o prêmio é seu.'; botao(`Apostar ${biscoitos(APOSTA)}`, escolher(1), 'principal', `Metade das vezes toca, e paga ${PREMIO_SINO}`); botao('Seguir andando', escolher(0), 'principal', faltam(q.resta)); }
        if (q.tipo === 'lago') { frase = 'O gelo está firme.'; botao('Cortar pelo lago', escolher(1), 'principal', `Anda ${PATINS} casas de graça`); botao('Ir pela beira', escolher(0), 'principal', faltam(q.resta)); }
      } else if (possoJogar()) frase = '';
      else frase = quem.length ? `Esperando ${quem.slice(0, 3).join(', ')}${quem.length > 3 ? ` e mais ${quem.length - 3}` : ''}` : 'Todos jogaram!';
    } else if (!cena && !participo() && emJogo()) { if (e.chegando) frase = 'Você entra na próxima rodada.'; else botao('Entrar no tabuleiro', entrar); }
    pintarBolso();
    const retrato = JSON.stringify([frase, tipo, jogada?.j, lista.map((b) => [b.textContent, b.disabled]), cena && 1]);
    if (retrato === $('tab-acoes').dataset.retrato) return; // não troca um botão embaixo do dedo
    $('tab-acoes').dataset.retrato = retrato; $('tab-acoes').dataset.tipo = tipo;
    $('tab-acoes').replaceChildren(...(frase ? [el('p', { textContent: frase })] : []), ...lista);
  }
  function pintarBolso() {
    const item = participo() && emJogo() ? carteira[meuId()]?.i ?? '' : ''; $('tab-bolso').hidden = !item;
    if ($('tab-bolso').dataset.item === item) return;
    $('tab-bolso').dataset.item = item; $('tab-bolso').title = ITENS[item]?.frase ?? ''; $('tab-bolso').replaceChildren(...(item ? [figura(item, 30), el('span', { textContent: ITENS[item].nome })] : []));
  }
  const aoTeclar = (ev) => {
    if (!aberto || ganchos.jogos().aberto() || ev.repeat || ev.target.closest?.('button, input, select, dialog') || document.querySelector('dialog[open]')) return;
    const botoes = $('tab-acoes').querySelectorAll('button'), qual = ev.key === ' ' || ev.key === 'Enter' ? 0 : ev.key === 'ArrowLeft' ? 0 : ev.key === 'ArrowRight' ? 1 : Number(ev.key) - 1;
    if (ev.key === ' ') ev.preventDefault();
    if (botoes.length === 1 || ($('tab-acoes').dataset.tipo === 'inicio' && /^( |Enter)$/.test(ev.key)) ? ev.key === ' ' || ev.key === 'Enter' : botoes[qual] && ev.key !== ' ' && ev.key !== 'Enter') botoes[qual].click();
  };
  addEventListener('keydown', aoTeclar);
  async function entrar(ev) {
    if (ev?.target) ev.target.disabled = true; tocar('moeda');
    try { const r = await api.tabEntrar(ganchos.token(), e.n); if (r.ok) avisarTodos(); } catch (erro) { console.error(erro); dizer('A conexão falhou. Tente de novo.'); }
    cartao = ''; $('tab-acoes').dataset.retrato = ''; atualizar();
  }

  // ===================== a caminhada na tela =====================
  const uma = (nome) => !cena.feito.has(nome) && cena.feito.add(nome);
  const soltar = (p, texto, cor, em = 0) => voando.push({ p, texto, cor, t0: performance.now() + em });
  // Cada um anda na sua raia, para ninguém sumir atrás do outro.
  function raia(id, { x, y }) { const vez = ids().indexOf(id); return { x: x + ((vez % 3) - 1) * 17, y: y + ((floor(vez / 3) % 4) - 1.5) * 9 }; }

  // Um passo do roteiro por vez: só passa ao seguinte quando o boneco parou.
  function passear(agora) {
    for (const [id, w] of andando) {
      const p = mundo.pessoas.get(id); if (!p) { andando.delete(id); continue; }
      if (w.voo) {
        const q = min(1, (agora - w.voo.t0) / 1500), s = q * q * (3 - 2 * q); p.x = w.voo.de.x + (w.voo.ate.x - w.voo.de.x) * s; p.y = w.voo.de.y + (w.voo.ate.y - w.voo.de.y) * s; w.voo.alto = sin(q * Math.PI) * 190;
        if (q < 1) continue; w.voo = null; p.oculto = false;
      }
      if (p.caminho.length || agora < w.espera || w.fim || w.perguntando) continue;
      if (w.i < w.m.passos.length) { darPasso(id, p, w, agora); continue; }
      if (w.m.pergunta) { w.perguntando = true; if (id === meuId()) { tela.foco = { x: p.x, y: p.y + (medida.A < 480 ? 34 : 20), perto: 1.12 }; tocar('balao', { vol: 0.6 }); pintarAcoes(); } } else chegar(id, w);
    }
  }
  const temMais = (w) => !!w.m.pergunta || w.m.passos.slice(w.i).some((q) => q.casa !== undefined || q.parada || q.gelo !== undefined || q.voo !== undefined);
  function darPasso(id, p, w, agora) {
    const q = w.m.passos[w.i++], sou = id === meuId(), k = carteira[id], nome = nomeDe(id), pausa = (ms) => { w.espera = agora + ms; };
    casaDe.delete(id); p.nome = sou ? nome : '';
    if (q.dado) {
      w.dado = q.dado; w.resta = q.resta; pausa(sou ? 1000 : 800); tocar('madeira', { vol: sou ? 1 : 0.3 });
      if (q.usou) { k.i = null; soltar(p, ITENS[q.usou].nome, '#ffd75e'); if (sou) pintarBolso(); else anotar(`${nome} usou ${ITENS[q.usou].nome.toLowerCase()}`); }
    } else if (q.casa !== undefined && !q.descanso) {
      // emenda as casas seguidas num caminho só, senão o boneco tropeça em cada uma
      const lista = [q]; while (w.m.passos[w.i]?.casa !== undefined && !w.m.passos[w.i].descanso) lista.push(w.m.passos[w.i++]);
      p.caminho = lista.map((l) => ({ ...raia(id, CASAS[l.casa]), casa: l.casa, resta: l.resta }));
      if (!temMais(w)) Object.assign(p.caminho.at(-1), ocupar(id, w.m.casa));
    } else if (q.parada) { w.resta = q.resta; p.caminho = [{ ...raia(id, PARADAS[q.parada]), resta: q.resta }]; w.parada = q.parada; }
    else if (q.pobre) { pausa(500); if (sou) avisar('Faltam biscoitos', LOJAS[w.parada] ? 'O que você tem não paga nada desta loja. Você segue andando.' : `O sino pede ${APOSTA}. Você segue andando.`); }
    else if (q.compra) {
      k.b -= q.preco; k.i = q.compra; pausa(900); soltar(p, ITENS[q.compra].nome, '#ffd75e'); tocar(sou ? 'compra' : 'moeda', { vol: sou ? 1 : 0.3, dura: 3 });
      if (sou) { avisar(q.surpresa ? `Veio: ${ITENS[q.compra].nome}` : ITENS[q.compra].nome, ITENS[q.compra].sozinha ? ITENS[q.compra].frase : 'Está no bolso. Dá para usar na próxima jogada.'); pintarBolso(); } else anotar(`${nome} comprou ${ITENS[q.compra].nome.toLowerCase()}`);
    } else if (q.descanso) { k.b += q.descanso; soltar(p, `+${q.descanso}`, '#ffd75e'); campo.mexidos.fogueira = agora; pausa(700); p.caminho = [ocupar(id, q.casa)]; if (sou) { avisar('Um descanso merecido', `Mais ${biscoitos(q.descanso)}. Você fica por aqui nesta rodada.`); tocar('moeda'); } }
    else if (q.sino !== undefined) { const deu = q.sino > 0; k.b += q.sino; pausa(1000); if (deu) { campo.mexidos.sino = agora; tocar('sino', { vol: sou ? 1 : 0.4 }); } else if (sou) tocar('negado'); soltar(p, deu ? `+${q.sino}` : `−${-q.sino}`, deu ? '#ffd75e' : '#ff9c92'); if (sou) avisar(deu ? 'O sino tocou!' : 'Nem balançou', deu ? `Você ficou com mais ${biscoitos(q.sino)}.` : `Lá se foram ${biscoitos(-q.sino)}.`); else if (deu) anotar(`${nome} fez o sino tocar`); }
    else if (q.gelo !== undefined) { p.caminho = [[GELO.x + 118, GELO.y + 26], [GELO.x, GELO.y - 22], [GELO.x - 122, GELO.y + 24]].map(([x, y]) => ({ ...raia(id, { x, y }), resta: q.resta })).concat({ ...(temMais(w) ? raia(id, CASAS[q.gelo]) : ocupar(id, q.gelo)), resta: q.resta }); }
    else if (q.voo !== undefined) { w.voo = { quem: p, t0: agora, de: { x: p.x, y: p.y }, ate: raia(id, CASAS[q.voo]), alto: 0 }; p.oculto = true; tocar('guizo', { vol: sou ? 1 : 0.4 }); }
    else if (q.volta) { k.b += q.volta; soltar(p, `+${q.volta}`, '#ffd75e'); pausa(250); if (sou) tocar('moeda'); }
    else if (q.estrela) {
      k.b -= PRECO * q.estrela; k.e += q.estrela; pausa(sou ? 1300 : 700); soltar(p, '★'.repeat(q.estrela), '#ffd75e', 150); ganchos.cenario().mexidos.armando = agora; tocar('estrela', { vol: sou ? 1 : 0.4 });
      anotar(`${nome} ganhou ${q.estrela > 1 ? 'duas estrelas' : 'uma estrela'}`); if (sou) avisar(q.estrela > 1 ? 'Duas estrelas!' : 'Uma estrela!', `Você trocou ${biscoitos(PRECO * q.estrela)} com o Armando.`);
    }
  }
  function chegar(id, w) {
    const p = mundo.pessoas.get(id); w.fim = true; p.oculto = false; w.voo = null;
    const lugar = ocupar(id, w.m.casa); if (hypot(p.x - lugar.x, p.y - lugar.y) > 1) p.caminho = [lugar];
    carteira[id] = { b: w.m.pessoa.b, e: w.m.pessoa.e, i: w.m.pessoa.i }; porNomes(); if (id === meuId()) pintarBolso();
  }
  // Abri a página no meio, ou o tempo acabou: aparece direto onde a caminhada termina.
  function pularPara(id) { const p = mundo.pessoas.get(id), w = andando.get(id); w.i = w.m.passos.length; w.perguntando = false; p.caminho = []; chegar(id, w); Object.assign(p, ocupar(id, w.m.casa), { caminho: [] }); }

  // ===================== a rodada fechou =====================
  function comecarCena() {
    if (!aberto) return;
    if (!mundo.pessoas.size) posicionar(); // abri a página no meio da rodada
    const k = fazerConta(), tarde = performance.now() - desde() > 9000, estado = estadoDaqui();
    for (const [chave, m] of Object.entries(k.res.gente)) {
      const id = Number(chave), j = e.jogaram[id] ?? '', w = andando.get(id);
      if (w && w.j === j) { w.m = m; w.perguntando = false; } // já saiu andando: termina de onde está
      else { if (w) { const { b, e: est, i } = estado.gente[id]; carteira[id] = { b, e: est, i }; Object.assign(mundo.pessoas.get(id), ocupar(id, estado.gente[id].c), { caminho: [], oculto: false }); } andando.set(id, { j, m, i: 0, espera: 0 }); }
      if (tarde) pularPara(id);
    }
    cena = { ...k, t0: performance.now(), feito: new Set(), ef: null }; jogada = null;
    tela.foco = null; $('tab-cartao').hidden = true; avisar('', ''); pintarAcoes();
  }

  function encenar(agora) {
    const { res } = cena, nums = Object.keys(res.gente).map(Number);
    if (cena.ef === null) {
      if (agora - cena.t0 > LIMITE) for (const id of nums) if (!andando.get(id).fim) pularPara(id);
      if (nums.every((id) => andando.get(id)?.fim)) cena.ef = agora + 450;
      return;
    }
    const s = agora - cena.ef; if (s < 0) return;
    if (uma('efeitos')) for (const id of nums) efeito(id, res.gente[id].efeito);
    viajar(agora, s);
    if (s >= 1900 && uma('itens')) for (const id of nums) {
      const { pote, cartola, usou } = res.gente[id], sou = id === meuId(), p = mundo.pessoas.get(id);
      if (pote) { soltar(p, `+${pote}`, '#ffd75e'); carteira[id].b += pote; for (const x of ids()) if (x !== id && carteira[x]?.b > 0) carteira[x].b--; anotar(`${nomeDe(id)} encheu o pote com ${biscoitos(pote)}`); if (sou) avisar(`Mais ${biscoitos(pote)}`, 'O pote passou de mão em mão.'); }
      if (usou === 'cartola') { if (cartola === null) { if (sou) avisar('A cartola não achou ninguém', 'Você já era quem estava mais perto. Os biscoitos voltaram.'); } else { anotar(`${nomeDe(id)} trocou de lugar com ${nomeDe(cartola)}`); if (sou || cartola === meuId()) avisar('Cartola!', `Você trocou de lugar com ${nomeDe(sou ? cartola : id)}.`); } }
    }
    if (s >= cena.mostra && uma('fim')) {
      for (const id of ids()) { const { b, e: est, i } = res.estado.gente[id]; carteira[id] = { b, e: est, i }; } pintarBolso(); porNomes();
      if (res.armando.de !== res.armando.para) { tela.foco = { x: CASAS[res.armando.de].x + 30, y: CASAS[res.armando.de].y - 40, perto: 1.15 }; avisar('Lá vai o Armando!', 'Ele juntou as coisas e mudou de casa.'); tocar('porta'); }
    }
    const muda = res.armando.de !== res.armando.para;
    if (muda && s >= cena.mostra + 1100 && uma('mudou')) {
      porArmando(res.armando.para); const k = CASAS[res.armando.para]; tela.foco = { x: k.x + 30, y: k.y - 40, perto: 1.15 }; tocar('guizo'); tocar('balao', { em: 500 });
      if (participo()) avisar('Lá vai o Armando!', `Agora ele está a ${plural(distancia(res.estado.gente[meuId()].c, res.armando.para), 'casa', 'casas')} de você.`);
    }
    if (s >= cena.mostra + (muda ? MUDANCA : 0)) {
      cena = null; cenaFim = agora; tela.foco = null; avisar('', '');
      if (guardado) aplicar(guardado);
      else { avisar(ganchos.JOGOS[jogoDaRodada(e.n, e.rodada, Object.keys(ganchos.JOGOS))].nome, 'O minijogo desta rodada já vai abrir.'); pintarAcoes(); }
    }
  }
  function efeito(id, f) {
    const p = mundo.pessoas.get(id), sou = id === meuId(), k = carteira[id], nome = nomeDe(id);
    const mexe = (n) => { k.b = max(0, k.b + n); soltar(p, n < 0 ? `−${-n}` : `+${n}`, n < 0 ? '#ff9c92' : '#ffd75e'); if (sou) tocar(n < 0 ? 'negado' : 'moeda'); };
    if (f.manta) { k.i = null; soltar(p, 'Protegido!', '#ffd75e'); if (sou) { avisar('A manta protegeu você', f.tipo === 'vermelha' ? 'Nenhum biscoito perdido.' : 'O Mamulengo olhou, olhou e foi embora.'); tocar('brilho'); pintarBolso(); } return; }
    if (f.tipo === 'verde') { mexe(f.n); if (sou) avisar(`Mais ${biscoitos(f.n)}`, 'Casa verde'); }
    if (f.tipo === 'vermelha') { mexe(f.n); if (sou) avisar(f.n ? `Menos ${biscoitos(-f.n)}` : 'Sorte no azar', f.n ? 'Casa vermelha' : 'Casa vermelha, mas você não tinha o que perder.'); }
    if (f.tipo === 'treno') { if (sou) { avisar('Carona de trenó!', 'Ele deixa você no próximo ponto.'); tocar('guizo'); tocar('guizo', { em: 400 }); } }
    if (f.tipo === 'presente') {
      if (f.n) { mexe(f.n); if (sou) avisar(`Mais ${biscoitos(f.n)}`, 'Estavam dentro do presente.'); }
      if (f.item) { k.i = f.item; soltar(p, ITENS[f.item].nome, '#ffd75e'); if (sou) { avisar(`Um presente: ${ITENS[f.item].nome}`, ITENS[f.item].frase); tocar('brilho'); pintarBolso(); } else anotar(`${nome} abriu: ${ITENS[f.item].nome.toLowerCase()}`); }
      if (f.para !== undefined) { if (sou) { avisar('Um vale-carona!', 'O trenó leva você até perto do Armando.'); tocar('guizo'); } anotar(`${nome} pegou carona até perto do Armando`); }
    }
    if (f.tipo === 'mamulengo') {
      if (sou || f.quem === meuId() || f.troca === meuId()) tocar('ameaca');
      if (f.troca !== undefined) {
        anotar(`O Mamulengo trocou ${nome} e ${nomeDe(f.troca)} de lugar`);
        if (sou || f.troca === meuId()) avisar('Tudo trocado!', `O Mamulengo pôs você no lugar de ${nomeDe(sou ? f.troca : id)}.`);
      } else if (f.quem !== undefined) {
        mexe(f.n); carteira[f.quem].b -= f.n; soltar(mundo.pessoas.get(f.quem), `+${-f.n}`, '#ffd75e', 500); anotar(`O Mamulengo passou ${biscoitos(-f.n)} de ${nome} para ${nomeDe(f.quem)}`);
        if (sou) avisar(`Menos ${biscoitos(-f.n)}`, `O Mamulengo escondeu no bolso de ${nomeDe(f.quem)}.`);
        if (f.quem === meuId()) avisar(`Mais ${biscoitos(-f.n)}`, 'Apareceram no seu bolso. Coisa do Mamulengo.');
      } else { mexe(f.n); if (sou) avisar(`Mais ${biscoitos(f.n)}`, 'O Mamulengo estava de bom humor.'); }
    }
  }
  // Quem muda de casa sem andar: de trenó pelo ar, ou trocado de lugar numa nuvem de fumaça.
  function viajar(agora, s) {
    const { res } = cena, k = (s - 700) / 1700, vaiPara = (id) => res.estado.gente[id].c;
    if (k < 0) return;
    if (uma('viagem')) {
      cena.voos = [];
      for (const id of Object.keys(res.gente).map(Number)) if (res.gente[id].efeito.para !== undefined) {
        const p = mundo.pessoas.get(id); casaDe.delete(id); cena.voos.push({ p, de: { x: p.x, y: p.y }, ate: ocupar(id, vaiPara(id)) }); p.oculto = true;
      }
    }
    for (const v of cena.voos) { // o peão acompanha por baixo, para a câmera ir junto
      const q = min(1, max(0, k)), f = q * q * (3 - 2 * q); v.p.x = v.de.x + (v.ate.x - v.de.x) * f; v.p.y = v.de.y + (v.ate.y - v.de.y) * f; v.alto = sin(q * Math.PI) * 190; v.fim = q >= 1;
      if (v.fim) v.p.oculto = false;
    }
    const trocar = (id) => { const p = mundo.pessoas.get(id), nuvem = () => voando.push({ fumaca: true, x: p.x, y: p.y, t0: agora }); nuvem(); casaDe.delete(id); Object.assign(p, ocupar(id, vaiPara(id)), { caminho: [] }); nuvem(); };
    if (s > (cena.mostra > 3500 ? 2500 : 1300) && uma('troca')) for (const id of ids()) if (casaDe.get(id)?.casa !== vaiPara(id)) trocar(id);
  }

  // ===================== avisos =====================
  function avisar(titulo, texto) { $('tab-aviso').hidden = !titulo; $('tab-aviso-titulo').textContent = titulo; $('tab-aviso-texto').textContent = texto; }
  function anotar(texto) { notas.push({ texto, em: performance.now() }); if (notas.length > 4) notas.shift(); pintarNotas(); }
  function pintarNotas() { $('tab-notas').replaceChildren(...notas.map((n) => el('li', { textContent: n.texto }))); }

  // ===================== convite e fim =====================
  function mostrarConvite(nova) {
    const estou = e.jogam.find((p) => p.id === meuId())?.pronto, retrato = JSON.stringify([e.n, e.organizador, e.jogam.map((p) => [p.id, p.pronto])]);
    pintarAcoes(); avisar('', '');
    if (cartao === retrato) return;
    cartao = retrato; if (nova) tocar('anuncio');
    $('tab-cartao').className = 'regras'; $('tab-cartao').hidden = false;
    $('tab-cartao').replaceChildren(
      el('h2', { textContent: 'Tabuleiro da Vila' }),
      el('ul', { className: 'jogo-regras' }, ...[
        `São ${e.rodadas} rodadas. Em cada uma, todos jogam o dado e depois disputam um minijogo. Vence quem tiver mais estrelas.`,
        `Casas e minijogos dão biscoitos. Passe pelo Armando para trocar ${PRECO} deles por uma estrela.`,
        'Nos tapetes você para sem gastar passo: compre um item, ou siga com o que faltava andar.',
      ].map((t) => el('li', { textContent: t }))),
      el('ul', { className: 'tab-legenda' }, ...[['verde', 'Ganha biscoitos'], ['vermelha', 'Perde biscoitos'], ['presente', 'Surpresa'], ['treno', 'Carona'], ['mamulengo', 'Cuidado'], ['parada', 'Parada']].map(([tipo, t]) => { const i = el('i'); i.style.background = COR[tipo] ?? '#7a4fa0'; if (tipo === 'parada') i.className = 'tapete'; return el('li', {}, i, t); })),
      el('ul', { className: 'jogo-prontos' }, ...e.jogam.map((p) => el('li', { className: p.pronto ? 'pronto' : '' }, rosto(p.avatar, 34), p.nome))),
      el('div', { className: 'acoes' },
        el('button', { type: 'button', className: 'principal', textContent: estou ? 'Esperando os outros...' : 'Estou pronto', disabled: !!estou, onclick: entrar }),
        ...(e.organizador ? [el('button', { type: 'button', textContent: 'Começar já', onclick: () => agir('comecar') }), el('button', { type: 'button', textContent: 'Cancelar', onclick: () => agir('encerrar') })] : estou ? [] : [el('button', { type: 'button', textContent: 'Agora não', onclick: sair })])));
  }
  function mostrarFinal() {
    const quem = new Map(e.jogam.map((p) => [p.id, p]));
    $('tab-cartao').className = 'placar'; $('tab-cartao').hidden = false; avisar('', '');
    $('tab-cartao').replaceChildren(el('h2', { textContent: 'Resultado do tabuleiro' }),
      el('ol', { className: 'jogo-lugares' }, ...fim.lugares.map((l) => el('li', { className: l.id === meuId() ? 'eu' : '' }, el('b', { textContent: `${l.lugar}º` }), rosto(quem.get(l.id).avatar, 30), el('span', { textContent: quem.get(l.id).nome }), el('strong', { className: 'estrela', textContent: l.e }), el('strong', { className: 'biscoito', textContent: l.b })))),
      el('div', { className: 'acoes' }, el('button', { type: 'button', className: e.organizador ? '' : 'principal', textContent: 'Voltar para a vila', onclick: sair }), ...(e.organizador ? [el('button', { type: 'button', className: 'principal', textContent: 'Encerrar para todos', onclick: () => agir('encerrar') })] : [])));
  }
  function desenharFinal(agora) {
    const { c } = tela, { L, A } = medida, t = agora - fim.t0, k = floor((t - ABRE) / PREMIO), quem = new Map(e.jogam.map((p) => [p.id, p]));
    c.setTransform(tela.dpr, 0, 0, tela.dpr, 0, 0);
    if (k >= fim.premios.length) {
      if (fim.vi !== 'podio') { fim.vi = 'podio'; fim.podioEm = agora; mostrarFinal(); tocar('fanfarra', { em: 300 }); tocar('aplausos', { em: 1300, vol: 0.7 }); }
      desenharPodio(c, L, A, fim.lugares.map((l) => ({ ...l, nome: quem.get(l.id).nome, avatar: normalizarAvatar(quem.get(l.id).avatar) })), agora - fim.podioEm, agora, calma); return;
    }
    const ceu = c.createLinearGradient(0, 0, 0, A); ceu.addColorStop(0, '#0b2a3f'); ceu.addColorStop(1, '#1d5a48'); c.fillStyle = ceu; c.fillRect(0, 0, L, A);
    c.fillStyle = '#e8f1f2'; c.beginPath(); c.ellipse(L / 2, A * 0.94 + 40, L * 0.6, 80, 0, 0, 7); c.fill();
    if (fim.vi !== k) { fim.vi = k; tocar(k < 0 ? 'anuncio' : 'rufo', { dura: 1.6 }); }
    const grande = max(30, min(54, A * 0.12));
    if (k < 0) { escrever(c, 'Acabou o tabuleiro!', L / 2, A * 0.4, grande * 1.15, '#fff', { fonte: TITULO, peso: 600 }); escrever(c, 'Mas ainda faltam três estrelas surpresa...', L / 2, A * 0.4 + grande * 1.1, max(16, grande * 0.45), '#ffd75e'); return; }
    const premio = fim.premios[k], q = t - ABRE - k * PREMIO;
    escrever(c, premio.nome, L / 2, A * 0.17, grande, '#ffd75e', { fonte: TITULO, peso: 600 }); escrever(c, premio.frase, L / 2, A * 0.17 + grande * 0.95, max(15, grande * 0.4), '#fff');
    if (q < 1700) return;
    if (!fim[`p${k}`]) { fim[`p${k}`] = true; tocar('estrela'); tocar('aplausos', { em: 500, vol: 0.5 }); }
    const n = premio.quem.length, vao = min(150, (L - 60) / n), z = min(1.5, (A * 0.5) / 130, vao / 78), sobe = calma ? 1 : min(1, (q - 1700) / 400);
    premio.quem.forEach((id, i) => {
      const x = L / 2 + (i - (n - 1) / 2) * vao, y = A * 0.93 + (1 - sobe) * 120, av = mundo.pessoas.get(id);
      c.save(); c.translate(x, y); c.scale(z, z); desenharPessoa(c, av?.avatar ?? normalizarAvatar(quem.get(id).avatar), calma ? 0 : agora, id, z); c.restore();
      if (sobe === 1) { estrela(c, x, y - 128 * z - (calma ? 0 : sin(agora / 260 + i) * 4), 15 * z); escrever(c, quem.get(id).nome.slice(0, 14), x, y + 12, min(16, vao / 7), '#fff'); }
    });
    if (!calma) confete(c, L, A, agora);
  }
  const desenharPessoa = (c, av, t, semente, z) => desenharAvatar(c, av, 0, 0, { t, semente, escala: z * 2, emote: t ? { nome: 'comemorar', ms: t % 3000 } : null });

  // ===================== desenho =====================
  // Cada pedaço entre dois pontos da trilha. Um tapete no meio divide o pedaço em dois.
  const LINHAS = CASAS.flatMap((k) => (k.parada ? [[k, PARADAS[k.parada]], [PARADAS[k.parada], CASAS[k.vai[0]]]] : k.vai.map((j) => [k, CASAS[j]])));
  function estrela(c, x, y, r) {
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + sin(a) * q); }
    c.closePath(); c.lineJoin = 'round'; c.fillStyle = '#ffd24a'; c.strokeStyle = '#a8701a'; c.lineWidth = max(1, r * 0.16); c.stroke(); c.fill();
  }
  function desenharTrilha(c, agora, vis) {
    const dobro = e.rodada > e.rodadas - RETA_FINAL ? 6 : 3, naTela = (k) => k.x > vis.x0 - 170 && k.x < vis.x1 + 170 && k.y > vis.y0 - 170 && k.y < vis.y1 + 170;
    // pedrinhas entre as casas: o caminho a seguir
    for (const [a, b] of LINHAS) { if (!naTela(a) && !naTela(b)) continue; const d = hypot(b.x - a.x, b.y - a.y), n = max(2, floor((d - 62) / 17)); for (let i = 1; i <= n; i++) { const k = (36 + ((d - 72) * i) / (n + 1)) / d, x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k; c.fillStyle = 'rgba(70,50,28,.4)'; c.beginPath(); c.ellipse(x, y + 2, 5.5, 3.6, 0, 0, 7); c.fill(); c.fillStyle = '#fff6dc'; c.beginPath(); c.ellipse(x, y, 5.5, 3.6, 0, 0, 7); c.fill(); } }
    const pede = jogada?.pergunta?.tipo === 'rumo' && andando.get(meuId())?.perguntando ? jogada.pergunta.casa : -1; // a bifurcação em que estou parado
    for (const [l, q] of Object.entries(PARADAS)) if (naTela(q)) tapete(c, l, q, agora);
    CASAS.forEach((k, i) => {
      if (!naTela(k)) return;
      const cor = COR[k.tipo], { x, y } = k;
      const disco = (dy, rx, ry, cheio) => { c.fillStyle = cheio; c.beginPath(); c.ellipse(x, y + dy, rx, ry, 0, 0, 7); c.fill(); };
      disco(9, 41, 25, 'rgba(18,40,30,.28)'); disco(6, 38, 23, 'rgba(0,0,0,.45)'); disco(6, 38, 23, cor); disco(6, 38, 23, 'rgba(0,0,0,.32)'); disco(0, 38, 23, '#fff6dc'); disco(0, 33.5, 19.5, cor);
      icone(c, k.tipo, x, y, dobro);
      if (k.vai.length > 1) for (const j of k.vai) { // setas da bifurcação
        const q = CASAS[j], a = Math.atan2(q.y - y, q.x - x), px = x + Math.cos(a) * 58, py = y + sin(a) * 46, pulsa = pede === i && !calma ? sin(agora / 160) * 5 : 0;
        c.save(); c.translate(px + Math.cos(a) * pulsa, py + sin(a) * pulsa); c.rotate(a); c.beginPath(); c.moveTo(13, 0); c.lineTo(-8, -11); c.lineTo(-3, 0); c.lineTo(-8, 11); c.closePath(); c.fillStyle = '#c8323a'; c.strokeStyle = '#fff6dc'; c.lineWidth = 4; c.lineJoin = 'round'; c.stroke(); c.fill(); c.restore();
      }
    });
  }
  // O tapete de uma parada: não é casa, então tem outra forma. Brilha enquanto alguém escolhe ali.
  const TAPETE = { L: '#c8323a', A: '#23405a', P: '#7a4fa0', F: '#b5562a', S: '#a8791c', G: '#3b86ad' };
  function tapete(c, letra, { x, y }, agora) {
    const meu = !calma && jogada?.pergunta?.parada === letra;
    c.save(); c.translate(x, y); const forma = (dy, m, cor) => { c.fillStyle = cor; c.beginPath(); c.roundRect(-37 + m, -25 + m * 0.8 + dy, 74 - m * 2, 50 - m * 1.6, 9 - m * 0.5); c.fill(); };
    forma(5, -2, 'rgba(18,24,60,.3)'); forma(0, 0, '#fff6dc'); forma(0, 4, TAPETE[letra]);
    c.strokeStyle = 'rgba(255,246,220,.75)'; c.lineWidth = 1.6; c.setLineDash([4, 4]); c.beginPath(); c.roundRect(-29, -18, 58, 36, 5); c.stroke(); c.setLineDash([]);
    if (meu) { c.strokeStyle = '#ffd24a'; c.lineWidth = 4; const p = sin(agora / 180) * 3; c.beginPath(); c.roundRect(-42 - p, -30 - p, 84 + p * 2, 60 + p * 2, 12); c.stroke(); }
    c.lineCap = c.lineJoin = 'round'; c.fillStyle = c.strokeStyle = '#fff6dc'; c.lineWidth = 2.6; c.beginPath();
    if (LOJAS[letra]) { c.roundRect(-11, -5, 22, 17, 3); c.fill(); c.beginPath(); c.arc(0, -5, 6.5, Math.PI, 0); c.stroke(); c.fillStyle = TAPETE[letra]; c.beginPath(); c.arc(0, 4, 3, 0, 7); c.fill(); }
    if (letra === 'F') { c.moveTo(0, -14); c.quadraticCurveTo(13, -1, 8, 8); c.quadraticCurveTo(4, 13, 0, 13); c.quadraticCurveTo(-12, 12, -9, 1); c.quadraticCurveTo(-7, -2, -5, -4); c.quadraticCurveTo(-3, -1, -1, -2); c.quadraticCurveTo(2, -7, 0, -14); c.fill(); }
    if (letra === 'S') { c.moveTo(-12, 7); c.quadraticCurveTo(-8, 3, -8, -3); c.quadraticCurveTo(-7, -12, 0, -12); c.quadraticCurveTo(7, -12, 8, -3); c.quadraticCurveTo(8, 3, 12, 7); c.closePath(); c.fill(); c.beginPath(); c.arc(0, 11, 3, 0, 7); c.fill(); }
    if (letra === 'G') { for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3, u = Math.cos(a) * 13, v = sin(a) * 13; c.moveTo(-u, -v); c.lineTo(u, v); for (const s of [-1, 1]) for (const g of [-0.55, 0.55]) { c.moveTo(s * u * 0.6, s * v * 0.6); c.lineTo(s * u * 0.6 + s * Math.cos(a + g) * 5, s * v * 0.6 + s * sin(a + g) * 5); } } c.stroke(); }
    c.restore();
  }
  function icone(c, tipo, x, y, dobro) {
    c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round';
    if (tipo === 'verde' || tipo === 'vermelha') escrever(c, `${tipo === 'verde' ? '+' : '−'}${dobro}`, 0, 1, 21, '#fff', { borda: 'rgba(0,0,0,.28)' });
    if (tipo === 'partida') { c.fillStyle = '#c8323a'; c.fillRect(-2, -30, 3.5, 32); c.beginPath(); c.moveTo(1, -30); c.lineTo(26, -23); c.lineTo(1, -14); c.fill(); }
    if (tipo === 'presente') { c.fillStyle = '#c8323a'; c.fillRect(-11, -9, 22, 17); c.fillStyle = '#a3262e'; c.fillRect(-11, 3, 22, 5); c.fillStyle = '#e04a52'; c.fillRect(-13, -13, 26, 7); c.fillStyle = '#fff6dc'; c.fillRect(-2.5, -13, 5, 21); c.strokeStyle = '#fff6dc'; c.lineWidth = 3; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 5, -17, 5, 3, s * 0.5, 0, 7); c.stroke(); } }
    if (tipo === 'treno') { c.fillStyle = '#c8323a'; c.beginPath(); c.moveTo(-14, -10); c.quadraticCurveTo(-13, 2, -2, 2); c.lineTo(10, 2); c.quadraticCurveTo(16, 0, 13, -7); c.quadraticCurveTo(4, -1, -4, -4); c.quadraticCurveTo(-8, -6, -8, -12); c.closePath(); c.fill(); c.strokeStyle = '#ffd24a'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-15, 8); c.lineTo(12, 8); c.quadraticCurveTo(19, 7, 17, 0); c.moveTo(-8, 3); c.lineTo(-8, 8); c.moveTo(6, 3); c.lineTo(6, 8); c.stroke(); }
    if (tipo === 'mamulengo') for (const s of [-1, 1]) { c.save(); c.translate(s * 9, 0); c.rotate(s * 0.25); c.fillStyle = '#ffd21f'; c.beginPath(); c.ellipse(0, 0, 6.5, 4.2, 0, 0, 7); c.fill(); c.fillStyle = '#fff6c2'; c.beginPath(); c.ellipse(0, 0, 3, 2, 0, 0, 7); c.fill(); c.restore(); }
    c.restore();
  }
  // Um dado de madeira com o número. n = null: ainda rolando.
  function dado(c, x, y, lado, n, agora) {
    const rola = n === null, v = rola ? 1 + (floor(agora / 75) * 7) % FACES : n;
    c.save(); c.translate(x, y); if (rola && !calma) c.rotate(sin(agora / 95) * 0.16);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.roundRect(-lado / 2, -lado / 2 + lado * 0.1, lado, lado, lado * 0.22); c.fill();
    c.fillStyle = rola ? '#b37748' : '#fff6dc'; c.strokeStyle = rola ? '#5a3820' : '#c8323a'; c.lineWidth = lado * 0.08; c.beginPath(); c.roundRect(-lado / 2, -lado / 2, lado, lado, lado * 0.22); c.fill(); c.stroke();
    escrever(c, String(v), 0, lado * 0.04, lado * 0.62, rola ? '#fff6dc' : '#123829', { borda: null, fonte: TITULO, peso: 600 }); c.restore();
  }
  function desenharPorCima(c, tempo, m, escala) {
    const agora = performance.now();
    const voador = (v) => { const p = v.p ?? v.quem, para = v.ate.x < v.de.x ? -1 : 1; c.fillStyle = 'rgba(28,37,80,.2)'; c.beginPath(); c.ellipse(p.x, p.y, 80, 14, 0, 0, 7); c.fill(); treno(c, agora, p.x, p.y - v.alto - 10, para, [p], escala); };
    // o dado de quem ainda vai jogar, o que saiu, e quantas casas faltam: tudo em cima da cabeça
    if (e.fase === 'dado' || (cena && cena.ef === null)) for (const { id } of e.jogam) {
      const p = m.pessoas.get(id), w = andando.get(id); if (!p || p.oculto || w?.fim) continue;
      const sou = id === meuId(), lado = sou ? 44 : 26, topo = p.y - (sou ? 122 : 110);
      if (!w) { if (e.ausentes.includes(id)) escrever(c, 'zzz', p.x, topo + 10, 18, '#fff'); else if (e.fase === 'dado') dado(c, p.x, topo, lado, null, agora + id * 140); continue; }
      if (w.i === 1 && agora < w.espera) { w.dado.forEach((n, i) => dado(c, p.x + (i - (w.dado.length - 1) / 2) * (lado + 6), topo, lado, n, agora)); continue; }
      const n = p.caminho.length ? 1 + p.caminho[0].resta - (p.caminho[0].casa === undefined ? 1 : 0) : w.perguntando ? jogada?.pergunta?.resta ?? 0 : 0;
      if (n > 0) escrever(c, String(n), p.x, topo + 8, sou ? 38 : 20, '#fff', { fonte: TITULO, peso: 600 });
    }
    for (const w of andando.values()) if (w.voo) voador(w.voo);
    for (const v of cena?.voos ?? []) if (!v.fim) voador(v);
    voando = voando.filter((v) => agora < v.t0 + 1900);
    for (const v of voando) {
      const k = (agora - v.t0) / 1900; if (k < 0) continue;
      if (v.fumaca) { for (let i = 0; i < 12; i++) { const a = i * 2.4; c.globalAlpha = max(0, 0.75 * (1 - k * 1.5)); c.fillStyle = i % 3 ? '#2a2140' : '#4b3d6b'; c.beginPath(); c.arc(v.x + Math.cos(a) * (12 + k * 46), v.y - 46 + sin(a) * 34 - k * 26, 17 * (1 - k * 0.5), 0, 7); c.fill(); } if (k < 0.35) { c.globalAlpha = 1 - k / 0.35; desenharMamulengo(c, v.x, v.y - 20, { t: agora }); } c.globalAlpha = 1; continue; }
      c.globalAlpha = min(1, (1 - k) * 2.4); escrever(c, v.texto, v.p.x, v.p.y - 128 - (calma ? 20 : k * 46), v.p.id === meuId() ? 32 : 23, v.cor, { fonte: v.texto.length > 5 ? undefined : TITULO, peso: 700 }); c.globalAlpha = 1;
    }
  }

  // ---------- o que fica preso à tela: rodada, placar e mapinha ----------
  function desenharInfo(agora) {
    const { c } = tela, { L, A } = medida, curto = A < 480;
    const texto = (...a) => escrever(c, ...a), pilula = (x, y, w, h, cor) => { c.fillStyle = cor; c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.fill(); };
    // rodada e relógio do dado
    const resta = e.fase === 'dado' && !cena ? max(0, ceil((desde() + PRAZO - agora) / 1000)) : null, rotulo = `Rodada ${e.rodada} de ${e.rodadas}`, larg = resta === null ? 150 : 196;
    pilula(L / 2 - larg / 2, 8, larg, 32, 'rgba(18,56,41,.92)'); texto(rotulo, L / 2 - (resta === null ? 0 : 22), 25, 15, '#f6ecd8', { borda: null });
    if (resta !== null) { pilula(L / 2 + larg / 2 - 48, 11, 45, 26, resta <= 8 ? '#c8323a' : '#1d4c39'); texto(String(resta), L / 2 + larg / 2 - 25.5, 25, 15, '#fff', { borda: null }); if (resta <= 5 && resta > 0 && possoJogar() && contou !== resta) { contou = resta; tocar('tique'); } }
    // placar: todos no computador; no celular, os primeiros e eu
    const lista = classificar(carteira, ids()), cabem = curto ? 5 : max(4, floor((A - 170) / 25)), mostra = lista.slice(0, cabem), meu = lista.findIndex((l) => l.id === meuId());
    if (meu >= cabem) mostra[cabem - 1] = lista[meu];
    const w = curto ? 196 : 214, x = L - 10 - medida.dir - w;
    mostra.forEach((l, i) => {
      const y = 8 + i * 25, sou = l.id === meuId(); pilula(x, y, w, 23, sou ? 'rgba(200,50,58,.94)' : 'rgba(18,56,41,.88)');
      c.fillStyle = corDe(l.id); c.beginPath(); c.arc(x + 12, y + 11.5, 6.5, 0, 7); c.fill();
      c.save(); c.beginPath(); c.rect(x + 23, y, w - 107, 23); c.clip(); texto(`${l.lugar}. ${nomeDe(l.id)}`, x + 24, y + 12.5, 12.5, '#fff', { borda: null, alinhar: 'left' }); c.restore();
      estrela(c, x + w - 75, y + 11.5, 7.5); texto(String(l.e), x + w - 64, y + 12.5, 13, '#ffd75e', { borda: null, alinhar: 'left' });
      c.fillStyle = '#d9964e'; c.beginPath(); c.arc(x + w - 38, y + 11.5, 6.5, 0, 7); c.fill(); c.fillStyle = '#5b3318'; for (const [a, b] of [[-2, -2], [2.5, 0], [-1, 3]]) { c.beginPath(); c.arc(x + w - 38 + a, y + 11.5 + b, 1.2, 0, 7); c.fill(); }
      texto(String(l.b), x + w - 28, y + 12.5, 13, '#fff', { borda: null, alinhar: 'left' });
    });
    if ($('tab-acoes').dataset.tipo !== 'loja') mapinha(c, agora, curto); // a vitrine precisa do espaço
  }
  let contou = 0;
  function mapinha(c, agora, curto) {
    const alt = curto ? 88 : 132, k = alt / 1130, w = 2090 * k, x0 = 10 + medida.esq, y0 = medida.A - alt - 10 - medida.baixo, X = (x) => x0 + (x - 135) * k, Y = (y) => y0 + (y - 195) * k;
    c.fillStyle = 'rgba(18,56,41,.9)'; c.beginPath(); c.roundRect(x0, y0, w, alt, 12); c.fill();
    c.strokeStyle = 'rgba(246,236,216,.45)'; c.lineWidth = 2; c.beginPath(); for (const [a, b] of LINHAS) { c.moveTo(X(a.x), Y(a.y)); c.lineTo(X(b.x), Y(b.y)); } c.stroke();
    for (const q of CASAS) { c.fillStyle = q.tipo === 'mamulengo' ? '#8f76c9' : COR[q.tipo]; c.beginPath(); c.arc(X(q.x), Y(q.y), curto ? 2.1 : 2.9, 0, 7); c.fill(); }
    for (const [l, q] of Object.entries(PARADAS)) { const g = curto ? 3 : 4; c.fillStyle = '#fff6dc'; c.fillRect(X(q.x) - g - 1, Y(q.y) - g - 1, g * 2 + 2, g * 2 + 2); c.fillStyle = TAPETE[l]; c.fillRect(X(q.x) - g, Y(q.y) - g, g * 2, g * 2); }
    for (const { id } of e.jogam) { const p = mundo.pessoas.get(id); if (!p || id === meuId()) continue; c.fillStyle = corDe(id); c.strokeStyle = '#123829'; c.lineWidth = 1.2; c.beginPath(); c.arc(X(p.x), Y(p.y), curto ? 3.4 : 4.6, 0, 7); c.fill(); c.stroke(); }
    if (armandoEm) { const q = CASAS[armandoEm.casa]; estrela(c, X(q.x), Y(q.y), (curto ? 7 : 9) + (calma ? 0 : sin(agora / 260) * 1.5)); }
    const p = participo() && mundo.pessoas.get(meuId()); if (p) { c.fillStyle = '#fff'; c.beginPath(); c.arc(X(p.x), Y(p.y), curto ? 5 : 6.5, 0, 7); c.fill(); c.fillStyle = corDe(meuId()); c.beginPath(); c.arc(X(p.x), Y(p.y), curto ? 3.4 : 4.6, 0, 7); c.fill(); }
  }

  function quadro(agora) {
    if (!aberto || !tela || !e) return;
    const passou = agora - ultimo, dt = ultimo ? min(0.1, passou / 1000) : 0; if (ultimo) tela.medir(passou); ultimo = agora;
    if (e.fase === 'final' && !cena && fim) { desenharFinal(agora); return; }
    if (cena) encenar(agora);
    if (!aberto || !tela) return;
    passear(agora); if (!tela) return; mundo.avancar(agora);
    tela.desenhar(mundo, campo, eu(), agora, dt);
    if (e.fase !== 'convite') desenharInfo(agora);
    if (notas.length && agora - notas[0].em > 9000) { notas.shift(); pintarNotas(); }
  }

  // ===================== moderador e faixa =====================
  $('tab-abrir').onclick = async () => { if (await agir('abrir', { rodadas: Number($('tab-rodadas').value), ids: ganchos.online().map((p) => p.id) })) $('painel').close(); };
  $('tab-pular').onclick = () => { $('tab-moderar').open = false; agir('pular'); };
  $('tab-encerrar').onclick = $('tab-parar').onclick = () => { $('tab-moderar').open = false; if (e?.fase === 'final' || confirm('Encerrar o tabuleiro para todos? A partida se perde.')) agir('encerrar'); };
  function pintarPainel() {
    const andando = !!e && e.fase !== 'nada'; $('tab-abrir').hidden = $('tab-rodadas').parentElement.hidden = andando; $('tab-parar').hidden = !andando;
    $('jogos-lista').classList.toggle('parado', emJogo() || e?.fase === 'convite'); $('jogos-sortear').hidden = emJogo() || e?.fase === 'convite';
    $('tab-moderar').hidden = !e?.organizador || !emJogo();
  }
  function pintarFaixa() {
    const mostra = !!e && !aberto && !['nada', 'final'].includes(e.fase); $('faixa-tab').hidden = !mostra;
    if (mostra) $('faixa-tab-texto').textContent = e.fase === 'convite' ? 'O tabuleiro vai começar' : `Tabuleiro: rodada ${e.rodada} de ${e.rodadas}`;
  }
  $('faixa-tab-ir').onclick = () => { dispensei = 0; abrir(); ganchos.jogos().atualizar(); };

  return {
    atualizar, quadro,
    aberto: () => aberto,
    ativo: () => !!e && !['nada', 'final'].includes(e.fase),
    // o minijogo só entra em cena depois que os peões param, e nunca para quem saiu
    deixaJogar: () => !e || ['nada', 'final'].includes(e.fase) || (aberto && !cena && e.fase === 'jogo'),
    receber(id, d) {
      if (Array.isArray(d.fez) && e?.fase === 'dado' && d.fez[0] === e.n && d.fez[1] === e.rodada && e.jogam.some((p) => p.id === id)) { // só mais um dado: não precisa perguntar ao banco
        if (e.jogaram[id] === undefined) { e.jogaram[id] = /^\d{1,24}$/.exec(d.fez[2])?.[0] ?? ''; if (aberto) { soltarQuemJogou(); pintarAcoes(); } }
        return;
      }
      atualizar();
    },
    fechar() { vivo = false; clearInterval(ronda); fechar(); removeEventListener('resize', aoRedimensionar); removeEventListener('keydown', aoTeclar); $('faixa-tab').hidden = true; },
  };
}
