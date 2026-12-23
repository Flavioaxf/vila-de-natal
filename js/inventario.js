// INVENTÁRIO — o que a pessoa guarda dentro do próprio armário.
// Aqui fica só a janela: as portas abrem, a câmera entra, as mãos reviram as
// prateleiras e puxam o que houver. O estado (o que há dentro e o que está na
// mão) mora no main.js.

import { desenharAvatar, OPCOES } from './avatar.js';
import { desenharPresente } from './presente.js';
import { prepararCanvas } from './opcoes.js';
import { EMOTES } from './emotes.js';
import { UTENSILIOS } from './utensilios.js';
import { tocar, calar } from './som.js';

const $ = (id) => document.getElementById(id);
const L = 360, A = 300;
// O roteiro, em milissegundos desde a abertura.
const ABRE = 250, ENTRA = 700, DENTRO = 1250, ACHA = 2700, FIM = 3350;
const SAIDA = 620; // guardar ou pegar: a câmera volta e as portas fecham

const limitar = (k) => Math.min(1, Math.max(0, k));
const trecho = (t, de, ate) => limitar((t - de) / (ate - de)); // em que ponto do trecho estamos, de 0 a 1
const suave = (k) => k * k * (3 - 2 * k);
const salta = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; // passa um pouco do ponto e volta

// compras: o que veio da loja, para mostrar nas prateleiras
// item: { embrulho, onde: 'dentro' | 'mao' | 'arvore' } ou null
export function abrirInventario(avatar, item, acoes, compras = []) {
  const janela = $('inventario'), canvas = $('inventario-tela');
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const madeira = OPCOES.madeira[avatar.madeira];
  luva = (OPCOES.cor[avatar.cor] ?? OPCOES.cor.classica).luva;
  const naMao = item?.onde === 'mao';
  const temPresente = item?.onde === 'dentro' || item?.onde === 'mao';
  let inicio = performance.now() - (calma ? FIM : 0), achou = false, saindo = 0, aoSair = null;

  $('inventario-texto').textContent = 'Vasculhando...';
  $('inventario-acao').hidden = true; $('inventario-acao').disabled = false;
  janela.showModal();
  // a porta range, as mãos reviram tudo e, no fim, o que aparecer. Pulou? Cala o resto.
  let sons = calma ? [] : [tocar('porta', { em: ABRE }), ...(naMao ? [] : [1350, 1720, 2090, 2400].map((em) => tocar('papel', { em, vol: 0.8 })))];
  const c = prepararCanvas(canvas, L, A);
  // Com pressa? Um toque pula para o achado.
  canvas.onclick = () => { if (!achou) inicio = Math.min(inicio, performance.now() - ACHA); };

  const quadro = (agora) => {
    if (!janela.open) { sons.forEach(calar); return; }
    const bruto = agora - inicio, volta = saindo ? suave(limitar((agora - saindo) / SAIDA)) : 0;
    if (saindo && agora - saindo >= SAIDA) { janela.close(); aoSair?.(); return; }
    // Se o presente já está na mão, não há o que procurar: pula a busca.
    const t = naMao && bruto > DENTRO ? bruto + ACHA - DENTRO : bruto;
    const mergulho = suave(trecho(t, ENTRA, DENTRO)) * (1 - volta);
    c.clearRect(0, 0, L, A);
    c.fillStyle = '#1b4a37'; c.fillRect(0, 0, L, A);

    if (mergulho < 1) {
      // Do lado de fora: o boneco inteiro. O zoom mira o vão das portas.
      const zoom = 2.25 * (4.2 ** mergulho), alvoY = 208 + (A / 2 - 208) * mergulho;
      const treme = t < ABRE ? Math.sin(t / 16) * 0.012 : 0; // as portas emperram antes de abrir
      c.save(); c.translate(L / 2, alvoY); c.scale(zoom, zoom);
      desenharAvatar(c, avatar, 0, 33.5, {
        escala: 4.5, t: calma ? 0 : agora, inclina: treme,
        porta: Math.max(0, salta(trecho(t, ABRE, ENTRA + 150))) * (1 - trecho(volta, 0.55, 1)),
        mao: (saindo ? acoes.fica && volta > 0.4 : item?.onde === 'mao') ? item.embrulho : null,
      });
      c.restore();
    }
    const alfa = trecho(mergulho, 0.45, 0.9);
    if (alfa > 0) {
      c.save(); c.globalAlpha = alfa;
      const k = 0.72 + 0.28 * mergulho; // o interior chega crescendo
      c.translate(L / 2, A / 2); c.scale(k, k); c.translate(-L / 2, -A / 2);
      desenharInterior(c, madeira, t, calma, compras, avatar);
      if (t < FIM && !naMao) desenharBusca(c, t);
      if (t >= ACHA) (temPresente ? desenharAchado : desenharNada)(c, t - ACHA, item?.embrulho, calma, volta);
      c.restore();
    }
    if (t >= ACHA + 250 && !achou) { achou = true; mostrarAchado(); }
    requestAnimationFrame(quadro);
  };

  function mostrarAchado() {
    sons.forEach(calar); sons = []; tocar(temPresente ? 'brilho' : 'floco');
    const casos = {
      dentro: ['Achou! Seu presente de amigo secreto.', 'Pegar na mão', acoes.pegar],
      mao: ['Seu presente está na sua mão. Clique na árvore da praça para deixá-lo lá.', 'Guardar no armário', acoes.guardar],
      arvore: ['Só umas meias velhas. Seu presente está embaixo da árvore.', 'Buscar o presente', acoes.buscar],
    };
    const [texto, botao, acao] = casos[item?.onde] ?? [`${compras.length ? 'Suas compras e umas meias velhas.' : 'Só umas meias velhas.'} O presente do amigo secreto você faz na bancada da sua casa.`];
    acoes.fica = item?.onde === 'dentro'; // sai do armário segurando o presente
    $('inventario-texto').textContent = texto;
    $('inventario-acao').hidden = !acao;
    if (!acao) return;
    $('inventario-acao').textContent = botao;
    $('inventario-acao').onclick = () => {
      if (calma) { janela.close(); acao(); return; }
      $('inventario-acao').disabled = true; // um clique só, a despedida já começou
      saindo = performance.now(); aoSair = acao;
    };
  }
  requestAnimationFrame(quadro);
}
$('inventario-fechar').onclick = () => $('inventario').close();

