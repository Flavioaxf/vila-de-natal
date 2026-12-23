// JOGOS — o "apresentador" dos minijogos: regras, contagem, relógio, placar.
//
// Cada minijogo mora em js/jogos/ e só cuida das próprias regras. Tudo o que é
// igual em todos está aqui. Um minijogo é um objeto com a ficha (nome, regras,
// duração...) e uma função criar(arena), que devolve:
//   passo(t, dt)          a cada quadro; t = ms desde a largada, dt em segundos
//   desenhar(c, L, A, t)  pinta a cena num espaço de L x A pixels
//   recado() / receber(i, d)   o que contar aos outros / o que os outros contaram
//   placar()              [{ i, v }] para a lista ao vivo, do melhor para o pior
//   resultado()           { pontos, dados? } no fim
//   apertar(), soltar(), tocar(x, y), acabou()   opcionais
//
// COMO 12 PESSOAS CABEM NA REDE GRÁTIS: a semente e a hora da largada vêm do
// banco, então todos os navegadores criam os MESMOS obstáculos sozinhos. Pela
// rede vai só "por onde eu passei", juntado num recado a cada dois segundos.
// Os outros aparecem com esse pequeno atraso, o que não muda o resultado.

import { api } from './api.js';
import { desenharAvatar, normalizarAvatar } from './avatar.js';
import { prepararCanvas } from './opcoes.js';
import { controles, noToque } from './controles.js';
import { tocar } from './som.js';
import { corrida } from './jogos/corrida.js';
import { pintura } from './jogos/pintura.js';
import { memoria } from './jogos/memoria.js';

const $ = (id) => document.getElementById(id);
export const JOGOS = Object.fromEntries([corrida, pintura, memoria].map((j) => [j.id, j]));
// Uma cor por pessoa, fáceis de distinguir entre si.
const CORES = ['#e0394a', '#2f7fd6', '#f2b51d', '#2f9e5b', '#8d55c7', '#f0782c', '#20b5b0', '#ec6fae', '#7a5230', '#8fc93a', '#26406e', '#9aa5ad', '#c9a227', '#b01e6d', '#5b8c85', '#3d3d3d'];
const FIM = 1700; // quanto tempo o "Fim!" fica na tela
const FONTE = '"DM Sans", system-ui, sans-serif', TITULO = '"Crimson Text", Georgia, serif';

