// RECANTOS — as pequenas referências do grupo espalhadas pela vila.
//
// Regra da casa: tudo é INDIRETO. O desenho e a fala descrevem a coisa; nunca
// dizem de quem é, nem explicam a piada. Vale também para os comentários daqui.
//
// Para criar outro: a posição vai em RECANTOS, no mapa.js (assim o mapa não planta
// nada em cima); aqui entram o clique (TOQUES) e o desenho (criarRecantos).

import { RECANTOS } from './mapa.js';
import { carimbo, carimbar, poligono, caixa, bola } from './cenario.js';
import { desenharAvatar, desenharBatida } from './avatar.js';
import { batuque, sons, DURA } from './batuque.js';
import { falar, calarVoz, prepararVozes } from './vozes.js';

const { sin, cos, PI, abs, floor } = Math;
const TEXTO = '"DM Sans", system-ui, sans-serif', TITULO = '"Crimson Text", Georgia, serif';
const { toppers, tambor, bruto, filosofo, danca, moto } = RECANTOS;

// ---------- o que acontece no clique ----------
// Mesmo formato das ATRACOES: alcance é [meia largura, altura] e "para" é onde a
// pessoa fica. "pensa" sai no balão de quem clicou.
export const TOQUES = {
  toppers: { ...toppers, alcance: [58, 165], para: { x: toppers.x - 44, y: toppers.y + 20 }, pensa: ['(Entalharam isso com capricho. Quem assina uma árvore não pretende ser esquecido.)', '(Sete letras no tronco. A árvore não reclamou, então deve concordar.)', '(Dá para sentir as letras com a mão. Alguém passou uma tarde inteira aqui.)'] },
  tambor: { ...tambor, alcance: [34, 110], para: lugarNoTambor },
  bruto: { ...bruto, alcance: [58, 125], para: { x: bruto.x - 78, y: bruto.y + 16 } },
  filosofo: { ...filosofo, alcance: [44, 118], para: { x: filosofo.x - 70, y: filosofo.y + 14 } },
  danca: { ...danca, alcance: [50, 118], para: { x: danca.x - 78, y: danca.y + 14 } },
  moto: { ...moto, alcance: [52, 62], para: { x: moto.x - 74, y: moto.y - 6 }, pensa: ['(O rastro faz três curvas. A rua, nenhuma.)', '(O motor já esfriou. A história, pelo jeito, ainda não.)', '(Quem deixou isto aqui voltou a pé. E em zigue-zague.)'] },
};

// O tambor é de um por vez: quem chega depois fica do lado e bate palma.
const ATRAS_DO_TAMBOR = { x: tambor.x, y: tambor.y - 26 };
const noTambor = (p) => { const fim = p.caminho.at(-1) ?? p; return !p.local && Math.hypot(fim.x - ATRAS_DO_TAMBOR.x, fim.y - ATRAS_DO_TAMBOR.y) < 16; };
function lugarNoTambor(eu, pessoas) {
  return pessoas.some((p) => p.id !== eu.id && noTambor(p)) ? { x: tambor.x + (eu.x < tambor.x ? -66 : 66), y: tambor.y + 26 } : ATRAS_DO_TAMBOR;
}

