// CASA — a sala que existe atrás de cada porta.
// É um "lugar" com os mesmos campos da vila (tamanho, chão, objetos, grade);
// por isso a câmera, o andar e os balões funcionam aqui sem código novo.

import { criarGrade, chao } from './mapa.js';
import { carimbo, objeto, caixa, bola, poligono, brilho } from './cenario.js';
import { desenharGavetinha } from './gavetinha.js';

const SALA = { largura: 1000, altura: 700 }, PAREDE = 205;
export const BANCADA = { x: 250, y: 335 };
export const TAPETE_SAIDA = { x: 500, y: 640 };
export const ENTRADA_CASA = { x: 500, y: 575 };
const GAVETINHA = { x: 400, y: 305 }, LAREIRA = { x: 690, y: 238 }, ARVORINHA = { x: 895, y: 340 };

let pronta = null; // a sala é igual para todos por enquanto, então montamos uma vez
export function criarCasa() {
  if (pronta) return pronta;
  const E = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  const objetos = [
    objeto(carimbo(240, 170, 120, 150, E, desenharBancada), BANCADA.x, BANCADA.y),
    objeto(carimbo(220, 260, 110, 250, E, desenharLareira), LAREIRA.x, LAREIRA.y),
    objeto(carimbo(130, 170, 65, 162, E, desenharArvorinha), ARVORINHA.x, ARVORINHA.y),
    { y: GAVETINHA.y, x0: GAVETINHA.x - 40, x1: GAVETINHA.x + 40, y0: GAVETINHA.y - 110, y1: GAVETINHA.y + 8, desenhar: (c, t) => desenharGavetinha(c, GAVETINHA.x, GAVETINHA.y, { escala: 1.1, t }) },
    { y: LAREIRA.y + 1, x0: LAREIRA.x - 60, x1: LAREIRA.x + 60, y0: LAREIRA.y - 80, y1: LAREIRA.y, desenhar: desenharFogo },
  ].sort((a, b) => a.y - b.y);
  const obstaculos = [chao(BANCADA.x, BANCADA.y, 112, 110), chao(LAREIRA.x, LAREIRA.y, 100, 40), chao(ARVORINHA.x, ARVORINHA.y, 40, 24), chao(GAVETINHA.x, GAVETINHA.y, 26, 16)];
  pronta = { ...SALA, interno: true, chao: pintarSala(), objetos, grade: criarGrade(obstaculos, SALA, PAREDE + 30), falante: { x: GAVETINHA.x, y: GAVETINHA.y + 12, balao: null } };
  return pronta;
}

function pintarSala() {
  const img = document.createElement('canvas'); img.width = SALA.largura; img.height = SALA.altura;
  const c = img.getContext('2d'), { largura: L, altura: A } = SALA;
  // tábuas do piso
  c.fillStyle = '#b98a5c'; c.fillRect(0, PAREDE, L, A);
  for (let y = PAREDE, i = 0; y < A; y += 34, i++) {
    c.fillStyle = i % 2 ? 'rgba(255,236,200,.10)' : 'rgba(70,40,20,.07)'; c.fillRect(0, y, L, 34);
    c.fillStyle = 'rgba(70,40,20,.28)'; c.fillRect(0, y, L, 1.5);
    for (let x = (i % 3) * 90 + 40; x < L; x += 270) c.fillRect(x, y, 1.5, 34);
  }
  // papel de parede, lambri e rodapé
  c.fillStyle = '#2c5a48'; c.fillRect(0, 0, L, PAREDE);
  c.fillStyle = 'rgba(246,236,216,.07)'; for (let x = 0; x < L; x += 44) c.fillRect(x, 0, 20, PAREDE);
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
  bola(c, 560, 455, 190, '#c8323a', 82); bola(c, 560, 455, 174, '#f6ecd8', 72); bola(c, 560, 455, 162, '#a82630', 64); bola(c, 560, 455, 70, '#c8323a', 28);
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
