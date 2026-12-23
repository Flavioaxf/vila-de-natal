// MAMULENGO — ninguém sabe quem ele é, então ninguém o vê direito: é só uma
// sombra de olhos amarelos, parada atrás de um pinheiro. Fica um pouco, some e
// aparece atrás de outro.
//
// Sem a lamparina (que está na cabana dele) só dá para notar um brilho nos olhos.
// Com ela, a sombra aparece e pode ser alcançada.
//
// Todos o veem na MESMA árvore sem nenhuma mensagem de rede: a rota é sorteada
// com semente (igual para todos) e a árvore da vez sai do relógio do servidor.
// Só viaja um recado, quando alguém o acha: aí ele se muda para a cabana.

import { CABANA, criarGrade, chao } from './mapa.js';
import { carimbo, carimbar, poligono, caixa, bola, brilho, objeto } from './cenario.js';
import { desenharAvatar } from './avatar.js';

const VEZ = 10000;  // tempo de cada árvore, contando o intervalo em que ele some
const FICA = 7600;  // quanto disso ele passa ali
const SURGE = 700;  // aparecendo ou sumindo
const TOLERANCIA = 1300; // chegou logo depois de ele sumir? Vale.
const PEGO = 3600, SOME = 900; // fala com quem o achou e se desfaz
const TEXTO = '"DM Sans", system-ui, sans-serif';
const sorte = (lista) => lista[Math.floor(Math.random() * lista.length)];

// ---------- a sombra ----------
// Origem no chão, uns 90 de altura. corpo e olhos: 0 a 1, o quanto se vê de cada.
export function desenharMamulengo(c, x, y, { t = 0, escala = 1, corpo = 1, olhos = 1, olhar = 0 } = {}) {
  c.save(); c.translate(x, y); c.scale(escala, escala);
  const b = (i) => (t ? Math.sin(t / 620 + i * 1.7) * 2.4 : 0), antes = c.globalAlpha;
  // o contorno treme e a barra se desfaz em fiapos; por fora, um borrão mais claro
  const vulto = (f) => {
    c.beginPath(); c.moveTo(-24 - f + b(0), 2);
    c.quadraticCurveTo(-27 - f, -26, -21 - f + b(1) * 0.4, -44); c.quadraticCurveTo(-17 - f, -52, -9, -53);
    c.bezierCurveTo(-19 - f, -62, -15 - f, -84 - f, b(2) * 0.3, -84 - f); c.bezierCurveTo(15 + f, -84 - f, 19 + f, -62, 9, -53);
    c.quadraticCurveTo(17 + f, -52, 21 + f + b(3) * 0.4, -44); c.quadraticCurveTo(27 + f, -26, 24 + f + b(4), 2);
    for (let i = 0; i < 7; i++) c.lineTo(20 + f - i * (40 + 2 * f) / 6.4, (i % 2 ? 5 : -7) + b(i)); c.closePath(); c.fill();
  };
  if (corpo > 0) { c.fillStyle = '#0b0a14'; for (const [f, a] of [[7, 0.14], [3.5, 0.3], [0, 0.94]]) { c.globalAlpha = antes * corpo * a; vulto(f); } }
  const pisca = t && t % 3700 < 170;
  if (olhos > 0 && !pisca) for (const s of [-1, 1]) {
    c.globalAlpha = antes * olhos * 0.34; bola(c, s * 6.2 + olhar, -68, 7, '#ffd21f', 5.4);
    c.globalAlpha = antes * olhos; c.save(); c.translate(s * 6.2 + olhar, -68); c.rotate(s * 0.22); bola(c, 0, 0, 3.7, '#ffd21f', 2.3); bola(c, 0, 0, 1.9, '#fff6c2', 1.2); c.restore();
  }
  c.restore();
}
// Quando alguém o acha, ele vira fumaça escura.
function fumaca(c, x, y, k) {
  if (k <= 0 || k >= 1) return;
  c.save();
  for (let i = 0; i < 11; i++) { const a = i * 2.4; c.globalAlpha = (1 - k) * 0.55; bola(c, x + Math.cos(a) * (8 + k * 30), y - 40 + Math.sin(a) * 26 - k * (20 + (i % 4) * 14), 14 * (1 - k * 0.5), i % 3 ? '#0b0a14' : '#2a2340'); }
  c.restore();
}

