// CABIDEIRO — a loja de adereços e o dono dela, o Seu Cabideiro.
// A janela de compras é a mesma da Dona Cômoda (loja.js); aqui ficam só as
// diferenças: a barraca, o vendedor, o que ele diz e o espelho de provar.

import { DO_CABIDEIRO } from './reliquias.js';
import { ADERECOS } from './mapa.js';
import { carimbo, carimbar, poligono, caixa, bola } from './cenario.js';
import { desenharAvatar, desenharGorro, peca, MANEQUIM } from './avatar.js';

const TITULO = '"Crimson Text", Georgia, serif';
const AZUL = '#2b4a63', CREME = '#f6ecd8', OURO = '#e8b23a', MADEIRA = '#7b4a2a';

// ---------- o Seu Cabideiro ----------
// Um cabideiro de pé, alto e vaidoso. Origem no chão, uns 150 de altura.
function seuCabideiro(c, x, y, { escala = 1, t = 0, fala = false } = {}) {
  const balanca = Math.sin(t / 700) * 0.018, respira = Math.sin(t / 560) * 0.8;
  c.save(); c.translate(x, y); c.scale(escala, escala); c.rotate(balanca);
  c.lineCap = c.lineJoin = 'round';
  for (const s of [-1, 0, 1]) { c.strokeStyle = '#4f2e18'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, -14); c.quadraticCurveTo(s * 14, -10, s * 18, -1); c.stroke(); }
  caixa(c, -4, -84, 8, 76, 3, MADEIRA);
  c.translate(0, respira);
  // os ganchos são os braços: num, um cachecol; no outro, um guarda-chuva
  for (const s of [-1, 1]) { c.strokeStyle = MADEIRA; c.lineWidth = 5.5; c.beginPath(); c.moveTo(0, -60); c.quadraticCurveTo(s * 24, -54, s * 32, -70); c.stroke(); bola(c, s * 32, -72, 4.4, OURO); }
  const vento = Math.sin(t / 620) * 1.6;
  c.strokeStyle = '#c8323a'; c.lineWidth = 7; c.beginPath(); c.moveTo(-28, -64); c.quadraticCurveTo(-34, -46, -29 + vento, -26); c.stroke(); c.strokeStyle = CREME; c.lineWidth = 1.6; for (const d of [-33, -42]) { c.beginPath(); c.moveTo(-35 + vento * 0.4, d); c.lineTo(-27 + vento * 0.4, d + 1); c.stroke(); }
  c.strokeStyle = '#26302c'; c.lineWidth = 2; c.beginPath(); c.moveTo(29, -62); c.quadraticCurveTo(35, -66, 35, -58); c.lineTo(35, -52); c.stroke(); poligono(c, [[31, -52], [39, -52], [35.5, -18]], '#2f7a4b');
  // colete com botões e a fita métrica no pescoço
  poligono(c, [[-14, -68], [14, -68], [12, -32], [0, -26], [-12, -32]], AZUL); poligono(c, [[-6, -68], [6, -68], [0, -50]], CREME);
  for (const by of [-46, -39, -32]) bola(c, 0, by, 1.6, OURO);
  poligono(c, [[0, -65], [-9, -70], [-9, -60]], '#c8323a'); poligono(c, [[0, -65], [9, -70], [9, -60]], '#c8323a'); bola(c, 0, -65, 2.6, '#8f1f28');
  for (const s of [-1, 1]) { c.strokeStyle = '#ffd75e'; c.lineWidth = 4; c.beginPath(); c.moveTo(s * 8, -70); c.quadraticCurveTo(s * 13, -58, s * 10, -41); c.stroke(); c.strokeStyle = '#8a5c0a'; c.lineWidth = 0.9; for (const d of [-44, -49, -54, -59]) { c.beginPath(); c.moveTo(s * 9.4, d); c.lineTo(s * 12.6, d); c.stroke(); } }
  // cabeça oval de madeira
  bola(c, 0, -87, 17, '#c98a56', 18); bola(c, 0, -80, 13, 'rgba(110,60,25,.14)', 9);
  const pisca = t && t % 3700 < 130;
  for (const s of [-1, 1]) {
    if (pisca) { c.strokeStyle = '#3b2414'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(s * 7 - 3.5, -89); c.lineTo(s * 7 + 3.5, -89); c.stroke(); }
    else { bola(c, s * 7, -89, 4.6, '#fff', 4.2); bola(c, s * 7 + 0.6, -88.2, 2.2, '#2a1410'); c.fillStyle = '#b87846'; c.fillRect(s * 7 - 5, -94, 10, 2.8); } // pálpebra de quem está avaliando
  }
  c.strokeStyle = '#4f2e18'; c.lineWidth = 1.9; c.beginPath(); c.moveTo(-11.5, -94.5); c.lineTo(-3.5, -94); c.moveTo(3.5, -97); c.quadraticCurveTo(8, -100, 12, -96.5); c.stroke();
  c.strokeStyle = OURO; c.lineWidth = 1.6; c.beginPath(); c.arc(7, -89, 6.4, 0, Math.PI * 2); c.moveTo(13, -87); c.quadraticCurveTo(18, -78, 12, -70); c.stroke(); // monóculo
  bola(c, 0, -83, 2.6, '#a9683a', 3);
  if (fala && Math.sin(t / 75) > -0.2) bola(c, 0, -74.5, 3.4, '#4a1512', 2.4 + Math.sin(t / 60));
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -79.5); c.quadraticCurveTo(s * 7, -83, s * 11, -78); c.quadraticCurveTo(s * 15, -75, s * 16, -81); c.quadraticCurveTo(s * 18.5, -73, s * 11, -74.5); c.quadraticCurveTo(s * 5, -76, 0, -77.5); c.closePath(); c.fillStyle = '#3b2414'; c.fill(); }
  // a pilha de chapéus, cada um atrasado em relação ao de baixo
  const pende = Math.sin(t / 700 - 0.5) * 0.03;
  c.translate(0, -101); c.rotate(pende); bola(c, 0, 0, 23, '#5a3820', 4.4); c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(-14, -16, -4, -14); c.quadraticCurveTo(0, -11, 5, -14); c.quadraticCurveTo(14, -16, 14, 0); c.closePath(); c.fillStyle = '#7b4a2a'; c.fill(); caixa(c, -14, -5, 28, 4.4, 1, '#c8323a');
  c.translate(1, -14); c.rotate(pende * 1.6 - 0.06); bola(c, 0, 0, 17, '#1f5a45', 3.6); c.beginPath(); c.moveTo(-11, 0); c.bezierCurveTo(-12, -17, 12, -17, 11, 0); c.closePath(); c.fillStyle = '#2f7a4b'; c.fill(); caixa(c, -11, -4, 22, 3.4, 1, OURO);
  c.translate(-1, -13); c.rotate(pende * 2 + 0.13); caixa(c, -11, -2, 22, 3.2, 1.5, '#26302c'); caixa(c, -7, -16, 14, 15, 1.5, '#26302c'); caixa(c, -7, -6, 14, 3, 0, '#b06fa8');
  c.restore();
}

