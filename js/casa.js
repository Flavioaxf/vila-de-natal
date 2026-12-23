// CASA — a sala que existe atrás de cada porta.
// É um "lugar" com os mesmos campos da vila (tamanho, chão, objetos, grade);
// por isso a câmera, o andar e os balões funcionam aqui sem código novo.

import { criarGrade, chao } from './mapa.js';
import { carimbo, objeto, caixa, bola, poligono, brilho } from './cenario.js';
import { desenharGavetinha } from './gavetinha.js';
import { TAMANHOS as GEEK } from './geek.js';
import { normalizarCasa, PAREDES, PISOS, TAPETES, SOFAS, CANTOS, QUADROS, LUMINARIAS, FIOS, luzesDoGlobo } from './decoracao.js';

const SALA = { largura: 1000, altura: 700 }, PAREDE = 205;
export const BANCADA = { x: 250, y: 335 };
export const TAPETE_SAIDA = { x: 500, y: 640 };
export const ENTRADA_CASA = { x: 500, y: 575 };
const GAVETINHA = { x: 400, y: 305 }, LAREIRA = { x: 690, y: 238 }, ARVORINHA = { x: 895, y: 340 };

// Os lugares marcados da decoração.
const TAPETE = { x: 560, y: 455 }, SOFA = { x: 170, y: 560 }, CANTO = { x: 850, y: 580 }, QUADRO = { x: 285, y: 72 }, GLOBO = { x: 572, y: 62 };
// tamanho de cada móvel: [meia largura, altura do desenho]
const TAMANHOS = { florido: [112, 104], balanco: [60, 152], pufes: [96, 100], piano: [96, 146], aquario: [78, 148], fliperama: [54, 186], ...GEEK };

// O balão da Gavetinha é um só, para a fala não sumir se a decoração mudar.
const falante = { x: GAVETINHA.x, y: GAVETINHA.y + 12, balao: null };
const prontas = new Map(); // as últimas salas montadas, uma por decoração
export function criarCasa(decoracao) {
  const d = normalizarCasa(decoracao), chave = Object.values(d).join('|');
  if (prontas.has(chave)) return prontas.get(chave);
  const E = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  const objetos = [
    objeto(carimbo(240, 170, 120, 150, E, desenharBancada), BANCADA.x, BANCADA.y),
    objeto(carimbo(220, 260, 110, 250, E, desenharLareira), LAREIRA.x, LAREIRA.y),
    objeto(carimbo(130, 170, 65, 162, E, desenharArvorinha), ARVORINHA.x, ARVORINHA.y),
    { y: GAVETINHA.y, x0: GAVETINHA.x - 40, x1: GAVETINHA.x + 40, y0: GAVETINHA.y - 110, y1: GAVETINHA.y + 8, desenhar: (c, t) => desenharGavetinha(c, GAVETINHA.x, GAVETINHA.y, { escala: 1.1, t }) },
    { y: LAREIRA.y + 1, x0: LAREIRA.x - 60, x1: LAREIRA.x + 60, y0: LAREIRA.y - 80, y1: LAREIRA.y, desenhar: desenharFogo },
  ];
  const moveis = []; // para o clique num móvel levar até a frente dele
  const obstaculos = [chao(BANCADA.x, BANCADA.y, 112, 110), chao(LAREIRA.x, LAREIRA.y, 100, 40), chao(ARVORINHA.x, ARVORINHA.y, 40, 24), chao(GAVETINHA.x, GAVETINHA.y, 26, 16)];

  // Uma peça comprada vira um objeto comum da sala. y é a ordem de desenho.
  const pendurar = (o, caixaDele, desenhar) => { const [x0, y0, x1, y1] = caixaDele; objetos.push({ y: o.ordem ?? 0, x0, y0, x1, y1, desenhar: (c, t) => { c.save(); c.translate(o.x, o.y); desenhar(c, t); c.restore(); } }); };
  for (const [lugar, valor, desenhos] of [[SOFA, d.sofa, SOFAS], [CANTO, d.canto, CANTOS]]) {
    if (!desenhos[valor]) continue;
    const [meia, altura] = TAMANHOS[valor];
    pendurar({ ...lugar, ordem: lugar.y }, [lugar.x - meia - 10, lugar.y - altura, lugar.x + meia + 10, lugar.y + 12], desenhos[valor]);
    // bloqueia quase até o topo, para ninguém sumir atrás de um móvel alto
    obstaculos.push(chao(lugar.x, lugar.y, meia, altura - 40));
    moveis.push({ ...lugar, meia, altura });
  }
  if (QUADROS[d.quadro]) pendurar(QUADRO, [QUADRO.x - 68, 0, QUADRO.x + 68, 150], QUADROS[d.quadro]);
  if (FIOS.includes(d.luz)) pendurar({ x: 0, y: 0 }, [0, 0, SALA.largura, 60], (c, t) => LUMINARIAS[d.luz](c, t, SALA.largura));
  if (d.luz === 'neon') pendurar(GLOBO, [GLOBO.x - 52, 0, GLOBO.x + 52, GLOBO.y + 34], LUMINARIAS.neon);
  if (d.luz === 'globo') {
    pendurar(GLOBO, [GLOBO.x - 30, 0, GLOBO.x + 30, GLOBO.y + 30], LUMINARIAS.globo);
    pendurar({ x: 0, y: 0 }, [0, PAREDE, SALA.largura, SALA.altura], (c, t) => luzesDoGlobo(c, t, 40, PAREDE + 30, SALA.largura - 40, SALA.altura - 30));
  }
  objetos.sort((a, b) => a.y - b.y);

  const sala = { ...SALA, interno: true, chao: pintarSala(d), objetos, moveis, grade: criarGrade(obstaculos, SALA, PAREDE + 30), falante };
  if (prontas.size >= 5) prontas.delete(prontas.keys().next().value);
  prontas.set(chave, sala);
  return sala;
}
// A sala inteira parada, numa caixa de "larg" de largura: o modelo da loja.
export function maqueteDaCasa(c, decoracao, larg, t) {
  const sala = criarCasa(decoracao), k = larg / SALA.largura;
  c.save(); c.scale(k, k); c.drawImage(sala.chao, 0, 0);
  for (const o of sala.objetos) o.desenhar(c, t);
  c.restore();
}

