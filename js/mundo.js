// MUNDO — quem está na vila, para onde anda, e o quadro desenhado na tela.

import { desenharAvatar } from './avatar.js';
import { criarNevasca } from './cenario.js';
import { noGelo } from './mapa.js';
import { rotaDoTreno } from './atracoes.js';
import { emoteDe, EMOTES } from './emotes.js';
import { batuque, DURA as BATUQUE } from './batuque.js';
import { usoDe, criarEfeito, desenharEfeitos, chegadaDaBola } from './utensilios.js';
import { calma } from './calma.js';

export const VELOCIDADE = 200; // pixels do mundo por segundo
const PEGADA = 3500; // quanto tempo uma marca dura na neve
const RISCO = 16000; // e um risco de patins no gelo
const FONTE = '"DM Sans", system-ui, sans-serif';

// ---------- movimento ----------
// Cada pessoa tem posição (x, y) e um caminho: a lista de pontos a visitar.
// Todos os navegadores fazem a mesma caminhada sozinhos; pela rede só passa
// "saí daqui e vou por estes pontos".
export class Mundo {
  pessoas = new Map();
  pegadas = []; // marcas na neve, que somem sozinhas
  noGelo = noGelo; // onde se patina (o tabuleiro tem outro lago)
  temNeve = () => true; // o main.js troca pela conta de verdade, que conhece o mapa
  riscos = []; // riscos de patins no gelo: { x0, y0, x1, y1, t }
  efeitos = []; // confete e bolas de neve no ar (ver utensilios.js)
  #relogio = performance.now();

  // local: 0 = na vila; outro número = dentro da casa da pessoa com esse id
  // mao: o embrulho que está segurando, ou null
  por(id, { nome, avatar, x, y, local = 0, mao = null, item = null }) {
    const p = { id, nome, avatar, x, y, local, mao, gesto: null, caminho: [], vel: VELOCIDADE, dir: 1, fase: 0, balao: null,
      // só aparência, cada navegador calcula a sua: passada (0 parado, 1 andando), giro (virando de lado) e inclinação
      passada: 0, giro: 1, inclina: 0, balanco: 0, patina: 0, risco: null,
      // acao: o que faz parado (assar marshmallow); fila: vai fazer quando chegar; voo: passeio de trenó
      acao: null, fila: null, voo: null, alto: 0, nevadoEm: -1e9, item, uso: null, sustoEm: -1e9, semente: ((Number(id) || 1) * 2.4) % 6.28 };
    this.pessoas.set(id, p);
    return p;
  }

