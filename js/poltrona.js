// POLTRONA — a loja de coisas para a casa e a dona dela, a Tia Poltrona.
// Ela é um doce, mas cochila no meio da conversa. A janela de compras é a mesma
// das outras lojas (loja.js); o que está à venda mora em decoracao.js.

import { MOVEIS } from './mapa.js';
import { carimbo, carimbar, poligono, caixa, bola } from './cenario.js';
import { pecaDaCasa, florzinha, miniaturaDaCasa } from './decoracao.js';
import { maqueteDaCasa } from './casa.js';

const TITULO = '"Crimson Text", Georgia, serif';
const CREME = '#f6ecd8', OURO = '#e8b23a', MADEIRA = '#7b4a2a', ROSA = '#c7657c', LILAS = '#6d5a8c';

// ---------- a Tia Poltrona ----------
// Uma poltrona de orelhas, estofada de flores. Origem no chão, uns 112 de altura.
// sono: 0 acordada, 1 dormindo.
function tiaPoltrona(c, x, y, { escala = 1, t = 0, fala = false, sono = 0 } = {}) {
  const respira = Math.sin(t / (sono ? 900 : 560)) * (sono ? 1.6 : 0.7);
  c.save(); c.translate(x, y); c.scale(escala, escala); c.lineCap = c.lineJoin = 'round';
  bola(c, 0, -1, 54, 'rgba(18,30,41,.22)', 7);
  for (const s of [-1, 1]) { caixa(c, s * 34 - 4, -14, 8, 14, 2, '#5a3820'); bola(c, s * 13, -4, 12, '#e6a6b4', 5.5); bola(c, s * 13, -7, 8, '#f3c6cf', 4); bola(c, s * 13, -10, 3.2, '#fff'); } // pantufas com pompom
  c.save(); c.translate(0, respira); c.rotate(sono * 0.035);
  // encosto com orelhas
  c.beginPath(); c.moveTo(-34, -26); c.lineTo(-37, -84); c.bezierCurveTo(-44, -106, -28, -114, -17, -108); c.quadraticCurveTo(0, -118, 17, -108); c.bezierCurveTo(28, -114, 44, -106, 37, -84); c.lineTo(34, -26); c.closePath(); c.fillStyle = ROSA; c.fill();
  c.beginPath(); c.moveTo(-26, -30); c.lineTo(-28, -84); c.quadraticCurveTo(-26, -103, 0, -105); c.quadraticCurveTo(26, -103, 28, -84); c.lineTo(26, -30); c.closePath(); c.fillStyle = '#d97f93'; c.fill();
  [[-20, -96], [20, -96], [-24, -50], [24, -50], [-32, -100], [32, -100]].forEach(([a, b], i) => florzinha(c, a, b, 2.6, i % 2 ? '#fff4e6' : '#f7d774', '#8a3a50'));
  // paninho de crochê na cabeça
  c.beginPath(); c.moveTo(-19, -109); c.quadraticCurveTo(0, -116, 19, -109); c.lineTo(17, -93); for (let i = 0; i < 6; i++) c.quadraticCurveTo(14 - i * 5.7, -88, 11.3 - i * 5.7, -93); c.closePath(); c.fillStyle = '#fbf6ec'; c.fill(); c.fillStyle = '#e3d4c2'; for (let i = 0; i < 5; i++) bola(c, -12 + i * 6, -98, 1.2, '#d8c6b0');
  // coque grisalho
  bola(c, 0, -115, 9, '#d9d4d0', 7); c.strokeStyle = '#b5aea8'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, -115, 4.6, 0.4, 4.6); c.stroke(); c.strokeStyle = OURO; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-12, -119); c.lineTo(12, -111); c.stroke();
  // rosto
  const olho = -76, pisca = t && t % 4300 < 140;
  for (const s of [-1, 1]) {
    bola(c, s * 17, -66, 4.6, 'rgba(230,80,100,.35)', 3);
    if (sono || pisca) { c.strokeStyle = '#4a2028'; c.lineWidth = 1.9; c.beginPath(); c.arc(s * 9.5, olho - 1, 4, 0.25, Math.PI - 0.25); c.stroke(); }
    else { bola(c, s * 9.5, olho, 5, '#fff'); bola(c, s * 9.5 + 0.8, olho + 0.8, 2.5, '#3a1a20'); bola(c, s * 9.5 + 1.6, olho - 0.4, 0.9, '#fff'); c.fillStyle = '#c96d82'; c.fillRect(s * 9.5 - 5.4, olho - 5.4, 10.8, 3.4); } // pálpebra pesada
    c.strokeStyle = '#6a5a4a'; c.lineWidth = 1.3; c.beginPath(); c.arc(s * 9.5, olho + 1.5, 7, 0, Math.PI * 2); c.stroke();
  }
  c.beginPath(); c.moveTo(-2.5, olho + 1); c.quadraticCurveTo(0, olho - 1.5, 2.5, olho + 1); c.stroke();
  if (sono) bola(c, 0, -62, 3, '#7a2436', 2.4 + Math.sin(t / 900) * 1.1);
  else if (fala && Math.sin(t / 78) > -0.2) bola(c, 0, -62.5, 4.4, '#7a2436', 2.6 + Math.sin(t / 62));
  else { c.strokeStyle = '#7a2436'; c.lineWidth = 1.9; c.beginPath(); c.moveTo(-5.5, -64); c.quadraticCurveTo(0, -58.5, 5.5, -64); c.stroke(); }
  c.restore();
  // assento, tricô no colo e braços
  caixa(c, -33, -40, 66, 28, 8, '#b4546b'); caixa(c, -29, -46, 58, 16, 8, '#e393a4');
  const agulha = sono ? 0 : Math.sin(t / 130) * 0.14;
  caixa(c, -15, -52, 30, 27, 4, '#5f9e86'); c.strokeStyle = CREME; c.lineWidth = 2; for (const d of [-44, -36]) { c.beginPath(); for (let i = 0; i <= 6; i++) c.lineTo(-14 + i * 4.7, d + (i % 2 ? 3 : 0)); c.stroke(); }
  for (const s of [-1, 1]) { c.save(); c.translate(s * 5, -51); c.rotate(s * (0.85 + agulha)); c.strokeStyle = '#d9b878'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 7); c.lineTo(0, -15); c.stroke(); bola(c, 0, -16, 2, '#c8323a'); c.restore(); }
  for (const s of [-1, 1]) { caixa(c, s * 38 - 9, -56, 18, 46, 8, ROSA); bola(c, s * 38, -51, 9.5, '#d97f93', 7.5); florzinha(c, s * 38, -28, 2.6, '#fff4e6', '#8a3a50'); caixa(c, s * 38 - 8, -57, 16, 6, 3, '#fbf6ec'); }
  c.strokeStyle = '#5f9e86'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(10, -27); c.quadraticCurveTo(26, -6, 46, -5); c.stroke(); bola(c, 51, -6, 7, '#5f9e86'); c.strokeStyle = '#8cc2ad'; for (const a of [0, 1, 2]) { c.beginPath(); c.arc(51, -6, 4.6, a * 2, a * 2 + 1.5); c.stroke(); }
  if (sono) { c.font = `700 15px ${TITULO}`; c.textAlign = 'center'; c.fillStyle = '#fff'; c.strokeStyle = 'rgba(60,30,60,.55)'; c.lineWidth = 3; for (let i = 0; i < 3; i++) { const k = t ? (t / 2600 + i / 3) % 1 : 0.2 + i * 0.3; c.save(); c.globalAlpha = Math.min(1, (1 - k) * 2) * Math.min(1, k * 6); c.translate(30 + k * 18 + Math.sin(k * 7) * 4, -104 - k * 34); c.scale(0.7 + k * 0.6, 0.7 + k * 0.6); c.strokeText('z', 0, 0); c.fillText('z', 0, 0); c.restore(); } }
  c.restore();
}