// ---------- a barraca na praça: um provador de lona ----------
function fundo(c) {
  bola(c, 0, -2, 90, 'rgba(18,56,41,.2)', 12);
  caixa(c, -70, -136, 140, 136, 3, '#33261f'); c.fillStyle = 'rgba(255,220,160,.09)'; for (let x = -66; x < 66; x += 22) c.fillRect(x, -134, 10, 130);
  // varal com fantasias penduradas
  c.strokeStyle = '#c9a15a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-66, -112); c.quadraticCurveTo(0, -106, 66, -112); c.stroke();
  for (const [x, cor] of [[-52, '#8c6cab'], [-36, '#c8323a'], [40, '#4fa39c'], [55, OURO]]) { c.strokeStyle = '#e6d9bd'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - 7, -101); c.lineTo(x, -107); c.lineTo(x + 7, -101); c.stroke(); poligono(c, [[x - 6, -101], [x + 6, -101], [x + 8, -68], [x - 8, -68]], cor); }
}
function frente(c) {
  for (const s of [-1, 1]) {
    caixa(c, s * 74 - 4.5, -134, 9, 134, 2, MADEIRA); bola(c, s * 75, 0, 12, '#fff', 5);
    // cortina presa de lado
    c.beginPath(); c.moveTo(s * 72, -132); c.lineTo(s * 40, -132); c.quadraticCurveTo(s * 45, -88, s * 66, -76); c.quadraticCurveTo(s * 56, -58, s * 60, -40); c.lineTo(s * 72, -40); c.closePath(); c.fillStyle = '#a62b36'; c.fill();
    c.strokeStyle = 'rgba(70,10,15,.35)'; c.lineWidth = 1.6; for (const d of [50, 60]) { c.beginPath(); c.moveTo(s * d, -130); c.quadraticCurveTo(s * (d + 4), -94, s * 68, -78); c.stroke(); }
    caixa(c, s * 66 - 7, -79, 14, 5, 2, OURO);
  }
  caixa(c, -82, -46, 164, 9, 3, '#c98a56'); caixa(c, -77, -37, 154, 37, 2, AZUL);
  c.strokeStyle = 'rgba(232,178,58,.55)'; c.lineWidth = 1.6; for (const x of [-71, 37]) c.strokeRect(x, -31, 34, 25);
  // teto de circo: gomos que se juntam na ponta
  for (let i = 0; i < 8; i++) { const x = -92 + i * 23, cor = i % 2 ? CREME : AZUL; c.beginPath(); c.moveTo(0, -192); c.quadraticCurveTo(x * 0.42, -152, x, -128); c.lineTo(x + 23, -128); c.quadraticCurveTo((x + 23) * 0.42, -152, 0, -192); c.closePath(); c.fillStyle = cor; c.fill(); bola(c, x + 11.5, -128, 11.5, cor, 8); }
  c.beginPath(); c.moveTo(0, -196); c.quadraticCurveTo(-18, -170, -47, -151); c.quadraticCurveTo(-36, -146, -27, -153); c.quadraticCurveTo(-14, -142, -3, -153); c.quadraticCurveTo(10, -143, 21, -154); c.quadraticCurveTo(33, -146, 45, -151); c.quadraticCurveTo(18, -170, 0, -196); c.fillStyle = '#fafdfb'; c.fill();
  // no topo, uma cartola no lugar da bandeira
  c.save(); c.translate(0, -193); c.rotate(-0.1); caixa(c, -14, -3, 28, 4, 2, '#26302c'); caixa(c, -9, -21, 18, 19, 2, '#26302c'); caixa(c, -9, -8, 18, 4, 0, '#c8323a'); c.restore();
  // placa pendurada num cabide
  c.strokeStyle = OURO; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-33, -28); c.lineTo(0, -40); c.lineTo(33, -28); c.stroke(); c.beginPath(); c.arc(0, -43, 3, Math.PI * 0.5, Math.PI * 1.9, true); c.stroke();
  caixa(c, -37, -28, 74, 20, 4, CREME); c.font = `600 12.5px ${TITULO}`; c.fillStyle = AZUL; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ADEREÇOS', 0, -17.5);
}
export function criarProvador(E) {
  const tras = carimbo(190, 156, 95, 142, E, fundo), na = carimbo(200, 236, 100, 222, E, frente), { x, y } = ADERECOS;
  const LUZES = ['#ffd24a', '#7dff8a', '#ff5a5a', '#5ad0ff'];
  return {
    y, x0: x - 100, x1: x + 100, y0: y - 222, y1: y + 14,
    desenhar(c, t) {
      carimbar(c, tras, x, y); seuCabideiro(c, x, y - 16, { escala: 0.74, t }); carimbar(c, na, x, y);
      for (let i = 0; i < 8; i++) { c.globalAlpha = t && Math.floor(t / 460 + i) % 3 === 0 ? 0.35 : 1; bola(c, x - 80 + i * 23, y - 120, 3.2, LUZES[i % 4]); }
      c.globalAlpha = 1;
    },
  };
}