// ---------- desenho ----------
function caixa(c, x, y, w, h, r, cor) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = cor; c.fill(); }
function bola(c, x, y, r, cor, ry = r) { c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2); c.fillStyle = cor; c.fill(); }

function meia(c, cor, ponta) {
  c.beginPath(); c.moveTo(-8, -40); c.lineTo(8, -40); c.lineTo(8, -14); c.quadraticCurveTo(24, -12, 23, -4); c.quadraticCurveTo(22, 0, 14, 0); c.lineTo(-2, 0); c.quadraticCurveTo(-9, -1, -8, -12); c.closePath();
  c.fillStyle = cor; c.fill(); bola(c, 17, -5, 6, ponta, 5); caixa(c, -10, -44, 20, 9, 3, '#f6ecd8');
}
// O armário só mostra o que a pessoa tem de verdade. De graça vêm só as meias
// velhas; o que ela comprar na loja vai morar nestas prateleiras.
const VELHAS = [['#8d8577', '#6d675c'], ['#a49a88', '#7d7566'], ['#7f8a86', '#5f6966']];
function meiaVelha(c, i) {
  const [cor, ponta] = VELHAS[i % VELHAS.length];
  meia(c, cor, ponta); caixa(c, -5, -28, 9, 9, 1, '#c49a66'); // o remendo
}
// Meias largadas nas prateleiras: [x, linha do chão, giro].
const LARGADAS = [[92, 122, -0.12], [250, 122, 0.1], [140, 206, 1.45], [268, 206, -0.08], [84, 284, 0.1], [206, 284, -1.4], [286, 284, 0.06]];
// Onde ficam as compras, e como cada uma aparece: utensílio inteiro, emote numa
// foto da própria pessoa fazendo o gesto.
const VAGAS = [[158, 122], [204, 122], [66, 206], [196, 206], [236, 206], [140, 284], [252, 284]];
function desenharCompra(c, id, avatar) {
  if (UTENSILIOS[id]) {
    const [y, giro, k] = { confete: [-9, 0.08, 1.15], mao: [-4, -0.06, 0.92], corneta: [-19, -1.35, 1.05] }[id] ?? [-6, 0, 1];
    c.translate(0, y); c.rotate(giro); c.scale(k, k); UTENSILIOS[id].desenhar(c, -1, () => {}); return;
  }
  if (!EMOTES[id]) return;
  caixa(c, -19, -50, 38, 50, 2, '#f6ecd8'); caixa(c, -15.5, -46.5, 31, 35, 1, '#2f6b55');
  c.beginPath(); c.rect(-15.5, -46.5, 31, 35); c.clip(); c.translate(0, -12); c.scale(0.29, 0.29);
  desenharAvatar(c, avatar, 0, 0, { escala: 2, emote: { nome: id, ms: EMOTES[id].dura * 0.45 } });
}
// Meias que voam para fora na procura: [hora, para que lado].
const VOANDO = [[1350, -1], [1590, 0.8], [1830, -0.5], [2070, 1.1], [2310, -0.9]];

