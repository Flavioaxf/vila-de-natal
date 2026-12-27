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
// A RODADA NA TELA. Joga uma pessoa por vez. A jogada dela é resolvida inteira (dado,
// caminhada, compras, efeito da casa, Armando mudando de lugar) antes de a próxima
// começar: a câmera acompanha e todos veem a mesma cena, porque ela sai de rodar().
//   roteiro()  a rodada calculada até onde já se sabe
//   feitos     quantas dessas vezes já passaram na minha tela
//   ato        a vez que está passando agora
// Quando o último joga, o banco diz "andar". Cada navegador termina de mostrar, e o
// primeiro da fila entrega a conta ao banco; os outros só entregam se ele tiver sumido.

import { api } from './api.js';
import { desenharAvatar, normalizarAvatar } from './avatar.js';
import { criarTreno } from './atracoes.js';
import { desenharMamulengo } from './mamulengo.js';
import { ARMANDO } from './mapa.js';
import { criarCampo, noGeloDaqui, GELO, OBRA, quandoCasa } from './campo.js';
import { figura } from './itens.js';
import { criarBruto, PANCADA } from './recantos.js';
import { Mundo, Tela } from './mundo.js';
import { noToque, deitarTela } from './controles.js';
import { CORES, TITULO, escrever, desenharPodio, confete, el, rosto } from './podio.js';
import { tocar, frenesi } from './som.js';
import { CASAS, PARADAS, LARGADA, TERRENO, ESPERA, REVOLUCAO, premioDe, PRECO, FACES, RETA_FINAL, APOSTA, PREMIO_SINO, PATINS, ROTULOS, LOJAS, ITENS, PORTAS, distancia, pousos, completar, caminhar, rodar, pagar, jogoDaRodada, encerrar, classificar } from './trilha.js';
import { calma } from './calma.js';

const $ = (id) => document.getElementById(id);
const PASSO = 340;                           // velocidade dos peões
const TEMPO = 45000, FOLGA = 25000;          // ms para pensar na sua vez, e o mínimo que resta depois de cada escolha
const TETO = 80000;                          // ninguém espera mais que isto por uma pessoa
const PARTILHA = 2450;                       // na revolução: quando os biscoitos saem do monte e voltam para as pessoas
const PLACAR = 9000;                         // quanto tempo o resultado do minijogo fica na tela
const ABRE = 2600, PREMIO = 5200;            // cerimônia do fim
const COR = { verde: '#2f9e5b', vermelha: '#c8323a', presente: '#e0a21f', treno: '#2f7fd6', mamulengo: '#33264a', evento: '#d8622a', partida: '#f6ecd8' };
const { min, max, sin, hypot, floor, ceil } = Math;
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const faltam = (n) => (n > 1 ? `Faltam ${n} casas` : 'Falta 1 casa');
const biscoitos = (n) => plural(n, 'biscoito', 'biscoitos');

