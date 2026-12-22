// CENÁRIO — o desenho da vila.
//
// Duas camadas:
//  1. O CHÃO (neve, ruas, praça) nunca muda: é pintado uma vez numa imagem
//     do tamanho do mundo, e a cada quadro só copiamos o pedaço visível.
//  2. Os OBJETOS (casas, árvores, telão) são "carimbos" prontos, desenhados do
//     fundo para a frente junto com os avatares. Quem tem o pé mais embaixo na
//     tela é desenhado por último; é isso que deixa passar por trás das casas.

import { MUNDO, PRACA, TELAO, ARVORE, ARMANDO, sorteador } from './mapa.js';
import { desenharPresente, normalizarEmbrulho } from './presente.js';

const LUZES = ['#ff5a5a', '#ffd24a', '#5ad0ff', '#7dff8a'];
const TITULO = '"Crimson Text", Georgia, serif', TEXTO = '"DM Sans", system-ui, sans-serif';
const PAREDES = ['#b37748', '#a4483f', '#4f8468', '#d8b77c', '#5e88a3', '#8d5f7d', '#c98a4b', '#7f8d5a'];

function carregarImagem(src) {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => { console.warn('Imagem não carregou:', src); ok(null); }; // a vila abre mesmo assim
    img.src = src;
  });
}

// Cria um carimbo. (ax, ay) é o ponto da imagem que encosta no chão.
export function carimbo(largura, altura, ax, ay, escala, desenhar) {
  const img = document.createElement('canvas');
  img.width = Math.ceil(largura * escala); img.height = Math.ceil(altura * escala);
  const c = img.getContext('2d');
  c.scale(escala, escala); c.translate(ax, ay);
  desenhar(c);
  return { img, largura, altura, ax, ay };
}
export function carimbar(c, s, x, y, k = 1) { c.drawImage(s.img, x - s.ax * k, y - s.ay * k, s.largura * k, s.altura * k); }

export function poligono(c, pontos, cor) {
  c.beginPath(); pontos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = cor; c.fill();
}
export function caixa(c, x, y, w, h, r, cor) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = cor; c.fill(); }
export function bola(c, x, y, r, cor, ry = r) { c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2); c.fillStyle = cor; c.fill(); }
export function brilho(c, x, y, r, cor) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, cor); g.addColorStop(1, 'rgba(255,205,110,0)');
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}

