// BANCADA — onde o presente é montado, passo a passo, com a Gavetinha.
//
// A cena inteira depende de uns poucos números de 0 a 1 em "v" (tampa, papel,
// fita...). Animar é só levar um número até o alvo; o desenho lê os números e
// se vira. Por isso dá para trocar o papel no meio da animação sem bagunçar.

import { EMBRULHO, normalizarEmbrulho, embrulhoAleatorio, desenharPresente, avancoPapel } from './presente.js';
import { montarOpcoes, pintarOpcoes, prepararCanvas } from './opcoes.js';
import { desenharGavetinha, desenharBraco } from './gavetinha.js';
import { desenharAvatar } from './avatar.js';

const $ = (id) => document.getElementById(id);
const PASSOS = [
  { titulo: 'Escolha a caixa', parte: 'caixa' },
  { titulo: 'O que vai dentro?', parte: 'dentro' },
  { titulo: 'Embrulhe', parte: 'embrulho' },
  { titulo: 'Amarre a fita', parte: 'fita' },
];
const CENA = { l: 430, a: 330 }, CAIXA = { x: 238, y: 262, k: 1.25 }, AJUDANTE = { x: 82, y: 262, k: 1.45 };

// ---------- animação ----------
const suave = (k) => k * k * (3 - 2 * k);
const cai = (k) => k * k;
const elastico = (k) => (k >= 1 ? 1 : 1 + 2 ** (-9 * k) * Math.sin((k * 9 - 0.75) * 2.1));

class Animador {
  #fila = [];
  constructor(valores) { this.v = valores; this.rapido = matchMedia('(prefers-reduced-motion: reduce)').matches; }
  por(nome, valor) { this.#fila = this.#fila.filter((a) => a.nome !== nome); this.v[nome] = valor; }
  // leva v[nome] até "alvo" em "ms", começando daqui a "espera"
  ir(nome, alvo, ms, espera = 0, curva = suave) {
    if (this.rapido) { ms = 1; espera = 0; }
    this.#fila = this.#fila.filter((a) => a.nome !== nome);
    this.#fila.push({ nome, alvo, ms, curva, inicio: performance.now() + espera });
  }
  ativo(nome) { return this.#fila.some((a) => a.nome === nome && a.de !== undefined); }
  passo(agora) {
    this.#fila = this.#fila.filter((a) => {
      if (agora < a.inicio) return true;
      a.de ??= this.v[a.nome];
      const k = Math.min(1, (agora - a.inicio) / a.ms);
      this.v[a.nome] = k === 1 ? a.alvo : a.de + (a.alvo - a.de) * a.curva(k);
      return k < 1;
    });
  }
}

// ---------- imagem escolhida ----------
// A foto é redesenhada pequena aqui mesmo antes de subir: fica leve, perde
// dados escondidos (como o local da foto) e mantém o fundo transparente do PNG.
const MAX_IMAGEM = 150000;
async function prepararImagem(arquivo) {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await carregar(url);
    for (const lado of [360, 280, 200, 140, 90]) {
      const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      // navegador sem WebP (alguns iPhones) devolve PNG sozinho, que também serve
      const dados = cv.toDataURL('image/webp', 0.85);
      if (dados.length <= MAX_IMAGEM) return dados;
    }
    throw new Error('imagem grande demais');
  } finally { URL.revokeObjectURL(url); }
}
function carregar(src) {
  return new Promise((ok, falha) => {
    const img = new Image();
    img.onload = () => (img.naturalWidth ? ok(img) : falha(new Error('imagem vazia')));
    img.onerror = () => falha(new Error('imagem inválida'));
    img.src = src;
  });
}

// ---------- a bancada ----------
let encerrar = null;
export function fecharBancada() { encerrar?.(null); }