// ---------- a barraca: uma salinha com telhado, perto da fogueira ----------
function fundo(c) {
  bola(c, 0, -2, 92, 'rgba(18,56,41,.2)', 12);
  caixa(c, -72, -108, 144, 108, 3, '#4d3f66'); c.fillStyle = 'rgba(255,230,190,.10)'; for (let x = -66; x < 70; x += 20) c.fillRect(x, -106, 9, 104);
  caixa(c, -64, -92, 30, 26, 2, OURO); caixa(c, -61, -89, 24, 20, 1, '#7fb4c4'); poligono(c, [[-61, -69], [-52, -81], [-45, -74], [-41, -78], [-37, -69]], '#fff'); // quadrinho
  caixa(c, 50, -60, 3, 60, 1, '#5a3820'); poligono(c, [[38, -58], [44, -80], [59, -80], [65, -58]], '#f2cc5c'); // abajur
}
function frente(c) {
  for (const s of [-1, 1]) { caixa(c, s * 76 - 5, -112, 10, 112, 2, '#9a6238'); bola(c, s * 77, 0, 13, '#fff', 5); }
  // telhado de casinha, com neve e chaminé
  caixa(c, 40, -152, 18, 34, 2, '#8a4a3c'); caixa(c, 37, -156, 24, 8, 3, '#fafdfb');
  poligono(c, [[-96, -104], [0, -154], [96, -104]], LILAS); poligono(c, [[-84, -106], [0, -149], [84, -106]], '#8470a6');
  c.beginPath(); c.moveTo(0, -161); c.lineTo(-100, -108); c.quadraticCurveTo(-90, -98, -78, -108); c.quadraticCurveTo(-60, -112, -48, -126); c.quadraticCurveTo(-30, -124, 0, -146); c.quadraticCurveTo(30, -124, 48, -126); c.quadraticCurveTo(60, -112, 78, -108); c.quadraticCurveTo(90, -98, 100, -108); c.closePath(); c.fillStyle = '#fafdfb'; c.fill();
  // babado de crochê
  for (let i = 0; i < 12; i++) bola(c, -77 + i * 14, -104, 8, i % 2 ? '#fbf6ec' : '#e9b8c3', 7); caixa(c, -86, -110, 172, 6, 2, '#9a6238');
  caixa(c, -36, -19, 72, 19, 4, CREME); c.font = `600 13px ${TITULO}`; c.fillStyle = '#5a4778'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PARA CASA', 0, -9);
}
export function criarSalinha(E) {
  const tras = carimbo(200, 130, 100, 114, E, fundo), na = carimbo(210, 184, 105, 168, E, frente), { x, y } = MOVEIS;
  return {
    y, x0: x - 105, x1: x + 105, y0: y - 200, y1: y + 14,
    desenhar(c, t) {
      carimbar(c, tras, x, y); tiaPoltrona(c, x, y - 17, { escala: 0.72, t, sono: t % 24000 > 9000 ? 1 : 0 }); carimbar(c, na, x, y);
      if (t) for (let i = 0; i < 3; i++) { const k = (t / 4200 + i / 3) % 1; bola(c, x + 49 + Math.sin(k * 5 + i) * 5, y - 158 - k * 38, 4 + k * 7, `rgba(255,255,255,${0.5 * (1 - k)})`); } // fumacinha
    },
  };
}

