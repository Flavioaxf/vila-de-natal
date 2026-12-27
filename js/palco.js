// PALCO — a cena grande que cobre a vila na premiação, no sorteio e na abertura.
// A premiação acontece num teatro, com cortina e refletores. O amigo secreto
// acontece dentro de um armário gigante, cujas portas se abrem para começar.
//
// Uma CENA é um objeto: { chave, tipo, sobre, titulo, legenda, depois, ... }.
// Cada tipo tem uma função de desenho que recebe "t", os milissegundos desde
// que a cena começou. Como tudo depende só de t, não há estado para bagunçar:
// quem recarrega a página no meio começa com t enorme e vê o final direto.

import { desenharAvatar, AVATAR_PADRAO } from './avatar.js';
import { desenharPresente, EMBRULHO } from './presente.js';
import { prepararCanvas } from './opcoes.js';
import { desenharTrofeu } from './trofeu.js';
import { tocar, calar, frenesi } from './som.js';
import { calma } from './calma.js';

const $ = (id) => document.getElementById(id);
const FIM = 1e7;
// que fração de um trecho (que começa em "de" e dura "dura") já passou, de 0 a 1
const trecho = (t, de, dura) => Math.min(1, Math.max(0, (t - de) / dura));
const suave = (k) => k * k * (3 - 2 * k);
const quique = (k) => (k >= 1 ? 1 : 1 + 2 ** (-9 * k) * Math.sin((k * 9 - 0.75) * 2.1));
export const VENCEU = 4600; // em que momento da cena o cartão do envelope mostra o nome
export const CARTAO = 1700; // quanto tempo o nome fica no cartão antes de a pessoa subir ao palco
export const EMPATE = 1900; // no empate, quanto tempo o cartão fica (é o suspense)
// Depois que os créditos somem, em ms: tela preta, a promessa pedaço por pedaço, um
// preto mais comprido e a surpresa, com a música que só para quando o tabuleiro está pronto.
export const FINAL = { some: 8400, agora: 12000, fim: 15400 };
const PROMESSA = [[1500, 'Armário'], [2500, ' Awards'], [3500, ' retornará'], [4900, '.'], [5600, '.'], [6300, '.']];
const CORES = ['#c8323a', '#e8b23a', '#f6ecd8', '#3b8a5a', '#5ab4dc'];

// Os sons de cada cena, já no tempo da animação: [ms, som, opções].
function trilhaDaCena({ tipo, vencedores = [], indicados = [], aberto, tirou, fecharCortina, chave, rola }, calma) {
  const empate = vencedores.length > 1, fim = calma ? 0 : VENCEU + (empate ? EMPATE : 0);
  if (tipo === 'creditos') return rola > 1e6 ? [] : [[0, 'fanfarra', { vol: 0.7 }], ...PROMESSA.map(([em, texto]) => (texto === '.' ? [rola + em, 'tique', { vol: 0.9, tom: 0.6 }] : [rola + em, 'baque', { vol: 0.8 }])), [rola + FINAL.agora, 'baque'], [rola + FINAL.agora, 'impacto'], [rola + FINAL.agora, 'explosao', { vol: 0.8 }]];
  if (tipo === 'mestre') return [[0, 'cortina'], [900, 'fanfarra', { vol: 0.8 }], [2600, 'aplausos', { vol: 0.7 }]];
  if (tipo === 'vazio') return fecharCortina ? [[0, 'cortina'], [700, 'cortina', { vol: 0.8 }], ...indicados.map((_, i) => [calma ? 0 : 1300 + i * (indicados.length > 5 ? 500 : 900), 'balao', { vol: 1, tom: 1 + i * 0.06 }])] : [];
  if (tipo === 'vencedor') return [...(calma ? [] : [[0, 'rufo', { dura: VENCEU / 1000 - 0.1 }], [LACRE, 'estouro', { vol: 0.45 }], [ABA, 'papel'], [SAI, 'pano', { vol: 0.8 }], [VIRA, 'sopro']]), ...(empate && !calma ? [[VENCEU, 'suspense']] : []), [fim, 'fanfarra'], [fim + 900, 'aplausos']];
  if (tipo === 'gorro') return tirou ? [[0, 'papel'], [calma ? 0 : 700, 'achado', { vol: 0.8 }]] : /fora$/.test(chave) ? [] : [[0, 'cortina', { vol: 0.5 }], ...[900, 1700, 2500, 3300].map((em) => [em, 'papel']), [4600, 'brilho']];
  if (tipo === 'abertura') return aberto ? [[0, 'rasgar'], [600, 'papel'], [calma ? 0 : 2400, 'fanfarra', { vol: 0.8 }], [calma ? 900 : 3300, 'aplausos', { vol: 0.8 }]] : [[0, 'guizo'], [220, 'guizo'], [440, 'brilho']];
  return [[0, 'brilho']];
}