const FALAS_ACHADO = [
  (n) => `Eita, ${n}! Como você me achou? Aparece lá em casa.`,
  (n) => `Shhh, ${n}! Não conta pra ninguém. Vou pra cabana.`,
  (n) => `${n}... eu sabia que seria você. Te espero na cabana.`,
];

// ---------- na floresta ----------
// rota: as árvores, na ordem das visitas. hora(): relógio do servidor em ms.
// luz: esta pessoa pegou a lamparina (só vale na tela dela).
export function criarMamulengo(rota) {
  let pego = null;
  const eu = {
    x: 0, y: 0, lado: 1, balao: null, emCasa: false, luz: false, visivel: 0, hora: () => Date.now(),
    vez: () => Math.floor(eu.hora() / VEZ),
    lugarNa(n) { const a = rota[((n % rota.length) + rota.length) % rota.length], lado = n % 2 ? 1 : -1; return { x: a.x + lado * 24 * a.tamanho, y: a.y - 1, lado }; },
    // Lista com ele dentro, ou vazia se não está à vista. O mundo.js junta com as
    // pessoas para desenhar na ordem certa: a árvore vem depois e o cobre.
    aqui(agora = performance.now()) {
      if (pego) {
        if (agora - pego.t0 < PEGO + SOME) return [eu];
        pego = null; eu.balao = null; eu.emCasa = true;
      }
      if (eu.emCasa || !rota.length) return [];
      const n = eu.vez(), ms = eu.hora() - n * VEZ;
      if (ms > FICA) return [];
      Object.assign(eu, eu.lugarNa(n)); eu.visivel = Math.min(1, ms / SURGE, (FICA - ms) / SURGE);
      return [eu];
    },
    // Ainda dá para pegar quem foi clicado na vez n?
    alcancado(n, p) {
      if (pego || eu.emCasa) return false;
      const { x, y } = eu.lugarNa(n);
      return eu.hora() - n * VEZ < FICA + TOLERANCIA && Math.hypot(p.x - x, p.y - y) < 120;
    },
    achado(nome) { // quem achou. Vale para quem clicou e para quem recebeu o recado.
      if (pego || eu.emCasa || !rota.length) return false;
      const agora = performance.now();
      Object.assign(eu, eu.lugarNa(eu.vez())); pego = { t0: agora }; eu.y += 13; // sai de trás da árvore
      eu.balao = { linhas: null, texto: FALAS_ACHADO[nome.length % FALAS_ACHADO.length](nome), ate: agora + PEGO };
      return true;
    },
    desenhar(c, t) {
      if (pego) {
        const k = (performance.now() - pego.t0 - PEGO) / SOME;
        if (k < 1) { c.save(); c.globalAlpha = 1 - Math.max(0, k); desenharMamulengo(c, eu.x, eu.y, { t }); c.restore(); }
        fumaca(c, eu.x, eu.y, k); return;
      }
      const v = eu.visivel, respira = t ? 0.75 + 0.25 * Math.sin(t / 800) : 1;
      desenharMamulengo(c, eu.x, eu.y, { t, corpo: v * (eu.luz ? 0.8 : 0.13), olhos: v * (eu.luz ? 1 : 0.5) * respira, olhar: t ? Math.sin(t / 1500) * 1.5 : 0 });
    },
  };
  return eu;
}