// Números "sorteados" que saem iguais em todos os navegadores.
export function sorteador(semente) {
  let s = semente >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ganchos: token(), eu() -> {id, nome, avatar}, online() -> [{id, nome}], enviar(tipo, dados),
//   podeAbrir(), aoMudar(aberto)
export function criarJogos(ganchos) {
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let e = null, vivo = true, diferenca = 0, semBanco = false, emCurso = null, repetir = false, perguntou = 0;
  let partida = null;   // o que está rodando neste aparelho
  let vista = null;     // 'regras' | 'jogo' | 'espera' | 'placar' | null = fechado
  let dispensei = 0;    // número da partida que a pessoa fechou
  let c = null, L = 0, A = 0, ultimo = 0, ocupado = false;

  // ===================== falar com o banco =====================
  function atualizar() {
    if (semBanco) return Promise.resolve();
    if (emCurso) { repetir = true; return emCurso; }
    emCurso = (async () => {
      do {
        repetir = false; perguntou = performance.now();
        try { const novo = await api.jogoEstado(ganchos.token()); if (vivo && novo) aplicar(novo); }
        catch (erro) { if (erro.code === 'PGRST202') semBanco = true; console.warn('Sem minijogos:', erro.message); }
      } while (repetir && vivo && !semBanco);
      emCurso = null;
    })();
    return emCurso;
  }
  const avisarTodos = () => ganchos.enviar('jogo', { id: ganchos.eu().id });
  const participo = () => !!e?.jogam.some((p) => p.id === ganchos.eu().id);

  function aplicar(novo) {
    const antes = e; e = novo; diferenca = novo.agora - Date.now();
    const nova = !antes || antes.n !== e.n || antes.fase !== e.fase;
    pintarPainel(); pintarFaixa();
    if (partida?.treino) return; // quem está treinando termina primeiro
    if (dispensei === e.n || !JOGOS[e.jogo]) { if (e.fase === 'nada' || dispensei === e.n) fechar(); return; }
    if (e.fase === 'nada') fechar();
    if (e.fase === 'regras') { if (ganchos.podeAbrir()) mostrarRegras(nova); }
    if (e.fase === 'jogando' && participo() && !e.entreguei) comecar();
    if (e.fase === 'jogando' && !participo()) fechar();
    if (e.fase === 'apurando') apurar();
    if (e.fase === 'placar' && nova && (vista || antes?.fase === 'jogando') && partida?.n === e.n) mostrarPlacar();
  }

  async function agir(acao, dados = {}) {
    if (ocupado) return false;
    ocupado = true; dizer('');
    try {
      const r = await api.jogoAcao(ganchos.token(), acao, dados);
      if (r.ok) avisarTodos(); else dizer(r.erro);
      await atualizar();
      return r.ok;
    } catch (erro) { console.error(erro); dizer(erro.code === 'PGRST202' ? 'Falta rodar o 05_jogos.sql no Supabase. O treino já funciona.' : 'A conexão falhou. Tente de novo.'); return false; }
    finally { ocupado = false; }
  }
  const dizer = (texto) => { $('jogos-erro').textContent = texto; $('jogo-erro').textContent = texto; };

  // ===================== abrir e fechar =====================
  function abrirTela(qual) {
    if (!vista) { ganchos.aoMudar(true); $('jogo').hidden = false; ultimo = 0; document.querySelectorAll('dialog[open]').forEach((d) => d.close()); }
    vista = qual; $('jogo').dataset.vista = qual; ajustar();
    $('jogo-cartao').hidden = qual === 'jogo' || qual === 'espera';
    controles.aoApertar = controles.aoSoltar = null; controles.soltarTudo(); pintarControles();
  }
  function fechar() {
    if (!vista) return;
    vista = null; partida = null; $('jogo').hidden = true; controles.aoApertar = controles.aoSoltar = null; controles.girado = false;
    $('jogo').classList.remove('girado'); $('controles').classList.remove('girado'); controles.pintar({}); ganchos.aoMudar(false); pintarFaixa();
  }
  // Sempre deitado: com o aparelho em pé, a tela inteira é desenhada de lado.
  function ajustar() {
    if (!vista) return;
    const w = document.documentElement.clientWidth, h = innerHeight, girar = noToque() && h > w;
    controles.girado = girar;
    for (const id of ['jogo', 'controles']) $(id).classList.toggle('girado', girar);
    L = girar ? h : w; A = girar ? w : h;
    document.documentElement.style.setProperty('--jogo-l', `${L}px`); document.documentElement.style.setProperty('--jogo-a', `${A}px`);
    c = prepararCanvas($('jogo-tela'), L, A);
  }
  // Quanto da tela já tem dono: recorte do aparelho, joystick e placar. Cada jogo
  // recebe isso em arena.espaco() e desenha o que importa no que sobrou.
  const espaco = { esq: 0, dir: 0, recorteE: 0, recorteD: 0 };
  function medirEspaco() {
    const [cima, direita, baixo, esquerda] = ['Top', 'Right', 'Bottom', 'Left'].map((l) => parseFloat(getComputedStyle($('jogo-recorte'))[`padding${l}`]) || 0);
    // com o jogo desenhado de lado, a esquerda dele é o topo do aparelho
    const [e2, d2, b2] = controles.girado ? [cima, baixo, esquerda] : [esquerda, direita, baixo];
    for (const [nome, v] of [['e', e2], ['d', d2], ['b', b2]]) document.documentElement.style.setProperty(`--recorte-${nome}`, `${v}px`);
    const j = $('joystick'), temJoystick = noToque() && vista === 'jogo' && !j.hidden;
    Object.assign(espaco, { recorteE: e2, recorteD: d2, toque: temJoystick, esq: temJoystick ? j.offsetLeft + j.offsetWidth + 8 : e2, dir: temJoystick ? d2 + 100 : d2 });
  }
  const aoRedimensionar = () => { ajustar(); medirEspaco(); };
  addEventListener('resize', aoRedimensionar);
  function pintarControles() {
    const jogando = vista === 'jogo' && partida;
    controles.pintar(jogando ? { joystick: partida.ficha.joystick, acao: noToque() ? partida.ficha.acao : '' } : {});
    medirEspaco();
  }

  // ===================== regras =====================
  const el = (tag, props = {}, ...filhos) => { const x = Object.assign(document.createElement(tag), props); x.append(...filhos); return x; };
  function rosto(av, px = 44) {
    const k = el('canvas', { className: 'rosto' }); const d = prepararCanvas(k, px, px * 1.15), z = px / 104;
    k.style.width = `${px}px`; d.scale(z, z); desenharAvatar(d, normalizarAvatar(av), 52, 116, { escala: z * 2 }); return k;
  }
  function mostrarRegras(nova) {
    const ficha = JOGOS[e.jogo], eu = ganchos.eu().id, estou = e.jogam.find((p) => p.id === eu)?.pronto;
    if (partida?.n !== e.n) partida = { n: e.n, ficha };
    const retrato = JSON.stringify([e.n, e.jogam.map((p) => [p.id, p.pronto])]);
    if (vista === 'regras' && partida.retrato === retrato) return; // nada mudou: não redesenha botões embaixo do dedo
    partida.retrato = retrato;
    if (vista !== 'regras') { abrirTela('regras'); if (nova) tocar('anuncio'); }
    cartaoDeRegras(ficha, [
      el('ul', { className: 'jogo-prontos' }, ...e.jogam.map((p) => el('li', { className: p.pronto ? 'pronto' : '' }, rosto(p.avatar, 34), p.nome))),
      el('div', { className: 'acoes' },
        el('button', { type: 'button', className: 'principal', textContent: estou ? 'Esperando os outros...' : 'Estou pronto', disabled: !!estou, onclick: ficarPronto }),
        ...(e.organizador ? [el('button', { type: 'button', textContent: 'Começar já', onclick: () => agir('comecar') }), el('button', { type: 'button', textContent: 'Cancelar', onclick: () => agir('encerrar') })] : estou ? [] : [el('button', { type: 'button', textContent: 'Agora não', onclick: sair })])),
    ]);
  }
  function cartaoDeRegras(ficha, embaixo) {
    $('jogo-cartao').className = 'regras';
    $('jogo-cartao').replaceChildren(
      el('h2', { textContent: ficha.nome }), el('ul', { className: 'jogo-regras' }, ...ficha.regras.map((r) => el('li', { textContent: r }))),
      el('p', { className: 'jogo-como', textContent: noToque() ? ficha.toque : ficha.teclado }), ...embaixo);
  }
  async function ficarPronto(ev) {
    ev.target.disabled = true; tocar('moeda');
    try {
      const r = await api.jogoPronto(ganchos.token(), e.n);
      ganchos.enviar('jogo', { id: ganchos.eu().id, ...(r.ok && !r.comecou ? { pronto: e.n } : {}) });
    } catch (erro) { console.error(erro); dizer('A conexão falhou. Tente de novo.'); }
    atualizar();
  }

  // ===================== a partida =====================
  function montar(ficha, { n, semente, jogam, t0, treino = false }) {
    const eu = Math.max(0, jogam.findIndex((p) => p.id === ganchos.eu().id)), total = jogam.length;
    // O limite grátis é 100 eventos por segundo, e um recado para N pessoas conta N vezes.
    // Aqui o grupo gasta uns 77: 12 pessoas falam a cada 1,9 s; 4 pessoas, a cada 0,25 s.
    const periodo = Math.max(250, total * total * 13);
    const arena = {
      eu, calma, treino, atraso: periodo * 1.15 + 260, sorteador: () => sorteador(semente),
      jogadores: jogam.map((p, i) => ({ id: p.id, nome: p.nome, avatar: normalizarAvatar(p.avatar), cor: CORES[i % CORES.length] })), dir: () => controles.dir, girado: () => controles.girado, espaco: () => espaco,
    };
    partida = { n, ficha, t0, treino, arena, periodo, jogo: ficha.criar(arena), recadoEm: -1e9 + eu * 60, contou: 9, entregou: false, proximo: t0 + (eu / total) * periodo };
    abrirTela('jogo');
    controles.aoApertar = () => { if (tempo() > 0) partida?.jogo?.apertar?.(tempo()); };
    controles.aoSoltar = () => partida?.jogo?.soltar?.(tempo());
  }
  const tempo = () => performance.now() - partida.t0;
  function comecar() {
    if (partida?.n === e.n && partida.jogo) return;
    montar(JOGOS[e.jogo], { ...e, t0: performance.now() + (e.comeca - Date.now() - diferenca) });
  }
  function treinar(id) {
    const ficha = JOGOS[id], eu = ganchos.eu();
    partida = { n: -1, ficha, treino: true };
    abrirTela('regras');
    cartaoDeRegras(ficha, [el('p', { className: 'dica', textContent: 'Treino: só você joga e nada é guardado.' }), el('div', { className: 'acoes' },
      el('button', { type: 'button', className: 'principal', textContent: 'Começar', onclick: () => montar(ficha, { n: -1, semente: Math.random() * 1e9, jogam: [eu], t0: performance.now() + 3200, treino: true }) }),
      el('button', { type: 'button', textContent: 'Voltar', onclick: fechar }))]);
  }

  async function entregar() {
    const p = partida; p.entregou = true;
    const { pontos, dados = null } = p.jogo.resultado();
    p.meus = pontos;
    if (p.treino) { fimDoTreino(p, pontos); return; }
    vista = 'espera'; $('jogo').dataset.vista = 'espera'; pintarControles();
    for (let i = 0; i < 6 && vivo && partida === p; i++) {
      try {
        const r = await api.jogoResultado(ganchos.token(), p.n, Math.round(pontos), dados);
        if (r.acabou) avisarTodos();
        atualizar(); return;
      } catch (erro) { console.warn('Resultado não entregue:', erro.message); await new Promise((ok) => setTimeout(ok, 900)); }
    }
  }
  function fimDoTreino(p, pontos) {
    abrirTela('placar'); $('jogo-cartao').className = 'regras';
    $('jogo-cartao').replaceChildren(el('h2', { textContent: 'Fim do treino' }), el('p', { className: 'jogo-total', textContent: p.ficha.formato(pontos) }), el('div', { className: 'acoes' },
      el('button', { type: 'button', className: 'principal', textContent: 'De novo', onclick: () => treinar(p.ficha.id) }), el('button', { type: 'button', textContent: 'Voltar para a vila', onclick: fechar })));
  }
  // Todos fazem a mesma conta com os mesmos dados; o banco aceita a primeira.
  let apurei = 0;
  async function apurar() {
    if (apurei === e.n || !participo()) return;
    apurei = e.n; const n = e.n;
    const pontos = JOGOS[e.jogo].apurar(e.jogam.map((p) => ({ id: p.id, dados: e.resultados.find((r) => r.id === p.id)?.dados ?? '' })));
    await new Promise((ok) => setTimeout(ok, Math.random() * 500));
    if (!vivo || e.n !== n || e.fase !== 'apurando') return;
    try { if (await api.jogoApurar(ganchos.token(), n, pontos)) avisarTodos(); } catch (erro) { console.warn('Apuração:', erro.message); apurei = 0; }
    atualizar();
  }

  // ===================== placar =====================
  function mostrarPlacar() {
    const ficha = JOGOS[e.jogo], quem = new Map(e.jogam.map((p) => [p.id, p])), eu = ganchos.eu().id;
    partida = { n: e.n, ficha, podio: e.resultados.map((r) => ({ ...r, ...quem.get(r.id), avatar: normalizarAvatar(quem.get(r.id)?.avatar) })), t0: performance.now() };
    // empate divide o mesmo lugar
    for (const p of partida.podio) p.lugar = 1 + partida.podio.filter((q) => q.pontos > p.pontos).length;
    abrirTela('placar'); tocar('fanfarra', { em: 300 }); tocar('aplausos', { em: 1300, vol: 0.7 });
    let noite = false;
    const pintarLista = () => {
      const linhas = noite ? e.noite.map((p) => ({ ...p, lugar: 1 + e.noite.filter((q) => q.biscoitos > p.biscoitos).length })) : partida.podio;
      $('jogo-cartao').className = 'placar';
      $('jogo-cartao').replaceChildren(
        el('h2', { textContent: noite ? 'Placar da noite' : ficha.nome }),
        el('ol', { className: 'jogo-lugares' }, ...linhas.map((p) => el('li', { className: p.id === eu ? 'eu' : '' }, el('b', { textContent: `${p.lugar}º` }), rosto(p.avatar, 30), el('span', { textContent: p.nome }),
          ...(noite ? [] : [el('small', { textContent: ficha.formato(p.pontos) })]), el('strong', { className: 'biscoito', textContent: noite ? p.biscoitos : `+${p.biscoitos}` })))),
        el('div', { className: 'acoes' },
          el('button', { type: 'button', textContent: noite ? 'Ver esta partida' : 'Placar da noite', onclick() { noite = !noite; pintarLista(); } }),
          e.organizador ? el('button', { type: 'button', className: 'principal', textContent: 'Encerrar para todos', onclick: () => agir('encerrar') })
            : el('button', { type: 'button', className: 'principal', textContent: 'Voltar para a vila', onclick: sair })));
    };
    pintarLista();
  }
  function sair() { if (partida && !partida.treino) dispensei = partida.n; fechar(); }
  $('jogo-sair').onclick = () => { if (vista !== 'jogo' || partida?.treino || confirm('Sair do jogo? Você fica sem pontos nesta partida.')) sair(); };

  // ===================== desenho =====================
  const texto = (t, x, y, px, cor, { borda = 'rgba(11,36,25,.85)', alinhar = 'center', fonte = FONTE, peso = 700 } = {}) => {
    c.font = `${peso} ${px}px ${fonte}`; c.textAlign = alinhar; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (borda) { c.strokeStyle = borda; c.lineWidth = Math.max(3, px * 0.16); c.strokeText(t, x, y); }
    c.fillStyle = cor; c.fillText(t, x, y);
  };
  function quadro(agora) {
    if (!vista || !c) return;
    const dt = ultimo ? Math.min(0.1, (agora - ultimo) / 1000) : 0; ultimo = agora;
    if (vista === 'regras') { partida.ficha.capa(c, L, A, agora); return; }
    if (vista === 'placar') { desenharPodio(agora); return; }
    const p = partida, t = agora - p.t0, dura = p.ficha.dura, jogo = p.jogo;
    if (t > 0 && t < dura && vista === 'jogo') {
      jogo.passo(t, dt);
      if (agora > p.proximo && !p.treino) { p.proximo = agora + p.periodo; const r = jogo.recado?.(t); if (r) ganchos.enviar('lance', { id: ganchos.eu().id, n: p.n, d: r }); }
    } else jogo.passo(Math.min(t, dura), 0);
    c.save(); jogo.desenhar(c, L, A, Math.max(0, Math.min(t, dura))); c.restore();
    placarAoVivo(p);
    // relógio
    const s = Math.ceil((dura - Math.max(0, t)) / 1000), aperta = s <= 10 && s > 0;
    if (t < dura) { c.fillStyle = aperta ? '#c8323a' : 'rgba(18,56,41,.92)'; c.beginPath(); c.roundRect(L / 2 - 34, 8, 68, 34, 17); c.fill(); texto(String(s), L / 2, 26, 20, '#fff', { borda: null }); }
    if (aperta && p.contou !== s) { p.contou = s; tocar('tique'); }
    if (t < 0) {
      const n = Math.ceil(-t / 1000), f = (-t % 1000) / 1000;
      if (n <= 3) { texto(String(n), L / 2, A * 0.42, 60 + 60 * f, '#fff', { fonte: TITULO, peso: 600 }); if (p.contagem !== n) { p.contagem = n; tocar('balao'); } }
      else texto('Preparar...', L / 2, A * 0.42, 44, '#fff', { fonte: TITULO, peso: 600 });
    } else if (t < 750) { texto('Já!', L / 2, A * 0.42, 96, '#ffd75e', { fonte: TITULO, peso: 600 }); if (p.contagem !== 0) { p.contagem = 0; tocar('sino', { vol: 0.7 }); } }
    const parou = jogo.acabou?.() && t < dura;
    p.saiEm ??= parou ? t : undefined;
    if (parou && t - p.saiEm < 3500) { texto('Você saiu da corrida', L / 2, A * 0.3, 26, '#fff'); texto('Torça pelos outros', L / 2, A * 0.3 + 28, 17, '#ffd75e'); }
    // todos já caíram, ou estou treinando: não precisa esperar o relógio
    if (parou && (p.treino || jogo.todosFora?.()) && !p.cedo) p.cedo = t + 900;
    const acabou = t >= dura || (p.cedo && t > p.cedo);
    if (acabou) {
      if (!p.fimEm) { p.fimEm = agora; tocar('achado'); controles.soltarTudo(); }
      if (vista === 'jogo') texto('Fim!', L / 2, A * 0.42, 96, '#ffd75e', { fonte: TITULO, peso: 600 });
      if (agora - p.fimEm > FIM && !p.entregou) entregar();
    }
    if (vista === 'espera') { c.fillStyle = 'rgba(11,36,25,.62)'; c.fillRect(0, 0, L, A); texto('Juntando os resultados...', L / 2, A / 2, 26, '#fff', { fonte: TITULO, peso: 600 }); }
  }
  // Os quatro primeiros e, se eu não estiver entre eles, eu.
  function placarAoVivo(p) {
    if (p.arena.jogadores.length < 2) return;
    const lista = p.jogo.placar(), meu = lista.findIndex((x) => x.i === p.arena.eu), mostra = lista.slice(0, 4).map((x, k) => [x, k]);
    if (meu > 3) mostra[3] = [lista[meu], meu];
    // Com joystick na tela o placar encolhe para cor e número: os nomes já estão embaixo de cada boneco.
    const curto = espaco.toque, larg = curto ? 84 : 166, dir = L - 10 - espaco.recorteD, esq = dir - larg;
    mostra.forEach(([x, k], linha) => {
      const j = p.arena.jogadores[x.i], y = 10 + linha * 25; c.fillStyle = x.i === p.arena.eu ? 'rgba(200,50,58,.92)' : 'rgba(18,56,41,.82)';
      c.beginPath(); c.roundRect(esq, y, larg, 22, 11); c.fill(); c.fillStyle = j.cor; c.beginPath(); c.arc(esq + 12, y + 11, 6, 0, 7); c.fill();
      if (!curto) { c.save(); c.beginPath(); c.rect(esq + 22, y, 92, 22); c.clip(); texto(`${k + 1}. ${j.nome}`, esq + 23, y + 12, 12.5, '#fff', { borda: null, alinhar: 'left' }); c.restore(); }
      texto(p.ficha.formato(x.v), dir - 8, y + 12, 12.5, '#ffd75e', { borda: null, alinhar: 'right' });
    });
  }
  const papel = Array.from({ length: 70 }, (_, i) => ({ x: (i * 0.618) % 1, v: 40 + ((i * 37) % 50), f: i * 1.7, cor: CORES[i % 9] }));
  function desenharPodio(agora) {
    const ceu = c.createLinearGradient(0, 0, 0, A); ceu.addColorStop(0, '#0b2a3f'); ceu.addColorStop(1, '#1d5a48'); c.fillStyle = ceu; c.fillRect(0, 0, L, A);
    const t = agora - partida.t0, meio = L * 0.27, chao = A * 0.94, z = Math.min(1.15, A / 420);
    c.fillStyle = '#e8f1f2'; c.beginPath(); c.ellipse(meio, chao + 30, L * 0.42, 60, 0, 0, 7); c.fill();
    if (partida.podio) [[1, 0, 96], [0, -1, 132], [2, 1, 68]].sort((a, b) => b[0] - a[0]).forEach(([lugar, lado, alt]) => {
      const p = partida.podio[lugar]; if (!p) return;
      const sobe = calma ? 1 : Math.min(1, Math.max(0, (t - (2 - lugar) * 550) / 420)), h = alt * z * (1 - (1 - sobe) ** 3), x = meio + lado * 98 * z, w = 92 * z;
      c.fillStyle = ['#e8b23a', '#b9c4ca', '#c07f4a'][lugar]; c.beginPath(); c.roundRect(x - w / 2, chao - h, w, h + 14, 6); c.fill(); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x - w / 2, chao - h, w, 7 * z);
      if (h > 30) texto(`${p.lugar}º`, x, chao - h / 2, 26 * z, '#fff', { fonte: TITULO, peso: 600 });
      if (sobe > 0) { const festa = sobe === 1 && t > 1500; c.save(); c.translate(x, chao - h); c.scale(z, z); desenharAvatar(c, p.avatar, 0, 0, { t: calma ? 0 : agora, semente: lugar, escala: z * 2, emote: festa && !calma ? { nome: lugar ? 'aplaudir' : 'comemorar', ms: (t - 1500) % 3000 } : null, trofeu: false }); c.restore(); texto(p.nome.slice(0, 14), x, chao - h - 122 * z, 14, '#fff'); }
    });
    if (!calma) for (const q of papel) { const y = ((t / 1000) * q.v + q.f * 90) % (A + 40) - 20; c.save(); c.translate(q.x * L + Math.sin(t / 600 + q.f) * 14, y); c.rotate(t / 400 + q.f); c.fillStyle = q.cor; c.fillRect(-4, -2.5, 8, 5); c.restore(); }
  }

  // tocar na tela (memória, e quem mais precisar): converte para o espaço do jogo
  $('jogo-tela').addEventListener('pointerdown', (ev) => {
    if (vista !== 'jogo' || tempo() < 0) return;
    let x = ev.clientX, y = ev.clientY; if (controles.girado) [x, y] = [ev.clientY, document.documentElement.clientWidth - ev.clientX];
    partida.jogo.tocar?.(x, y, tempo());
  });
  const aoTeclar = (ev) => { if (vista === 'jogo' && /^[1-9]$/.test(ev.key) && tempo() > 0) partida.jogo.escolher?.(Number(ev.key) - 1, tempo()); };
  addEventListener('keydown', aoTeclar);

  // ===================== moderador e faixa =====================
  $('jogos-lista').replaceChildren(...Object.values(JOGOS).map((j) => el('li', {}, el('span', { textContent: j.nome }),
    el('button', { type: 'button', textContent: 'Treinar', onclick() { $('painel').close(); treinar(j.id); } }),
    el('button', { type: 'button', className: 'principal', textContent: 'Jogar', onclick: () => abrirPartida(j) }))));
  const abrirPartida = async (j) => { if (await agir('abrir', { jogo: j.id, dura: j.dura, apura: !!j.apurar, ids: ganchos.online().map((p) => p.id) })) $('painel').close(); };
  $('jogos-sortear').onclick = () => { const outros = Object.values(JOGOS).filter((j) => j.id !== e?.jogo); abrirPartida(outros[Math.floor(Math.random() * outros.length)]); };
  $('jogos-encerrar').onclick = () => agir('encerrar');
  $('jogos-zerar').onclick = () => { if (confirm('Apagar todos os biscoitos e começar o placar do zero?')) agir('zerar'); };
  function pintarPainel() { $('jogos-encerrar').hidden = !e || e.fase === 'nada'; }
  function pintarFaixa() {
    const mostra = e && !vista && JOGOS[e.jogo] && ['regras', 'jogando'].includes(e.fase);
    $('faixa-jogo').hidden = !mostra;
    if (!mostra) return;
    const volta = e.fase === 'regras' || (participo() && !e.entreguei);
    $('faixa-jogo-texto').textContent = e.fase === 'regras' ? `Vai começar: ${JOGOS[e.jogo].nome}` : `Jogando agora: ${JOGOS[e.jogo].nome}`;
    $('faixa-jogo-ir').hidden = !volta;
  }
  $('faixa-jogo-ir').onclick = () => { dispensei = 0; if (e.fase === 'regras') mostrarRegras(false); else comecar(); pintarFaixa(); };

  // De quanto em quanto tempo perguntar ao banco, caso um aviso tenha se perdido.
  const ronda = setInterval(() => {
    if (!e || semBanco) return;
    const passou = performance.now() - perguntou, depois = e.fase === 'jogando' ? Date.now() + diferenca - e.comeca - e.dura : 0;
    const cada = e.fase === 'regras' ? 4000 : e.fase === 'jogando' ? (depois > 0 ? 1500 : 8000) : e.fase === 'apurando' ? 1500 : 15000;
    if (passou < cada) return;
    if (depois > 7500) { perguntou = performance.now(); api.jogoConferir(ganchos.token()).then((mudou) => { if (mudou) avisarTodos(); atualizar(); }).catch(() => {}); } else atualizar();
  }, 500);

  return {
    atualizar, quadro, treinar,
    aberto: () => !!vista,
    receber(tipo, id, d) {
      if (tipo === 'lance') { const i = partida?.n === d.n && partida.jogo ? partida.arena.jogadores.findIndex((p) => p.id === id) : -1; if (i >= 0 && d.d && typeof d.d === 'object') { try { partida.jogo.receber(i, d.d); } catch (erro) { console.warn('Lance ignorado:', erro.message); } } return; }
      if (d.pronto && e?.fase === 'regras' && d.pronto === e.n) { // só mais um pronto: não precisa perguntar ao banco
        const p = e.jogam.find((x) => x.id === id);
        if (p) { p.pronto = true; if (vista === 'regras' && !partida.treino) mostrarRegras(false); return; }
      }
      atualizar();
    },
    fechar() { vivo = false; clearInterval(ronda); fechar(); removeEventListener('resize', aoRedimensionar); removeEventListener('keydown', aoTeclar); $('faixa-jogo').hidden = true; },
  };
}