// ---------- dentro da loja ----------
const L = 560, A = 270;
// Relíquias do grupo, na prateleirinha em cima dela: { titulo, x, y: 62, desenhar, fala }.
// Mesma regra das outras lojas: a fala é indireta e não explica a piada.
const REFERENCIAS = [];

function cena(c, t, falando, { casa, escolhido, quieta }) {
  c.fillStyle = '#54456f'; c.fillRect(0, 0, L, A);
  for (let y = 18, l = 0; y < 216; y += 30, l++) for (let x = (l % 2) * 21 + 10; x < L; x += 42) florzinha(c, x, y, 2.6, 'rgba(255,235,220,.13)', 'rgba(255,235,220,.2)');
  const luz = c.createRadialGradient(36, 110, 10, 36, 110, 230); luz.addColorStop(0, 'rgba(255,214,130,.55)'); luz.addColorStop(1, 'rgba(255,214,130,0)'); c.fillStyle = luz; c.fillRect(0, 0, L, A);
  caixa(c, 33, 126, 5, 92, 1, '#5a3820'); poligono(c, [[12, 130], [22, 92], [49, 92], [59, 130]], '#f2cc5c'); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(18, 124, 35, 3); // abajur
  caixa(c, 62, 62, 156, 7, 2, '#b37748'); for (const x of [74, 200]) caixa(c, x, 69, 6, 9, 1, '#8a5430');
  if (!REFERENCIAS.length) { for (const [x, cor] of [[84, '#c8323a'], [104, '#5f9e86'], [94, '#e8b23a']]) { const y = x === 94 ? 40 : 53; bola(c, x, y, 10, cor); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.3; for (const a of [0, 2, 4]) { c.beginPath(); c.arc(x, y, 6.4, a, a + 1.5); c.stroke(); } } caixa(c, 134, 40, 26, 22, 4, '#fbf6ec'); c.strokeStyle = '#fbf6ec'; c.lineWidth = 3; c.beginPath(); c.arc(162, 50, 5, -1.4, 1.4); c.stroke(); florzinha(c, 147, 51, 3.4, '#d2607a'); caixa(c, 184, 34, 18, 28, 2, '#8a5430'); caixa(c, 187, 37, 12, 16, 1, '#7fb4c4'); }
  for (const r of REFERENCIAS) { c.save(); c.translate(r.x, r.y); r.desenhar(c); c.restore(); }
  // a sua casa, já com a peça escolhida: um quadro na parede
  const p = pecaDaCasa(escolhido), larg = 286, x = 256, y = 8;
  caixa(c, x - 6, y - 4, larg + 12, 211, 5, '#8a5c0a'); caixa(c, x - 3, y - 1, larg + 6, 205, 3, OURO);
  c.save(); c.beginPath(); c.rect(x, y + 1, larg, 200); c.clip(); c.translate(x, y + 1); maqueteDaCasa(c, p ? { ...casa, [p.parte]: p.valor } : casa, larg, t); c.restore();
  tiaPoltrona(c, 140, 246, { escala: 1.38, t, fala: falando, sono: quieta > 6500 ? 1 : 0 });
  caixa(c, 0, 216, L, 11, 0, '#c98a56'); caixa(c, 0, 226, L, 50, 0, MADEIRA); for (let i = 0; i < 28; i++) bola(c, i * 20 + 10, 228, 10, i % 2 ? '#fbf6ec' : '#e9b8c3', 8);
}