// ---------- dentro da loja ----------
const L = 560, A = 270, ESPELHO = { x: 446, y: 212 };
// Relíquias do grupo, na prateleira de cima: { titulo, x, y: 98, desenhar, fala }.
// Mesma regra da Dona Cômoda: a fala é indireta e não explica a piada.
const REFERENCIAS = DO_CABIDEIRO;

function caixaDeChapeu(c, x, y, w, h, cor, fita) { caixa(c, x - w / 2, y - h, w, h, 3, cor); caixa(c, x - w / 2 - 2, y - h, w + 4, 8, 2, cor); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x - w / 2, y - h + 8, w, 2.4); caixa(c, x - 3, y - h, 6, h, 0, fita); for (const s of [-1, 1]) bola(c, x + s * 6, y - h - 3, 6, fita, 3.6); }

function cena(c, t, falando, { avatar, provando }) {
  c.fillStyle = '#23405a'; c.fillRect(0, 0, L, A);
  c.fillStyle = 'rgba(246,236,216,.07)'; for (let y = 14, i = 0; y < 216; y += 26, i++) for (let x = (i % 2) * 20 + 8; x < L; x += 40) { c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + 5, y); c.lineTo(x, y + 6); c.lineTo(x - 5, y); c.fill(); }
  const luz = c.createRadialGradient(L / 2, 30, 20, L / 2, 100, 330); luz.addColorStop(0, 'rgba(255,215,140,.4)'); luz.addColorStop(1, 'rgba(255,215,140,0)'); c.fillStyle = luz; c.fillRect(0, 0, L, A);
  for (const y of [98, 186]) { caixa(c, 14, y, 186, 8, 2, '#b37748'); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(17, y + 8, 180, 5); }
  // em cima, caixas de chapéu; embaixo, chapéus em suportes
  caixaDeChapeu(c, 176, 98, 36, 30, '#2f7a4b', OURO); caixaDeChapeu(c, 176, 65, 28, 18, CREME, '#a62b36');
  for (const [g, x] of [['pirata', 48], ['mago', 108], ['unicornio', 166]]) { caixa(c, x - 2.5, 160, 5, 26, 1, MADEIRA); bola(c, x, 186, 12, MADEIRA, 3); bola(c, x, 161, 15, '#c98a56', 9); c.save(); c.translate(x, 160); c.scale(0.92, 0.92); c.translate(0, 82); desenharGorro(c, g); c.restore(); }
  for (const r of REFERENCIAS) { c.save(); c.translate(r.x, r.y); r.desenhar(c); c.restore(); }
  // cortinas nos cantos de cima
  for (const s of [0, 1]) { c.save(); if (s) { c.translate(L, 0); c.scale(-1, 1); } poligono(c, [[0, 0], [150, 0], [96, 15], [44, 21], [0, 24]], '#a62b36'); c.fillStyle = OURO; c.fillRect(0, 0, 150, 3); c.restore(); }
  // o espelho mostra você, já com o conjunto escolhido
  const { x, y } = ESPELHO, vestido = { ...avatar };
  for (const id of provando) { const p = peca(id); vestido[p.parte] = p.valor; }
  caixa(c, x - 58, y - 196, 116, 200, 56, '#8a5c0a'); caixa(c, x - 55, y - 193, 110, 194, 53, OURO); 
  c.save(); c.beginPath(); c.roundRect(x - 48, y - 186, 96, 180, 46); c.clip();
  const vidro = c.createLinearGradient(x - 48, y - 186, x + 48, y); vidro.addColorStop(0, '#dcebf0'); vidro.addColorStop(1, '#8fb0bd'); c.fillStyle = vidro; c.fillRect(x - 48, y - 186, 96, 180);
  bola(c, x, y - 14, 60, '#7b98a4', 14);
  desenharAvatar(c, vestido, x, y - 16, { escala: 2, t });
  c.fillStyle = 'rgba(255,255,255,.26)'; poligono(c, [[x - 48, y - 90], [x + 10, y - 186], [x + 26, y - 186], [x - 48, y - 62]], 'rgba(255,255,255,.26)');
  c.restore();
  seuCabideiro(c, 288, 240, { escala: 1.42, t, fala: falando });
  caixa(c, 0, 216, L, 12, 0, '#c98a56'); caixa(c, 0, 227, L, 50, 0, AZUL); c.strokeStyle = 'rgba(232,178,58,.5)'; c.lineWidth = 2; for (let k = 10; k < L; k += 78) c.strokeRect(k, 236, 66, 40);
}