// ---------- a cabana por fora ----------
function cabana(c) {
  c.save(); c.rotate(-0.035);
  caixa(c, 26, -138, 17, 40, 1, '#5d4a44'); caixa(c, 22, -141, 14, 7, 1, '#75605a'); // chaminé quebrada
  caixa(c, -60, -78, 120, 78, 2, '#5b4a3b');
  for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.13)' : 'rgba(255,230,190,.05)'; c.fillRect(-60 + i * 13.4, -78, 13.4, 78); }
  poligono(c, [[-78, -70], [-44, -124], [50, -120], [76, -74]], '#3d322b');
  c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2; for (const y of [-84, -97, -110]) { c.beginPath(); c.moveTo(-72 + (-y - 74) * 0.7, y); c.lineTo(70 - (-y - 74) * 0.6, y + 1); c.stroke(); }
  poligono(c, [[2, -98], [12, -110], [27, -106], [31, -94], [16, -87]], '#120d0a'); // buraco no telhado
  c.beginPath(); c.moveTo(-46, -127); c.lineTo(-2, -126); c.quadraticCurveTo(-8, -112, -24, -114); c.quadraticCurveTo(-38, -100, -58, -103); c.closePath(); c.fillStyle = '#eef6f2'; c.fill(); caixa(c, 34, -80, 40, 7, 3, '#eef6f2');
  // porta torta entreaberta
  caixa(c, -14, -52, 32, 52, 1, '#120d0a'); poligono(c, [[-14, -52], [8, -48], [8, 3], [-14, 0]], '#473629'); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5; for (const x of [-7, 1]) { c.beginPath(); c.moveTo(x, -50); c.lineTo(x, 1); c.stroke(); } bola(c, 4, -22, 1.8, '#8c7a5a');
  // janelas: o vidro é pintado depois, porque a luz pode acender
  for (const x of [-40, 40]) caixa(c, x - 13, -57, 26, 26, 1, '#2a211b');
  c.restore();
}
function tabuasEPlaca(c) {
  c.save(); c.rotate(-0.035);
  for (const [x, y, g] of [[-40, -49, 0.28], [-40, -39, -0.2], [40, -46, -0.35]]) { c.save(); c.translate(x, y); c.rotate(g); caixa(c, -18, -3, 36, 6, 1, '#7d6750'); bola(c, -14, 0, 1.1, '#2a211b'); bola(c, 14, 0, 1.1, '#2a211b'); c.restore(); }
  c.strokeStyle = 'rgba(240,245,242,.6)'; c.lineWidth = 0.9; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(18, -52 + i * 5); c.quadraticCurveTo(18 - i * 2, -52 + i * 2, 18 - i * 5, -52); c.stroke(); } // teia
  c.save(); c.translate(2, -66); c.rotate(0.13); caixa(c, -29, -8, 58, 15, 2, '#7d6750'); c.fillStyle = '#231913'; c.font = `800 8.5px ${TEXTO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NÃO ENTRE', 0, 0); c.restore();
  c.restore();
  bola(c, -58, 0, 18, '#fafdfb', 6); bola(c, 54, 0, 22, '#fafdfb', 7);
  // cerca caída
  for (const [x, g] of [[-92, -0.2], [-78, 0.12], [84, 0.3]]) { c.save(); c.translate(x, 6); c.rotate(g); caixa(c, -3, -26, 6, 26, 1, '#6b5847'); bola(c, 0, -26, 4.5, '#fafdfb', 2.4); c.restore(); }
  c.save(); c.translate(-85, -6); c.rotate(-0.14); caixa(c, -14, -5, 30, 4, 1, '#6b5847'); c.restore();
}
export function criarCabanaPorFora(E, mam) {
  const fundo = carimbo(200, 170, 100, 152, E, cabana), frente = carimbo(220, 120, 110, 100, E, tabuasEPlaca), { x, y } = CABANA;
  return {
    y, x0: x - 110, x1: x + 110, y0: y - 175, y1: y + 14,
    desenhar(c, t) {
      carimbar(c, fundo, x, y);
      if (mam.emCasa) { // luz de vela e fumaça: tem alguém em casa
        c.save(); c.translate(x, y); c.rotate(-0.035); c.globalAlpha = 0.86 + (t ? Math.sin(t / 90) * Math.sin(t / 37) * 0.14 : 0);
        for (const wx of [-40, 40]) caixa(c, wx - 11, -55, 22, 22, 1, '#ffb84d'); brilho(c, 0, -36, 92, 'rgba(255,170,70,.38)'); c.restore();
        for (let i = 0; i < 4 && t; i++) { const k = (t / 3800 + i / 4) % 1; bola(c, x + 30 + Math.sin(k * 5 + i) * 7 + k * 14, y - 144 - k * 56, 5 + k * 9, `rgba(235,240,238,${0.55 * (1 - k)})`); }
      }
      carimbar(c, frente, x, y);
    },
  };
}

// ---------- a cabana por dentro ----------
export const LOCAL_CABANA = -1; // as casas usam o id do dono, que é sempre positivo
const SALA = { largura: 820, altura: 600 }, PAREDE = 200;
export const ENTRADA_CABANA = { x: 410, y: 480 }, SAIDA_CABANA = { x: 410, y: 545 };
export const CAVALETE = { x: 165, y: 330 }, CANTINHO = { x: 590, y: 345 }, LAMPARINA = { x: 466, y: 306 };

// gente(): quem está na vila agora. São os retratos da parede: ele conhece todos.
export function criarCabana(mam, gente) {
  const E = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  const falante = { x: CANTINHO.x, y: CANTINHO.y, balao: null };
  const objetos = [
    { y: 1, x0: 0, x1: SALA.largura, y0: 0, y1: PAREDE, desenhar: (c) => retratos(c, gente()) },
    objeto(carimbo(190, 210, 95, 200, E, cavalete), CAVALETE.x, CAVALETE.y),
    { y: CAVALETE.y + 1, x0: 60, x1: 280, y0: 130, y1: 340, desenhar: (c) => palavra(c, mam.emCasa) },
    objeto(carimbo(130, 100, 65, 90, E, caixote), 712, 330),
    { y: 331, x0: 660, x1: 760, y0: 180, y1: 330, desenhar(c, t) { vela(c, 712, 262, mam.emCasa, t); } },
    { y: CANTINHO.y, x0: 520, x1: 660, y0: 200, y1: 360, desenhar(c, t) { if (mam.emCasa) desenharMamulengo(c, CANTINHO.x, CANTINHO.y - 5, { t, escala: 1.25, olhar: (falante.olhar?.x ?? 0) < CANTINHO.x ? -2 : 2 }); } },
    { y: LAMPARINA.y, x0: 410, x1: 522, y0: 230, y1: 320, desenhar(c, t) { if (!mam.luz) lamparina(c, LAMPARINA.x, LAMPARINA.y, t); } }, // some para quem já pegou
    { y: 5000, x0: 0, x1: SALA.largura, y0: 0, y1: SALA.altura, desenhar(c) { c.fillStyle = mam.emCasa ? 'rgba(40,14,4,.16)' : 'rgba(8,16,34,.42)'; c.fillRect(0, 0, SALA.largura, SALA.altura); } },
    // por cima da penumbra, para a chama chamar atenção no escuro
    { y: 5001, x0: 390, x1: 542, y0: 210, y1: 370, desenhar(c, t) { if (mam.luz) return; const { x, y } = LAMPARINA; brilho(c, x, y - 14, 62 + (t ? Math.sin(t / 240) * 4 : 0), 'rgba(255,205,90,.62)'); bola(c, x, y - 14, 3.4, '#ffd27a', 6.4); } },
  ].sort((a, b) => a.y - b.y);
  const obstaculos = [chao(CAVALETE.x, CAVALETE.y, 62, 30), chao(712, 330, 46, 34), chao(CANTINHO.x, CANTINHO.y + 4, 40, 24), chao(352, 292, 40, 18), chao(LAMPARINA.x, LAMPARINA.y, 12, 10)];
  return { ...SALA, interno: true, chao: pintarSala(), objetos, falante, grade: criarGrade(obstaculos, SALA, PAREDE + 30) };
}

function pintarSala() {
  const img = document.createElement('canvas'); img.width = SALA.largura; img.height = SALA.altura;
  const c = img.getContext('2d'), { largura: L, altura: A } = SALA;
  c.fillStyle = '#6d5a48'; c.fillRect(0, 0, L, A);
  for (let y = PAREDE, i = 0; y < A; y += 32, i++) { c.fillStyle = i % 2 ? 'rgba(255,235,200,.07)' : 'rgba(30,15,5,.1)'; c.fillRect(0, y, L, 32); c.fillStyle = 'rgba(25,12,4,.42)'; c.fillRect(0, y, L, 2); for (let x = (i % 3) * 80 + 50; x < L; x += 240) c.fillRect(x, y, 2, 32); }
  for (const [x, y, w] of [[270, 425, 74], [610, 488, 96], [85, 520, 66]]) { poligono(c, [[x, y + 3], [x + w * 0.4, y - 2], [x + w, y + 5], [x + w - 10, y + 24], [x + w * 0.5, y + 19], [x + 8, y + 27]], '#17100b'); }
  // parede de tábuas, com frestas por onde se vê a noite
  c.fillStyle = '#4e4034'; c.fillRect(0, 0, L, PAREDE);
  for (let x = 0, i = 0; x < L; x += 41, i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.16)' : 'rgba(255,230,190,.045)'; c.fillRect(x, 0, 41, PAREDE); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x, 0, 1.6, PAREDE); }
  c.fillStyle = '#2f251d'; c.fillRect(0, PAREDE - 8, L, 10); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, PAREDE + 2, L, 12);
  // o buraco do telhado: lua, facho de luz e o monte de neve que caiu por ele
  poligono(c, [[318, 0], [330, 26], [356, 20], [372, 34], [394, 0]], '#17344f'); bola(c, 354, 8, 9, '#f4efda');
  const luz = c.createLinearGradient(0, 0, 0, 330); luz.addColorStop(0, 'rgba(190,220,255,.34)'); luz.addColorStop(1, 'rgba(190,220,255,0)'); poligono(c, [[322, 0], [392, 0], [440, 330], [270, 330]], luz);
  bola(c, 352, 288, 56, '#e8f1f4', 15); bola(c, 344, 279, 34, '#fff', 12);
  // teias nos cantos
  c.strokeStyle = 'rgba(235,240,238,.4)'; c.lineWidth = 1;
  for (const [ox, s] of [[0, 1], [L, -1]]) { for (const [a, b] of [[88, 8], [66, 48], [14, 80]]) { c.beginPath(); c.moveTo(ox, 0); c.lineTo(ox + s * a, b); c.stroke(); } for (const r of [28, 50, 72]) { c.beginPath(); c.moveTo(ox + s * r, r * 0.09); c.quadraticCurveTo(ox + s * r * 0.62, r * 0.4, ox + s * r * 0.16, r * 0.94); c.stroke(); } }
  // tapete de retalhos onde ele senta, folhas de desenho e lápis espalhados
  const { x, y } = CANTINHO; bola(c, x, y, 76, '#74264c', 26); bola(c, x, y, 62, '#c99a43', 20); bola(c, x, y, 46, '#8f2f5e', 14);
  [[240, 395, 0.3], [330, 512, -0.4], [505, 432, 0.15], [700, 420, -0.2]].forEach(([px, py, g], i) => { c.save(); c.translate(px, py); c.rotate(g); caixa(c, -21, -13, 42, 27, 1, '#e9e2d0'); c.strokeStyle = ['#c8323a', '#3a6fa8', '#2f7a4b', '#8f2f5e'][i]; c.lineWidth = 2; c.beginPath(); for (let k = 0; k <= 12; k++) c.lineTo(-14 + k * 2.4, Math.sin(k * (0.8 + i * 0.35)) * 6); c.stroke(); c.restore(); });
  [[205, 360, '#c8323a', 0.6], [272, 372, '#3a6fa8', -0.3], [120, 385, '#e8b23a', 1.1], [455, 402, '#2f7a4b', 0.2]].forEach(([px, py, cor, g]) => { c.save(); c.translate(px, py); c.rotate(g); caixa(c, -12, -2, 20, 4, 1, cor); poligono(c, [[8, -2], [14, 0], [8, 2]], '#e3bd84'); c.restore(); });
  const s = SAIDA_CABANA; caixa(c, s.x - 60, s.y - 24, 120, 50, 4, '#4a3a2c'); c.strokeStyle = 'rgba(233,226,208,.5)'; c.setLineDash([7, 5]); c.strokeRect(s.x - 53, s.y - 17, 106, 36); c.setLineDash([]);
  c.fillStyle = '#e9e2d0'; c.font = `700 18px ${TEXTO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Saída', s.x, s.y + 2);
  return img;
}