export class Palco {
  cena = null; #t0 = 0; #abriu = 0; #cortina = 0; #fechando = false; #antes = 0; #espera = []; #quadro = 0; #sons = [];
  get calma() { return calma; }
  constructor() {
    new ResizeObserver(() => this.#medir()).observe($('palco-tela'));
  }
  get tempo() { return performance.now() - this.#t0; }

  // animar = false: mostra logo o resultado (quem chegou atrasado)
  mostrar(cena, animar = true) {
    const nova = cena.chave !== this.cena?.chave;
    if (!this.cena) { this.#abriu = this.#antes = performance.now(); this.#cortina = 0; }
    this.cena = cena; $('palco').dataset.tipo = cena.tipo;
    if (nova) {
      this.#t0 = performance.now() - (animar && (!this.calma || cena.semPular) ? 0 : FIM); // semPular: a cena é só leitura, roda mesmo com menos movimento
      this.#espera.forEach(clearTimeout);
      this.#textos(cena);
      this.#indicados(cena, animar && !this.calma);
      this.#sons.forEach(calar); this.#sons = animar ? trilhaDaCena(cena, this.calma).map(([em, som, o]) => tocar(som, { em, ...o })) : [];
      // a cortina só reabre depois de ter fechado de todo
      this.#fechando = !!cena.fecharCortina && animar && !this.calma;
      // "depois" troca o texto na hora certa da animação, para não dar spoiler
      this.#espera = [cena.depois ?? []].flat().map((d) => setTimeout(() => this.#textos({ ...cena, ...d }), Math.max(0, d.ms - this.tempo)));
      // a música frenética entra logo depois do estrondo, e o tabuleiro a faz sumir quando fica pronto
      if (animar && cena.tipo === 'creditos' && cena.rola < 1e6) this.#espera.push(setTimeout(() => frenesi(true), cena.rola + FINAL.agora + 260));
    }
    if ($('palco').hidden) { $('palco').hidden = false; this.#medir(); }
    if (!this.#quadro) this.#quadro = requestAnimationFrame(this.#pintar);
  }
  esconder() {
    this.cena = null; $('palco').hidden = true;
    this.#espera.forEach(clearTimeout); this.#sons.forEach(calar); this.#sons = []; cancelAnimationFrame(this.#quadro); this.#quadro = 0;
  }
  #textos({ sobre = '', titulo = '', legenda = '', destaque = false, juntos = false, aoMostrar }) {
    $('palco-sobre').textContent = sobre; $('palco-titulo').textContent = titulo; $('palco-legenda').textContent = legenda;
    $('palco-legenda').classList.toggle('destaque', destaque); $('palco-legenda').classList.toggle('juntos', juntos); // juntos: vários nomes, letra menor
    aoMostrar?.();
  }
  // Os indicados são HTML por cima do canvas: o texto fica nítido, quebra linha
  // sozinho e o leitor de tela lê. O CSS faz cada um surgir na sua vez.
  #indicados({ indicados = [] }, animar) {
    const ol = $('palco-indicados');
    ol.hidden = !indicados.length;
    ol.classList.toggle('muitos', indicados.length > 5);
    ol.replaceChildren(...indicados.map((x, i) => {
      const li = document.createElement('li');
      li.style.animationDelay = animar ? `${1300 + i * (indicados.length > 5 ? 500 : 900)}ms` : '-10s';
      const nome = document.createElement('strong'); nome.textContent = x.nome;
      li.append(retrato(x), nome);
      return li;
    }));
  }
  #medir() {
    const cv = $('palco-tela');
    this.larg = cv.clientWidth; this.alt = cv.clientHeight;
    if (this.larg && this.alt) this.c = prepararCanvas(cv, this.larg, this.alt);
  }

  #pintar = (agora) => {
    this.#quadro = requestAnimationFrame(this.#pintar);
    if (!this.c || !this.cena || $('vila').hidden) return;
    // se uma cena der erro no meio do desenho, limpa a tela para ela não estragar a seguinte
    try { this.#desenhar(agora); } catch (erro) { if (this.erro !== this.cena.chave) { this.erro = this.cena.chave; console.error(erro); } this.#medir(); }
  };
  #desenhar(agora) {
    const { c, larg, alt } = this, t = agora - this.#t0;
    if (this.cena.tipo === 'creditos') { rolarCreditos(c, larg, alt, t, this.cena, this.calma); return; }
    // a área livre entre os textos é medida no HTML; a cena se encaixa nela
    const area = $('palco-cena').getBoundingClientRect(), base = $('palco').getBoundingClientRect();
    const z = Math.min(area.width / 360, area.height / 265, 2.1), chao = area.bottom - base.top - 12;
    const { teatro } = this.cena;
    if (teatro) teatroFundo(c, larg, alt, chao, this.calma ? 0 : agora); else fundo(c, larg, alt, chao);
    c.save(); c.translate(larg / 2, chao); c.scale(z, z);
    CENAS[this.cena.tipo](c, Math.max(0, t), this.cena, agora, Math.min(area.width, larg * 0.84) / z);
    c.restore();
    if (teatro) {
      const dt = agora - this.#antes, alvo = this.#fechando || this.cena.cortinaFechada ? 0 : 1;
      this.#cortina = this.calma ? alvo : alvo ? Math.min(1, this.#cortina + dt / 1100) : Math.max(0, this.#cortina - dt / 500);
      if (!this.#cortina) this.#fechando = false;
      cortina(c, larg, alt, chao, suave(this.#cortina), agora);
    } else portas(c, larg, alt, this.calma ? 1 : suave(trecho(agora, this.#abriu, 900)));
    this.#antes = agora;
  }
}

// ---------- cenário ----------
function fundo(c, larg, alt, chao) {
  c.fillStyle = '#2f1d12'; c.fillRect(0, 0, larg, alt);
  c.fillStyle = 'rgba(179,119,72,.09)';
  for (let x = larg / 2 % 92 - 92; x < larg; x += 92) c.fillRect(x, 0, 88, chao);
  c.fillStyle = '#7b4a2a'; c.fillRect(0, chao - 14, larg, alt); c.fillStyle = '#9a6238'; c.fillRect(0, chao - 14, larg, 5);
  // luz de cima
  c.fillStyle = 'rgba(246,216,150,.10)'; c.beginPath(); c.moveTo(larg / 2 - 50, 0); c.lineTo(larg / 2 + 50, 0); c.lineTo(larg / 2 + 260, chao); c.lineTo(larg / 2 - 260, chao); c.fill();
}
// As duas portas: k = 0 fechadas, 1 abertas (sobra só uma beirada de cada lado).
function portas(c, larg, alt, k) {
  const beira = Math.min(26, larg * 0.03), w = larg / 2 + (beira - larg / 2) * k;
  for (const s of [0, 1]) {
    c.save(); if (s) { c.translate(larg, 0); c.scale(-1, 1); }
    c.fillStyle = '#9a6238'; c.fillRect(0, 0, w, alt); c.fillStyle = '#6e4426'; c.fillRect(w - 5, 0, 5, alt);
    if (w > 90) {
      c.strokeStyle = '#7b4a2a'; c.lineWidth = 6; c.strokeRect(w * 0.14, alt * 0.07, w * 0.68, alt * 0.38); c.strokeRect(w * 0.14, alt * 0.53, w * 0.68, alt * 0.38);
      c.fillStyle = '#e8b23a'; c.beginPath(); c.arc(w - 22, alt / 2, 9, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
}
// Imagem do indicado; sem ela, o armário da pessoa; sem conta na vila, o troféu.
function retrato({ imagem, avatar }) {
  if (imagem) return Object.assign(new Image(), { src: imagem, alt: '' });
  const cv = document.createElement('canvas'), c = prepararCanvas(cv, 150, 150);
  if (avatar) boneco(c, avatar, 75, 142, 1.12); else desenharTrofeu(c, 75, 132, 0.68);
  return cv;
}

// ---------- créditos ----------
// A lista sobe de uma vez e, no preto que sobra, vem o recado final em duas batidas.
const TITULO = '"Crimson Text", serif', TEXTO = '"DM Sans", sans-serif';
function rolarCreditos(c, larg, alt, t, { linhas, rola }, calma) {
  c.fillStyle = '#060807'; c.fillRect(0, 0, larg, alt);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const x = larg / 2, cabe = larg * 0.88;
  if (t < rola) {
    const z = Math.min(1.35, Math.max(0.62, alt / 720)), altura = (l) => (l.titulo ? 132 : l.papel ? 50 : 36) * z;
    const total = linhas.reduce((s, l) => s + altura(l), 0);
    let y = alt - (t / rola) * (total + alt);
    for (const l of linhas) {
      const h = altura(l), base = y + h - (l.titulo ? 30 : 18) * z; y += h; // o título fica um pouco mais longe dos nomes
      if (base < -40 || base > alt + 40) continue;
      c.globalAlpha = Math.min(1, Math.max(0, Math.min(base, alt - base) / (alt * 0.14))); // some perto das bordas
      if (l.titulo) { c.fillStyle = '#f2cc5c'; c.font = `600 ${52 * z}px ${TITULO}`; }
      else if (l.papel) { c.fillStyle = '#d9a9a0'; c.font = `500 ${17 * z}px ${TEXTO}`; }
      else { c.fillStyle = '#f6ecd8'; c.font = `700 ${25 * z}px ${TEXTO}`; }
      c.fillText(l.titulo ?? l.papel ?? l.nome, x, base, cabe);
    }
    c.globalAlpha = 1;
    return;
  }
  const q = t - rola, letra = Math.min(76, larg * 0.07, alt * 0.14);
  if (q < FINAL.some + 700) {
    // cada pedaço já nasce no lugar que terá na frase inteira
    c.fillStyle = '#f6ecd8'; c.font = `600 ${letra}px ${TITULO}`; c.textAlign = 'left';
    let px = x - c.measureText(PROMESSA.map(([, texto]) => texto).join('')).width / 2, antes = '';
    for (const [em, texto] of PROMESSA) {
      c.globalAlpha = Math.min(suave(trecho(q, em, 260)), 1 - trecho(q, FINAL.some, 700));
      c.fillText(texto, px + c.measureText(antes).width, alt / 2); antes += texto;
    }
    c.globalAlpha = 1; c.textAlign = 'center';
  }
  if (q < FINAL.agora) return;
  const d = q - FINAL.agora, bate = calma ? 1 : suave(trecho(d, 0, 170)), treme = calma || d > 700 ? 0 : (1 - d / 700) * 9;
  c.save(); c.translate(x + Math.sin(d / 17) * treme, alt / 2 + Math.cos(d / 13) * treme);
  const raio = Math.hypot(larg, alt), luz = c.createRadialGradient(0, 0, 0, 0, 0, raio * 0.6); luz.addColorStop(0, '#c8323a'); luz.addColorStop(1, '#3a0d14');
  c.fillStyle = luz; c.fillRect(-larg, -alt, larg * 2, alt * 2);
  c.fillStyle = 'rgba(242,204,92,.14)'; // raios que saem do meio
  for (let i = 0; i < 14; i++) { const a = (i * Math.PI) / 7 + (calma ? 0 : d / 9000); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * raio, Math.sin(a) * raio); c.lineTo(Math.cos(a + 0.2) * raio, Math.sin(a + 0.2) * raio); c.fill(); }
  c.fillStyle = '#f6ecd8'; c.font = `600 ${letra * 0.9}px ${TITULO}`; c.fillText('...e será', 0, -letra * 1.25, cabe);
  const k = 2.6 - 1.6 * bate; c.scale(k, k); c.font = `700 ${letra * 2.3}px ${TITULO}`; c.lineJoin = 'round'; c.lineWidth = letra * 0.22; c.strokeStyle = '#4a0f16'; c.strokeText('AGORA!', 0, letra * 0.45, cabe); c.fillStyle = '#f7cf63'; c.fillText('AGORA!', 0, letra * 0.45, cabe);
  c.restore();
  if (!calma && d < 260) { c.fillStyle = `rgba(255,246,220,${0.75 * (1 - d / 260)})`; c.fillRect(0, 0, larg, alt); }
}

// ---------- teatro ----------
function teatroFundo(c, larg, alt, chao, agora) {
  c.fillStyle = '#3a0d14'; c.fillRect(0, 0, larg, alt);
  for (let x = -20; x < larg; x += 54) { c.fillStyle = 'rgba(120,28,38,.55)'; c.fillRect(x, 0, 27, chao); }
  // palco de madeira, com a luz caindo no meio
  c.fillStyle = '#54301d'; c.fillRect(0, chao - 26, larg, alt); c.fillStyle = '#7b4a2a'; c.fillRect(0, chao - 26, larg, 4);
  c.fillStyle = 'rgba(255,226,160,.16)'; c.beginPath(); c.ellipse(larg / 2, chao - 2, Math.min(larg * 0.45, 420), 20, 0, 0, Math.PI * 2); c.fill();
  // refletores que passeiam devagar
  const pe = Math.min(larg * 0.36, 330);
  for (const [s, fase] of [[-1, 0], [1, 2.1]]) {
    const ox = larg / 2 + s * larg * 0.36, alvo = larg / 2 - s * 30 + Math.sin(agora / 2600 + fase) * 60;
    c.fillStyle = 'rgba(255,226,160,.11)'; c.beginPath(); c.moveTo(ox - 14, 0); c.lineTo(ox + 14, 0); c.lineTo(alvo + pe / 2, chao); c.lineTo(alvo - pe / 2, chao); c.fill();
  }
}
// Cortina de veludo: k = 0 fechada, 1 aberta. O babado de cima não se mexe.
function cortina(c, larg, alt, chao, k, agora) {
  const beira = Math.max(26, larg * 0.075), w = larg / 2 + 2 + (beira - larg / 2) * k, dobras = 9, d = w / dobras, fim = chao + 6;
  for (const s of [0, 1]) {
    c.save(); if (s) { c.translate(larg, 0); c.scale(-1, 1); }
    c.fillStyle = '#a3212d'; c.fillRect(0, 0, w, fim); // evita frestas entre as dobras
    for (let i = 0; i < dobras; i++) {
      const balanca = Math.sin(agora / 900 + i) * 1.5 * (1 - k * 0.6);
      c.fillStyle = i % 2 ? '#a3212d' : '#c8323a'; c.beginPath(); c.moveTo(i * d, 0); c.lineTo((i + 1) * d + 0.5, 0); c.lineTo((i + 1) * d + 0.5 + balanca, fim); c.lineTo(i * d + balanca, fim); c.fill();
      c.fillStyle = 'rgba(60,8,16,.28)'; c.fillRect(i * d + d * 0.72, 0, d * 0.28, fim);
    }
    c.fillStyle = '#e8b23a'; c.fillRect(0, fim - 9, w, 5);
    c.restore();
  }
  // babado com franja dourada
  const n = Math.max(5, Math.round(larg / 130)), g = larg / n, h = Math.min(46, alt * 0.06);
  for (let i = 0; i < n; i++) {
    c.fillStyle = '#e8b23a'; c.beginPath(); c.ellipse(i * g + g / 2, h * 0.42, g / 2 + 1, h * 0.72 + 4, 0, 0, Math.PI); c.fill();
    c.fillStyle = i % 2 ? '#b32834' : '#c8323a'; c.beginPath(); c.ellipse(i * g + g / 2, h * 0.42, g / 2 + 1, h * 0.72, 0, 0, Math.PI); c.fill();
  }
  c.fillStyle = '#8f1c27'; c.fillRect(0, 0, larg, h * 0.45);
  // luzinhas da ribalta
  const m = Math.floor(larg / 46);
  for (let i = 0; i <= m; i++) { const x = (larg - m * 46) / 2 + i * 46; c.fillStyle = 'rgba(255,226,160,.25)'; c.beginPath(); c.arc(x, chao + 14, 9, 0, Math.PI * 2); c.fill(); c.fillStyle = '#ffe2a0'; c.beginPath(); c.arc(x, chao + 14, 4, 0, Math.PI * 2); c.fill(); }
}
function microfone(c, x, topo) {
  c.strokeStyle = '#1c1412'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, topo + 6); c.lineTo(x + 7, topo); c.stroke();
  c.fillStyle = '#1c1412'; c.beginPath(); c.ellipse(x, 0, 13, 4, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#8d9490'; c.beginPath(); c.arc(x + 9, topo - 2, 6, 0, Math.PI * 2); c.fill();
}
function quadro(c, foto, x, y, lado) {
  const k = lado / Math.max(foto.naturalWidth, foto.naturalHeight), w = foto.naturalWidth * k, h = foto.naturalHeight * k;
  c.fillStyle = '#b8892e'; c.fillRect(x - w / 2 - 8, y - h / 2 - 8, w + 16, h + 16); c.fillStyle = '#f2cc5c'; c.fillRect(x - w / 2 - 5, y - h / 2 - 5, w + 10, h + 10);
  c.fillStyle = '#1d070b'; c.fillRect(x - w / 2, y - h / 2, w, h); c.drawImage(foto, x - w / 2, y - h / 2, w, h);
}

function confete(c, t) {
  if (t < 0 || t > 5200) return;
  for (let i = 0; i < 70; i++) {
    const vai = t / 1000 - (i % 7) * 0.05; if (vai < 0) continue;
    const x = Math.sin(i * 12.9) * 175 * Math.min(1, vai * 1.6) + Math.sin(vai * 3 + i) * 8;
    const y = -120 - Math.abs(Math.cos(i * 7.7)) * 170 * Math.sin(Math.min(1, vai * 1.2) * Math.PI / 2) + 95 * Math.max(0, vai - 0.6) ** 1.25;
    if (y > 0) continue;
    c.save(); c.translate(x, y); c.rotate(vai * 4 + i); c.fillStyle = CORES[i % 5]; c.fillRect(-3.5, -2, 7, 4 * Math.abs(Math.cos(vai * 5 + i)) + 0.5); c.restore();
  }
}
function boneco(c, av, x, y, k, extra = {}) {
  c.save(); c.translate(x, y); c.scale(k, k); desenharAvatar(c, av, 0, 0, { escala: 4, t: calma ? 0 : performance.now(), semente: x / 50, ...extra }); c.restore();
}
function estrela(c, x, y, r) {
  c.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.fillStyle = '#f2cc5c'; c.fill(); c.strokeStyle = '#c9932a'; c.lineWidth = 2; c.stroke();
}
function papel(c, x, y, w, h, texto, giro = 0) {
  c.save(); c.translate(x, y); c.rotate(giro);
  c.fillStyle = '#fff8e8'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 2); c.fill();
  if (texto) { c.fillStyle = '#123829'; c.font = `700 ${h * 0.5}px "DM Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(texto, 0, 1, w - 8); }
  c.restore();
}

// ---------- quem venceu ----------
function pedestal(c, x, k, brota, trofeu) { // vencedor que não é da vila (um meme, uma dupla)
  c.save(); c.translate(x, 0); c.scale(k, k);
  c.fillStyle = '#7b4a2a'; c.fillRect(-34, -62, 68, 62); c.fillStyle = '#9a6238'; c.fillRect(-40, -70, 80, 10);
  desenharTrofeu(c, 0, -70, 0.85 * brota, trofeu); c.restore();
}
const naBeira = (agora, i = 0) => Math.abs(Math.sin(agora / 420 + i)) * -3; // o balancinho de quem está feliz
function sozinho(c, t, { avatar, foto }, agora, trofeu) {
  const k = quique(trecho(t, 0, 900)), anda = trecho(t, 0, 1000), px = foto ? 74 : 0;
  if (foto) { c.save(); c.translate(avatar ? -78 : -62, -132); c.scale(k, k); quadro(c, foto, 0, 0, avatar ? 138 : 165); c.restore(); }
  if (!avatar) { pedestal(c, px + 22, 1, k, trofeu); return; }
  boneco(c, avatar, px + (1 - suave(anda)) * 190, anda === 1 ? naBeira(agora) : 0, 1.6, { trofeu, fase: anda < 1 ? agora / 90 : 0 });
  microfone(c, px - 34, -78);
}
// Lado a lado, cada um com a sua foto em cima. largura: quanto cabe na tela.
function empatados(c, t, gente, agora, largura, trofeu) {
  const n = gente.length, vaga = Math.min(largura / n, 190), k = Math.min(1.12, vaga / 118), lado = Math.min(vaga - 20, 98);
  gente.forEach(({ avatar, foto }, i) => {
    const x = (i - (n - 1) / 2) * vaga, dt = t - i * 450, brota = quique(trecho(dt, 0, 900)), anda = trecho(dt, 0, 1000); if (dt < 0) return;
    if (foto) { c.save(); c.translate(x, -112 * k - 14 - lado / 2); c.scale(brota, brota); quadro(c, foto, 0, 0, lado); c.restore(); }
    const px = x - 6 * k; // o troféu erguido pesa para a direita
    if (avatar) boneco(c, avatar, px + (1 - suave(anda)) * 190, anda === 1 ? naBeira(agora, i) : 0, k, { trofeu, fase: anda < 1 ? agora / 90 : 0 });
    else pedestal(c, x, k * 0.72, brota, trofeu);
  });
}

// ---------- o envelope ----------
// Em ms desde o começo da cena: o lacre quebra, a aba gira para trás, o envelope desce
// e deixa o cartão no ar, e o cartão vira. O nome fica de frente em VENCEU.
const LACRE = 1500, ABA = 1800, SAI = 2500, VIRA = VENCEU - 280;
const EW = 190, EH = 122, CW = 168, CH = 104; // tamanho do envelope e do cartão
const forma = (c, cor, ...pontos) => { c.beginPath(); for (const [x, y] of pontos) c.lineTo(x, y); c.closePath(); c.fillStyle = cor; c.fill(); };
// Escreve no maior tamanho que couber; nome comprido vira duas linhas.
function nomeNoCartao(c, nome) {
  const medida = (texto, corpo) => { c.font = `700 ${corpo}px ${TITULO}`; return c.measureText(texto).width; };
  let linhas = [nome]; const cabe = CW - 34, palavras = nome.split(' ');
  if (medida(nome, 24) > cabe && palavras.length > 1) { // corta onde as duas linhas ficam mais parecidas
    const cortes = palavras.slice(1).map((_, i) => [palavras.slice(0, i + 1).join(' '), palavras.slice(i + 1).join(' ')]);
    linhas = cortes.reduce((a, b) => (Math.max(...b.map((l) => medida(l, 24))) < Math.max(...a.map((l) => medida(l, 24))) ? b : a));
  }
  const maior = Math.max(...linhas.map((l) => medida(l, 24))), corpo = Math.max(11, Math.min(linhas.length > 1 ? 27 : 34, (24 * cabe) / maior));
  c.font = `700 ${corpo}px ${TITULO}`; c.fillStyle = '#123829'; c.textAlign = 'center'; c.textBaseline = 'middle';
  linhas.forEach((l, i) => c.fillText(l, 0, (i - (linhas.length - 1) / 2) * corpo * 1.05 + 1, cabe));
}
function envelope(c, t, nome, some, trofeu) {
  const aba = suave(trecho(t, ABA, 650)), desce = suave(trecho(t, SAI, 900)), vira = suave(trecho(t, VIRA, 560));
  const chega = quique(trecho(t, 0, 600)), nervoso = t < LACRE ? Math.sin(t / 22) * Math.min(3.5, t / 380) : 0;
  const fora = suave(trecho(t, some - 260, 260)); // o cartão sai de cena
  c.save(); c.translate(nervoso, -112); c.rotate(nervoso * 0.008); c.scale(chega, chega);

  // O envelope tem quatro camadas: a aba aberta e o forro ficam ATRÁS do cartão; o bolso
  // da frente e a aba fechada, na FRENTE. É isso que faz o cartão parecer estar dentro.
  const caido = desce * desce * 150, some1 = 1 - trecho(t, SAI + 350, 500);
  // a aba gira na dobra: a altura vai de 1 (fechada) a -1 (aberta), e passa por 0 de perfil
  const giro = Math.cos(aba * Math.PI), desenharAba = () => {
    const ponta = -EH / 2 + 74 * giro * (giro < 0 ? 0.92 : 1);
    forma(c, giro > 0 ? '#f2cc5c' : '#a3212d', [-EW / 2, -EH / 2], [EW / 2, -EH / 2], [9, ponta - 5 * giro], [-9, ponta - 5 * giro]);
    if (giro > 0) { c.fillStyle = `rgba(90,56,10,${0.35 * (1 - giro)})`; c.fill(); }
    c.strokeStyle = '#b8892e'; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
  };
  const camada = (faz) => { if (some1 <= 0) return; c.save(); c.globalAlpha = some1; c.translate(0, caido); c.rotate(desce * 0.1); faz(); c.restore(); };
  camada(() => {
    if (giro <= 0) desenharAba();
    c.fillStyle = '#8f1c27'; c.beginPath(); c.roundRect(-EW / 2, -EH / 2, EW, EH, 5); c.fill(); // o forro
  });

  // o cartão: parado no ar enquanto o envelope desce; cresce, treme e vira
  if (aba > 0.3) {
    const perto = suave(trecho(t, SAI + 500, 700)), k = (1 + 0.32 * perto) * (1 - fora), lado = Math.cos(vira * Math.PI);
    const ansia = t > SAI + 1200 && t < VIRA ? Math.sin(t / 20) * 1.6 : 0;
    c.save(); c.translate(ansia, 4 - 16 * desce - 90 * fora); c.scale(k * Math.max(0.02, Math.abs(lado)), k);
    if (perto) { c.fillStyle = `rgba(0,0,0,${0.22 * perto})`; c.beginPath(); c.roundRect(-CW / 2 + 4, -CH / 2 + 6, CW, CH, 5); c.fill(); }
    c.fillStyle = lado > 0 ? '#1d5a41' : '#fff8e8'; c.beginPath(); c.roundRect(-CW / 2, -CH / 2, CW, CH, 5); c.fill();
    c.strokeStyle = '#e8b23a'; c.lineWidth = 2; c.strokeRect(-CW / 2 + 7, -CH / 2 + 7, CW - 14, CH - 14);
    if (lado > 0) desenharTrofeu(c, 0, 36, 0.5, trofeu); else nomeNoCartao(c, nome);
    c.restore();
  }

  camada(() => {
    forma(c, '#e8b23a', [-EW / 2, -EH / 2], [0, 6], [EW / 2, -EH / 2], [EW / 2, EH / 2], [-EW / 2, EH / 2]); // o bolso
    c.strokeStyle = '#b8892e'; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
    c.beginPath(); c.moveTo(-EW / 2, EH / 2); c.lineTo(-8, 2); c.moveTo(EW / 2, EH / 2); c.lineTo(8, 2); c.stroke();
    if (giro > 0) desenharAba();
  });
  // o lacre de cera: inteiro, depois duas metades que caem para os lados
  const q = trecho(t, LACRE, 800);
  if (q < 1) for (const s of [-1, 1]) {
    c.save(); c.globalAlpha = 1 - q * q; c.translate(s * 46 * q, 12 - 34 * q + 130 * q * q); c.rotate(s * q * 2.4);
    forma(c, '#c8323a', ...Array.from({ length: 13 }, (_, i) => { const a = -Math.PI / 2 + (i / 12) * Math.PI, r = 15 + (i % 2) * 1.6; return [s * Math.cos(a) * r, Math.sin(a) * r]; }), [3, 8], [-3, 2], [3, -6]); // a rachadura é a mesma dos dois lados: juntas, as metades se encaixam
    c.restore();
  }
  c.restore();
}

// ---------- as cenas ----------
const CENAS = {
  // Só o Armando esperando.
  espera(c, t, cena, agora) { boneco(c, AVATAR_PADRAO, 0, 0, 1.85, { fase: 0, porta: agora % 6000 < 500 ? Math.sin((agora % 6000) / 500 * Math.PI) * 0.25 : 0 }); },

  // Só o teatro: quem aparece são os indicados, em HTML.
  vazio() {},
  // O Armando abre a cerimônia com o troféu na mão.
  mestre(c, t, cena, agora) { boneco(c, AVATAR_PADRAO, 0, Math.abs(Math.sin(agora / 900)) * -2, 1.75, { trofeu: true }); },

  // O envelope se abre, o cartão vira e mostra o nome; aí quem venceu sobe ao palco
  // com o troféu e fica ali, no microfone, pelo tempo que o discurso durar. No empate,
  // o cartão segura o suspense e cada um entra na sua vez.
  vencedor(c, t, { vencedores, trofeu = true }, agora, largura) {
    const n = vencedores.length, inicio = VENCEU + (n > 1 ? EMPATE : CARTAO);
    const festa = () => confete(c, t - (n > 1 ? inicio : VENCEU));
    if (t < inicio) { festa(); envelope(c, t, n > 1 ? 'EMPATE!' : vencedores[0].nome, inicio, trofeu); return; } // o confete passa por trás do cartão, para dar para ler
    if (n > 1) empatados(c, t - inicio, vencedores, agora, largura, trofeu); else sozinho(c, t - inicio, vencedores[0], agora, trofeu);
    festa();
  },

  // Os nomes giram e caem no gorro; ele chacoalha; sobe um papel dobrado.
  gorro(c, t, { nomes, tirou, abertoEm }, agora) {
    const mexe = t > 2900 && t < 3900 ? Math.sin(t / 40) * 0.09 : 0, sobe = quique(trecho(t, 3900, 900));
    c.save(); c.scale(1.12, 1.12); c.rotate(mexe);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, 0, 60, 7, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#6b1a20'; c.beginPath(); c.ellipse(0, -98, 54, 11, 0, 0, Math.PI * 2); c.fill();
    nomes.forEach((nome, i) => {
      const k = trecho(t, 300 + i * 80, 1700); if (k >= 1) return;
      const giro = (i / nomes.length) * Math.PI * 2 + k * 6, r = 140 * (1 - k * k);
      papel(c, Math.cos(giro) * r, -165 + 62 * k * k + Math.sin(giro) * r * 0.3, 62, 18, nome, Math.sin(giro) * 0.12);
    });
    if (t > 3900) {
      const abre = abertoEm ? suave(trecho(agora, abertoEm, 450)) : 0;
      papel(c, 0, -98 - 58 * sobe + Math.sin(agora / 500) * 2, 40 + 130 * abre, 28 + 16 * abre, abre > 0.7 ? tirou : '');
      if (!abre && sobe > 0.5) { c.fillStyle = '#c8323a'; c.beginPath(); c.arc(0, -98 - 58 * sobe + Math.sin(agora / 500) * 2, 5, 0, Math.PI * 2); c.fill(); }
    }
    c.fillStyle = '#c8323a'; c.beginPath(); c.moveTo(-54, -92); c.lineTo(54, -92); c.bezierCurveTo(50, -40, 40, -4, 6, -2); c.bezierCurveTo(-30, 0, -46, -40, -54, -92); c.fill();
    c.fillStyle = '#a82630'; c.beginPath(); c.moveTo(54, -92); c.bezierCurveTo(50, -40, 40, -4, 6, -2); c.bezierCurveTo(26, -24, 32, -56, 32, -92); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-62, -98, 124, 21, 10); c.fill();
    c.beginPath(); c.arc(52, -10, 11, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#c8323a'; c.lineWidth = 7; c.beginPath(); c.moveTo(10, -6); c.lineTo(42, -9); c.stroke();
    c.restore();
    if (abertoEm) confete(c, agora - abertoEm);
  },

  // Fechado: quem entrega ao lado da caixa. Aberto: solta a fita, levanta a
  // tampa, o conteúdo sobe e quem ganhou entra correndo.
  abertura(c, t, { de, emb, aberto, foto, para, temCarta }, agora) {
    if (de) boneco(c, de, -122, 0, 1.15);
    if (!emb) { estrela(c, 0, -60, 40); if (!aberto) return; }
    const a = emb ? EMBRULHO.formato[emb.formato].a * 1.25 : 80;
    const e = !aberto ? undefined : {
      laco: 1 - trecho(t, 100, 300), fitaH: 1 - trecho(t, 400, 300), fitaV: 1 - trecho(t, 600, 300), papel: 1, tampa: 1 - suave(trecho(t, 950, 650)),
    };
    const sai = aberto ? suave(trecho(t, 1500, 750)) : 0;
    const conteudo = () => {
      if (!sai) return;
      const lado = 128 * (0.3 + 0.7 * sai), y = -a + 30 - (30 + 14) * sai;
      if (foto) { const k = (0.3 + 0.7 * sai) * Math.min(185 / foto.naturalWidth, (248 - a) / foto.naturalHeight), w = foto.naturalWidth * k, h = foto.naturalHeight * k; c.drawImage(foto, -w / 2, y - h, w, h); }
      else if (temCarta) {
        c.fillStyle = '#fff8e8'; c.fillRect(-lado / 2, y - lado * 0.66, lado, lado * 0.66); c.strokeStyle = '#d3c3a2'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(-lado / 2, y - lado * 0.66); c.lineTo(0, y - lado * 0.26); c.lineTo(lado / 2, y - lado * 0.66); c.stroke();
        c.fillStyle = '#c8323a'; c.beginPath(); c.arc(0, y - lado * 0.26, 8, 0, Math.PI * 2); c.fill();
      }
    };
    if (emb) {
      if (sai < 1) conteudo();
      const balanca = !aberto && agora % 2400 < 350 ? Math.sin(agora / 22) * 0.03 : 0;
      c.save(); c.rotate(balanca); c.scale(1.25, 1.25); desenharPresente(c, emb, 0, 0, e); c.restore();
      if (sai === 1) conteudo();
    }
    if (aberto && para) { const k = trecho(t, 2300, 700); if (k > 0) boneco(c, para, 260 - 122 * k, k === 1 ? Math.abs(Math.sin(agora / 260)) * -6 : 0, 1.15, { dir: -1, fase: k < 1 ? agora / 90 : 0 }); }
    if (aberto) confete(c, t - 2300);
  },
};