// Onde cada mão está no instante t. Vão de prateleira em prateleira.
function maoEm(t, s) {
  const k = t / 1000 * 5.2 + (s > 0 ? 1.9 : 0);
  return { x: L / 2 + s * 62 + Math.sin(k * 1.3) * 62, y: 168 + Math.sin(k * 0.62 + s) * 78 + Math.sin(k * 3.1) * 9 };
}

function desenharInterior(c, m, t, calma, compras, avatar) {
  // fundo com luz quente vinda de cima
  const luz = c.createRadialGradient(L / 2, 30, 20, L / 2, 120, 260);
  luz.addColorStop(0, '#7a4f2e'); luz.addColorStop(1, '#2a1a10');
  c.fillStyle = luz; c.fillRect(0, 0, L, A);
  c.fillStyle = 'rgba(20,10,4,.22)'; for (let x = 48; x < L - 20; x += 44) c.fillRect(x, 0, 2, A);
  // varal com cabides vazios, que balançam enquanto as mãos trabalham
  caixa(c, 20, 20, L - 40, 6, 3, '#c9a24c');
  const mexe = calma ? 0 : 0.03 + 0.16 * trecho(t, DENTRO, DENTRO + 300) * (1 - trecho(t, ACHA, ACHA + 900));
  for (const [x, f] of [[110, 0], [244, 2]]) {
    c.save(); c.translate(x, 23); c.rotate(Math.sin(t / 170 + f) * mexe);
    c.strokeStyle = '#b9a88c'; c.lineWidth = 2.5; c.lineJoin = 'round'; c.beginPath(); c.arc(0, 3, 4, Math.PI, Math.PI * 2.4); c.stroke();
    c.beginPath(); c.moveTo(0, 7); c.lineTo(-24, 20); c.lineTo(24, 20); c.closePath(); c.stroke();
    c.restore();
  }
  for (const y of [122, 206, 284]) { caixa(c, 0, y, L, 9, 0, m.medio); caixa(c, 0, y, L, 3, 0, m.claro); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, y + 9, L, 6); }
  // teia de aranha no canto
  c.strokeStyle = 'rgba(246,236,216,.28)'; c.lineWidth = 1;
  for (const [x, y] of [[74, 0], [66, 32], [22, 62]]) { c.beginPath(); c.moveTo(18, 0); c.lineTo(x, y); c.stroke(); }
  for (const k of [0.35, 0.62, 0.9]) { c.beginPath(); c.moveTo(18 + 56 * k, 0); c.quadraticCurveTo(18 + 42 * k, 14 * k, 18 + 48 * k, 32 * k); c.quadraticCurveTo(18 + 22 * k, 38 * k, 18 + 4 * k, 62 * k); c.stroke(); }
  // as meias chacoalham quando uma mão passa perto
  const buscando = t > DENTRO - 150 && t < ACHA && !calma, maos = buscando ? [maoEm(t, -1), maoEm(t, 1)] : [];
  LARGADAS.forEach(([x, y, giro], i) => {
    const susto = maos.reduce((maior, h) => Math.max(maior, Math.exp(-((h.x - x) ** 2 + (h.y - y + 18) ** 2) / 2600)), 0);
    c.save(); c.translate(x, y - Math.abs(Math.sin(t / 60 + i)) * susto * 9); c.rotate(giro + Math.sin(t / 45 + i) * susto * 0.28); if (Math.abs(giro) > 1) c.translate(giro > 0 ? -22 : 11, 20); meiaVelha(c, i); c.restore();
  });
  compras.slice(0, VAGAS.length).forEach((id, i) => { c.save(); c.translate(...VAGAS[i]); desenharCompra(c, id, avatar); c.restore(); });
  // laterais e as portas escancaradas
  for (const [x, s] of [[0, 1], [L, -1]]) {
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x + s * 22, 0); c.lineTo(x + s * 15, A); c.lineTo(x, A); c.closePath(); c.fillStyle = m.claro; c.fill();
    c.fillStyle = m.escuro; c.fillRect(s > 0 ? x + 17 : x - 20, 0, 3, A);
  }
}

let luva = OPCOES.cor.classica.luva; // a de quem abriu a janela
// Luva da cor que a pessoa escolheu, com punho creme. (x, y) é a palma.
function desenharMao(c, x, y, s) {
  const ox = L / 2 + s * 150, oy = A + 40;
  c.strokeStyle = '#5a3820'; c.lineWidth = 20; c.lineCap = 'round';
  c.beginPath(); c.moveTo(ox, oy); c.quadraticCurveTo(ox + s * 12, (y + oy) / 2 - 20, x + s * 10, y + 20); c.stroke();
  c.save(); c.translate(x, y); c.rotate(s * -0.35);
  caixa(c, -17, 12, 34, 13, 6, '#f6ecd8'); bola(c, 0, 0, 19, luva, 18); bola(c, -s * 16, 3, 7.5, luva, 9);
  c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2; for (const d of [-6, 2, 10]) { c.beginPath(); c.moveTo(d * s * -1, -15); c.lineTo(d * s * -1, -6); c.stroke(); }
  c.restore();
}