  // Avança todo mundo até agora. Funciona com qualquer salto de tempo: se a
  // aba ficou escondida por um minuto, a caminhada é "colocada em dia".
  avancar(agora = performance.now()) {
    const dt = Math.max(0, agora - this.#relogio) / 1000;
    this.#relogio = agora;
    for (const p of this.pessoas.values()) {
      if (p.voo && this.#voar(p, agora)) continue;
      let resta = p.vel * dt;
      while (p.caminho.length && resta > 0) {
        const alvo = p.caminho[0], dx = alvo.x - p.x, dy = alvo.y - p.y, d = Math.hypot(dx, dy);
        if (Math.abs(dx) > 2) p.dir = dx > 0 ? 1 : -1;
        if (d <= resta) { p.x = alvo.x; p.y = alvo.y; p.caminho.shift(); resta -= d; }
        else { p.x += (dx / d) * resta; p.y += (dy / d) * resta; resta = 0; }
      }
      this.#animar(p, dt, agora);
    }
    this.#efeitos(agora);
    while (this.riscos.length && agora - this.riscos[0].t > RISCO) this.riscos.shift();
    while (this.pegadas.length && agora - this.pegadas[0].t > PEGADA) this.pegadas.shift();
  }

  // No trenó, quem manda na posição é a rota dele. Devolve false ao pousar.
  #voar(p, agora) {
    const r = rotaDoTreno(p.voo, agora), vaga = p.voo.ids.indexOf(p.id);
    if (!r.acabou) { p.x = r.x; p.y = r.y; p.alto = r.alto; p.dir = p.giro = r.dir; return true; }
    Object.assign(p, { x: r.x - 96 + vaga * 58, y: r.y + 34, alto: 0, voo: null, caminho: [] });
    return false;
  }

  // Lâminas no gelo: liga o ponto de antes ao de agora. Serve também ao pinguim.
  riscar(quem, x, y, agora) {
    const a = quem.risco;
    if (!a) { quem.risco = { x, y }; return; }
    const d = Math.hypot(x - a.x, y - a.y);
    if (d < 5) return;
    if (d < 60) { this.riscos.push({ x0: a.x, y0: a.y, x1: x, y1: y, t: agora }); if (this.riscos.length > 900) this.riscos.shift(); }
    quem.risco = { x, y };
  }

  // Faz algo parado. Se ainda está a caminho (rede atrasada), espera chegar.
  agir(p, tipo, olhar) { p.fila = { tipo, olhar }; }
  // Emote: no trenó começa na hora, porque lá ninguém anda.
  gesticular(p, nome) {
    const acao = { tipo: 'emote', nome };
    if (p.voo) p.acao = { ...acao, t0: performance.now() }; else p.fila = acao;
  }

  // Emote de dupla ou trio: cada um vai para a sua marca, e todos começam no mesmo instante.
  // gente[0] é quem chamou; vagas[i] é onde fica cada um; dado é o resultado sorteado.
  comecarJuntos(id, gente, vagas, dado) {
    const turma = { gente, ate: performance.now() + 2500, t0: null }, meio = gente.length === 2 ? null : vagas[0].x;
    gente.forEach((p, i) => {
      if (!p) return; // saiu bem agora: os outros seguem sem ela
      const v = vagas[i]; p.vel = VELOCIDADE; p.caminho = Math.hypot(v.x - p.x, v.y - p.y) > 2 ? [v] : []; p.acao = null;
      p.fila = { tipo: 'emote', nome: `${id}/${i}`, dado, turma, olhar: meio === null ? vagas[1 - i].x : i ? meio : meio + 1 };
    });
  }

  // ---------- utensílios ----------
  pegar(p, item) { p.item = item; p.uso = null; if (item && p.acao?.tipo === 'fogueira') p.acao = null; } // levanta do toco

  // ate: onde a bola de neve vai cair (só ela usa)
  usar(p, ate) {
    const agora = performance.now();
    p.uso = { t0: agora }; p.acao = p.fila = null;
    if (ate && !p.caminho.length && !p.voo && Math.abs(ate.x - p.x) > 4) p.dir = p.giro = ate.x > p.x ? 1 : -1;
    const dir = p.dir, banco = p.voo ? p.dir * (-74 + p.voo.ids.indexOf(p.id) * 27) : 0;
    const e = criarEfeito(p.item, { x: p.x + banco, y: p.y - (p.voo ? p.alto + 24 : 0), dir, local: p.local, quem: p.id }, ate, agora);
    if (e) { this.efeitos.push(e); if (this.efeitos.length > 24) this.efeitos.shift(); }
    if (p.item === 'corneta') for (const q of this.pessoas.values()) { // o som chega antes em quem está mais perto
      const d = Math.hypot(q.x - p.x, (q.y - p.y) * 1.4);
      if (q !== p && q.local === p.local && !q.voo && d < 260) q.sustoEm = agora + 140 + d;
    }
  }

  // Onde a pessoa vai estar daqui a "ms", se continuar no caminho em que está.
  preverPosicao(p, ms) {
    let resta = (p.vel * ms) / 1000, x = p.x, y = p.y;
    for (const alvo of p.caminho) {
      const d = Math.hypot(alvo.x - x, alvo.y - y);
      if (d > resta) return { x: x + ((alvo.x - x) / d) * resta, y: y + ((alvo.y - y) / d) * resta };
      resta -= d; x = alvo.x; y = alvo.y;
    }
    return { x, y };
  }
  mirar(p, alvo) { return this.preverPosicao(alvo, chegadaDaBola(Math.hypot(alvo.x - p.x, alvo.y - p.y))); }

  #efeitos(agora) {
    for (const e of this.efeitos) {
      if (e.tipo !== 'neve' || e.acertou !== null || agora < e.chega) continue;
      e.acertou = false; // caiu: pega quem estiver ali. Quem mudou de rumo escapa.
      for (const p of this.pessoas.values()) {
        if (p.id === e.quem || p.local !== e.local || p.voo || Math.hypot(p.x - e.ate.x, (p.y - e.ate.y) * 1.3) > 46) continue;
        p.nevadoEm = agora; e.acertou = true;
      }
    }
    this.efeitos = this.efeitos.filter((e) => agora < e.t0 + e.vida);
  }