export const CABIDEIRO = {
  titulo: 'Adereços do Seu Cabideiro', referencias: REFERENCIAS, cena,
  grupos: [['Corpo', 'madeira-'], ['Na cabeça', 'gorro-'], ['Roupas', 'roupa-'], ['Acessórios', 'acessorio-']], // [título, começo do id]
  vende: (id) => !!peca(id), nome: (id) => peca(id).nome,
  // sempre no manequim: quem mostra a pessoa é o espelho
  miniatura(c, id, _, t) { const p = peca(id); c.translate(32, 67); c.scale(0.5, 0.5); desenharAvatar(c, { ...MANEQUIM, [p.parte]: p.valor }, 0, 0, { escala: 1, t }); },
  // Dá para juntar uma peça de cada lugar do corpo e levar tudo de uma vez.
  conjunto: { madeira: 'Corpo', gorro: 'Cabeça', roupa: 'Roupa', acessorio: 'Acessório' },
  sons: { abre: 'sanfona', escolhe: 'cabide', veste: 'ziper', tira: 'pano' },
  // [o que aparece no balão, código da gravação]: ver vozes.js. Ele é francês.
  falas: {
    ola: [['Oh là là... Dá para salvar, mon ami. Escolha uma peça e olhe no espelho.', 'S01'], ['Entre, mon amour, entre. Alguém precisa cuidar desse visual.', 'S02'], ['Já vi armário pior, chéri. Não muitos.', 'S03']],
    volta: [['Voltou! Bien sûr. Uma peça só nunca basta.', 'S04'], ['Olha quem voltou, e quase chique. Quase, mon ami.', 'S05']],
    oferece: [[(n, m) => `${n}, por ${m}. Olhe no espelho, mon amour, e me diga se não são moedas bem gastas.`, 'S06'], [(n, m) => `Oh là là! ${n}, por ${m}.`, 'S21']],
    // comentário próprio de algumas peças (sempre indireto, sem explicar a piada)
    sobre: {
      'gorro-boina': ['Boina verde, recém-chegada. Dessas eu nunca vendo uma só, mon ami: elas andam em bando.', 'S23'],
      'acessorio-coracao': ['Sobre este colar eu só falo bem, chéri. Já vi muita guerra começar por menos.', 'S24'],
      'acessorio-galante': ['Cuidado com este bigode, mon amour. Já teve gente suspirando só de abrir a caixa.', 'S25'],
      'acessorio-granada': ['Um mestre das fantasias já vestiu este par. Só não recomendo, mon ami, para quem tem pavio curto.', 'S26'],
      'acessorio-manopla': ["Seis joias numa luva só. S'il vous plaît, não estale os dedos aqui dentro.", 'S27'],
      'roupa-quimono': ['Quimono de treino. O antigo dono vivia dizendo que ainda não era a forma final. Mon Dieu, que demora.', 'S28'],
      'roupa-nuvens': ['Manto de nuvens. Quem usa este costuma andar em dupla e falar pouco. Que charme, non?', 'S29'],
      'roupa-colegial': ['Casaco de colegial, com corrente e tudo. Fica très chic em quem sabe parar no lugar certo.', 'S30'],
      'roupa-heroi': ['Traje de herói. A identidade secreta não vem junto, pardon.', 'S31'],
      'roupa-noel': ["O dono legítimo está de férias. Devolva antes que ele note, d'accord?", 'S32'],
      'gorro-roqueiro': ['Peruca? Non! Isso é rock na veia, mon ami. Fica ótima em foto no espelho.', 'S33'],
      'gorro-doutora': ['Cartola de rena estudada. Se elogiar, chéri, ela finge que nem ligou.', 'S34'],
    },
    falta: [[(n, m, f) => `${n}: ${m}. Ainda ${f}, chéri. Mas olhar no espelho é de graça.`, 'S07'], [(n, m, f) => `Non, non, non. ${n} custa ${m}, e ${f}.`, 'S20']],
    tem: [(n) => `${n}? Mas isso já é seu, mon ami. Use com moderação. Ou não.`, 'S08'],
    comprou: [(n) => `Magnifique! ${n}: excelente escolha. Agora é só vestir.`, 'S09'],
    vestiu: [['Voilà! Agora sim!', 'S10'], ['Mon Dieu, que diferença. Eu me emociono.', 'S11'], ['Très chic! Caiu como uma luva. E olha que é um armário.', 'S12']],
    tirou: ["Já vai tirar? C'est la vie. O gosto é seu.", 'S13'],
    // o conjunto
    juntou: ['Um conjunto? Agora estamos conversando, mon ami.', 'S15'],
    menos: [['Tirou essa? Eu não ia dizer nada, chéri, mas concordo.', 'S16'], ['Ai, ai. Eu já estava me apegando.', 'S22']],
    apertou: ['Pardon, o conjunto passou do seu bolso. Tire uma peça. Vai doer, eu sei.', 'S17'],
    levou: ['Levou tudo! Magnifique! Eu sabia que havia bom gosto aí. Em algum lugar.', 'S18'],
    // sem balão: só tocam se houver gravação
    tchau: [null, 'S14'], espera: [null, 'S19'],
  },
};