// dados: resposta de api.meuPresente(). salvar(presente) devolve { ok, erro }.
// Resolve com o embrulho pronto, 'mudou', ou null se a pessoa desistir.
export function abrirBancada(dados, avatar, salvar) {
  fecharBancada();
  return new Promise((resolver) => {
    const emb = dados.embrulho ? normalizarEmbrulho(dados.embrulho) : embrulhoAleatorio();
    const v = { caixa: 0, dentro: 0, tampa: 0, papel: 0, fitaV: 0, fitaH: 0, laco: 0, armario: 0, porta: 0, voo: 0 };
    const anim = new Animador(v);
    let passo = 0, imagem = dados.imagem ?? null, foto = null, vivo = true, ocupado = false, leitura = 0;
    const maos = [{ x: 60, y: 235 }, { x: 110, y: 235 }];

    encerrar = (resultado) => { vivo = false; encerrar = null; observador.disconnect(); resolver(resultado); };

    // ----- controles -----
    $('bancada-para').textContent = `Para ${dados.para.nome}`;
    $('bancada-mudou').hidden = !dados.mudou;
    $('presente-mensagem').value = dados.mensagem ?? '';
    $('presente-imagem').value = '';
    mostrarFoto();
    if (imagem) carregar(imagem).then((i) => { foto = i; mostrarFoto(); }).catch(() => { imagem = null; mostrarFoto(); });

    const miniaturas = () => pintarOpcoes(EMBRULHO, emb, (c, e) => {
      c.scale(0.48, 0.48);
      desenharPresente(c, e, 62, 134, passo === 0 ? { tampa: 1, papel: 0, fitaV: 0, fitaH: 0, laco: 0 } : passo === 2 ? { tampa: 1, papel: 1, fitaV: 0, fitaH: 0, laco: 0 } : undefined);
    });
    montarOpcoes(EMBRULHO, emb, (parte) => { miniaturas(); refazer(parte); });

    function mostrarFoto() {
      $('presente-imagem-nome').textContent = foto || imagem ? 'Trocar imagem' : 'Escolher imagem';
      $('presente-imagem-tirar').hidden = !imagem;
    }
    const temAlgo = () => !!imagem || !!$('presente-mensagem').value.trim();

    $('presente-imagem').onchange = async (ev) => {
      const arquivo = ev.target.files[0]; ev.target.value = '';
      if (!arquivo) return;
      const vez = ++leitura;
      $('bancada-erro').textContent = '';
      try {
        const nova = await prepararImagem(arquivo), pronta = await carregar(nova);
        if (!vivo || vez !== leitura) return;
        imagem = nova; foto = pronta; mostrarFoto();
        anim.por('dentro', 0); if (passo === 1) anim.ir('dentro', 1, 600, 0, elastico);
      } catch (e) { console.warn(e); if (vivo) $('bancada-erro').textContent = 'Não consegui abrir essa imagem. Tente um PNG ou JPG.'; }
    };
    $('presente-imagem-tirar').onclick = () => { leitura++; imagem = foto = null; mostrarFoto(); };

    // ----- passos -----
    // Repete só o pedaço da montagem que a escolha afeta.
    function refazer(parte) {
      if (parte === 'formato') { anim.por('caixa', 0.6); anim.ir('caixa', 1, 700, 0, elastico); }
      if (parte === 'papel' || parte === 'estampa') { anim.por('papel', 0); anim.ir('papel', 1, 900); }
      if (parte === 'fita') amarrar(0);
    }
    function amarrar(espera) {
      for (const n of ['fitaV', 'fitaH', 'laco']) anim.por(n, 0);
      anim.ir('fitaV', 1, 480, espera); anim.ir('fitaH', 1, 480, espera + 480); anim.ir('laco', 1, 900, espera + 1000, elastico);
    }
    function irPara(n) {
      const indo = n > passo; passo = n;
      $('bancada-passo').textContent = `${n + 1} de ${PASSOS.length}`;
      $('bancada-titulo').textContent = PASSOS[n].titulo;
      for (const p of PASSOS) $(`parte-${p.parte}`).hidden = p !== PASSOS[n];
      $('bancada-voltar').textContent = n ? 'Voltar' : 'Sair';
      $('bancada-seguir').textContent = n === PASSOS.length - 1 ? 'Guardar no armário' : 'Continuar';
      $('bancada-erro').textContent = '';
      $('bancada-painel').scrollTop = 0;
      miniaturas();

      if (n < 3) for (const f of ['laco', 'fitaH', 'fitaV']) anim.ir(f, 0, 200);
      if (n < 2) { anim.ir('papel', 0, 350); anim.ir('tampa', 0, 500, 200); }
      if (n === 0) anim.ir('dentro', 0, 250);
      if (n === 1) anim.ir('dentro', 1, 600, indo ? 0 : 500, indo ? elastico : suave);
      if (n === 2) {
        if (indo) { anim.ir('dentro', 2, 450, 0, cai); anim.ir('tampa', 1, 550, 480); anim.ir('papel', 1, 1000, 1100); }
        else anim.ir('papel', 1, 1);
      }
      if (n === 3) {
        for (const [f, alvo] of [['dentro', 2], ['tampa', 1], ['papel', 1]]) anim.ir(f, alvo, 200);
        amarrar(250);
      }
    }

    $('bancada-voltar').onclick = () => { if (!ocupado) passo ? irPara(passo - 1) : encerrar(null); };
    $('bancada-seguir').onclick = async () => {
      if (ocupado) return;
      if (passo === 1 && !temAlgo()) { $('bancada-erro').textContent = 'Ponha uma imagem ou escreva uma mensagem.'; return; }
      if (passo < PASSOS.length - 1) { irPara(passo + 1); return; }
      ocupado = true; $('bancada-seguir').disabled = $('bancada-voltar').disabled = true;
      try {
        const r = await salvar({ embrulho: emb, imagem, mensagem: $('presente-mensagem').value.trim(), para: dados.para.id });
        if (!vivo) return;
        if (r.erro === 'mudou') { encerrar('mudou'); return; }
        if (!r.ok) throw new Error(r.erro);
        await guardar();
        if (vivo) encerrar({ ...emb });
      } catch (e) {
        console.error(e);
        if (vivo) $('bancada-erro').textContent = 'Não consegui salvar. Tente de novo.';
      } finally { ocupado = false; $('bancada-seguir').disabled = $('bancada-voltar').disabled = false; }
    };

    // O armário da pessoa entra em cena, abre as portas e engole o presente.
    async function guardar() {
      anim.ir('armario', 1, 600); anim.ir('porta', 1, 350, 600); anim.ir('voo', 1, 800, 950);
      await new Promise((r) => setTimeout(r, anim.rapido ? 300 : 1800));
      anim.ir('porta', 0, 300);
      await new Promise((r) => setTimeout(r, anim.rapido ? 200 : 700));
    }

    // ----- desenho -----
    const canvas = $('bancada-tela');
    let c, larg, alt;
    const medir = () => { larg = canvas.clientWidth; alt = canvas.clientHeight; if (larg && alt) c = prepararCanvas(canvas, larg, alt); };
    const observador = new ResizeObserver(medir);
    observador.observe(canvas); medir();

    const quadro = (agora) => {
      if (!vivo) return;
      anim.passo(agora);
      if (c) desenhar(agora);
      requestAnimationFrame(quadro);
    };

    function desenhar(t) {
      const { l, a } = EMBRULHO.formato[emb.formato], { x, y, k } = CAIXA;
      const z = Math.min(larg / CENA.l, alt / CENA.a), ox = (larg - CENA.l * z) / 2, oy = alt - CENA.a * z;
      c.save();
      c.fillStyle = '#2c5a48'; c.fillRect(0, 0, larg, alt);
      c.translate(ox, oy); c.scale(z, z);
      pintarFundo(c, ox / z, oy / z, emb);

      const topo = y - a * k; // borda de cima da caixa, em coordenadas da cena
      desenharGavetinha(c, AJUDANTE.x, AJUDANTE.y, { escala: AJUDANTE.k, t, olhar: { x, y: topo + 20 } });

      if (v.armario > 0) desenharAvatarGrande(t);
      if (v.voo < 1) {
        c.save();
        // na hora de guardar, o presente faz um arco e encolhe até as portas
        c.translate(x + (355 - x) * v.voo, y + (218 - y) * v.voo - Math.sin(v.voo * Math.PI) * 90);
        const kk = k * (1 - v.voo * 0.86) * (0.4 + 0.6 * v.caixa);
        c.scale(kk, kk * (v.voo ? 1 : 0.9 + 0.1 * v.caixa));
        desenharPresente(c, emb, 0, 0, { ...v, dentro: v.dentro > 0 ? desenharConteudo(t) : null });
        c.restore();
      }
      if (v.papel > 0 && v.papel < 1) { // o rolo de papel correndo pela caixa
        const rx = x + (-5.5 - l / 2 - 8 + avancoPapel(emb, v.papel)) * k, p = EMBRULHO.papel[emb.papel];
        c.fillStyle = p.sombra; c.beginPath(); c.roundRect(rx - 7, topo - 16, 15, a * k + 20, 6); c.fill();
        c.fillStyle = p.cor; c.beginPath(); c.roundRect(rx - 7, topo - 16, 9, a * k + 20, 5); c.fill();
      }
      moverMaos(t, x, y, k, l, a, topo);
      for (const [i, s] of [[0, -1], [1, 1]]) desenharBraco(c, { x: AJUDANTE.x + s * 32, y: AJUDANTE.y - 58 }, maos[i], 1.15);
      c.restore();
    }

    // Imagem e carta: flutuam sobre a caixa (dentro = 1) e descem (dentro = 2).
    const desenharConteudo = (t) => (c2, borda) => {
      const surge = Math.min(1, v.dentro), desce = Math.max(0, v.dentro - 1);
      const cy = borda - 40 + (1 - surge) * -30 + Math.sin(t / 500) * 2.5 * (1 - desce) + desce * 74, formato = EMBRULHO.formato[emb.formato];
      const cabe = Math.min(1, (formato.l - 10) / 54) * (1 - desce * 0.35);
      c2.save(); c2.translate(6, cy); c2.scale(cabe * surge, cabe * surge);
      if ($('presente-mensagem').value.trim()) {
        c2.save(); if (foto) { c2.translate(17, -4); c2.rotate(0.2); }
        c2.fillStyle = '#fff8e8'; c2.strokeStyle = '#d3c3a2'; c2.lineWidth = 1; c2.beginPath(); c2.roundRect(-21, -14, 42, 28, 2); c2.fill(); c2.stroke();
        c2.beginPath(); c2.moveTo(-21, -13); c2.lineTo(0, 4); c2.lineTo(21, -13); c2.stroke();
        c2.fillStyle = '#c8323a'; c2.beginPath(); c2.arc(0, 3, 4, 0, Math.PI * 2); c2.fill(); c2.restore();
      }
      if (foto) { const e = 58 / Math.max(foto.naturalWidth, foto.naturalHeight), w = foto.naturalWidth * e, h = foto.naturalHeight * e; c2.drawImage(foto, -w / 2, -h / 2, w, h); }
      c2.restore();
    };

    function desenharAvatarGrande(t) {
      c.save(); c.translate(355 + (1 - v.armario) * 160, 268); c.scale(1.55, 1.55);
      desenharAvatar(c, avatar, 0, 0, { escala: 4, porta: v.porta, fase: v.armario < 1 ? t / 90 : 0, dir: -1 });
      c.restore();
    }

    // Cada mão persegue um alvo, que depende do que está acontecendo.
    function moverMaos(t, x, y, k, l, a, topo) {
      const meio = x - 5.5 * k, mexe = Math.sin(t / 90) * 5;
      let e = { x: 48, y: 232 + Math.sin(t / 400) * 3 }, d = { x: 122, y: 232 + Math.cos(t / 400) * 3 };
      const anda = (n) => anim.ativo(n);
      if (v.voo > 0 || v.armario > 0) { e = { x: 40, y: 150 + mexe }; d = { x: 126, y: 146 - mexe }; } // comemora
      else if (anda('laco') && v.laco < 1.5 && passo === 3) { e = { x: meio - 14 + mexe, y: topo - 14 }; d = { x: meio + 14 - mexe, y: topo - 14 }; }
      else if (anda('fitaH')) d = { x: meio + (-l / 2 + l * v.fitaH) * k, y: y - a * 0.46 * k };
      else if (anda('fitaV')) d = { x: meio, y: topo + a * k * v.fitaV };
      else if (anda('papel')) { const rx = meio + (-l / 2 - 8 + avancoPapel(emb, v.papel)) * k; e = { x: rx, y: topo + 14 }; d = { x: rx, y: y - 14 }; }
      else if (anda('tampa')) d = { x: meio + (1 - v.tampa) * (l / 2 + 62) * k, y: topo + ((1 - v.tampa) * (a - 8) - Math.sin(v.tampa * Math.PI) * 46) * k - 6 };
      for (const [m, alvo] of [[maos[0], e], [maos[1], d]]) { m.x += (alvo.x - m.x) * 0.28; m.y += (alvo.y - m.y) * 0.28; }
    }

    anim.ir('caixa', 1, 800, 150, elastico);
    irPara(0);
    requestAnimationFrame(quadro);
  });
}