// ganchos: token(), eu(), online(), enviar(tipo, dados), podeAbrir(), aoMudar(aberto),
//   cenario(), jogos() -> { atualizar, aberto, pintarFaixa }, JOGOS
export function criarTabuleiro(ganchos) {
  let e = null, vivo = true, semBanco = false, diferenca = 0, emCurso = null, repetir = false, perguntou = 0, mandando = false, ocupado = false;
  let aberto = false, dispensei = 0, tela = null, medida = { L: 0, A: 0, esq: 0, dir: 0 }, ultimo = 0;
  let mundo = null, campo = null;     // os peões, e o mapa onde eles andam
  let ato = null, feitos = 0, filme = null, vezEm = 0, parcial = null; // a rodada na tela (veja lá em cima); desde quando a vez está livre; o que já se sabe da jogada de outra pessoa
  let mapa = null, voltei = '';        // a câmera do tabuleiro inteiro; a rodada em que avisei que estou de volta
  let cenaFim = 0, guardado = null, guardadoEm = 0, jogada = null, carteira = {}, voando = [], notas = [], placarEm = 0, cartao = '', fim = null, treno = null;
  let obra = null, obraVista = 0, premiando = false, avisei = 0; // a construção do tabuleiro; as moedas do fim; a última vez que avisei "sua vez"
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
  const rodando = () => !!e && ['dado', 'andar'].includes(e.fase);
  const partida = () => completar(e.estado, ids(), e.semente); // como a rodada começou
  // Conta de novo só quando chega jogada nova.
  function roteiro() {
    const pulados = e.pulados ?? [], chave = [e.n, e.passo, Object.keys(e.jogaram).length, pulados.length].join();
    if (filme?.chave !== chave) filme = { chave, ...rodar({ estado: e.estado, semente: e.semente, ordem: ids(), jogaram: e.jogaram, pulados, ausentes: e.ausentes, rodada: e.rodada, rodadas: e.rodadas, acabou: e.fase === 'andar' }) };
    return filme;
  }
  const mesa = () => (rodando() && feitos ? roteiro().turnos[feitos - 1].estado : partida()); // como está na minha tela
  // A vez é da primeira pessoa da fila que ainda não jogou; o banco faz esta mesma conta (_tabuleiro_vez, no 09_final.sql).
  const vezDe = () => (e.fase === 'dado' ? roteiro().proximo : null);
  const esperados = () => ids().filter((id) => !e.ausentes.includes(id) && !(e.pulados ?? []).includes(id) && e.jogaram[id] === undefined);
  const livre = () => !ato && !obra && feitos >= roteiro().turnos.length; // a cena da pessoa anterior já acabou
  // O relógio de quem joga só começa quando a cena anterior termina nesta tela. Com o
  // tabuleiro fechado não há cena para esperar: vale o relógio do banco, com folga.
  const teto = () => performance.now() + (e.vez_desde - Date.now() - diferenca) + TETO;
  const prazo = () => min(vezEm ? vezEm + TEMPO : Infinity, teto());
  const darFolga = () => { if (vezEm) vezEm = max(vezEm, performance.now() - TEMPO + FOLGA); };
  const nomeDe = (id) => e.jogam.find((p) => p.id === Number(id))?.nome ?? 'alguém';
  const corDe = (id) => CORES[e.jogam.findIndex((p) => p.id === id) % CORES.length];

  function aplicar(novo) {
    if (e && (novo.n < e.n || (novo.n === e.n && novo.passo < e.passo))) return; // resposta antiga que chegou depois
    const antes = e, mudou = !antes || antes.n !== novo.n || antes.passo !== novo.passo;
    // no meio da cena, a novidade espera os peões pararem
    const mesmaRodada = !!antes && antes.n === novo.n && antes.rodada === novo.rodada && rodando() && ['dado', 'andar'].includes(novo.fase);
    if (mudou && aberto && rodando() && !mesmaRodada && antes.n === novo.n && novo.fase !== 'nada' && !livre()) { if (!guardado) guardadoEm = performance.now(); guardado = novo; return; }
    guardado = null;
    if (novo.pago && antes && !(antes.n === novo.n && antes.pago)) ganchos.aoGanhar(); // as moedas do tabuleiro caíram
    if (mesmaRodada) { novo.jogaram = { ...antes.jogaram, ...novo.jogaram }; novo.vez_desde = max(antes.vez_desde, novo.vez_desde); } // a resposta pode ter saído do banco antes da última jogada que já chegou aqui
    e = novo; diferenca = e.agora - Date.now();
    if (mudou) { cenaFim = 0; placarEm = 0; }
    if (!mesmaRodada && mudou) { ato = null; feitos = 0; vezEm = 0; jogada = null; parcial = null; mapear(false); }
    if (e.fase !== 'nada' && dispensei !== e.n && !aberto && ganchos.podeAbrir() && (e.fase === 'convite' || participo())) abrir();
    if (aberto && e.fase === 'nada') fechar();
    if (aberto) arrumar(mudou && !mesmaRodada);
    if (mudou && e.fase === 'jogo') ganchos.jogos().atualizar();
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
      if (e.fase === 'dado' && vezDe() === meuId() && jogada?.j && !jogada.enviada && agora > prazo() - 1500) { jogada.acabou = true; seguirJogada(); } // parei para pensar demais: vai o que já escolhi
      if (e.fase === 'dado' && agora > (vezDe() === null ? desde() + 46000 : prazo() + 1500) + vez * 500) { conferir(); return; }
      if (e.fase === 'dado' && aberto && e.ausentes.includes(meuId()) && e.jogaram[meuId()] === undefined && voltei !== `${e.n}/${e.rodada}`) { voltei = `${e.n}/${e.rodada}`; api.tabJogar(ganchos.token(), e.n, e.rodada, '').then(atualizar, () => { voltei = ''; }); } // sumi e voltei: na próxima rodada conto de novo
      if (e.fase === 'final' && e.pago === false && !premiando && passou > vez * 700) premiar();
      if (e.fase === 'andar' && (cenaFim ? agora > cenaFim + 1300 + vez * 700 : passou > (aberto ? 45000 : 25000) + vez * 700)) {
        const jogo = ganchos.JOGOS[jogoDaRodada(e.n, e.rodada, Object.keys(ganchos.JOGOS))], aqui = new Set(ganchos.online().map((p) => p.id));
        passar(roteiro().estado, { jogo: jogo.id, dura: jogo.dura, apura: !!jogo.apurar, ids: ids().filter((id) => aqui.has(id) && !(e.ausentes.includes(id) && e.jogaram[id] === undefined)) }); return;
      }
      if (e.fase === 'jogo' && ['placar', 'nada'].includes(e.jogo_fase)) {
        placarEm ||= agora;
        if (agora - placarEm > (e.jogo_fase === 'placar' ? PLACAR : 1200) + vez * 700) { passar(pagar(e.estado, e.ganhos, ids())); return; }
      } else if (e.fase === 'jogo' && e.jogo_fase === 'regras' && passou > 40300 + vez * 500 && agora - perguntou > 3000) { conferir(); return; }
    }
    const cada = { nada: 15000, convite: 4000, dado: 4000, andar: cenaFim ? 2500 : 6000, jogo: 6000, final: 15000 }[e.fase];
    if (guardado && agora - guardadoEm > 20000) { ato = null; feitos = roteiro().turnos.length; aplicar(guardado); } // a aba dormiu no meio da cena
    if (agora - perguntou > cada) atualizar();
  }, 400);

  // Conta ao banco a classificação, e ele paga as moedas (uma vez por partida).
  async function premiar() {
    premiando = true;
    try { if (await api.tabPremiar(ganchos.token(), e.n, Object.fromEntries(encerrar(e.estado, e.semente, ids()).lugares.map((l) => [l.id, l.lugar])))) avisarTodos(); } catch (erro) { console.warn('Moedas não entregues:', erro.message); }
    await atualizar(); setTimeout(() => { premiando = false; }, 3000);
  }

  // ===================== abrir e fechar =====================
  function abrir() {
    aberto = true; ultimo = 0; $('tabuleiro').hidden = false; document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    treno ??= criarTreno(min(2, devicePixelRatio || 1));
    mundo = new Mundo(); mundo.temNeve = () => false; mundo.noGelo = noGeloDaqui;
    campo = Object.assign(criarCampo(), { noChao: desenharTrilha, porCima: desenharPorCima }); armandoEm = null;
    ganchos.aoMudar(true); medida = deitarTela('tabuleiro');
    tela = new Tela($('tab-tela'), () => ({ width: medida.L, height: medida.A }));
    ato = null; feitos = rodando() ? roteiro().turnos.length : 0; vezEm = 0; mapear(false); cartao = ''; notas = []; casaDe.clear(); pintarNotas(); pintarFaixa(); // cheguei no meio: o que já passou, passou
    if (e.fase === 'convite' && !calma && obraVista !== e.n) construir(); else frenesi(false);
    arrumar(true);
  }
  function fechar() {
    if (!aberto) return;
    aberto = false; ato = null; obra = null; tela = null; mundo = null; campo = null; casaDe.clear(); mapear(false); frenesi(false); if (jogada && !jogada.enviada && jogada.j) { jogada.acabou = true; enviarJogada(); } $('tabuleiro').hidden = true; $('tabuleiro').classList.remove('girado');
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
    if (casa === LARGADA) { // no terreno cada um tem o próprio lugar, na ordem de jogar
      const vaga = max(0, ids().indexOf(id)), volta = floor(vaga / ESPERA.length); casaDe.set(id, { casa, vaga });
      return { x: ESPERA[vaga % ESPERA.length].x + volta * 40, y: ESPERA[vaga % ESPERA.length].y + volta * 16 };
    }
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
    for (const { id, nome } of e.jogam) { const p = mundo.pessoas.get(id); if (p) p.nome = id === meuId() || casaDe.get(id)?.casa === LARGADA || quantos[casaDe.get(id)?.casa] === 1 ? nome : ''; }
  }
  // Põe todo mundo onde a mesa diz que está.
  function posicionar() {
    const estado = mesa();
    for (const p of e.jogam) {
      const q = estado.gente[p.id], av = normalizarAvatar(p.avatar), peao = mundo.pessoas.get(p.id), lugar = ocupar(p.id, q.c);
      if (!peao) mundo.por(p.id, { nome: '', avatar: av, ...lugar });
      else if (hypot(peao.x - lugar.x, peao.y - lugar.y) > 60) Object.assign(peao, lugar, { caminho: [] }); else peao.caminho = [lugar];
      Object.assign(mundo.pessoas.get(p.id), { avatar: av, vel: PASSO, oculto: !!obra && !obra.gente });
    }
    for (const id of mundo.pessoas.keys()) if (id !== 'plateia' && !ids().includes(id)) { mundo.pessoas.delete(id); casaDe.delete(id); }
    carteira = Object.fromEntries(ids().map((id) => { const { b, e: est, i } = estado.gente[id]; return [id, { b, e: est, i }]; }));
    if (campo.morar(e.jogam.map((p) => ({ porta: estado.gente[p.id].l, nome: p.nome })).filter((d) => d.porta < PORTAS.length))) armandoEm = null;
    porArmando(estado.armando); tela.foco = null; porNomes();
    if (!participo()) mundo.pessoas.get('plateia') ?? Object.assign(mundo.por('plateia', { nome: '', avatar: normalizarAvatar(null), x: TERRENO.x, y: TERRENO.y }), { oculto: true });
  }
  // Mostra o que esta etapa pede.
  function arrumar(mudou) {
    if (!aberto) return;
    if (obra && e.fase !== 'convite') acabarObra();
    if (mudou || e.fase === 'convite' || !mundo.pessoas.size) posicionar();
    if (obra) { $('tab-cartao').hidden = true; pintarAcoes(); return; } // as regras vêm depois da construção
    if (e.fase === 'convite') { mostrarConvite(mudou); return; }
    if (e.fase === 'final') { if (mudou || !fim) fim = { ...encerrar(e.estado, e.semente, ids()), t0: desde(), vi: -1 }; cartao = ''; $('tab-cartao').hidden = true; avisar('', ''); notas = []; pintarNotas(); pintarAcoes(); return; }
    $('tab-cartao').hidden = true; cartao = '';
    if (e.fase === 'dado' && mudou) {
      const resta = e.rodadas - e.rodada, final = e.rodada > e.rodadas - RETA_FINAL;
      avisar(`Rodada ${e.rodada} de ${e.rodadas}`, resta === 0 ? 'A última! Casas verdes e vermelhas valem o dobro.' : final ? 'Reta final: casas verdes e vermelhas valem o dobro.' : e.rodada === 1 ? 'Uma pessoa por vez. Quem não está jogando assiste.' : '');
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
  const minhaVezDeJogar = () => e.fase === 'dado' && participo() && vezDe() === meuId();
  const possoJogar = () => minhaVezDeJogar() && !jogada?.enviada && (jogada ? !!ato?.perguntando : livre());
  function responder(algarismo) {
    if (!possoJogar()) return;
    vezEm ||= performance.now(); if (!jogada) { jogada = { j: '' }; avisar('', ''); } jogada.j += algarismo; darFolga(); mapear(false); seguirJogada();
  }
  function seguirJogada() {
    const m = caminhar(roteiro().estado, e.semente, meuId(), jogada.j, !jogada.acabou); jogada.pergunta = m.pergunta;
    if (aberto) { if (ato?.id === meuId()) Object.assign(ato, { m, perguntando: false, foco: null }); else comecarVez(meuId(), m); }
    if (m.pergunta) ganchos.enviar('tab', { id: meuId(), meio: [e.n, e.rodada, jogada.j] }); else enviarJogada(); // quem assiste já vê o boneco andar até aqui
    pintarAcoes();
  }
  async function enviarJogada() {
    const minha = jogada, { n, rodada } = e; if (minha.enviada) return; minha.enviada = true; pintarAcoes();
    for (let i = 0; i < 5 && vivo && e.n === n && e.rodada === rodada && e.fase === 'dado'; i++) {
      try {
        const r = await api.tabJogar(ganchos.token(), n, rodada, minha.j);
        if (r.ok && !r.mudou) { if (e.n === n && e.rodada === rodada) marcarJogada(meuId(), minha.j); ganchos.enviar('tab', { id: meuId(), fez: [n, rodada, minha.j] }); pintarAcoes(); return; }
        if (r.ok) avisarTodos(); else if (r.erro === 'vez') { jogada = ato = null; if (aberto) posicionar(); }
        atualizar(); return;
      } catch (erro) { console.warn('Dado não entregue:', erro.message); await new Promise((ok) => setTimeout(ok, 900)); }
    }
  }
  // A jogada de alguém chegou: a vez já passa daqui mesmo.
  function marcarJogada(id, j) { e.jogaram[id] = j; e.vez_desde = Date.now() + diferenca; }

  // ===================== o tabuleiro inteiro =====================
  // Para decidir com calma: a câmera se afasta até caber tudo. Um toque aproxima ali, outro
  // afasta de novo, e arrastar passeia. mapa = { x, y, perto }, no formato do foco da Tela.
  function inteiro() { // cabe a trilha entre os botões de cima e os de baixo; a largada só entra se eu ainda estiver nela
    const naLargada = participo() && casaDe.get(meuId())?.casa === LARGADA, y0 = 190, y1 = naLargada ? 1640 : 1250, emCima = 46, embaixo = medida.A < 480 ? 58 : 76;
    const z = min(medida.L / 2200, (medida.A - emCima - embaixo) / (y1 - y0));
    return { x: campo.largura / 2, y: (y0 + y1) / 2 + (embaixo - emCima) / 2 / z, perto: z / tela.zoomVila };
  }
  function mapear(sim) {
    mapa = sim && aberto && rodando() && !obra ? inteiro() : null;
    $('tabuleiro').classList.toggle('mapa', !!mapa); if (tela && !mapa) tela.foco = null; pintarMapa();
  }
  function pintarMapa() {
    $('tab-mapa').hidden = !aberto || !rodando() || !!obra; $('tab-mapa').textContent = mapa ? 'Voltar ao jogo' : 'Ver tabuleiro';
    $('tab-mapa').classList.toggle('principal', !mapa && !$('tab-mapa').hidden && possoJogar());
  }
  $('tab-mapa').onclick = () => { tocar('clique'); mapear(!mapa); };
  let dedo = null;
  const ondeToquei = (ev) => (medida.girar ? [ev.clientY, document.documentElement.clientWidth - ev.clientX] : [ev.clientX, ev.clientY]);
  $('tab-tela').onpointerdown = (ev) => { if (!mapa) return; const [x, y] = ondeToquei(ev); dedo = { id: ev.pointerId, x, y, andou: 0 }; $('tab-tela').setPointerCapture(ev.pointerId); };
  $('tab-tela').onpointermove = (ev) => {
    if (!mapa || dedo?.id !== ev.pointerId) return;
    const [x, y] = ondeToquei(ev), dx = x - dedo.x, dy = y - dedo.y; dedo.andou += hypot(dx, dy); dedo.x = x; dedo.y = y;
    if (dedo.andou > 8) { mapa.x = min(campo.largura, max(0, mapa.x - dx / tela.zoom)); mapa.y = min(campo.altura, max(0, mapa.y - dy / tela.zoom)); }
  };
  $('tab-tela').onpointerup = $('tab-tela').onpointercancel = (ev) => {
    const era = dedo; dedo = null; if (!mapa || !era || era.andou > 8 || ev.type === 'pointercancel') return;
    const todo = inteiro(), perto = max(0.85, todo.perto * 1.9); mapa = mapa.perto > todo.perto * 1.05 ? todo : { ...tela.paraMundo(era.x, era.y), perto };
  };
  // Onde vou cair: [{ casa, texto, cor }]. Antes do dado, no tabuleiro inteiro, as casas de
  // cada número. Numa pergunta, onde a caminhada termina com cada resposta.
  function alvos() {
    if (e.fase !== 'dado' || !possoJogar()) return [];
    const q = jogada?.pergunta, aqui = jogada ? ato.m.casa : roteiro().estado.gente[meuId()].c, para = (casa, n, texto, cor) => pousos(casa, n).map((c) => ({ casa: c, texto, cor }));
    if (!jogada || q.tipo === 'numero') return mapa || jogada ? Array.from({ length: FACES }, (_, i) => para(aqui, i + 1, String(i + 1), '#123829')).flat() : [];
    if (q.tipo === 'rumo') return CASAS[aqui].vai.flatMap((k, i) => para(k, q.resta - 1, ROTULOS[CASAS[k].trecho][0], VERMELHO_AZUL[i]));
    if (!q.resta) return [];
    const segue = para(aqui, q.resta, 'Você para aqui', VERMELHO_AZUL[0]);
    if (q.tipo === 'fogueira') return [{ casa: CASAS[aqui].vai[0], texto: 'Descansar', cor: VERMELHO_AZUL[1] }, ...segue.map((a) => ({ ...a, texto: 'Seguir' }))];
    if (q.tipo === 'lago') { let c = aqui; for (let i = 0; i < PATINS; i++) c = CASAS[c].vai[0]; return [...para(c, q.resta, 'Pelo gelo', VERMELHO_AZUL[1]), ...segue.map((a) => ({ ...a, texto: 'Pela beira' }))]; }
    return segue;
  }
  const VERMELHO_AZUL = ['#c8323a', '#2468b4'];
  function desenharAlvos(c, agora) {
    const lista = alvos(), z = tela.zoom, pulsa = calma ? 0 : sin(agora / 200) * 3;
    for (const { casa, cor } of lista) { const { x, y } = CASAS[casa]; c.strokeStyle = '#ffd24a'; c.lineWidth = max(4, 2 / z); c.beginPath(); c.ellipse(x, y, 46 + pulsa, 29 + pulsa, 0, 0, 7); c.stroke(); c.strokeStyle = cor; c.lineWidth = max(2, 1 / z); c.beginPath(); c.ellipse(x, y, 50 + pulsa, 33 + pulsa, 0, 0, 7); c.stroke(); }
    for (const { casa, texto, cor } of lista) {
      const numero = texto.length < 3, x = CASAS[casa].x + (numero ? 40 : 0), y = CASAS[casa].y, letra = numero ? min(40, max(24, 11 / z)) : max(17, 13 / z), larg = letra * (numero ? 1.4 : texto.length * 0.56 + 1), alt = letra * 1.4, cy = numero ? y - 27 : y - 30 - alt / 2; // o número fica no canto, para a casa continuar à vista
      c.fillStyle = cor; c.strokeStyle = '#fff6dc'; c.lineWidth = letra * 0.12; c.beginPath(); c.roundRect(x - larg / 2, cy - alt / 2, larg, alt, alt / 2); c.fill(); c.stroke();
      if (!numero) { c.beginPath(); c.moveTo(x - letra * 0.35, cy + alt / 2); c.lineTo(x, cy + alt / 2 + letra * 0.45); c.lineTo(x + letra * 0.35, cy + alt / 2); c.fill(); }
      escrever(c, texto, x, cy + letra * 0.05, letra, '#fff', { borda: null });
    }
    if (!mapa) return;
    // de longe, o Armando e eu somos pequenos: ganham um marcador
    if (armandoEm) { const k = CASAS[armandoEm.casa]; estrela(c, k.x + 60, k.y - 118 - max(0, 10 / z - 10), max(20, 11 / z)); }
    const p = participo() && mundo.pessoas.get(meuId()); if (p && !p.oculto && !lista.some((a) => a.texto.length > 2 && hypot(CASAS[a.casa].x - p.x, CASAS[a.casa].y - p.y) < 170)) { const l = max(18, 13 / z), cy = p.y - 96 - l; c.fillStyle = corDe(meuId()); c.strokeStyle = '#fff'; c.lineWidth = l * 0.14; c.beginPath(); c.roundRect(p.x - l * 1.7, cy - l * 0.75, l * 3.4, l * 1.5, l * 0.75); c.fill(); c.stroke(); escrever(c, 'Você', p.x, cy + l * 0.05, l, '#fff', { borda: 'rgba(0,0,0,.45)' }); }
  }

  // Os botões do rodapé, conforme a etapa.
  function pintarAcoes() {
    if (!aberto) return;
    const lista = [], botao = (texto, onclick, className = 'principal', extra = '') => { const b = el('button', { type: 'button', className, onclick }, texto); if (extra) b.append(el('small', { textContent: extra })); lista.push(b); return b; };
    const escolher = (d, som = 'clique') => () => { tocar(som); responder(String(d)); };
    let frase = '', tipo = '';
    if (obra) { if (agoraNaObra() < OBRA.fim - 1500) botao('Pular', () => { obra.t0 = -1e9; }, 'pular'); }
    else if (e.fase === 'dado') {
      const q = jogada?.pergunta;
      if (!participo()) { if (e.chegando) frase = 'Você entra na próxima rodada.'; else botao('Entrar no tabuleiro', entrar); }
      else if (e.ausentes.includes(meuId())) frase = 'Você volta a jogar na próxima rodada.';
      else if (possoJogar() && !jogada) {
        const item = ITENS[roteiro().estado.gente[meuId()].i]; tipo = 'inicio';
        botao('Jogar o dado', escolher(0, 'madeira'));
        if (item && !item.sozinha) botao(`Usar: ${item.nome}`, escolher(1, 'brilho'), '', item.frase);
      } else if (possoJogar()) {
        tipo = q.tipo;
        if (q.tipo === 'estrela') { frase = `Olha o Armando! Ele troca uma estrela por ${PRECO} biscoitos.`; botao('Comprar a estrela', escolher(0, 'moeda'), 'principal', `Você fica com ${biscoitos(q.biscoitos - PRECO)}`); botao('Agora não', escolher(1), '', q.resta ? faltam(q.resta) : ''); }
        if (q.tipo === 'numero') { frase = 'Que número vai sair?'; for (let n = 1; n <= FACES; n++) botao(String(n), escolher(n % 10, 'madeira'), 'numero'); }
        if (q.tipo === 'rumo') {
          frase = `${faltam(q.resta)}. Por onde vai?`; const { armando } = roteiro().estado;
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
      } else {
        const fila = esperados().indexOf(meuId());
        if (fila === 0) frase = jogada ? '' : 'Prepare-se: você é o próximo!';
        else if (fila > 0) frase = fila === 1 ? 'Falta 1 pessoa para a sua vez.' : `Faltam ${fila} pessoas para a sua vez.`;
      }
    } else if (!participo() && emJogo()) { if (e.chegando) frase = 'Você entra na próxima rodada.'; else botao('Entrar no tabuleiro', entrar); }
    pintarMapa();
    pintarBolso();
    const retrato = JSON.stringify([frase, tipo, !!obra, jogada?.j, lista.map((b) => [b.textContent, b.disabled])]);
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
    if (ev.key.toLowerCase() === 'm' && !$('tab-mapa').hidden) { $('tab-mapa').click(); return; }
    if (ev.key === 'Escape' && mapa) { mapear(false); return; }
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

  // ===================== a vez de uma pessoa, na tela =====================
  const soltar = (p, texto, cor, em = 0) => voando.push({ p, texto, cor, t0: performance.now() + em });
  // Cada um anda na sua raia, para ninguém sumir atrás do outro.
  function raia(id, { x, y }) { const vez = ids().indexOf(id); return { x: x + ((vez % 3) - 1) * 17, y: y + ((floor(vez / 3) % 4) - 1.5) * 9 }; }

  // ato: m = a caminhada; i = o próximo passo do roteiro; espera = até quando fica parado;
  //   perguntando = parou num tapete; fim = chegou; turno = a vez completa, com os efeitos;
  //   agenda = [quando, o que mostrar] depois que chega.
  function comecarVez(id, m, turno = null) { ato = { id, m, turno, i: 0, espera: 0, perguntando: false, fim: false, agenda: null, voo: null, foco: null }; parcial = null; avisar('', ''); }

  // Roda a cada quadro: decide quem está em cena e faz essa cena avançar.
  function encenar(agora) {
    if (!rodando() || obra) return;
    const r = roteiro();
    if (!ato && r.turnos.length - feitos > 2) { feitos = r.turnos.length - 1; posicionar(); } // fiquei para trás (a aba dormiu): pula para a última
    const t = r.turnos[feitos];
    if (!ato && t) comecarVez(t.id, t.m, t);
    else if (!ato && parcial && parcial.id === r.proximo) comecarVez(parcial.id, caminhar(r.estado, e.semente, parcial.id, parcial.j, true));
    if (!ato) { ninguemEmCena(agora, r); return; }
    if (t && !ato.turno) { // a jogada ficou completa
      const igual = t.id === ato.id && JSON.stringify(t.m.passos.slice(0, ato.i)) === JSON.stringify(ato.m.passos.slice(0, ato.i));
      if (igual) Object.assign(ato, { m: t.m, turno: t, perguntando: false, foco: null });
      else { if (ato.id === meuId()) { jogada = null; mapear(false); } ato = null; posicionar(); comecarVez(t.id, t.m, t); if (t.id === meuId()) avisar('O tempo acabou', 'Seu boneco andou só com o dado.'); } // perdeu a vez no meio da escolha: volta e anda sem parar em nada
      pintarAcoes();
    }
    const p = mundo.pessoas.get(ato.id); if (!p) { acabarVez(); return; }
    if (ato.voo) {
      const q = min(1, (agora - ato.voo.t0) / 1500), s = q * q * (3 - 2 * q); p.x = ato.voo.de.x + (ato.voo.ate.x - ato.voo.de.x) * s; p.y = ato.voo.de.y + (ato.voo.ate.y - ato.voo.de.y) * s; ato.voo.alto = sin(q * Math.PI) * 190;
      if (q < 1) return; ato.voo = null; p.oculto = false;
    }
    if (ato.agenda) { while (ato?.agenda.length && agora >= ato.agenda[0][0]) ato.agenda.shift()[1](); return; }
    if (p.caminho.length || agora < ato.espera || ato.perguntando) return; // só passa ao passo seguinte quando o boneco parou
    if (ato.i < ato.m.passos.length) { darPasso(ato.id, p, ato, agora); return; }
    if (ato.m.pergunta) { ato.perguntando = true; perguntar(p, ato.m.pergunta); }
    else if (ato.turno) chegar(p, agora);
  }
  // Entre uma vez e outra.
  function ninguemEmCena(agora, r) {
    if (r.proximo === null) {
      if (e.fase !== 'andar' || cenaFim) return;
      cenaFim = agora; if (guardado) { aplicar(guardado); return; }
      avisar(ganchos.JOGOS[jogoDaRodada(e.n, e.rodada, Object.keys(ganchos.JOGOS))].nome, 'O minijogo desta rodada já vai abrir.'); pintarAcoes(); return;
    }
    if (vezEm || agora - desde() < 1900) return; // deixa ler "Rodada 2 de 6"
    vezEm = agora;
    if (r.proximo === meuId()) { avisar('Sua vez!', 'Jogue o dado. Em "Ver tabuleiro" dá para planejar antes.'); tocar('sineta'); } else avisar(`Vez de ${nomeDe(r.proximo)}`, '');
    pintarAcoes();
  }
  const PENSANDO = { inicio: 'jogar', numero: 'escolher o número', rumo: 'escolher o caminho', loja: 'olhar a vitrine', estrela: 'decidir se compra a estrela', fogueira: 'decidir se descansa', sino: 'decidir se aposta', lago: 'decidir se corta pelo gelo' };
  function perguntar(p, q) {
    if (ato.id !== meuId()) { avisar(`Vez de ${nomeDe(ato.id)}`, `Parou para ${PENSANDO[q.tipo]}.`); return; }
    ato.foco = { x: p.x, y: p.y + (medida.A < 480 ? 34 : 20), perto: 1.12 }; tocar('balao', { vol: 0.6 }); pintarAcoes();
  }
  // A câmera acompanha quem está jogando, a não ser que eu esteja olhando o tabuleiro inteiro.
  function olhar() {
    if (obra) return;
    if (mapa) { tela.foco = mapa; return; }
    const quem = rodando() ? ato?.id ?? vezDe() : null, p = quem !== null && mundo.pessoas.get(quem);
    tela.foco = ato?.foco ?? (p ? { x: p.x, y: p.y - 40, perto: 1 } : null);
  }

  const temMais = (w) => !!w.m.pergunta || !w.turno || w.m.passos.slice(w.i).some((q) => q.casa !== undefined || q.parada || q.gelo !== undefined || q.voo !== undefined);
  // O aviso do alto fala com quem joga e conta a mesma coisa para quem assiste.
  const contar = (id, titulo, texto = '') => avisar(id === meuId() ? titulo : `${nomeDe(id)}: ${titulo[0].toLowerCase()}${titulo.slice(1)}`, texto);
  function darPasso(id, p, w, agora) {
    const q = w.m.passos[w.i++], sou = id === meuId(), k = carteira[id], nome = nomeDe(id), vol = sou ? 1 : 0.5, pausa = (ms) => { w.espera = agora + ms; };
    casaDe.delete(id); p.nome = nome;
    if (q.dado) {
      w.dado = q.dado; w.resta = q.resta; pausa(1100); tocar('madeira', { vol });
      avisar(`${sou ? 'Você' : nome} tirou ${q.dado.join(' + ')}`, ['botas', 'dobro'].includes(q.usou) ? `Com ${ITENS[q.usou].nome.toLowerCase()}, anda ${plural(q.resta, 'casa', 'casas')}.` : q.usou ? `Usou: ${ITENS[q.usou].nome.toLowerCase()}.` : sou && (e.pulados ?? []).includes(id) ? 'O tempo acabou, e o dado rolou sozinho.' : '');
      if (q.usou) { k.i = null; soltar(p, ITENS[q.usou].nome, '#ffd75e'); if (sou) pintarBolso(); else anotar(`${nome} usou ${ITENS[q.usou].nome.toLowerCase()}`); }
    } else if (q.casa !== undefined && !q.descanso) {
      // emenda as casas seguidas num caminho só, senão o boneco tropeça em cada uma
      const lista = [q]; while (w.m.passos[w.i]?.casa !== undefined && !w.m.passos[w.i].descanso) lista.push(w.m.passos[w.i++]);
      p.caminho = lista.map((l) => ({ ...raia(id, CASAS[l.casa]), casa: l.casa, resta: l.resta }));
      if (!temMais(w)) Object.assign(p.caminho.at(-1), ocupar(id, w.m.casa));
    } else if (q.parada) { w.resta = q.resta; p.caminho = [{ ...raia(id, PARADAS[q.parada]), resta: q.resta }]; w.parada = q.parada; }
    else if (q.pobre) { pausa(sou ? 900 : 500); if (sou) avisar('Faltam biscoitos', LOJAS[w.parada] ? 'O que você tem não paga nada desta loja. Você segue andando.' : `O sino pede ${APOSTA}. Você segue andando.`); }
    else if (q.compra) {
      k.b -= q.preco; k.i = q.compra; pausa(1300); soltar(p, ITENS[q.compra].nome, '#ffd75e'); tocar(sou ? 'compra' : 'moeda', { vol, dura: 3 });
      contar(id, `Comprou ${ITENS[q.compra].nome.toLowerCase()}`, q.surpresa ? 'Saiu da caixa surpresa.' : ITENS[q.compra].frase); if (sou) pintarBolso(); else anotar(`${nome} comprou ${ITENS[q.compra].nome.toLowerCase()}`);
    } else if (q.descanso) { k.b += q.descanso; soltar(p, `+${q.descanso}`, '#ffd75e'); campo.mexidos.fogueira = agora; pausa(900); p.caminho = [ocupar(id, q.casa)]; contar(id, `Mais ${biscoitos(q.descanso)}`, 'Parou para descansar na fogueira.'); tocar('moeda', { vol }); }
    else if (q.sino !== undefined) { const deu = q.sino > 0; k.b += q.sino; pausa(1400); if (deu) { campo.mexidos.sino = agora; tocar('sino', { vol }); } else tocar('negado', { vol }); soltar(p, deu ? `+${q.sino}` : `−${-q.sino}`, deu ? '#ffd75e' : '#ff9c92'); contar(id, deu ? 'O sino tocou!' : 'O sino nem balançou', deu ? `Mais ${biscoitos(q.sino)}.` : `Menos ${biscoitos(-q.sino)}.`); }
    else if (q.gelo !== undefined) { p.caminho = [[GELO.x + 118, GELO.y + 26], [GELO.x, GELO.y - 22], [GELO.x - 122, GELO.y + 24]].map(([x, y]) => ({ ...raia(id, { x, y }), resta: q.resta })).concat({ ...(temMais(w) ? raia(id, CASAS[q.gelo]) : ocupar(id, q.gelo)), resta: q.resta }); }
    else if (q.voo !== undefined) voar(id, p, raia(id, CASAS[q.voo]));
    else if (q.volta) { k.b += q.volta; soltar(p, `+${q.volta}`, '#ffd75e'); pausa(450); contar(id, `Mais ${biscoitos(q.volta)}`, 'Passou pela árvore.'); tocar('moeda', { vol }); }
    else if (q.semEstrela) { if (sou) avisar('O Armando acenou', `A estrela custa ${PRECO} biscoitos, e você tem ${k.b}.`); }
    else if (q.estrela) {
      k.b -= PRECO; k.e++; pausa(1700); soltar(p, '★', '#ffd75e', 150); ganchos.cenario().mexidos.armando = agora; tocar('estrela', { vol: sou ? 1 : 0.7 });
      anotar(`${nome} comprou uma estrela`); contar(id, 'Comprou uma estrela!', `Foram ${biscoitos(PRECO)} para o Armando.`);
    }
  }
  function voar(id, p, ate) { ato.voo = { quem: p, t0: performance.now(), de: { x: p.x, y: p.y }, ate, alto: 0 }; p.oculto = true; tocar('guizo', { vol: id === meuId() ? 1 : 0.6 }); }

  // Chegou à casa. Daqui em diante é uma lista de cenas, uma depois da outra, até acabar a vez.
  function chegar(p, agora) {
    const { id, m, evento, armando } = ato.turno, f = m.efeito, agenda = []; let t = agora + 200;
    const cena = (dura, faz) => { agenda.push([t, faz]); t += dura; };
    ato.fim = true; p.oculto = false;
    const lugar = ocupar(id, m.casa); if (hypot(p.x - lugar.x, p.y - lugar.y) > 1) p.caminho = [lugar];
    carteira[id] = { b: m.pessoa.b, e: m.pessoa.e, i: m.pessoa.i }; porNomes(); if (id === meuId()) pintarBolso();
    cena(evento || ['descanso', 'partida'].includes(f.tipo) ? 300 : f.tipo === 'mamulengo' ? 2300 : f.para !== undefined ? 1200 : f.item || f.manta ? 2200 : 1700, () => efeito(id, f));
    if (f.para !== undefined) cena(1900, () => { casaDe.delete(id); voar(id, p, ocupar(id, f.para)); });
    if (f.troca !== undefined) cena(2000, () => trocarDois(id, f.troca, true));
    if (m.pote !== undefined) cena(2200, () => { soltar(p, `+${m.pote}`, '#ffd75e'); for (const x of ids()) if (x === id) carteira[x].b += m.pote; else if (carteira[x].b > 0) carteira[x].b--; contar(id, `Mais ${biscoitos(m.pote)}`, 'O pote passou de mão em mão, e cada pessoa pôs 1.'); tocar('moeda'); });
    if (m.cartola === null) cena(2200, () => contar(id, 'A cartola não achou ninguém', 'Já era quem estava mais perto do Armando. Os biscoitos voltaram.'));
    else if (m.cartola !== undefined) { cena(1400, () => avisar('Cartola!', `${quemE(id)} troca de lugar com ${quemE(m.cartola).toLowerCase() === 'você' ? 'você' : nomeDe(m.cartola)}.`)); cena(1700, () => trocarDois(id, m.cartola, false)); }
    if (evento) {
      cena(PARTILHA, () => { ato.revolta = performance.now(); avisar(REVOLUCAO.nome, `Juntou tudo e dividiu: agora cada um tem ${evento.cada}.`); anotar(`${nomeDe(id)} chamou a revolução`); tocar('grunhido', { vol: 0.8 }); tocar('baque', { em: PANCADA }); tocar('impacto', { em: PANCADA + 40, vol: 0.7 }); });
      cena(2800, () => { for (const [x, n] of Object.entries(evento.ganhos)) { carteira[x].b += n; if (n) soltar(mundo.pessoas.get(Number(x)), n < 0 ? `−${-n}` : `+${n}`, n < 0 ? '#ff9c92' : '#ffd75e'); } const meu = evento.ganhos[meuId()]; if (meu) tocar(meu < 0 ? 'negado' : 'moeda'); });
    }
    if (armando.de !== armando.para) {
      const mostrar = (casa) => { ato.foco = { x: CASAS[casa].x + 30, y: CASAS[casa].y - 40, perto: 1.15 }; };
      cena(1500, () => { mostrar(armando.de); avisar('Lá vai o Armando!', 'Ele juntou as coisas e mudou de casa.'); tocar('porta'); });
      cena(2300, () => { porArmando(armando.para); mostrar(armando.para); tocar('guizo'); tocar('balao', { em: 500 }); if (participo()) avisar('Lá vai o Armando!', `Agora ele está a ${plural(distancia(ato.turno.estado.gente[meuId()].c, armando.para), 'casa', 'casas')} de você.`); });
    }
    cena(0, acabarVez); ato.agenda = agenda;
  }
  // A vez acabou: a tela fica igual à conta, e a próxima pessoa pode jogar.
  function acabarVez() {
    if (ato.id === meuId()) jogada = null;
    ato = null; feitos++; vezEm = 0; const { gente, armando } = mesa();
    for (const id of ids()) { const { b, e: est, i, c } = gente[id], p = mundo.pessoas.get(id); carteira[id] = { b, e: est, i }; if (p && casaDe.get(id)?.casa !== c) { casaDe.delete(id); Object.assign(p, ocupar(id, c), { caminho: [], oculto: false }); } }
    porArmando(armando); porNomes(); avisar('', ''); pintarAcoes();
  }
  const quemE = (id) => (id === meuId() ? 'Você' : nomeDe(id));
  // Os dois somem numa nuvem e reaparecem um no lugar do outro.
  function trocarDois(a, b, mamulengo) {
    const agora = performance.now(), casas = [casaDe.get(a).casa, casaDe.get(b).casa], nuvem = (p) => voando.push({ fumaca: true, mamulengo, x: p.x, y: p.y, t0: agora });
    for (const id of [a, b]) { nuvem(mundo.pessoas.get(id)); casaDe.delete(id); }
    [b, a].forEach((id, i) => Object.assign(mundo.pessoas.get(id), ocupar(id, casas[i]), { caminho: [] })); porNomes(); tocar('sopro');
    anotar(`${nomeDe(a)} e ${nomeDe(b)} trocaram de lugar`);
  }
  // O que a casa fez com quem parou nela.
  function efeito(id, f) {
    const p = mundo.pessoas.get(id), sou = id === meuId(), vol = sou ? 1 : 0.5, k = carteira[id];
    const mexe = (n) => { k.b = max(0, k.b + n); if (n) soltar(p, n < 0 ? `−${-n}` : `+${n}`, n < 0 ? '#ff9c92' : '#ffd75e'); tocar(n < 0 ? 'negado' : 'moeda', { vol }); contar(id, n ? `${n < 0 ? 'Menos' : 'Mais'} ${biscoitos(Math.abs(n))}` : 'Nada a perder', TEXTO[f.tipo]); };
    const TEXTO = { verde: 'Casa verde', vermelha: 'Casa vermelha', presente: 'Estavam dentro do presente.', mamulengo: 'O Mamulengo estava de bom humor.', evento: 'Desta vez não houve revolução, e a casa pagou em biscoitos.' };
    if (f.manta) { k.i = null; soltar(p, 'Protegido!', '#ffd75e'); contar(id, 'A manta protegeu', f.tipo === 'vermelha' ? 'Nenhum biscoito perdido.' : 'O Mamulengo olhou, olhou e foi embora.'); tocar('brilho', { vol }); if (sou) pintarBolso(); return; }
    if (f.tipo === 'treno') { contar(id, 'Carona de trenó!', 'Ele vai até o próximo ponto.'); return; }
    if (f.tipo === 'mamulengo') tocar('ameaca', { vol: sou || f.troca === meuId() || f.quem === meuId() ? 1 : 0.6 });
    if (f.troca !== undefined) contar(id, 'Caiu na casa do Mamulengo', `Ele vai trocar ${sou ? 'você' : nomeDe(id)} de lugar com ${f.troca === meuId() ? 'você' : nomeDe(f.troca)}.`);
    else if (f.quem !== undefined) { mexe(f.n); carteira[f.quem].b -= f.n; soltar(mundo.pessoas.get(f.quem), `+${-f.n}`, '#ffd75e', 500); contar(id, `Menos ${biscoitos(-f.n)}`, `O Mamulengo escondeu no bolso de ${f.quem === meuId() ? 'você. Que sorte!' : `${nomeDe(f.quem)}.`}`); }
    else if (f.item) { k.i = f.item; soltar(p, ITENS[f.item].nome, '#ffd75e'); contar(id, `Ganhou ${ITENS[f.item].nome.toLowerCase()}`, ITENS[f.item].frase); tocar('brilho', { vol }); if (sou) pintarBolso(); }
    else if (f.para !== undefined) contar(id, 'Um vale-carona!', 'O trenó vai até perto do Armando.');
    else if (f.n !== undefined) mexe(f.n);
  }

  // ===================== avisos =====================
  function avisar(titulo, texto) { $('tab-aviso').hidden = !titulo; $('tab-aviso-titulo').textContent = titulo; $('tab-aviso-texto').textContent = texto; }
  function anotar(texto) { notas.push({ texto, em: performance.now() }); if (notas.length > 4) notas.shift(); pintarNotas(); }
  function pintarNotas() { $('tab-notas').replaceChildren(...notas.map((n) => el('li', { textContent: n.texto }))); }

  // ===================== a construção =====================
  // Antes das regras, o tabuleiro aparece do nada: o mato, a trilha que corre a partir da
  // largada, as casas uma a uma, as lojas caindo do céu e, por fim, quem vai jogar.
  const agoraNaObra = () => performance.now() - obra.t0;
  function construir() {
    obraVista = e.n; posicionar();
    let som = 0;
    obra = { t0: performance.now(), n: 0, ...campo.construir((o, q) => { const agora = performance.now(); if (q.grande) { tocar('baque', { vol: 0.5 }); for (let i = 0; i < 5; i++) voando.push({ neve: true, x: q.x + (i - 2) * 30, y: o.y, t0: agora }); } else if (agora - som > 110) { som = agora; tocar('floco', { vol: 0.18 }); } }) };
    for (const p of mundo.pessoas.values()) p.oculto = true;
    avisar('O tabuleiro está chegando!', 'Abram espaço...'); tocar('subida', { vol: 0.7 }); frenesi(true);
  }
  function acabarObra() {
    frenesi(false); obra.acabar(); obra = null; armandoEm = null; tela.foco = null; avisar('', ''); cartao = '';
    for (const [id, p] of mundo.pessoas) p.oculto = id === 'plateia';
    porArmando(partida().armando);
  }
  function trabalhar(agora) {
    const t = agora - obra.t0, cheio = max(medida.L / campo.largura, medida.A / campo.altura) / tela.zoomVila; // a câmera abre até o mapa encher a tela
    obra.fazer(t);
    const passeio = t < 900 ? 1 : t < 7200 ? 0.5 + 0.5 * Math.cos(((t - 900) / 6300) * Math.PI * 2) : 1; // da largada até o topo, e de volta
    tela.foco = t < 7000 ? { x: campo.largura / 2, y: TERRENO.y - 1150 * (1 - passeio), perto: cheio } : { x: TERRENO.x, y: TERRENO.y - 30, perto: 1 };
    const casas = CASAS.filter((_, i) => quandoCasa(i) <= t).length; if (casas !== obra.n) { obra.n = casas; if (casas % 2) tocar('madeira', { vol: 0.22, tom: 0.8 + casas * 0.012 }); }
    if (t > 7300 && !obra.gente) { obra.gente = true; avisar('Todos na largada!', 'Depois de sair, ninguém volta.'); tocar('fanfarra', { vol: 0.8 }); pintarAcoes(); frenesi(false); } // a música some enquanto o povo aparece
    if (obra.gente) ids().forEach((id, i) => { const p = mundo.pessoas.get(id); if (p?.oculto && t > 7300 + i * 90) { p.oculto = false; voando.push({ neve: true, x: p.x, y: p.y, t0: agora }); tocar('balao', { vol: 0.3, tom: 0.9 + i * 0.05 }); } });
    if (t > OBRA.fim) { acabarObra(); arrumar(true); }
  }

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
        `São ${e.rodadas} rodadas: joga uma pessoa por vez, e depois vem um minijogo. Vence quem tiver mais estrelas.`,
        `Casas e minijogos dão biscoitos. Ao passar pelo Armando com ${PRECO} deles, dá para comprar uma estrela.`,
        'Nos tapetes você para sem gastar passo: compre um item, ou siga com o que faltava andar.',
        `No fim, moedas para as lojas da vila: ${premioDe(1)}, ${premioDe(2)} e ${premioDe(3)} para o pódio, ${premioDe(4)} para os outros.`,
      ].map((t) => el('li', { textContent: t }))),
      el('ul', { className: 'tab-legenda' }, ...[['verde', 'Ganha biscoitos'], ['vermelha', 'Perde biscoitos'], ['presente', 'Surpresa'], ['treno', 'Carona'], ['mamulengo', 'Cuidado'], ['evento', 'Revolução'], ['parada', 'Parada']].map(([tipo, t]) => { const i = el('i'); i.style.background = COR[tipo] ?? '#7a4fa0'; if (tipo === 'parada') i.className = 'tapete'; return el('li', {}, i, t); })),
      el('ul', { className: 'jogo-prontos' }, ...e.jogam.map((p) => el('li', { className: p.pronto ? 'pronto' : '' }, rosto(p.avatar, 34), p.nome))),
      el('div', { className: 'acoes' },
        el('button', { type: 'button', className: 'principal', textContent: estou ? 'Esperando os outros...' : 'Estou pronto', disabled: !!estou, onclick: entrar }),
        ...(e.organizador ? [el('button', { type: 'button', textContent: 'Começar já', onclick: () => agir('comecar') }), el('button', { type: 'button', textContent: 'Cancelar', onclick: () => agir('encerrar') })] : estou ? [] : [el('button', { type: 'button', textContent: 'Agora não', onclick: sair })])));
  }
  function mostrarFinal() {
    const quem = new Map(e.jogam.map((p) => [p.id, p]));
    $('tab-cartao').className = 'placar'; $('tab-cartao').hidden = false; avisar('', '');
    $('tab-cartao').replaceChildren(el('h2', { textContent: 'Resultado do tabuleiro' }),
      el('ol', { className: 'jogo-lugares' }, ...fim.lugares.map((l) => el('li', { className: l.id === meuId() ? 'eu' : '' }, el('b', { textContent: `${l.lugar}º` }), rosto(quem.get(l.id).avatar, 30), el('span', { textContent: quem.get(l.id).nome }), el('strong', { className: 'estrela', textContent: l.e }), el('strong', { className: 'biscoito', textContent: l.b }), el('strong', { className: 'moedas', textContent: `+${premioDe(l.lugar)}` })))),
      el('p', { className: 'dica', textContent: 'As moedas já são suas: gaste nas lojas da vila.' }),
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
    const t = obra ? agoraNaObra() : Infinity, pronta = (k) => !obra || quandoCasa(CASAS.indexOf(k)) <= t;
    for (const [a, b] of LINHAS) { if (a === CASAS[LARGADA] || (!naTela(a) && !naTela(b)) || (obra && !(CASAS.includes(b) ? pronta(b) : pronta(a)))) continue; const d = hypot(b.x - a.x, b.y - a.y), n = max(2, floor((d - 62) / 17)); for (let i = 1; i <= n; i++) { const k = (36 + ((d - 72) * i) / (n + 1)) / d, x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k; c.fillStyle = 'rgba(70,50,28,.4)'; c.beginPath(); c.ellipse(x, y + 2, 5.5, 3.6, 0, 0, 7); c.fill(); c.fillStyle = '#fff6dc'; c.beginPath(); c.ellipse(x, y, 5.5, 3.6, 0, 0, 7); c.fill(); } }
    const pede = jogada?.pergunta?.tipo === 'rumo' && ato?.perguntando ? jogada.pergunta.casa : -1; // a bifurcação em que estou parado
    for (const [l, q] of Object.entries(PARADAS)) if (naTela(q) && pronta(CASAS.find((k) => k.parada === l))) tapete(c, l, q, agora);
    CASAS.forEach((k, i) => {
      if (i === LARGADA || !naTela(k) || !pronta(k)) return;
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
    if (tipo === 'evento') { c.fillStyle = '#ffd24a'; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; c.beginPath(); c.moveTo(Math.cos(a - 0.16) * 12, sin(a - 0.16) * 8); c.lineTo(Math.cos(a) * 29, sin(a) * 16); c.lineTo(Math.cos(a + 0.16) * 12, sin(a + 0.16) * 8); c.fill(); } escrever(c, '!', 0, 1, 30, '#fff', { borda: 'rgba(0,0,0,.35)', fonte: TITULO }); }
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
    // o dado de quem está na vez, o que saiu, e quantas casas faltam: tudo em cima da cabeça
    const daVez = ato?.id ?? (livre() ? vezDe() : null);
    if (rodando()) for (const { id } of e.jogam) {
      const p = m.pessoas.get(id); if (!p || p.oculto) continue;
      const sou = id === meuId(), lado = sou ? 44 : 34, topo = p.y - (sou ? 122 : 114);
      if (id !== daVez) { if (e.ausentes.includes(id)) escrever(c, 'zzz', p.x, topo + 10, 18, '#fff'); continue; }
      if (!ato) { dado(c, p.x, topo, lado, null, agora); continue; }
      if (ato.fim) continue;
      if (ato.i === 1 && agora < ato.espera) { ato.dado.forEach((n, i) => dado(c, p.x + (i - (ato.dado.length - 1) / 2) * (lado + 6), topo, lado, n, agora)); continue; }
      const n = p.caminho.length ? 1 + p.caminho[0].resta - (p.caminho[0].casa === undefined ? 1 : 0) : ato.perguntando ? ato.m.pergunta?.resta ?? 0 : 0;
      if (n > 0) escrever(c, String(n), p.x, topo + 8, sou ? 38 : 30, '#fff', { fonte: TITULO, peso: 600 });
    }
    if (ato?.voo) voador(ato.voo);
    if (rodando() && aberto) desenharAlvos(c, agora);
    if (ato?.revolta && !calma) revolta(c, agora - ato.revolta);
    voando = voando.filter((v) => agora < v.t0 + 1900);
    for (const v of voando) {
      const k = (agora - v.t0) / 1900; if (k < 0) continue;
      if (v.neve) { c.fillStyle = `rgba(255,255,255,${max(0, 0.9 - k * 2.4)})`; for (const s of [-1, 0, 1]) { c.beginPath(); c.arc(v.x + s * (8 + k * 70), v.y - sin(min(1, k * 2.4) * Math.PI) * 22, 9 * (1 - k * 0.5), 0, 7); c.fill(); } continue; }
      if (v.fumaca) { for (let i = 0; i < 12; i++) { const a = i * 2.4; c.globalAlpha = max(0, 0.75 * (1 - k * 1.5)); c.fillStyle = v.mamulengo ? (i % 3 ? '#2a2140' : '#4b3d6b') : i % 3 ? '#fff6dc' : '#e8b23a'; c.beginPath(); c.arc(v.x + Math.cos(a) * (12 + k * 46), v.y - 46 + sin(a) * 34 - k * 26, 17 * (1 - k * 0.5), 0, 7); c.fill(); } if (v.mamulengo && k < 0.35) { c.globalAlpha = 1 - k / 0.35; desenharMamulengo(c, v.x, v.y - 20, { t: agora }); } c.globalAlpha = 1; continue; }
      c.globalAlpha = min(1, (1 - k) * 2.4); escrever(c, v.texto, v.p.x, v.p.y - 128 - (calma ? 20 : k * 46), v.p.id === meuId() ? 32 : 23, v.cor, { fonte: v.texto.length > 5 ? undefined : TITULO, peso: 700 }); c.globalAlpha = 1;
    }
  }

  // A revolução: ele bate no chão, os biscoitos vêm todos para o monte e depois se espalham.
  let bruto = null;
  function revolta(c, t) {
    if (t > 3600) return;
    const { x, y } = tela.camera, w = tela.larg / tela.zoom, h = tela.alt / tela.zoom;
    const some = min(1, t / 250, (3600 - t) / 350), k = h * 0.56 / 235, cx = x + w / 2, cy = y + h * 0.86, monte = [cx - 62 * k, cy];
    c.save(); c.globalAlpha = some * 0.42; c.fillStyle = '#123829'; c.fillRect(x - 20, y - 20, w + 40, h + 40); c.globalAlpha = some;
    bruto ??= criarBruto(3); c.save(); c.translate(cx + 14 * k, cy); c.scale(k, k); bruto(c, t, t); c.restore(); c.globalAlpha = some;
    for (let i = 0; i < 40; i++) {
      const a = i * 2.4, longe = [cx + Math.cos(a) * w * 0.62, cy - h * 0.4 + sin(a) * h * 0.62], pilha = [monte[0] + ((i % 8) - 3.5) * 6.5 * k * (1 - floor(i / 8) * 0.17), monte[1] - floor(i / 8) * 8 * k];
      const vem = min(1, max(0, (t - PANCADA - (i % 8) * 25) / 550)), vai = min(1, max(0, (t - PARTILHA - (i % 8) * 25) / 500)); if (!vem || vai === 1) continue;
      const q = vai ? 1 - vai : 1 - (1 - vem) ** 2, px = longe[0] + (pilha[0] - longe[0]) * q, py = longe[1] + (pilha[1] - longe[1]) * q - sin(q * Math.PI) * 40 * k;
      c.save(); c.translate(px, py); c.rotate((1 - q) * 6 + i); c.scale(k * 0.62, k * 0.62); c.fillStyle = '#b87436'; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.fillStyle = '#d9964e'; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); c.fillStyle = '#5b3318'; for (const [m, n] of [[-4, -4], [5, -1], [-2, 6]]) { c.beginPath(); c.arc(m, n, 2.3, 0, 7); c.fill(); } c.restore();
    }
    c.restore();
  }

  // ---------- o que fica preso à tela: rodada, placar e mapinha ----------
  function desenharInfo(agora) {
    const { c } = tela, { L, A } = medida, curto = A < 480;
    const texto = (...a) => escrever(c, ...a), pilula = (x, y, w, h, cor) => { c.fillStyle = cor; c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.fill(); };
    // rodada e relógio do dado
    const resta = e.fase === 'dado' && vezEm && !ato?.turno ? max(0, ceil((prazo() - agora) / 1000)) : null, rotulo = `Rodada ${e.rodada} de ${e.rodadas}`, larg = resta === null ? 150 : 196;
    const ate = [$('tab-mapa'), $('tab-moderar')].reduce((x, b) => max(x, b.offsetLeft + b.offsetWidth), 0), meio = max(L / 2, medida.esq + 26 + ate + larg / 2); // em tela estreita, sai de baixo dos botões
    pilula(meio - larg / 2, 8, larg, 32, 'rgba(18,56,41,.92)'); texto(rotulo, meio - (resta === null ? 0 : 22), 25, 15, '#f6ecd8', { borda: null });
    if (resta !== null) { pilula(meio + larg / 2 - 48, 11, 45, 26, resta <= 8 ? '#c8323a' : '#1d4c39'); texto(String(resta), meio + larg / 2 - 25.5, 25, 15, '#fff', { borda: null }); if (resta <= 5 && resta > 0 && possoJogar() && contou !== resta) { contou = resta; tocar('tique'); } }
    if (mapa) return; // o tabuleiro inteiro precisa da tela toda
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
    const alt = curto ? 104 : 158, k = alt / 1480, w = 2090 * k, x0 = 10 + medida.esq, y0 = medida.A - alt - 10 - medida.baixo, X = (x) => x0 + (x - 135) * k, Y = (y) => y0 + (y - 195) * k;
    c.fillStyle = 'rgba(18,56,41,.9)'; c.beginPath(); c.roundRect(x0, y0, w, alt, 12); c.fill();
    c.strokeStyle = 'rgba(246,236,216,.45)'; c.lineWidth = 2; c.beginPath(); for (const [a, b] of LINHAS) { c.moveTo(X(a.x), Y(a.y)); c.lineTo(X(b.x), Y(b.y)); } c.stroke();
    c.fillStyle = 'rgba(246,236,216,.28)'; c.beginPath(); c.ellipse(X(TERRENO.x), Y(TERRENO.y), TERRENO.rx * k, TERRENO.ry * k, 0, 0, 7); c.fill();
    for (const q of CASAS) { if (q.tipo === 'largada') continue; c.fillStyle = q.tipo === 'mamulengo' ? '#8f76c9' : COR[q.tipo]; c.beginPath(); c.arc(X(q.x), Y(q.y), curto ? 2.1 : 2.9, 0, 7); c.fill(); }
    for (const [l, q] of Object.entries(PARADAS)) { const g = curto ? 3 : 4; c.fillStyle = '#fff6dc'; c.fillRect(X(q.x) - g - 1, Y(q.y) - g - 1, g * 2 + 2, g * 2 + 2); c.fillStyle = TAPETE[l]; c.fillRect(X(q.x) - g, Y(q.y) - g, g * 2, g * 2); }
    for (const { id } of e.jogam) { const p = mundo.pessoas.get(id); if (!p || id === meuId()) continue; c.fillStyle = corDe(id); c.strokeStyle = '#123829'; c.lineWidth = 1.2; c.beginPath(); c.arc(X(p.x), Y(p.y), curto ? 3.4 : 4.6, 0, 7); c.fill(); c.stroke(); }
    if (armandoEm) { const q = CASAS[armandoEm.casa]; estrela(c, X(q.x), Y(q.y), (curto ? 7 : 9) + (calma ? 0 : sin(agora / 260) * 1.5)); }
    const p = participo() && mundo.pessoas.get(meuId()); if (p) { c.fillStyle = '#fff'; c.beginPath(); c.arc(X(p.x), Y(p.y), curto ? 5 : 6.5, 0, 7); c.fill(); c.fillStyle = corDe(meuId()); c.beginPath(); c.arc(X(p.x), Y(p.y), curto ? 3.4 : 4.6, 0, 7); c.fill(); }
  }

  function quadro(agora) {
    if (!aberto || !tela || !e) return;
    const passou = agora - ultimo, dt = ultimo ? min(0.1, passou / 1000) : 0; if (ultimo && !obra) tela.medir(passou); ultimo = agora;
    if (e.fase === 'final' && fim) { desenharFinal(agora); return; }
    if (obra) trabalhar(agora);
    encenar(agora); if (!aberto || !tela) return; // a cena acabou e trouxe outra etapa
    olhar(agora); mundo.avancar(agora);
    tela.desenhar(mundo, campo, eu(), agora, dt);
    if (e.fase !== 'convite') desenharInfo(agora);
    if (notas.length && agora - notas[0].em > 9000) { notas.shift(); pintarNotas(); }
  }

  // ===================== moderador e faixa =====================
  const comecar = () => agir('abrir', { rodadas: Number($('tab-rodadas').value), turnos: 12, ids: ganchos.online().map((p) => p.id) });
  $('tab-abrir').onclick = async () => { if (await comecar()) $('painel').close(); };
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
    atualizar, quadro, comecar,
    aberto: () => aberto,
    ativo: () => !!e && !['nada', 'final'].includes(e.fase),
    // o minijogo só entra em cena depois que os peões param, e nunca para quem saiu
    deixaJogar: () => !e || ['nada', 'final'].includes(e.fase) || (aberto && !guardado && e.fase === 'jogo'),
    receber(id, d) {
      // só mais uma jogada: não precisa perguntar ao banco. "meio" = ainda escolhendo; "fez" = completa
      const [n, rodada, texto] = d.meio ?? d.fez ?? [], j = /^\d{1,24}$/.exec(texto)?.[0];
      if (j !== undefined && e?.fase === 'dado' && n === e.n && rodada === e.rodada && vezDe() === id && id !== meuId()) {
        darFolga();
        if (d.fez) marcarJogada(id, j);
        else { parcial = { id, j }; if (ato?.id === id && !ato.turno) Object.assign(ato, { m: caminhar(roteiro().estado, e.semente, id, j, true), perguntando: false }); }
        pintarAcoes(); return;
      }
      atualizar();
    },
    fechar() { vivo = false; clearInterval(ronda); fechar(); removeEventListener('resize', aoRedimensionar); removeEventListener('keydown', aoTeclar); $('faixa-tab').hidden = true; },
  };
}