function desenharBusca(c, t) {
  const chega = suave(trecho(t, DENTRO - 250, DENTRO + 100)), vai = suave(trecho(t, ACHA - 200, ACHA));
  if (chega > 0 && vai < 1) for (const s of [-1, 1]) {
    const h = maoEm(t, s); // entram por baixo, reviram tudo e somem por baixo
    desenharMao(c, h.x, h.y + (1 - chega) * 260 + vai * 260, s);
  }
  // meias arremessadas na direção de quem olha: crescem enquanto caem
  for (const [hora, lado] of VOANDO) {
    const k = (t - hora) / 900;
    if (k < 0 || k > 1) continue;
    c.save(); c.translate(L / 2 + lado * k * 190, 170 - Math.sin(k * 2.6) * 120 + k * k * 260); c.rotate(lado * k * 7); c.scale(0.8 + k * 1.5, 0.8 + k * 1.5); c.translate(0, 18); meiaVelha(c, hora); c.restore();
  }
}

function desenharAchado(c, t, embrulho, calma, volta) {
  const k = limitar(t / 600), s = Math.max(0.05, salta(k)) * 1.45 * (1 - volta * 0.7), x = L / 2;
  const flutua = calma ? 0 : Math.sin(t / 480) * 4 * k, chao = 330 - 112 * suave(k) + flutua;
  c.save();
  c.fillStyle = `rgba(20,10,4,${0.5 * k * (1 - volta)})`; c.fillRect(0, 0, L, A); // escurece o resto
  // raios girando atrás do presente
  c.translate(x, chao - 50); c.rotate(calma ? 0 : t / 2600);
  for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(-17, -210 * k); c.lineTo(17, -210 * k); c.closePath(); c.fillStyle = `rgba(242,204,92,${0.17 * (1 - volta)})`; c.fill(); }
  c.restore();
  const g = Math.max(0.4, 1 - volta);
  if (volta < 0.6) for (const lado of [-1, 1]) desenharMao(c, x + lado * 72 * g, chao - 22 + (1 - k) * 60, lado);
  c.save(); c.translate(x, chao); c.rotate(Math.sin(t / 70) * 0.09 * (1 - limitar(t / 900))); c.scale(s, s); desenharPresente(c, embrulho, 0, 0); c.restore();
  if (calma || volta) return;
  for (let i = 0; i < 9; i++) { // faíscas em volta
    const p = (t / 1300 + i * 0.37) % 1, a = i * 2.4, d = 70 + p * 62, r = Math.sin(p * Math.PI) * 7 * k;
    const px = x + Math.cos(a) * d, py = chao - 50 + Math.sin(a) * d * 0.8;
    c.beginPath(); c.moveTo(px, py - r); c.quadraticCurveTo(px, py, px + r, py); c.quadraticCurveTo(px, py, px, py + r); c.quadraticCurveTo(px, py, px - r, py); c.quadraticCurveTo(px, py, px, py - r); c.fillStyle = '#fff3c4'; c.fill();
  }
}

// Sem presente: um par de meias velhas e uma traça que sai voando.
function desenharNada(c, t, _embrulho, calma, volta) {
  const k = suave(limitar(t / 500)), y = 300 - 100 * k, balanca = calma ? 0 : Math.sin(t / 260) * 0.12;
  c.fillStyle = `rgba(20,10,4,${0.45 * k * (1 - volta)})`; c.fillRect(0, 0, L, A);
  for (const s of [-1, 1]) {
    c.save(); c.translate(L / 2 + s * 46, y - 70); c.rotate(balanca * s); c.scale(1.7, 1.7); c.translate(0, 42); meiaVelha(c, s < 0 ? 0 : 1); c.restore();
    desenharMao(c, L / 2 + s * 46, y - 70, s);
  }
  if (calma) return;
  const v = t / 1000, tx = L / 2 + Math.sin(v * 1.7) * 90, ty = y - 110 + Math.sin(v * 3.3) * 22, asa = 3 + Math.abs(Math.sin(t / 45)) * 8;
  bola(c, tx - asa / 1.4, ty, asa, '#d9cdb4', 6); bola(c, tx + asa / 1.4, ty, asa, '#d9cdb4', 6); bola(c, tx, ty + 1, 2.2, '#7b6a4c', 6);
}