// Os retratos de quem está na vila, ligados por barbante, como num quadro de detetive.
function retratos(c, pessoas) {
  const vagas = [[258, 100], [440, 76], [520, 128], [602, 74], [684, 122], [762, 72], [210, 40], [444, 158], [606, 164], [770, 160]].slice(0, Math.max(1, pessoas.length));
  c.strokeStyle = '#b3202a'; c.lineWidth = 1.4; c.beginPath(); vagas.forEach(([x, y]) => c.lineTo(x, y - 27)); c.stroke();
  pessoas.slice(0, vagas.length).forEach((p, i) => {
    const [x, y] = vagas[i]; c.save(); c.translate(x, y); c.rotate(Math.sin(i * 2.3) * 0.09);
    caixa(c, -23, -28, 46, 56, 1, '#e9e2d0'); caixa(c, -19, -24, 38, 36, 0, '#7f9aa0');
    c.save(); c.beginPath(); c.rect(-19, -24, 38, 36); c.clip(); c.translate(0, 46); c.scale(0.8, 0.8); desenharAvatar(c, p.avatar, 0, 0, { escala: 1 }); c.restore();
    c.fillStyle = '#2a1d14'; c.font = `700 8px ${TEXTO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.nome.length > 9 ? `${p.nome.slice(0, 8)}…` : p.nome, 0, 20);
    bola(c, 0, -27, 3, '#c8323a'); c.restore();
  });
}
function cavalete(c) {
  c.strokeStyle = '#4a3422'; c.lineWidth = 8; c.lineCap = 'round'; for (const [a, b] of [[-12, -52], [12, 52]]) { c.beginPath(); c.moveTo(a, -186); c.lineTo(b, 0); c.stroke(); }
  caixa(c, -78, -170, 156, 118, 3, '#f4efe2'); c.strokeStyle = '#8a6a48'; c.lineWidth = 5; c.strokeRect(-78, -170, 156, 118); caixa(c, -84, -52, 168, 9, 2, '#6b4a30');
  // o desenho pela metade: um armário de olhos... e ninguém acertou
  c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = '#9a6238'; c.strokeRect(-26, -154, 50, 66); c.beginPath(); c.moveTo(-1, -128); c.lineTo(-1, -88); c.stroke();
  c.strokeStyle = '#26302c'; c.lineWidth = 3; for (const x of [-12, 11]) { c.beginPath(); c.arc(x, -140, 5, 0, Math.PI * 2); c.stroke(); }
  c.strokeStyle = '#c8323a'; c.lineWidth = 5; c.beginPath(); c.moveTo(-28, -157); c.quadraticCurveTo(-8, -170, 14, -160); c.stroke(); c.strokeStyle = '#3a6fa8'; c.beginPath(); for (let i = 0; i < 9; i++) c.lineTo(36 + (i % 2) * 11, -150 + i * 5); c.stroke();
}
// A palavra do Gartic: nove tracinhos. Com ele em casa, algumas letras aparecem.
function palavra(c, emCasa) {
  c.font = `800 13px ${TEXTO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  [...'MAMULENGO'].forEach((l, i) => { const x = CAVALETE.x - 60 + i * 15; c.fillStyle = '#26302c'; c.fillRect(x - 5, CAVALETE.y - 62, 10, 2.4); if (emCasa && [0, 3, 5, 8].includes(i)) c.fillText(l, x, CAVALETE.y - 70); });
}
function caixote(c) {
  caixa(c, -44, -58, 88, 58, 2, '#6b4f36'); for (const y of [-54, -36, -18]) caixa(c, -40, y, 80, 14, 1, '#7f6045'); c.save(); c.rotate(0); c.strokeStyle = '#5a4029'; c.lineWidth = 7; c.beginPath(); c.moveTo(-38, -52); c.lineTo(38, -6); c.stroke(); c.restore();
  bola(c, -24, -61, 11, '#d9d2c0', 4); bola(c, -24, -63, 8, '#6a3f22', 2.6); // café pela metade
}
function lamparina(c, x, y, t) {
  brilho(c, x, y - 18, 54, 'rgba(255,205,90,.4)'); bola(c, x, y, 14, 'rgba(0,0,0,.35)', 4);
  c.strokeStyle = '#8c7a5a'; c.lineWidth = 2; c.beginPath(); c.arc(x, y - 31, 9, Math.PI, 0); c.stroke();
  caixa(c, x - 9, y - 6, 18, 6, 2, '#6b5847'); caixa(c, x - 7, y - 28, 14, 22, 5, 'rgba(255,240,200,.35)'); caixa(c, x - 8, y - 32, 16, 5, 2, '#6b5847');
  const m = t ? Math.sin(t / 120) : 0; bola(c, x + m * 0.5, y - 14, 3.6, '#ffb43c', 6.5 + m); bola(c, x, y - 12, 1.7, '#fff3c4', 3.2);
}
function vela(c, x, y, acesa, t) {
  caixa(c, x + 8, y - 15, 11, 26, 2, '#f0e6cf'); bola(c, x + 13.5, y + 11, 12, '#8c7a5a', 3.5);
  if (!acesa) { c.strokeStyle = '#2a1d14'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + 13.5, y - 15); c.lineTo(x + 15, y - 21); c.stroke(); return; }
  const m = t ? Math.sin(t / 110) * 1.6 : 0; c.save(); c.beginPath(); c.rect(0, 0, SALA.largura, SALA.altura); c.clip(); brilho(c, x + 13, y - 20, 190, 'rgba(255,190,90,.42)'); c.restore();
  c.beginPath(); c.moveTo(x + 9.5, y - 17); c.quadraticCurveTo(x + 9, y - 26, x + 13.5 + m, y - 34); c.quadraticCurveTo(x + 18, y - 26, x + 17.5, y - 17); c.closePath(); c.fillStyle = '#ffb43c'; c.fill(); bola(c, x + 13.5, y - 20, 2.2, '#fff3c4', 3.6);
}

// ---------- conversa ----------
export function falaDoMamulengo(eu, outros) {
  const falas = [
    `Oi, ${eu}. Eu sei quem é você. E você, sabe quem eu sou?`,
    'Naquele Gartic eu acertei todos vocês. Ninguém me acertou.',
    'Quer uma dica? Está quente... morno... frio. Esquece.',
    'A palavra tem nove letras. O nome por trás dela eu não conto.',
    'Gostou dos retratos? Fiz de memória.',
    'Você trouxe luz e continua sem ver meu rosto. Curioso, não é?',
    'Já fui embora de muita sala. Nunca de um grupo.',
  ];
  if (outros.length) { const o = sorte(outros); falas.push(`Pergunta para ${o} se sou eu. Repara na demora.`, `${o} acha que sabe quem eu sou. Não sabe.`); }
  return falas;
}
export const falaDaCabanaVazia = () => sorte(['(A tinta ainda está fresca. Alguém saiu daqui agora há pouco.)', '(Nove tracinhos. Que palavra é essa?)', '(O café ainda está quente, mas não tem ninguém.)']);