// ---------- chão ----------
function pintarChao(mapa) {
  const img = document.createElement('canvas');
  img.width = MUNDO.largura; img.height = MUNDO.altura;
  const c = img.getContext('2d'), r = sorteador(77);

  c.fillStyle = '#dce9e4'; c.fillRect(0, 0, MUNDO.largura, MUNDO.altura);
  // montinhos de neve
  for (let i = 0; i < 260; i++) {
    const x = r() * MUNDO.largura, y = r() * MUNDO.altura, w = 40 + r() * 130;
    bola(c, x, y, w, r() > 0.45 ? 'rgba(255,255,255,.22)' : 'rgba(150,190,180,.06)', w * 0.3);
  }
  // clareira escura atrás da primeira fileira de pinheiros
  const topo = c.createLinearGradient(0, 0, 0, 210);
  topo.addColorStop(0, '#123829'); topo.addColorStop(0.45, '#2c5a48'); topo.addColorStop(1, 'rgba(220,233,228,0)');
  c.fillStyle = topo; c.fillRect(0, 0, MUNDO.largura, 210);

  // ruas: um traço largo claro (neve amontoada) e outro por cima (calçamento)
  c.lineCap = 'round';
  const tracar = (cor, larg) => {
    c.strokeStyle = cor; c.lineWidth = larg;
    for (const [x0, y0, x1, y1] of mapa.ruas) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
    c.lineWidth = larg * 0.55;
    for (const k of mapa.casas) { c.beginPath(); c.moveTo(k.x, k.y + 4); c.lineTo(k.x, k.y + 55); c.stroke(); }
  };
  tracar('#eef6f2', 88); tracar('#cdbb9b', 68);
  bola(c, PRACA.x, PRACA.y, PRACA.rx + 14, '#eef6f2', PRACA.ry + 12);
  bola(c, PRACA.x, PRACA.y, PRACA.rx, '#cdbb9b', PRACA.ry);

  // pedrinhas das ruas
  for (const [x0, y0, x1, y1] of mapa.ruas) {
    const n = Math.hypot(x1 - x0, y1 - y0) / 13;
    for (let i = 0; i < n; i++) {
      const t = r(), desvio = (r() - 0.5) * 54, vertical = x0 === x1;
      bola(c, x0 + (x1 - x0) * t + (vertical ? desvio : 0), y0 + (y1 - y0) * t + (vertical ? 0 : desvio),
        4 + r() * 5, r() > 0.5 ? 'rgba(120,96,64,.16)' : 'rgba(255,250,235,.28)', 3 + r() * 2);
    }
  }
  // anéis de pedra da praça
  for (let anel = 1; anel <= 6; anel++) {
    const k = anel / 6.4, n = 10 + anel * 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + anel * 0.4;
      c.save(); c.translate(PRACA.x + Math.cos(a) * PRACA.rx * k, PRACA.y + Math.sin(a) * PRACA.ry * k);
      c.beginPath(); c.ellipse(0, 0, 17, 8, 0, 0, Math.PI * 2);
      c.fillStyle = r() > 0.5 ? 'rgba(120,96,64,.15)' : 'rgba(255,250,235,.26)'; c.fill(); c.restore();
    }
  }
  c.strokeStyle = 'rgba(200,50,58,.35)'; c.lineWidth = 6;
  c.beginPath(); c.ellipse(PRACA.x, PRACA.y, PRACA.rx - 16, PRACA.ry - 14, 0, 0, Math.PI * 2); c.stroke();

  // luz quente derramada no chão
  for (const k of mapa.casas) brilho(c, k.x, k.y + 18, 120, 'rgba(255,205,110,.42)');
  for (const p of mapa.postes) brilho(c, p.x, p.y, 130, 'rgba(255,205,110,.45)');
  brilho(c, ARVORE.x, ARVORE.y, 230, 'rgba(255,205,110,.45)');

  // sombras de tudo que está de pé
  const s = 'rgba(18,56,41,.17)';
  for (const p of mapa.pinheiros) bola(c, p.x + 8, p.y, 34 * p.tamanho, s, 10 * p.tamanho);
  for (const k of mapa.casas) bola(c, k.x + 14, k.y - 4, 100, s, 20);
  for (const b of mapa.bonecosDeNeve) bola(c, b.x + 5, b.y, 32, s, 9);
  bola(c, ARVORE.x + 10, ARVORE.y, 100, s, 24); bola(c, TELAO.x + 10, TELAO.y, 230, s, 14); bola(c, ARMANDO.x + 4, ARMANDO.y, 42, s, 10);
  return img;
}

// ---------- carimbos ----------
function desenharPinheiro(c) {
  caixa(c, -6, -18, 12, 18, 2, '#5a3820');
  for (const [y, w, h] of [[-12, 38, 48], [-42, 30, 42], [-70, 21, 38]]) {
    poligono(c, [[-w, y], [0, y - h], [w, y]], '#24573f');
    poligono(c, [[0, y - h], [w, y], [w * 0.25, y]], '#1b4632');
    c.beginPath(); c.moveTo(0, y - h); c.lineTo(-w * 0.55, y - h * 0.45);
    c.quadraticCurveTo(-w * 0.25, y - h * 0.32, -w * 0.08, y - h * 0.5);
    c.quadraticCurveTo(w * 0.2, y - h * 0.3, w * 0.5, y - h * 0.5); c.closePath(); c.fillStyle = '#f4faf7'; c.fill();
  }
}