function pintarFundo(c, ox, oy, emb) {
  const x0 = -ox, w = CENA.l + ox * 2;
  c.fillStyle = 'rgba(246,236,216,.06)'; for (let x = Math.floor(x0 / 40) * 40; x < x0 + w; x += 40) c.fillRect(x, -oy, 18, oy + 238);
  // prateleira com os carretéis; o da fita escolhida fica maior
  c.fillStyle = '#6e4426'; c.fillRect(x0, 74, w, 9); c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(x0, 83, w, 5);
  Object.entries(EMBRULHO.fita).forEach(([nome, f], i) => {
    const x = 34 + i * 33, r = nome === emb.fita ? 15 : 12;
    c.fillStyle = f.sombra; c.beginPath(); c.arc(x + 2, 74 - r, r, 0, Math.PI * 2); c.fill();
    c.fillStyle = f.cor; c.beginPath(); c.arc(x, 74 - r, r, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#9a6238'; c.beginPath(); c.arc(x, 74 - r, 4.5, 0, Math.PI * 2); c.fill();
  });
  Object.entries(EMBRULHO.papel).forEach(([nome, p], i) => {
    const x = 222 + i * 27, h = nome === emb.papel ? 58 : 46;
    c.fillStyle = p.sombra; c.beginPath(); c.roundRect(x, 74 - h, 17, h, 5); c.fill();
    c.fillStyle = p.cor; c.beginPath(); c.roundRect(x, 74 - h, 11, h, 5); c.fill();
  });
  // tampo da mesa
  c.fillStyle = '#b37748'; c.fillRect(x0, 238, w, 62); c.fillStyle = '#c48a58'; c.fillRect(x0, 238, w, 4);
  c.fillStyle = 'rgba(70,40,20,.18)'; for (const y of [254, 272, 288]) c.fillRect(x0, y, w, 1.5);
  c.fillStyle = '#7b4a2a'; c.fillRect(x0, 300, w, 40);
}