function pintarSala(d) {
  const img = document.createElement('canvas'); img.width = SALA.largura; img.height = SALA.altura;
  const c = img.getContext('2d'), { largura: L, altura: A } = SALA;
  c.save(); c.beginPath(); c.rect(0, PAREDE, L, A - PAREDE); c.clip(); c.translate(0, PAREDE); PISOS[d.piso](c, L, A - PAREDE); c.restore();
  // papel de parede, lambri e rodapé
  c.save(); c.beginPath(); c.rect(0, 0, L, 146); c.clip(); PAREDES[d.parede](c, L, 146); c.restore();
  c.fillStyle = '#9a6238'; c.fillRect(0, 146, L, PAREDE - 146); c.fillStyle = '#b37748'; for (let x = 6; x < L; x += 62) c.fillRect(x, 156, 50, 36);
  c.fillStyle = '#6e4426'; c.fillRect(0, 142, L, 6); c.fillRect(0, PAREDE - 7, L, 9);
  c.fillStyle = 'rgba(30,15,5,.18)'; c.fillRect(0, PAREDE + 2, L, 12);

  // janela com a noite lá fora
  for (const x of [470, 100]) {
    caixa(c, x - 48, 28, 96, 96, 5, '#f6ecd8'); caixa(c, x - 41, 35, 82, 82, 2, '#17344f');
    for (const [fx, fy, r] of [[-25, 20, 2], [10, 12, 1.6], [28, 40, 2.2], [-8, 48, 1.8], [-30, 60, 1.5], [18, 66, 2]]) bola(c, x + fx, 38 + fy, r, '#fff');
    poligono(c, [[x - 41, 117], [x - 41, 102], [x, 96], [x + 41, 105], [x + 41, 117]], '#e8f0ec');
    c.fillStyle = '#f6ecd8'; c.fillRect(x - 2, 35, 4, 82); c.fillRect(x - 41, 74, 82, 4); caixa(c, x - 54, 121, 108, 9, 3, '#fff');
  }
  // tapete da sala e tapetinho da saída
  c.save(); c.translate(TAPETE.x, TAPETE.y); TAPETES[d.tapete](c); c.restore();
  const s = TAPETE_SAIDA; caixa(c, s.x - 72, s.y - 28, 144, 58, 8, '#2f7a4b'); c.strokeStyle = '#f6ecd8'; c.lineWidth = 2.5; c.strokeRect(s.x - 64, s.y - 20, 128, 42);
  c.fillStyle = '#f6ecd8'; c.font = '700 20px "DM Sans", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Saída', s.x, s.y + 2);
  brilho(c, LAREIRA.x, LAREIRA.y + 30, 260, 'rgba(255,180,80,.38)'); brilho(c, BANCADA.x, BANCADA.y - 30, 220, 'rgba(255,215,130,.30)');
  for (const [x, y, r] of [[BANCADA.x, BANCADA.y, 118], [ARVORINHA.x, ARVORINHA.y, 50]]) bola(c, x, y, r, 'rgba(40,20,5,.20)', 13);
  return img;
}