  // Suaviza começo, fim e viradas. Não mexe na posição: ela precisa ser igual
  // em todos os navegadores.
  #animar(p, dt, agora) {
    const andando = p.caminho.length > 0, d = Math.min(dt, 0.05);
    const patina = p.local === 0 && this.noGelo(p.x, p.y); // no lago ninguém dá passos: desliza
    p.patina += ((patina && andando ? 1 : 0) - p.patina) * (1 - Math.exp(-dt * 7));
    if (patina) this.riscar(p, p.x, p.y, agora); else p.risco = null;
    if (andando) p.acao = null;
    else if (p.fila && !esperaTurma(p.fila.turma, agora)) { const { turma, ...acao } = p.fila; p.acao = { ...acao, t0: turma ? turma.t0 ??= agora : agora }; if (p.fila.olhar) p.dir = p.fila.olhar > p.x ? 1 : -1; p.fila = null; }
    if (p.acao?.tipo === 'tambor' && agora - p.acao.t0 > BATUQUE) p.acao = null;
    p.passada += ((andando && !patina ? 1 : 0) - p.passada) * (1 - Math.exp(-dt * (andando && !patina ? 14 : 10)));
    if ((!andando || patina) && p.passada < 0.02) p.passada = p.fase = 0;
    p.giro += (p.dir - p.giro) * (1 - Math.exp(-dt * 16));
    // Mola: pende para a frente ao andar e balança para trás quando freia.
    p.balanco += ((andando ? (patina ? 0.17 : 0.07) : 0) - p.inclina) * 170 * d - p.balanco * 11 * d;
    p.inclina += p.balanco * d;

    const antes = Math.floor(p.fase / Math.PI);
    p.fase += dt * 12.5 * p.passada;
    const passos = Math.floor(p.fase / Math.PI);
    if (passos !== antes && andando && !patina && p.local === 0 && dt < 0.25) {
      const x = p.x + p.dir * 8 + (passos % 2 ? 5 : -5), y = p.y + (passos % 2 ? 1.5 : -3);
      if (this.temNeve(x, y)) this.pegadas.push({ x, y, t: agora }); // só a neve fofa marca
      if (this.pegadas.length > 260) this.pegadas.shift();
    }
  }

  // Aplica uma rota recebida da rede. pontos[0] é onde a pessoa estava ao
  // clicar. Aqui ela pode estar um pouco atrasada ou adiantada; em vez de dar
  // um pulo, acertamos a velocidade para chegar na mesma hora.
  seguir(p, pontos) {
    const [origem, ...resto] = pontos;
    if (!p.voo && Math.hypot(origem.x - p.x, origem.y - p.y) > 350) { p.x = origem.x; p.y = origem.y; }
    if (p.voo) return; // está no trenó: anda só depois de pousar
    if (!resto.length && !p.caminho.length && Math.hypot(origem.x - p.x, origem.y - p.y) < 3) return; // já está ali, parada: não interrompe o que ela está fazendo
    p.caminho = resto.length ? resto : [origem]; p.fila = null;
    const dela = comprimento(pontos), minha = comprimento([p, ...p.caminho]);
    p.vel = dela > 1 ? VELOCIDADE * Math.min(2, Math.max(0.6, minha / dela)) : VELOCIDADE;
  }

  // Muda de lugar (vila <-> casa) sem caminhar até lá.
  mudarLocal(p, local, { x, y }) { Object.assign(p, { local, x, y, caminho: [], passada: 0, fase: 0, inclina: 0, balanco: 0, acao: null, fila: null, voo: null, alto: 0, risco: null }); }

  // Vasculha o próprio armário e tira (ou guarda) um presente.
  vasculhar(p, mao) { p.gesto = { t0: performance.now(), antes: p.mao, depois: mao }; p.mao = mao; if (mao) p.item = null; }

  falar(p, texto) {
    p.balao = { linhas: null, texto, ate: performance.now() + 4000 + texto.length * 70 };
  }
}