function desenharCasa(c, casa) {
  const parede = PAREDES[casa.lote % PAREDES.length];
  caixa(c, 32, -160, 22, 44, 2, '#8a4a3c'); caixa(c, 28, -165, 30, 9, 4, '#fff');
  caixa(c, -72, -88, 144, 88, 3, parede);
  c.strokeStyle = 'rgba(40,20,10,.16)'; c.lineWidth = 2;
  for (let y = -74; y < 0; y += 14) { c.beginPath(); c.moveTo(-72, y); c.lineTo(72, y); c.stroke(); }
  c.fillStyle = 'rgba(40,20,10,.20)'; c.fillRect(-72, -86, 144, 8);

  // telhado e a neve por cima dele
  poligono(c, [[-90, -82], [-56, -142], [56, -142], [90, -82]], '#7b3a30');
  c.beginPath(); c.moveTo(-58, -146); c.lineTo(58, -146); c.quadraticCurveTo(66, -144, 78, -112);
  c.quadraticCurveTo(60, -98, 44, -110); c.quadraticCurveTo(24, -98, 4, -110); c.quadraticCurveTo(-18, -96, -38, -110);
  c.quadraticCurveTo(-58, -98, -78, -112); c.quadraticCurveTo(-66, -144, -58, -146); c.fillStyle = '#fafdfb'; c.fill();
  caixa(c, -92, -87, 184, 8, 4, '#fff');

  // porta com guirlanda
  caixa(c, -19, -56, 38, 56, 5, '#f6ecd8'); caixa(c, -15, -52, 30, 52, 4, '#5a3820');
  c.beginPath(); c.arc(0, -34, 7, 0, Math.PI * 2); c.strokeStyle = '#2f7a4b'; c.lineWidth = 4.5; c.stroke();
  bola(c, 0, -27, 2.6, '#c8323a'); bola(c, 10, -20, 2, '#e8b23a');

  // janelas acesas
  for (const x of [-46, 46]) {
    caixa(c, x - 17, -61, 34, 34, 3, '#f6ecd8'); caixa(c, x - 13, -57, 26, 26, 1, '#ffd98a');
    c.fillStyle = '#f6ecd8'; c.fillRect(x - 1.5, -57, 3, 26); c.fillRect(x - 13, -45.5, 26, 3);
    caixa(c, x - 19, -29, 38, 6, 3, '#fff');
  }
  // placa com o nome
  c.font = `700 15px ${TEXTO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  let nome = casa.nome;
  while (c.measureText(nome).width > 118 && nome.length > 3) nome = nome.replace(/…?$/, '').slice(0, -1) + '…';
  const w = c.measureText(nome).width + 24;
  caixa(c, -w / 2, -110, w, 24, 6, '#5a3820'); caixa(c, -w / 2 + 2, -108, w - 4, 20, 5, '#6e4426');
  c.fillStyle = '#f6ecd8'; c.fillText(nome, 0, -97.5);
  bola(c, -64, 0, 16, '#fff', 6); bola(c, 62, 0, 20, '#fff', 7);
}

function desenharArvore(c) {
  caixa(c, -14, -34, 28, 34, 3, '#5a3820');
  for (const [y, w, h] of [[-24, 98, 100], [-84, 78, 88], [-140, 56, 76], [-190, 36, 60]]) {
    poligono(c, [[-w, y], [0, y - h], [w, y]], '#2a6b4a');
    poligono(c, [[0, y - h], [w, y], [w * 0.2, y]], '#1f5439');
    c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(0, y + 18, w, y); c.lineTo(w * 0.86, y - 13); c.quadraticCurveTo(0, y + 6, -w * 0.86, y - 13); c.closePath();
    c.fillStyle = 'rgba(250,253,251,.9)'; c.fill();
  }
  for (const [x, y, cor] of [[-46, -48, '#c8323a'], [8, -40, '#e8b23a'], [52, -50, '#c8323a'], [-24, -104, '#e8b23a'], [28, -98, '#c8323a'], [-14, -154, '#c8323a'], [18, -160, '#e8b23a'], [0, -204, '#c8323a']]) {
    bola(c, x, y, 6.5, cor); bola(c, x - 2, y - 2, 1.8, 'rgba(255,255,255,.75)');
  }
  c.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 9 : 21, a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(Math.cos(a) * r, -254 + Math.sin(a) * r); }
  c.closePath(); c.fillStyle = '#f2cc5c'; c.fill(); c.strokeStyle = '#c9932a'; c.lineWidth = 2; c.stroke();
}

// O telão é um "armário deitado": por enquanto mostra a arte das premiações.
function desenharTelao(c, arte) {
  const l = TELAO.largura;
  for (const x of [-l / 2 + 40, l / 2 - 56]) caixa(c, x, -44, 16, 44, 2, '#5a3820');
  caixa(c, -l / 2, -190, l, 158, 10, '#9a6238'); caixa(c, -l / 2 - 8, -198, l + 16, 16, 6, '#7b4a2a');
  caixa(c, -l / 2 + 12, -172, l - 24, 128, 6, '#123829');
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (arte) {
    const w = l - 32, h = w / 4;
    c.drawImage(arte, -w / 2, -168, w, h);
  } else {
    c.fillStyle = '#f6ecd8'; c.font = `600 38px ${TITULO}`; c.fillText('Armário Awards', 0, -120);
  }
  c.fillStyle = '#f2cc5c'; c.font = `700 13px ${TEXTO}`; c.fillText('25 de dezembro, aqui na praça', 0, -56);
  c.beginPath(); c.moveTo(-l / 2 - 8, -194); c.quadraticCurveTo(-l / 4, -214, 0, -200); c.quadraticCurveTo(l / 4, -212, l / 2 + 8, -194); c.closePath(); c.fillStyle = '#fff'; c.fill();
}

function desenharPoste(c) {
  caixa(c, -3, -86, 6, 86, 2, '#26392f'); caixa(c, -8, -6, 16, 6, 2, '#26392f');
  brilho(c, 0, -95, 36, 'rgba(255,215,130,.75)');
  caixa(c, -9, -107, 18, 22, 3, '#ffe2a0'); caixa(c, -12, -111, 24, 6, 3, '#26392f'); caixa(c, -10, -115, 20, 6, 3, '#fff');
}

function desenharBonecoDeNeve(c) {
  bola(c, 0, -18, 25, '#fafdfb', 22); bola(c, 0, -52, 18, '#fafdfb'); bola(c, 9, -14, 14, 'rgba(150,190,180,.25)', 15);
  bola(c, -6, -56, 2.2, '#2a1d14'); bola(c, 6, -56, 2.2, '#2a1d14'); poligono(c, [[0, -52], [16, -48], [0, -47]], '#e08a35');
  caixa(c, -16, -41, 32, 7, 3, '#c8323a'); caixa(c, 6, -38, 8, 20, 2, '#c8323a');
  caixa(c, -11, -86, 22, 18, 2, '#26302c'); caixa(c, -17, -71, 34, 4, 2, '#26302c');
  bola(c, 0, -26, 2.2, '#2a1d14'); bola(c, 0, -16, 2.2, '#2a1d14');
}

// ---------- montagem ----------
// Um objeto do mundo: a linha do chão (y), a caixa visível e como desenhar.
export function objeto(s, x, y, k = 1, luzes = null) {
  return {
    y, x0: x - s.ax * k, x1: x + (s.largura - s.ax) * k, y0: y - s.ay * k, y1: y + (s.altura - s.ay) * k,
    desenhar(c, t) { carimbar(c, s, x, y, k); if (luzes) piscar(c, luzes, x, y, t); },
  };
}

export async function criarCenario(mapa) {
  // Espera as fontes: texto desenhado no canvas não se corrige sozinho depois.
  await Promise.all([document.fonts.load(`700 15px ${TEXTO}`), document.fonts.load(`600 38px ${TITULO}`)]).catch(() => {});
  const [armando, arte] = await Promise.all([carregarImagem('assets/mario-armario.svg'), carregarImagem('assets/armario-awards-header.png')]);

  const E = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  const pinheiro = carimbo(90, 120, 45, 114, E * 1.2, desenharPinheiro);
  const poste = carimbo(80, 140, 40, 134, E, desenharPoste);
  const neve = carimbo(60, 100, 30, 92, E, desenharBonecoDeNeve);
  const objetos = [];
  const por = (...args) => objetos.push(objeto(...args));

  mapa.pinheiros.forEach((p) => por(pinheiro, p.x, p.y, p.tamanho));
  mapa.postes.forEach((p) => por(poste, p.x, p.y));
  mapa.bonecosDeNeve.forEach((p) => por(neve, p.x, p.y));

  const luzesCasa = Array.from({ length: 11 }, (_, i) => [-85 + i * 17, -75 + Math.sin(i * 1.6) * 2.5]);
  for (const casa of mapa.casas) por(carimbo(200, 185, 100, 175, E, (c) => desenharCasa(c, casa)), casa.x, casa.y, 1, luzesCasa);

  const luzesArvore = [];
  for (const [y, w] of [[-28, 80], [-88, 64], [-144, 46], [-194, 28]]) for (let i = -2; i <= 2; i++) luzesArvore.push([(i / 2) * w, y - 4 + (4 - i * i) * 2]);
  por(carimbo(220, 290, 110, 282, E, desenharArvore), ARVORE.x, ARVORE.y, 1, luzesArvore);

  const l = TELAO.largura;
  const luzesTelao = Array.from({ length: 15 }, (_, i) => [-l / 2 + 6 + (i * (l - 12)) / 14, -181]);
  por(carimbo(l + 30, 225, l / 2 + 15, 218, E, (c) => desenharTelao(c, arte)), TELAO.x, TELAO.y, 1, luzesTelao);

  if (armando) por(carimbo(114, 152, 58, 141, E, (c) => c.drawImage(armando, -58, -141, 114, 152)), ARMANDO.x, ARMANDO.y);

  objetos.sort((a, b) => a.y - b.y);
  // "falante": quem não é jogador mas também solta balões
  return { ...MUNDO, grade: mapa.grade, chao: pintarChao(mapa), objetos, falante: { x: ARMANDO.x, y: ARMANDO.y - 28, balao: null } };
}

// Pilha de presentes em volta do pé da árvore: até 36, em três fileiras.
// Pode ser chamada de novo quando a lista mudar; troca só os presentes.
export function porPresentes(cenario, embrulhos) {
  const E = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), POR_FILA = 12, k = 0.42;
  const lista = embrulhos.slice(0, 36), novos = lista.map((bruto, i) => {
    const fila = Math.floor(i / POR_FILA), naFila = Math.min(POR_FILA, lista.length - fila * POR_FILA);
    const x = ARVORE.x + ((i % POR_FILA) - (naFila - 1) / 2) * 19, y = ARVORE.y + 12 + fila * 17;
    const s = carimbo(56, 60, 28, 56, E, (c) => { c.scale(k, k); desenharPresente(c, normalizarEmbrulho(bruto), 0, 0); });
    return { presente: true, y, x0: x - 28, x1: x + 28, y0: y - 56, y1: y + 4, desenhar: (c) => carimbar(c, s, x, y) };
  });
  cenario.objetos = [...cenario.objetos.filter((o) => !o.presente), ...novos].sort((a, b) => a.y - b.y);
}

function piscar(c, pontos, x, y, t) {
  const vez = Math.floor(t / 700);
  pontos.forEach(([px, py], i) => {
    const acesa = (i + vez) % 3 !== 0;
    c.globalAlpha = acesa ? 1 : 0.35;
    bola(c, x + px, y + py, 3.4, LUZES[i % 4]);
    if (acesa) { c.globalAlpha = 0.25; bola(c, x + px, y + py, 7, LUZES[i % 4]); }
  });
  c.globalAlpha = 1;
}

// ---------- neve caindo ----------
// Fica presa à tela, não ao mundo: poucos flocos bastam em qualquer lugar.
export function criarNevasca(quantos) {
  const flocos = Array.from({ length: quantos }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.2, v: 0.03 + Math.random() * 0.05, f: Math.random() * 6 }));
  return (c, larg, alt, t) => {
    c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath();
    for (const f of flocos) {
      const y = ((f.y + (t / 1000) * f.v) % 1) * (alt + 10) - 5;
      const x = (((f.x + Math.sin(t / 1800 + f.f) * 0.012 + (t / 1000) * 0.006) % 1 + 1) % 1) * larg;
      c.moveTo(x + f.r, y); c.arc(x, y, f.r, 0, Math.PI * 2);
    }
    c.fill();
  };
}