export const POLTRONA = {
  titulo: 'Coisas para casa da Tia Poltrona', referencias: REFERENCIAS, cena, onde: 'casa',
  verbos: { por: 'Pôr em casa', tirar: 'Tirar', usando: 'Na sua casa' },
  grupos: [['Parede e piso', ['parede-', 'piso-']], ['Tapetes', 'tapete-'], ['Móveis', ['sofa-', 'canto-']], ['Para pendurar', ['quadro-', 'luz-']]],
  peca: pecaDaCasa, vende: (id) => !!pecaDaCasa(id), nome: (id) => pecaDaCasa(id).nome,
  miniatura(c, id, avatar, t) { miniaturaDaCasa(c, pecaDaCasa(id), t); },
  falas: {
    ola: ['Entra, meu bem, está frio aí fora. Escolha uma peça e veja no quadro como fica na sua casa.', 'Ô de casa! Quer dizer... a casa é minha. Pode olhar tudo.'],
    volta: ['Voltou, meu bem? Eu nem cochilei desta vez. Só um pouquinho.', 'Olha só quem veio! Sente aqui. Em mim não, na outra.'],
    minhaCasa: ['Suas coisas estão todas aqui, meu bem. É só escolher e pôr no lugar.'],
    oferece: (n, m) => `${n}, que gracinha. Fica por ${m}. Já viu no quadro como...`,
    // comentário próprio de algumas peças (sempre indireto, sem explicar a piada)
    sobre: {
      'parede-noite': 'Esse eu olho e já me dá um sono... Hã? São oito moedas, meu bem.',
      'piso-gelo': 'Bonito, não é? Só não atravesse de meia.',
      'tapete-biscoito': 'É tapete, viu? Já tive de avisar duas pessoas hoje.',
      'sofa-florido': 'Esse sofá é meu primo. Trate com carinho.',
      'canto-aquario': 'São três peixinhos. Eu contava para dormir, mas nunca passei do segundo.',
      'canto-fliperama': 'Isso apita a noite toda. Eu não escuto nada, durmo muito bem.',
      'quadro-cuco': 'Marca a hora certinha. Foi ele que me acordou agora.',
      'luz-globo': 'Com isso ninguém dorme. Ninguém, tirando...',
    },
    falta: (n, m, f) => `${n}: ${m}, meu bem. Ainda faltam ${f}. Eu guardo para você. Se eu lembrar.`,
    tem: (n) => `${n}? Já é seu, meu bem. É só pôr no lugar.`,
    comprou: (n) => `Pronto, ${n} é seu! Quer que eu já mande pôr em casa?`,
    vestiu: ['Mandei entregar. Vá lá ver, ficou um aconchego!', 'Prontinho, já está no lugar.', 'Ficou lindo. Me chame para o café.'], tirou: 'Guardei para você, meu bem. É só pedir de volta.',
  },
};