// Alguém da turma ainda está a caminho da sua marca? (Quem demora demais fica para trás.)
const esperaTurma = (turma, agora) => !!turma && turma.t0 === null && agora < turma.ate && turma.gente.some((q) => q?.caminho.length);

// Em que ponto da vasculhada estamos: quanto a porta abriu, se as mãos estão
// mexendo lá dentro e o que aparece na mão.
export const DURACAO_GESTO = 2200;
function pose(p, agora) {
  const extra = { patina: p.patina, nevado: agora > p.nevadoEm ? Math.max(0, 1 - (agora - p.nevadoEm) / 4500) : 0 };
  extra.emote = emoteDe(p, agora);
  extra.item = extra.emote && EMOTES[extra.emote.nome].livre ? null : p.item; extra.uso = usoDe(p, agora); // nos gestos que usam as duas mãos, o que ela segurava some um instante
  const s = (agora - p.sustoEm) / 420; extra.susto = s > 0 && s < 1 ? s : 0;
  // 6 s assando, 3 s comendo, e pega outro
  if (p.acao?.tipo === 'fogueira') { const q = ((agora - p.acao.t0) % 9000) / 1000; extra.assado = q < 6 ? q / 6 : 1 + (q - 6) / 3; }
  // no tambor as mãos estão ocupadas: o que ela segurava volta quando acabar
  if (p.acao?.tipo === 'tambor') return { ...extra, item: null, tocando: batuque(agora - p.acao.t0) };
  return { ...extra, ...vasculhada(p, agora) };
}
function vasculhada(p, agora) {
  if (!p.gesto) return { mao: p.mao };
  const k = (agora - p.gesto.t0) / DURACAO_GESTO;
  if (k >= 1) { p.gesto = null; return { mao: p.mao }; }
  return {
    porta: suave(Math.min(1, k / 0.17, (1 - k) / 0.17)),
    remexer: k > 0.12 && k < 0.72 ? agora / 70 : 0,
    mao: k < 0.3 ? p.gesto.antes : k > 0.72 ? p.gesto.depois : null,
  };
}

const suave = (k) => k * k * (3 - 2 * k); // começa e termina devagar

function comprimento(pontos) {
  let t = 0;
  for (let i = 1; i < pontos.length; i++) t += Math.hypot(pontos[i].x - pontos[i - 1].x, pontos[i].y - pontos[i - 1].y);
  return t;
}

// ---------- câmera e desenho ----------
export class Tela {
  get calma() { return calma; }
  // medida(): { width, height }. O tabuleiro usa, porque pode estar girado na página.
  constructor(canvas, medida = () => canvas.getBoundingClientRect()) {
    this.canvas = canvas; this.medida = medida;
    this.c = canvas.getContext('2d', { alpha: false });
    this.camera = null;
    this.marca = null; // aneizinhos onde a pessoa clicou
    this.foco = null; // { x, y, perto }: a câmera larga a pessoa e se aproxima deste ponto
    this.perto = 1;
    this.coberto = () => 0; // no celular em pé: altura do canto direito tapada pelos botões
    this.nevasca = criarNevasca(innerWidth < 700 ? 45 : 90);
    this.qualidade = 1; this.ritmo = 16; this.quadros = 0;
    this.ajustar();
  }

  // O canvas tem dois tamanhos: o do CSS e o de pixels reais. Em celulares com
  // tela 3x limitamos a 2x: quase não se vê diferença e o trabalho cai muito.
  ajustar() {
    const caixa = this.medida();
    this.larg = caixa.width; this.alt = caixa.height;
    this.dpr = Math.min(2, window.devicePixelRatio || 1) * this.qualidade;
    this.canvas.width = Math.round(this.larg * this.dpr);
    this.canvas.height = Math.round(this.alt * this.dpr);
    // O teclado do celular encolhe a altura; o zoom olha a largura para não "pular".
    this.zoomVila = Math.min(1.5, Math.max(0.68, this.larg / 1300));
  }

