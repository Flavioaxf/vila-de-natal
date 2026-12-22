// INVENTÁRIO — o que a pessoa guarda dentro do próprio armário.
// Aqui fica só a janela com o armário de perto. O estado (o que há dentro e o
// que está na mão) mora no main.js.

import { desenharAvatar } from './avatar.js';
import { desenharPresente } from './presente.js';
import { prepararCanvas } from './opcoes.js';

const $ = (id) => document.getElementById(id);
const PROCURA = 1700; // quanto tempo as mãos vasculham antes de achar

// item: { embrulho, onde: 'dentro' | 'mao' | 'arvore' } ou null
export function abrirInventario(avatar, item, acoes) {
  const janela = $('inventario'), canvas = $('inventario-tela');
  const rapido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const inicio = performance.now() - (rapido ? PROCURA : 0);
  let achou = false;
  $('inventario-texto').textContent = 'Vasculhando...';
  $('inventario-acao').hidden = true;
  janela.showModal();

  const c = prepararCanvas(canvas, 260, 250);
  // tralhas que pulam para fora enquanto ele procura: [cor, tamanho, lado, hora]
  const tralhas = [['#c8323a', 5, -1, 250], ['#e8b23a', 4, 1, 480], ['#5ad0ff', 4.5, -0.5, 720], ['#f6ecd8', 6, 0.8, 940], ['#2f7a4b', 5, -1.1, 1180]];

  const quadro = (agora) => {
    if (!janela.open) return;
    const t = agora - inicio, procurando = t < PROCURA;
    c.clearRect(0, 0, 260, 250);
    c.save(); c.translate(130, 238); c.scale(1.9, 1.9);
    desenharAvatar(c, avatar, 0, 0, {
      escala: 4, porta: Math.min(1, t / 280), remexer: procurando && t > 200 ? t / 70 : 0,
      mao: !procurando && item?.onde === 'mao' ? item.embrulho : null,
    });
    for (const [cor, r, lado, hora] of tralhas) {
      const k = (t - hora) / 900;
      if (k < 0 || k > 1) continue;
      c.globalAlpha = Math.min(1, (1 - k) * 3); c.fillStyle = cor;
      c.beginPath(); c.arc(lado * k * 46, -34 - Math.sin(k * Math.PI) * 44 + k * 32, r, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;
    if (!procurando && item?.onde === 'dentro') {
      const k = Math.min(1, (t - PROCURA) / 450), s = 0.12 + 0.36 * k;
      c.translate(0, -21 - Math.sin(k * Math.PI) * 12); c.scale(s, s); desenharPresente(c, item.embrulho, 0, 0);
    }
    c.restore();
    if (!procurando && !achou) { achou = true; mostrarAchado(); }
    requestAnimationFrame(quadro);
  };

  function mostrarAchado() {
    const casos = {
      dentro: ['Achou! Seu presente de amigo secreto.', 'Pegar na mão', acoes.pegar],
      mao: ['Seu presente está na sua mão. Clique na árvore da praça para deixá-lo lá.', 'Guardar no armário', acoes.guardar],
      arvore: ['Só umas meias velhas. Seu presente está embaixo da árvore.', 'Buscar o presente', acoes.buscar],
    };
    const [texto, botao, acao] = casos[item?.onde] ?? ['Só umas meias velhas. Faça seu presente na bancada da sua casa.'];
    $('inventario-texto').textContent = texto;
    $('inventario-acao').hidden = !acao;
    if (acao) { $('inventario-acao').textContent = botao; $('inventario-acao').onclick = () => { janela.close(); acao(); }; }
  }
  requestAnimationFrame(quadro);
}
$('inventario-fechar').onclick = () => $('inventario').close();