// ---------- as falas ----------
// Cada conversa é uma fila de balões, ditos um depois do outro.
const FALAS_BRUTO = [
  ['Demorei três horas para montar esta roupa. O porrete já veio pronto.'],
  ['Armadura pesa. Vergonha também. Larguei as duas.'],
  ['Todo mundo pergunta do frio. Ninguém pergunta do porrete.'],
  ['Pesado? Que nada. Eu tremo assim por causa do frio.'],
  ['Me perguntaram onde está a força. Está no porrete, ué.'],
  ['Já morri quarenta e duas vezes para o mesmo sujeito. Hoje eu volto lá.'],
  ['Não é fralda. É armadura leve. Bem leve.'],
];
// O dançarino só sabe dizer isto, e sempre com voz gravada: ora uma, ora outra.
const QUEIXAS = [['Q01'], ['Q02']];
// O filósofo tem dois jeitos de falar:
//   REFLEXOES: com voz gravada (códigos do vozes.js), quando alguém conversa com ele.
//   RESMUNGOS: ainda sem gravação. Diz sozinho, baixinho, para quem passa perto.
// Chegou a gravação de um resmungo? Apague o texto daqui e ponha os códigos em cima.
const REFLEXOES = [['F01', 'F02', 'F03', 'F04'], ['F05', 'F06', 'F07']];
const RESMUNGOS = [
  ['Eu nasci armário, tenho portas. Passei anos achando que porta servia para fechar. Até que li, na entrada de uma mina, que bastava dizer "amigo".',
    'Pense nisso: séculos de sábios tentando arrombar uma parede, e a senha era a única palavra que ninguém ali andava usando.',
    'A liberdade é igualzinha. A gente empurra, faz força, chama reforço, e ela abre para dentro. Só não abre sem dobradiça, que porta sem dobradiça é tábua no chão.'],
  ['Todo mundo tem um anelzinho que não consegue largar. O seu acende quando chega mensagem, e você já olhou para ele duas vezes desde que chegou aqui.',
    'O pobre coitado da caverna passou quinhentos anos chamando o dele por um apelido carinhoso. Era ele quem tinha o anel? Ou era o anel que o tinha?',
    'Por isso eu digo: ande leve. Nem todo mundo que vagueia está perdido. Eu, por exemplo, estou neste canto há horas, e perdido estou só um pouco.',
    'E assista à versão estendida. São onze horas e pouco. Quem reclama da duração ainda não entendeu o que é tempo livre.'],
  ['Um velho parou no meio de uma ponte e disse a um monstro de fogo que dali ele não passava. As pessoas lembram do cajado. Eu lembro do que ele fez depois: caiu.',
    'A liberdade às vezes é isto: escolher onde ficar de pé, sabendo que a ponte não aguenta. E voltar, mais tarde, de roupa lavada.',
    'Eu mesmo já tentei barrar a passagem de alguém assim, numa cozinha, por causa do último pedaço de torta. Não tive a mesma presença.'],
];

// Quem fala: guarda o balão e anda na fila. sozinho: puxa assunto com quem passa perto.
function criarFalante(lugar, altura, conversas, sozinho) {
  let conversa = floor(Math.random() * conversas.length), fila = [], proxima = 0;
  return {
    ...lugar, altura, balao: null,
    puxar() { fila = [...conversas[conversa++ % conversas.length]]; this.balao = null; },
    calar() { fila = []; this.balao = null; },
    // Longe dele, o balão some: senão ficaria grudado na beira da tela.
    // ocupado: está falando de outro jeito, então só adia a próxima conversa.
    viver(eu, agora, ocupado) {
      if (ocupado) { proxima = agora + 9000; return; }
      if (eu.local || eu.voo || Math.hypot(eu.x - this.x, (eu.y - this.y) * 1.3) > 290) { this.balao = null; fila = []; proxima = agora + 900; return; }
      if (this.balao && agora < this.balao.ate) { proxima = agora + 6500; return; }
      if (!fila.length && sozinho && conversas.length && agora > proxima) this.puxar();
      if (!fila.length) return;
      const texto = fila.shift(); this.balao = { linhas: null, texto, ate: agora + 2600 + texto.length * 62 };
    },
  };
}

// Um falante com voz gravada. O balão dele É a legenda: mostra cada frase na hora em
// que é dita (quem marca o tempo é o vozes.js). Os trechos de uma conversa tocam em
// fila, e ele se cala se a pessoa for embora.
//   gravadas   conversas em códigos do vozes.js; resmungos: as que ele diz sozinho, sem voz
//   tom        altura das sílabas, para quando a gravação não chega
const LONGE = 290, PERTO_DE_OUVIR = 700, FOLGA = 450; // ms entre um trecho e outro
function criarFalanteComVoz(lugar, altura, { gravadas, resmungos = [], tom }) {
  const sozinho = criarFalante(lugar, altura, resmungos, true);
  let vez = floor(Math.random() * gravadas.length), fila = [], falando = false, livreEm = 0, baixou = false;
  const parar = () => { fila = []; if (falando) { falando = false; calarVoz(); } };
  const f = {
    ...lugar, altura, balao: null,
    puxar() { parar(); sozinho.calar(); f.balao = null; livreEm = 0; fila = [...gravadas[vez++ % gravadas.length]]; },
    calar() { parar(); sozinho.calar(); f.balao = null; },
    viver(eu, agora) {
      const d = Math.hypot(eu.x - f.x, (eu.y - f.y) * 1.3);
      if (!baixou && d < PERTO_DE_OUVIR) { baixou = true; prepararVozes(gravadas[0][0][0]); } // a letra dos códigos dele
      if (eu.local || eu.voo || d > LONGE) f.calar();
      if (falando && agora > livreEm) falando = false; // o trecho acabou
      if (!falando && fila.length) dizer(fila.shift(), agora);
      if (falando) { sozinho.viver(eu, agora, true); return; }
      sozinho.viver(eu, agora); f.balao = sozinho.balao;
    },
  };
  function dizer(codigo, agora) {
    livreEm = 0; f.balao = null;
    falar({
      codigo, altura: tom, repete: true,
      aoComecar: (ms) => { livreEm = performance.now() + ms + FOLGA; },
      legenda: (frase) => {
        f.balao = frase && { linhas: null, texto: frase, ate: Infinity, comVoz: true };
        if (!frase && performance.now() < livreEm - FOLGA) { falando = false; fila = []; } // outra voz o interrompeu
      },
    });
    falando = true; livreEm = agora + 4000; // prazo para o áudio chegar da internet
  }
  return f;
}