  // PC fraco: se a média passar de 42 ms por quadro (menos de ~24 quadros por
  // segundo), desenha com menos pixels. Baixa no máximo duas vezes. O limite fica
  // abaixo de 30 quadros porque celular em economia de energia roda a 30 de propósito.
  medir(ms) {
    if (ms > 250) return; // a aba estava escondida, não é lentidão
    this.ritmo += (ms - this.ritmo) * 0.03;
    if (++this.quadros > 120 && this.ritmo > 42 && this.qualidade > 0.5) {
      this.qualidade *= 0.72; this.quadros = 0; this.ritmo = 16;
      this.ajustar();
    }
  }

  paraMundo(px, py) { return { x: px / this.zoom + this.camera.x, y: py / this.zoom + this.camera.y }; }

  // Guardamos o CENTRO da câmera, e não o canto: assim o zoom pode mudar no
  // meio do caminho sem a imagem escorregar para o lado.
  #seguirCamera(eu, dt, cen) {
    const k = this.calma ? 1 : 1 - Math.exp(-dt * 6); // aproxima suavemente, igual em qualquer FPS
    this.perto += ((this.foco ? this.foco.perto ?? 2.4 : 1) - this.perto) * k;
    const base = cen.interno ? Math.min(1.7, Math.max(0.85, Math.min(this.larg / cen.largura, this.alt / cen.altura))) : this.zoomVila;
    this.zoom = base * this.perto;
    const vw = this.larg / this.zoom, vh = this.alt / this.zoom;
    const prende = (v, tam, max) => (tam >= max ? max / 2 : Math.min(max - tam / 2, Math.max(tam / 2, v)));
    const quer = this.foco ?? { x: eu.x, y: eu.y - 45 - eu.alto }; // na cerimônia o foco pode passar da borda; no tabuleiro, não
    const alvo = this.foco && !cen.peao ? quer : { x: prende(quer.x, vw, cen.largura), y: prende(quer.y, vh, cen.altura) };
    if (!this.centro) this.centro = { ...alvo };
    this.centro.x += (alvo.x - this.centro.x) * k; this.centro.y += (alvo.y - this.centro.y) * k;
    this.camera = { x: this.centro.x - vw / 2, y: this.centro.y - vh / 2 };
  }
  // Ao trocar de lugar, a câmera já começa no destino em vez de atravessar o mapa.
  cortar() { this.centro = null; this.foco = null; this.perto = 1; }

  desenhar(mundo, cenario, eu, agora, dt) {
    this.#seguirCamera(eu, dt, cenario);
    const { c, camera, zoom } = this, s = zoom * this.dpr;
    const vis = { x0: camera.x, y0: camera.y, x1: camera.x + this.larg / zoom, y1: camera.y + this.alt / zoom };
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#123829'; c.fillRect(0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(s, 0, 0, s, -camera.x * s, -camera.y * s); // daqui em diante, coordenadas do mundo

    const sx = Math.max(0, vis.x0), sy = Math.max(0, vis.y0);
    const sw = Math.min(cenario.largura, vis.x1) - sx, sh = Math.min(cenario.altura, vis.y1) - sy;
    c.drawImage(cenario.chao, sx, sy, sw, sh, sx, sy, sw, sh);
    cenario.noChao?.(c, agora, vis); // a trilha do tabuleiro
    if (eu.local === 0) { this.#desenharRiscos(mundo.riscos, agora); this.#desenharPegadas(mundo.pegadas, agora, vis); }
    desenharEfeitos(c, mundo.efeitos, eu.local, agora, true, this.calma);
    cenario.pinguim?.atualizar(mundo, agora);
    this.#desenharMarca(agora);

    // Intercala objetos (já ordenados) e pessoas pela linha do chão.
    const pessoas = [...mundo.pessoas.values()]
      .filter((p) => p.local === eu.local && !p.voo && !p.oculto && p.x > vis.x0 - 60 && p.x < vis.x1 + 60 && p.y > vis.y0 - 10 && p.y < vis.y1 + 130)
      .concat(cenario.pinguim ?? [], cenario.mamulengo?.aqui(agora) ?? [], (cenario.moedas ?? []).filter((m) => m.x > vis.x0 - 30 && m.x < vis.x1 + 30 && m.y > vis.y0 - 10 && m.y < vis.y1 + 90)).sort((a, b) => a.y - b.y);
    const t = this.calma ? 0 : agora;
    cenario.falante.olhar = eu; // cada pessoa vê o Armando olhando para ela
    let i = 0;
    const k = cenario.peao ?? 1; // no tabuleiro os bonecos são menores: cabe mais gente na casa
    const pessoa = (p) => {
      if (p.desenhar) { p.desenhar(c, t); return; }
      c.save(); c.translate(p.x, p.y); c.scale(k, k);
      desenharAvatar(c, p.avatar, 0, 0, { fase: p.fase, passada: p.passada, dir: p.giro, inclina: this.calma ? 0 : p.inclina, t, semente: p.semente, escala: s * k, ...pose(p, agora) });
      c.restore();
    };
    for (const o of cenario.objetos) {
      while (i < pessoas.length && pessoas[i].y <= o.y) pessoa(pessoas[i++]);
      if (o.x1 > vis.x0 && o.x0 < vis.x1 && o.y1 > vis.y0 && o.y0 < vis.y1) o.desenhar(c, t);
    }
    while (i < pessoas.length) pessoa(pessoas[i++]);
    cenario.porCima?.(c, t, mundo, s); // trenó no ar e bolas de neve
    desenharEfeitos(c, mundo.efeitos, eu.local, agora, false, this.calma);
    for (const p of mundo.pessoas.values()) if (p.voo && p.local === eu.local) pessoas.push(p);

    // Nomes e balões por último: aparecem mesmo com a pessoa atrás de uma casa.
    const gente = pessoas.filter((p) => p.nome);
    for (const p of gente) if (p !== eu) this.#nome(p, false);
    if (gente.includes(eu)) this.#nome(eu, true); // o meu por cima dos outros
    for (const p of gente) this.#balao(p, 122 + p.alto, agora, vis);
    this.#balao(cenario.falante, 112, agora, vis);
    for (const f of Object.values(cenario.falantes ?? {})) { f.viver(eu, agora); this.#balao(f, f.altura, agora, vis); }
    if (cenario.mamulengo) this.#balao(cenario.mamulengo, 104, agora, vis);

    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (!this.calma) cenario.ceu?.(c, this.larg, this.alt, (x, y) => [(x - camera.x) * zoom, (y - camera.y) * zoom]);
    if (!this.calma && !cenario.interno) this.nevasca(c, this.larg, this.alt, agora);
  }

  #desenharRiscos(riscos, agora) {
    const { c } = this; c.lineCap = 'round'; c.lineWidth = 1.7;
    for (const q of riscos) {
      const idade = (agora - q.t) / RISCO, dx = q.x1 - q.x0, dy = q.y1 - q.y0, d = Math.hypot(dx, dy) || 1, nx = (-dy / d) * 5, ny = (dx / d) * 3.5;
      c.globalAlpha = Math.max(0, 1 - idade * idade);
      for (const [lado, cor] of [[1, '#ffffff'], [-1, '#ffffff'], [1.35, 'rgba(70,125,150,.45)'], [-0.65, 'rgba(70,125,150,.45)']]) { c.strokeStyle = cor; c.beginPath(); c.moveTo(q.x0 + nx * lado, q.y0 + ny * lado); c.lineTo(q.x1 + nx * lado, q.y1 + ny * lado); c.stroke(); }
    }
    c.globalAlpha = 1;
  }

  #desenharPegadas(pegadas, agora, vis) {
    const { c } = this;
    for (const p of pegadas) {
      if (p.x < vis.x0 || p.x > vis.x1 || p.y < vis.y0 || p.y > vis.y1) continue;
      const idade = agora - p.t;
      c.globalAlpha = Math.max(0, 1 - idade / PEGADA) * 0.42; c.fillStyle = '#4b6f78';
      c.beginPath(); c.ellipse(p.x, p.y, 6.5, 3, 0, 0, Math.PI * 2); c.fill();
      if (idade > 380 || this.calma) continue;
      const k = idade / 380; // a nevinha que o pé levanta
      c.globalAlpha = (1 - k) * 0.9; c.fillStyle = '#fff';
      for (const s of [-1, 0.2, 1]) { c.beginPath(); c.arc(p.x + s * (4 + k * 9), p.y - Math.sin(k * Math.PI) * (5 + s * s * 3), 2.6 * (1 - k * 0.5), 0, Math.PI * 2); c.fill(); }
    }
    c.globalAlpha = 1;
  }

  #desenharMarca(agora) {
    if (!this.marca) return;
    const k = (agora - this.marca.t) / 500;
    if (k > 1) { this.marca = null; return; }
    const { c } = this;
    c.globalAlpha = 1 - k; c.strokeStyle = '#c8323a'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(this.marca.x, this.marca.y, 8 + k * 18, 4 + k * 9, 0, 0, Math.PI * 2); c.stroke();
    c.globalAlpha = 1;
  }

  #nome(p, souEu) {
    if (p.voo) { p = { nome: p.nome, x: p.x - p.dir * (74 - p.voo.ids.indexOf(p.id) * 27), y: p.y - p.alto - 160 - p.voo.ids.indexOf(p.id) * 23 }; }
    if (p.acao?.tipo === 'tambor') p = { nome: p.nome, x: p.x, y: p.y + 27 }; // embaixo do tambor, e não em cima
    const { c } = this, f = Math.max(13, 11.5 / this.zoom); // nunca fica miúdo no celular
    c.font = `700 ${f}px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(p.nome).width + 14;
    c.fillStyle = souEu ? '#c8323a' : 'rgba(18,56,41,.85)';
    c.beginPath(); c.roundRect(p.x - w / 2, p.y + 9, w, f + 7, 8); c.fill();
    c.fillStyle = '#f6ecd8'; c.fillText(p.nome, p.x, p.y + 9.5 + (f + 7) / 2);
  }

  #balao(p, altura, agora, vis) {
    const b = p.balao;
    if (!b) return;
    if (agora > b.ate) { p.balao = null; return; }
    const { c } = this, f = Math.max(15, 13.5 / this.zoom), lh = f * 1.3;
    c.font = `500 ${f}px ${FONTE}`;
    if (b.f !== f) { b.linhas = quebrar(c, b.texto, f * 14); b.f = f; }
    const w = Math.max(...b.linhas.map((l) => c.measureText(l).width)) + 24, h = b.linhas.length * lh + 14;
    // o balão não sai pelas laterais nem pelo topo da tela
    const cx = Math.min(vis.x1 - w / 2 - 6, Math.max(vis.x0 + w / 2 + 6, p.x));
    let topo = p.y - altura - h - 8; const tapa = cx + w / 2 > vis.x1 - 120 / this.zoom && this.coberto();
    if (tapa) topo = Math.min(topo, vis.y1 - tapa / this.zoom - h - 12); // sobe, para os botões não taparem o texto
    topo = Math.max(vis.y0 + 62 / this.zoom, topo);
    const ponta = Math.min(cx + w / 2 - 14, Math.max(cx - w / 2 + 14, p.x));
    c.globalAlpha = Math.min(1, (b.ate - agora) / 300);
    c.fillStyle = '#f6ecd8'; c.strokeStyle = 'rgba(18,56,41,.35)'; c.lineWidth = 1.5;
    c.beginPath(); c.roundRect(cx - w / 2, topo, w, h, 12); c.stroke(); c.fill();
    c.beginPath(); c.moveTo(ponta - 7, topo + h - 1); c.lineTo(ponta, topo + h + 9); c.lineTo(ponta + 7, topo + h - 1); c.fill();
    c.fillStyle = '#123829'; c.textAlign = 'center'; c.textBaseline = 'middle';
    b.linhas.forEach((l, i) => c.fillText(l, cx, topo + 7 + lh * (i + 0.5)));
    c.globalAlpha = 1;
  }
}

function quebrar(c, texto, max) {
  const linhas = []; let atual = '';
  for (let palavra of texto.split(/\s+/)) {
    if (atual && c.measureText(`${atual} ${palavra}`).width > max) { linhas.push(atual); atual = ''; }
    // palavra maior que o balão ("kkkkkkkkkk...") é cortada em pedaços
    while (c.measureText(palavra).width > max) {
      let n = palavra.length;
      while (n > 1 && c.measureText(palavra.slice(0, n)).width > max) n--;
      linhas.push(palavra.slice(0, n)); palavra = palavra.slice(n);
    }
    atual = atual ? `${atual} ${palavra}` : palavra;
  }
  if (atual) linhas.push(atual);
  return linhas;
}