function desenharBancada(c) {
  for (const x of [-98, 86]) caixa(c, x, -62, 13, 62, 2, '#5a3820');
  caixa(c, -112, -92, 224, 26, 4, '#b37748'); caixa(c, -112, -70, 224, 14, 3, '#7b4a2a');
  // rolos de papel, carretéis e um presente começado
  for (const [x, cor] of [[-96, '#c8323a'], [-80, '#4d7fa1'], [-64, '#f6ecd8']]) { caixa(c, x, -138, 12, 54, 5, cor); bola(c, x + 6, -137, 5, 'rgba(40,20,10,.35)', 3); }
  for (const [x, cor] of [[40, '#e8b23a'], [66, '#2f7a4b'], [92, '#d63b44']]) { bola(c, x, -90, 11, cor, 8); bola(c, x, -91, 4, '#f6ecd8', 3); }
  caixa(c, -28, -124, 44, 38, 2, '#c9a273'); c.fillStyle = '#9a7549'; c.fillRect(-28, -124, 44, 6);
}

function desenharLareira(c) {
  caixa(c, -70, -250, 140, 180, 2, '#8a4a3c');
  c.fillStyle = 'rgba(40,15,10,.18)';
  for (let y = -244, i = 0; y < -76; y += 16, i++) for (let x = -70 + (i % 2 ? 6 : 22); x < 60; x += 32) c.fillRect(x, y, 1.5, 14);
  caixa(c, -96, -120, 192, 120, 3, '#9c5546'); caixa(c, -54, -84, 108, 84, 8, '#2a1a14'); caixa(c, -108, -134, 216, 18, 4, '#6e4426');
  // meias penduradas
  for (const [x, cor] of [[-74, '#c8323a'], [74, '#2f7a4b']]) { caixa(c, x - 7, -116, 14, 30, 3, cor); caixa(c, x - 7, -94, 21, 12, 5, cor); caixa(c, x - 9, -119, 18, 8, 3, '#fff'); }
  for (const s of [-1, 1]) caixa(c, s * 22 - 24, -14, 48, 10, 5, '#5a3820');
}
function desenharFogo(c, t) {
  for (const [x, h, f] of [[-20, 34, 0], [2, 48, 2], [22, 30, 4]]) {
    const m = Math.sin(t / 130 + f) * 4, bx = LAREIRA.x + x, by = LAREIRA.y - 12;
    for (const [k, cor] of [[1, '#e8743a'], [0.6, '#f2cc5c']]) {
      c.beginPath(); c.moveTo(bx - 13 * k, by); c.quadraticCurveTo(bx - 14 * k, by - h * 0.5 * k, bx + m * k, by - (h + m) * k); c.quadraticCurveTo(bx + 14 * k, by - h * 0.5 * k, bx + 13 * k, by); c.fillStyle = cor; c.fill();
    }
  }
}
function desenharArvorinha(c) {
  caixa(c, -18, -22, 36, 22, 4, '#c8323a');
  for (const [y, w, h] of [[-20, 50, 58], [-56, 38, 50], [-88, 26, 44]]) { poligono(c, [[-w, y], [0, y - h], [w, y]], '#2a6b4a'); poligono(c, [[0, y - h], [w, y], [w * 0.2, y]], '#1f5439'); }
  for (const [x, y, cor] of [[-24, -32, '#e8b23a'], [12, -28, '#c8323a'], [28, -34, '#5ad0ff'], [-10, -66, '#c8323a'], [16, -68, '#e8b23a'], [0, -100, '#ff5a5a']]) bola(c, x, y, 4.5, cor);
  c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 5 : 12, a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(Math.cos(a) * r, -136 + Math.sin(a) * r); } c.closePath(); c.fillStyle = '#f2cc5c'; c.fill();
}