// ---------- desenhos parados ----------
function arvoreEntalhada(c) {
  bola(c, 0, 0, 52, 'rgba(18,56,41,.2)', 9);
  // tronco largo, com raízes e dois galhos
  c.beginPath(); c.moveTo(-50, 3); c.quadraticCurveTo(-32, -6, -31, -34); c.lineTo(-29, -84); c.lineTo(-46, -112); c.lineTo(-34, -114); c.lineTo(-14, -92); c.lineTo(16, -92); c.lineTo(38, -118); c.lineTo(48, -112); c.lineTo(30, -80); c.lineTo(31, -34); c.quadraticCurveTo(33, -6, 50, 3); c.quadraticCurveTo(24, -5, 14, 4); c.quadraticCurveTo(0, -4, -14, 5); c.quadraticCurveTo(-28, -4, -50, 3); c.closePath(); c.fillStyle = '#7b4a2a'; c.fill();
  c.strokeStyle = 'rgba(50,25,10,.35)'; c.lineWidth = 1.6; c.lineCap = 'round'; for (const [x, a, b] of [[-23, -78, -58], [-20, -28, -8], [22, -80, -60], [18, -30, -6], [2, -86, -70], [-4, -24, -10]]) { c.beginPath(); c.moveTo(x, a); c.quadraticCurveTo(x + 3, (a + b) / 2, x - 1, b); c.stroke(); }
  // copa em tufos, com neve
  for (const [x, y, r, cor] of [[-44, -116, 25, '#1b4632'], [44, -118, 25, '#1b4632'], [0, -112, 30, '#1b4632'], [-24, -136, 28, '#24573f'], [26, -138, 28, '#24573f'], [0, -152, 22, '#24573f'], [-52, -122, 15, '#2c6a4d'], [52, -124, 15, '#2c6a4d']]) bola(c, x, y, r, cor, r * 0.82);
  for (const [x, y, r] of [[-26, -154, 18], [24, -156, 18], [0, -168, 15], [-52, -133, 11], [54, -135, 11]]) bola(c, x, y, r, '#f4faf7', r * 0.45);
  // a casca foi raspada e as letras, entalhadas
  c.save(); c.rotate(-0.03); caixa(c, -29, -58, 58, 21, 5, '#d8a870'); caixa(c, -27, -56, 54, 17, 4, '#e6bf8b');
  c.font = `800 12.4px ${TEXTO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(255,246,225,.8)'; c.fillText('TOPPERS', 0.6, -46.2); c.fillStyle = '#4a2814'; c.fillText('TOPPERS', 0, -47); c.restore();
  bola(c, -42, 3, 14, '#fafdfb', 4); bola(c, 40, 4, 16, '#fafdfb', 4.5);
}
function corpoDoTambor(c) {
  bola(c, 0, 0, 30, 'rgba(18,56,41,.2)', 7);
  c.beginPath(); c.moveTo(-25, -44); c.quadraticCurveTo(-32, -22, -21, -3); c.quadraticCurveTo(0, 5, 21, -3); c.quadraticCurveTo(32, -22, 25, -44); c.closePath(); c.fillStyle = '#a62b36'; c.fill();
  c.strokeStyle = '#f6ecd8'; c.lineWidth = 2.4; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(-25 + i * 6.25, i % 2 ? -9 : -38); c.stroke();
  c.strokeStyle = '#e8b23a'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, -5, 22, 5, 0, 0.1, PI - 0.1); c.stroke(); c.beginPath(); c.ellipse(0, -43, 26, 7, 0, 0, PI); c.stroke();
}
const PELE = '#e3b08c', PELE_SOMBRA = '#c98f6c';
function magrelo(c) { // um homem só pele e osso, de fralda de pano. Tudo menos os braços
  bola(c, 0, 0, 24, 'rgba(18,56,41,.22)', 5); c.lineCap = c.lineJoin = 'round';
  // pernas de graveto, joelhos saltados e pés grandes
  for (const s of [-1, 1]) {
    c.strokeStyle = s < 0 ? PELE_SOMBRA : PELE; c.lineWidth = 5; c.beginPath(); c.moveTo(s * 6, -40); c.lineTo(s * 10, -21); c.lineTo(s * 8, -3); c.stroke();
    bola(c, s * 10, -21, 4.2, s < 0 ? '#bd8360' : PELE_SOMBRA); bola(c, s * 11, -2.5, 8, PELE, 3.4); for (const d of [2, 5, 8]) bola(c, s * (8 + d), -1.6, 1.3, '#f3cbb0');
  }
  // tronco fino, com as costelas à mostra
  c.beginPath(); c.moveTo(-14, -78); c.quadraticCurveTo(-11, -60, -8, -44); c.lineTo(8, -44); c.quadraticCurveTo(11, -60, 14, -78); c.quadraticCurveTo(0, -83, -14, -78); c.closePath(); c.fillStyle = PELE; c.fill();
  c.strokeStyle = PELE_SOMBRA; c.lineWidth = 1.4; for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 2, -70 + k * 4.6); c.quadraticCurveTo(s * 6, -72 + k * 4.6, s * (10.5 - k * 0.7), -67.5 + k * 4.6); c.stroke(); }
  c.beginPath(); c.moveTo(0, -73); c.lineTo(0, -56); c.stroke(); bola(c, 0, -49.5, 1.2, PELE_SOMBRA); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 2, -76); c.lineTo(s * 11, -77.5); c.stroke(); }
  // a fralda: um pano encardido enrolado e preso com um nó
  c.beginPath(); c.moveTo(-12, -47); c.lineTo(12, -47); c.quadraticCurveTo(15, -40, 12, -36); c.quadraticCurveTo(6, -34, 4, -28); c.quadraticCurveTo(0, -25, -4, -28); c.quadraticCurveTo(-6, -34, -12, -36); c.quadraticCurveTo(-15, -40, -12, -47); c.closePath(); c.fillStyle = '#d8cbb0'; c.fill(); c.strokeStyle = '#a8987a'; c.lineWidth = 1.2; c.stroke();
  for (const [a, b, d, e] of [[-10, -43, -2, -31], [10, -43, 2, -31], [-5, -45, 0, -36], [5, -45, 1, -37]]) { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a * 0.5, (b + e) / 2 + 2, d, e); c.stroke(); }
  caixa(c, -13, -49, 26, 5, 2.5, '#c4b494'); bola(c, 11, -46.5, 3.6, '#c4b494'); poligono(c, [[11, -46], [19, -43], [17, -38]], '#d8cbb0'); poligono(c, [[11, -46], [15, -37], [11, -36]], '#b8a888'); bola(c, -5, -39, 2.4, 'rgba(110,85,50,.35)', 1.8);
  // pescoço comprido e cabeça grande demais para o corpo
  c.strokeStyle = PELE_SOMBRA; c.lineWidth = 5.5; c.beginPath(); c.moveTo(0, -78); c.lineTo(0, -88); c.stroke();
  for (const s of [-1, 1]) bola(c, s * 13.5, -101, 3.6, PELE_SOMBRA, 5);
  c.beginPath(); c.moveTo(-13, -106); c.quadraticCurveTo(-13, -119, 0, -119); c.quadraticCurveTo(13, -119, 13, -106); c.quadraticCurveTo(13, -92, 6, -86); c.quadraticCurveTo(0, -83, -6, -86); c.quadraticCurveTo(-13, -92, -13, -106); c.closePath(); c.fillStyle = PELE; c.fill();
  for (const s of [-1, 1]) { poligono(c, [[s * 11, -97], [s * 6.5, -94], [s * 8, -89.5]], 'rgba(170,105,75,.45)'); bola(c, s * 5.4, -103, 4, '#fff', 4.6); bola(c, s * 5.4 + 0.8, -102.4, 1.6, '#2a1d14'); c.strokeStyle = 'rgba(140,85,90,.55)'; c.lineWidth = 1.1; c.beginPath(); c.arc(s * 5.4, -101, 5, 0.6, PI - 0.6); c.stroke(); c.strokeStyle = '#5a3820'; c.lineWidth = 2; c.beginPath(); c.moveTo(s * 2, -111); c.lineTo(s * 9, -109); c.stroke(); } // bochecha funda, olheira
  poligono(c, [[0, -102], [4.4, -94.5], [-1, -94.5]], PELE_SOMBRA); c.strokeStyle = '#7a3a30'; c.lineWidth = 1.7; c.beginPath(); for (let k = 0; k <= 6; k++) c.lineTo(-5 + k * 1.7, -89.8 + (k % 2) * 1.5); c.stroke(); // dentes batendo de frio
  c.fillStyle = 'rgba(90,56,32,.55)'; for (const [x, y] of [[-6, -87.5], [-3, -86], [0, -85.4], [3, -86], [6, -87.5], [-8, -90], [8, -90]]) c.fillRect(x, y, 1.1, 1.6); // barba rala
  c.strokeStyle = '#5a3820'; c.lineWidth = 1.7; for (const [x, a] of [[-6, -6], [-2, -2], [2, 3], [6, 7]]) { c.beginPath(); c.moveTo(x, -118); c.quadraticCurveTo(x + a * 0.4, -125, x + a, -125); c.stroke(); } // quatro fios de cabelo
}
function porrete(c) { // origem na mão; aponta para cima e é quase do tamanho dele
  c.beginPath(); c.moveTo(-5, 14); c.lineTo(5, 14); c.lineTo(8, -26); c.bezierCurveTo(26, -52, 28, -92, 12, -106); c.bezierCurveTo(-4, -114, -24, -102, -24, -80); c.quadraticCurveTo(-22, -46, -8, -26); c.closePath(); c.fillStyle = '#7a5433'; c.fill();
  bola(c, 7, -72, 11, 'rgba(255,225,170,.14)', 26); c.strokeStyle = 'rgba(45,25,10,.4)'; c.lineWidth = 2; for (const [x, y] of [[-12, -86], [8, -92], [-9, -58], [12, -62]]) { c.beginPath(); c.arc(x, y, 5, 0.4, 5); c.stroke(); }
  for (const [x, y, a] of [[-22, -88, 3.3], [-20, -62, 2.9], [22, -84, -0.2], [20, -58, 0.2], [-4, -108, -1.7]]) { c.save(); c.translate(x, y); c.rotate(a); poligono(c, [[-1, -4], [11, 0], [-1, 4]], '#c9c4b4'); c.restore(); }
  caixa(c, -6, -2, 12, 16, 3, '#c9b27a');
}
function motoCaida(c) {
  // rastro cheio de curvas e a neve remexida
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = 'rgba(90,120,130,.5)'; c.lineWidth = 5; c.beginPath(); c.moveTo(-150, -34); c.bezierCurveTo(-128, 14, -112, -56, -92, -16); c.bezierCurveTo(-80, 10, -66, -34, -44, -10); c.stroke();
  bola(c, 2, 0, 58, 'rgba(18,56,41,.18)', 9); c.save(); c.rotate(0.09);
  for (const [x, y] of [[-36, -16], [38, -13]]) { bola(c, x, y, 19, '#1f2426', 13); bola(c, x, y, 12.5, '#b9c2c6', 8); bola(c, x, y, 10, '#e8f0ee', 6.2); c.strokeStyle = '#8e989c'; c.lineWidth = 1.3; for (let i = 0; i < 4; i++) { const a = i * PI / 4; c.beginPath(); c.moveTo(x - cos(a) * 11, y - sin(a) * 7); c.lineTo(x + cos(a) * 11, y + sin(a) * 7); c.stroke(); } bola(c, x, y, 3, '#5c6669', 2.2); }
  c.strokeStyle = '#5c6669'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(-36, -16); c.lineTo(-10, -26); c.lineTo(20, -30); c.lineTo(38, -13); c.stroke();
  caixa(c, -14, -28, 26, 17, 5, '#454e52'); for (const x of [-9, -3, 3]) { c.fillStyle = '#8e989c'; c.fillRect(x, -26, 2.4, 13); }
  c.beginPath(); c.moveTo(-8, -30); c.quadraticCurveTo(4, -48, 22, -36); c.lineTo(20, -27); c.closePath(); c.fillStyle = '#c8323a'; c.fill(); caixa(c, -36, -36, 31, 8, 4, '#26302c'); // tanque e banco
  c.strokeStyle = '#8e989c'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(24, -34); c.lineTo(30, -47); c.lineTo(20, -52); c.stroke(); bola(c, 19, -52, 3.4, '#1f2426'); bola(c, 35, -37, 6, '#f2e6b8', 5); c.strokeStyle = '#5c6669'; c.lineWidth = 1; c.beginPath(); c.moveTo(32, -41); c.lineTo(36, -36); c.lineTo(34, -33); c.stroke(); // farol trincado
  c.strokeStyle = '#8e989c'; c.lineWidth = 4; c.beginPath(); c.moveTo(-6, -11); c.lineTo(-44, -6); c.stroke(); c.restore();
  // meio coberta de neve; o capacete rolou para o lado
  for (const [x, y, r] of [[-26, -36, 13], [6, -41, 10], [-48, 1, 18], [22, 3, 26], [58, 1, 15]]) bola(c, x, y, r, '#fafdfb', r * 0.36);
  bola(c, 72, -9, 10, '#e8b23a', 9); caixa(c, 66, -11, 14, 5, 2, '#26302c'); bola(c, 72, -17, 6, '#fafdfb', 2.4);
}
function pedestal(c) { // um toco com o anel em cima
  bola(c, 0, 0, 15, 'rgba(18,56,41,.2)', 4); caixa(c, -12, -22, 24, 22, 4, '#7b4a2a'); bola(c, 0, -22, 12, '#d8b77c', 4.6); c.strokeStyle = '#9a6238'; c.lineWidth = 1; c.beginPath(); c.ellipse(0, -22, 7, 2.6, 0, 0, PI * 2); c.stroke(); bola(c, -9, 0, 8, '#fafdfb', 3);
}

// O magrelo e o porrete, com a origem nos pés. ms: há quanto tempo mexeram com ele
// (a pancada no chão sai em PANCADA). O tabuleiro também chama este desenho.
export const PANCADA = 1320;
export function criarBruto(E) {
  const corpo = carimbo(70, 140, 35, 130, E, magrelo), arma = carimbo(76, 140, 38, 122, E, porrete);
  return (c, t, ms) => {
    // Mal aguenta o porrete: treme o tempo todo. Clicado, tenta erguer, falha, e a
    // pancada no chão faz ele próprio pular.
    const k = ms / 2200, tenta = k < 0.5 ? sin((k / 0.5) * PI / 2) : k < 0.6 ? 1 - ((k - 0.5) / 0.1) * 2 : k < 1 ? -1 + (k - 0.6) / 0.4 : 0;
    const treme = t ? sin(t / 34) * (k < 0.5 ? 1.5 : 0.55) : 0, pulo = k > 0.6 && k < 0.8 ? sin(((k - 0.6) / 0.2) * PI) * 15 : 0, tomba = 0.06 - tenta * 0.07 + treme * 0.006;
    const mx = 30, my = -52 - tenta * 9 + treme * 0.5;
    const braco = (de, meio, ate) => { c.strokeStyle = PELE_SOMBRA; c.lineWidth = 6; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(...de); c.lineTo(...meio); c.lineTo(...ate); c.stroke(); c.strokeStyle = PELE; c.lineWidth = 4; c.stroke(); };
    c.save(); c.translate(0, -pulo); c.rotate(tomba); carimbar(c, corpo, 0, 0); c.restore();
    c.save(); c.translate(mx, my - pulo * 0.4); c.rotate(0.42 - tenta * 0.3 + treme * 0.012); c.scale(1.22, 1.22); carimbar(c, arma, 0, 0); c.restore();
    // as duas mãos no cabo, com os cotovelos pontudos
    braco([-11, -76 - pulo], [-2, -56 - pulo], [mx - 3, my + 9 - pulo * 0.4]); braco([15, -76 - pulo], [32, -66 - pulo * 0.7], [mx + 1, my - 3 - pulo * 0.4]);
    for (const [x, y] of [[mx - 2, my + 9], [mx + 1, my - 3]]) { bola(c, x, y - pulo * 0.4, 5, PELE_SOMBRA); bola(c, x, y - pulo * 0.4, 4, PELE); }
    if (t) for (let i = 0; i < 2; i++) { const q = (t / 1300 + i / 2) % 1; c.globalAlpha = 1 - q; bola(c, -17 - q * 9, -112 + q * 20 - pulo, 2, '#7fc4e6', 3); } c.globalAlpha = 1; // suor, mesmo na neve
    if (k > 0.6 && k < 1) { const q = (k - 0.6) / 0.4; c.globalAlpha = 1 - q; for (let i = 0; i < 9; i++) bola(c, 44 + (i - 4) * (6 + q * 12), 2 - sin(q * PI) * (12 + (i % 3) * 6), 5 * (1 - q * 0.5), '#fff'); }
  };
}

// ---------- montagem ----------
export function criarRecantos(E, mexidos) {
  let musico = null; // quem está (ou esteve por último) no tambor
  const s = {
    arvore: carimbo(170, 200, 85, 186, E, arvoreEntalhada), tambor: carimbo(70, 64, 35, 54, E, corpoDoTambor),
    moto: carimbo(250, 80, 156, 62, E, motoCaida), toco: carimbo(40, 34, 20, 28, E, pedestal),
  };
  const falantes = { bruto: criarFalante(bruto, 132, FALAS_BRUTO, false), danca: criarFalanteComVoz(danca, 124, { gravadas: QUEIXAS, tom: 330 }), filosofo: criarFalanteComVoz(filosofo, 124, { gravadas: REFLEXOES, resmungos: RESMUNGOS, tom: 185 }) };
  const novo = (nome, [esq, dir, cima, baixo], desenhar) => { const { x, y } = RECANTOS[nome]; return { y, x0: x - esq, x1: x + dir, y0: y - cima, y1: y + baixo, desenhar(c, t) { c.save(); c.translate(x, y); desenhar(c, t, t && mexidos[nome] ? performance.now() - mexidos[nome] : 1e9); c.restore(); } }; };

  const objetos = [
    novo('toppers', [90, 90, 195, 16], (c, t, ms) => { // sacode e solta um pouco de neve
      const k = ms / 1200; c.save(); if (k < 1) c.rotate(sin(k * 30) * 0.02 * (1 - k)); carimbar(c, s.arvore, 0, 0); c.restore();
      if (k < 1) { c.globalAlpha = 1 - k; for (let i = 0; i < 12; i++) bola(c, sin(i * 2.7) * 56, -120 + (i % 4) * 14 + k * k * 105, 4 - (i % 3), '#fff'); }
    }),
    novo('tambor', [80, 80, 150, 12], (c) => {
      // Quem toca está atrás: o corpo já saiu antes do tambor, e os braços vêm por cima.
      const agora = performance.now(), ms = musico?.acao?.tipo === 'tambor' ? agora - musico.acao.t0 : -1, b = ms >= 0 && ms < DURA ? batuque(ms) : null, funda = b?.funda ?? 0;
      c.save(); c.scale(1 + funda * 0.025, 1 - funda * 0.03); carimbar(c, s.tambor, 0, 0); c.restore();
      bola(c, 0, -46, 25, '#f3e6cb', 7.5); bola(c, 0, -46 + funda * 1.6, 17 + funda * 3, funda > 0.3 ? '#fffdf4' : '#fff8e6', 4.8);
      if (!b?.segura) for (const l of [-1, 1]) { // descansando, cruzadas no couro
        c.lineCap = 'round'; for (const [cor, larg] of [['#8a5a34', 3.8], ['#d9a066', 2.2]]) { c.strokeStyle = cor; c.lineWidth = larg; c.beginPath(); c.moveTo(l * 21, -43.5); c.lineTo(l * -9, -49.5); c.stroke(); } bola(c, l * -9, -49.5, 3.4, '#f6ecd8');
      }
      if (!b) return;
      if (funda > 0) { c.globalAlpha = funda; for (const l of [-1, 0, 1]) bola(c, l * 14, -50 - (1 - funda) * 13 - abs(l) * -3, 1.8, '#fff'); c.globalAlpha = 1; } // a nevinha do couro pula
      desenharBatida(c, musico.avatar, musico.x - tambor.x, musico.y - tambor.y, musico.giro, b);
      c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = '#f6ecd8';
      sons(ms, (texto, i, k, forte) => { // saem pelos lados, para não tapar o rosto
        const l = i % 2 ? 1 : -1; c.globalAlpha = 1 - k * k; c.font = `800 ${forte ? 17 : 13}px ${TEXTO}`; c.fillStyle = forte ? '#c8323a' : '#123829';
        const x = l * (46 + k * 14 + (i % 3) * 4), y = -44 - k * 42; c.strokeText(texto, x, y); c.fillText(texto, x, y);
      });
      c.globalAlpha = 1;
    }),
    novo('bruto', [80, 110, 235, 12], criarBruto(E)),
    novo('filosofo', [60, 70, 150, 12], (c, t) => {
      // gesticula enquanto fala, uma mão de cada vez
      const fala = !!falantes.filosofo.balao && t, m = t / 620;
      desenharAvatar(c, { madeira: 'nogueira', rosto: 'sono', gorro: 'mago', acessorio: 'barba', cor: 'azul' }, 0, 0, { t, semente: 2, dir: -1, escala: E, inclina: t ? sin(t / 1700) * 0.03 : 0 });
      if (fala) { c.strokeStyle = 'rgba(18,56,41,.35)'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { const q = (m * 0.35 + i / 3) % 1; c.globalAlpha = sin(q * PI) * 0.7; bola(c, -30 - q * 16, -88 - q * 30, 2 + q * 3, '#fff'); } c.globalAlpha = 1; }
      carimbar(c, s.toco, 42, 4); // o anel gira devagar em cima do toco
      const g = t ? cos(t / 900) : 0.7; c.save(); c.translate(42, -30 + (t ? sin(t / 1100) * 2 : 0)); c.strokeStyle = '#b8860b'; c.lineWidth = 3.4; c.beginPath(); c.ellipse(0, 0, 0.8 + abs(g) * 6, 7, 0, 0, PI * 2); c.stroke(); c.strokeStyle = '#ffd75e'; c.lineWidth = 1.8; c.beginPath(); c.ellipse(0, 0, 0.8 + abs(g) * 6, 7, 0, 0, PI * 2); c.stroke(); c.restore();
    }),
    novo('danca', [100, 100, 170, 14], (c, t) => {
      // Gingado de verdade, passo de mentira: escorrega, trava no meio, gira para o
      // lado errado e volta como se fosse de propósito.
      const ciclo = (t % 9600) / 1200, passo = floor(ciclo), q = ciclo - passo, b = t / 260;
      let dx = sin(b) * 13, dy = abs(sin(b)) * 5, gira = sin(b) * 0.12, dir = 1, ms = t % 9000;
      if (passo === 2) { dx = -34 + q * 68; dy = abs(sin(q * PI * 5)) * 9; gira = -0.24; }
      if (passo === 3) { dx = 34; dy = 0; gira = 0.3; ms = 600; } // travou
      if (passo === 5) { dir = cos(q * PI * 4) || 0.01; dy = sin(q * PI) * 18; }
      if (passo === 6) { dx = 26 * sin(q * PI * 6); gira = 0.34 * sin(q * PI * 6 + 1); dy = 2; }
      c.save(); c.translate(t ? dx : 0, t ? -dy : 0); c.rotate(t ? gira : 0);
      desenharAvatar(c, { madeira: 'amarelo', rosto: 'sapeca', gorro: 'palha', acessorio: 'escuros', cor: 'trocada' }, 0, 0, { t, semente: 4, escala: E, dir, emote: t ? { nome: 'dancar', ms } : null }); c.restore();
    }),
    novo('moto', [160, 98, 66, 20], (c, t, ms) => { carimbar(c, s.moto, 0, 0); if (ms < 1600) { c.globalAlpha = 1 - ms / 1600; bola(c, 35, -36, 20 + sin(ms / 60) * 4, 'rgba(255,230,150,.6)'); } }), // o farol ainda pisca
  ];
  // Começa a tocar? Só quem está atrás do tambor, e se ninguém estiver tocando.
  const tocar = (p, mundo) => {
    const ocupado = musico && musico !== p && mundo.pessoas.get(musico.id) === musico && [musico.acao, musico.fila].some((a) => a?.tipo === 'tambor');
    if (ocupado || !noTambor(p)) return false;
    musico = p; return true;
  };
  return { objetos, falantes, tocar };
}
