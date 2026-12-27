// SONOPLASTIA — decide QUANDO cada som da vila toca. (Como ele soa: som.js.)
//
// Ela não é chamada por ninguém que anda, dança ou estoura confete: a cada quadro
// ela OLHA o mundo e compara com o que viu no quadro anterior. "Fulano não estava
// batendo palma e agora está" vira som. Como todos os navegadores já veem as mesmas
// coisas acontecerem, todos ouvem as mesmas coisas, sem nenhum recado a mais na rede.
//
// Um gesto pode ter vários sons no tempo certo. Essa lista é o ROTEIRO:
//   [[quando em ms, som, { vol, tom }], ...]

import { tocar, calar, conversar, mudarClima } from './som.js';
import { BATIDAS } from './batuque.js';
import { FOGUETES, EMBARQUE } from './atracoes.js';
import { FOGUEIRA } from './mapa.js';

const { hypot, max, floor, PI, random } = Math;
const varios = (de, ate, passo, som, o) => Array.from({ length: Math.ceil((ate - de) / passo) }, (_, i) => [de + i * passo, som, o]);

const GESTOS = {
  aplaudir: varios(60, 3100, 85 * PI, 'palma'), rir: varios(0, 2500, 560, 'ha'),
  comemorar: [[0, 'viva'], [700, 'viva', { tom: 1.12 }], [1400, 'viva', { tom: 1.26 }]],
  dancar: [...varios(0, 8800, 480, 'tum', { vol: 0.5 }), ...varios(240, 8800, 480, 'prato')],
  amor: [[100, 'brilho'], [1300, 'brilho', { tom: 1.12 }]], chorar: varios(100, 3300, 620, 'soluco'),
  cambalhota: [[80, 'apito'], [1500, 'baque', { vol: 0.6 }]], cochilar: varios(900, 6400, 1900, 'ronco'),
  'pose-t': [[0, 'negado', { vol: 0.8 }]], 'pose-ninja': [[0, 'sopro'], ...varios(150, 3000, 95, 'neve', { vol: 0.8, tom: 1.2 })],
  'pose-apontar': [[430, 'sopro'], [540, 'impacto']], 'pose-dramatica': [[0, 'dramatica', { ate: 4200 }]],
  'pose-envergar': [[200, 'rangido'], [720, 'impacto', { tom: 0.8 }]], 'pose-voar': [[380, 'subida']],
  'pose-pouso': [[0, 'sopro'], [755, 'baque'], [765, 'galho', { tom: 0.4 }]],
  'pose-teia': [[280, 'fio'], [1730, 'fio', { tom: 1.1 }]], 'pose-energia': [[250, 'carga'], [1980, 'raio']],
  'pose-poder': [[0, 'carga', { tom: 0.8 }], [1450, 'impacto', { tom: 0.75 }], ...varios(1860, 4300, 620, 'faisca')],
};
const USOS = { confete: [[250, 'estouro']], corneta: [[60, 'corneta']], mao: [[0, 'borracha']], neve: [[180, 'sopro']] };
const TOQUES = {
  sino: [[60, 'sino'], [530, 'sino', { vol: 0.6 }], [1000, 'sino', { vol: 0.32 }]], fogueira: [[0, 'labareda']], pinguim: [[0, 'pinguim'], [250, 'gelo']],
  neve: [[0, 'balao', { tom: 1.4 }], [260, 'sopro', { vol: 0.7 }], [770, 'floco']], rena: [[0, 'guizo'], [180, 'guizo'], [420, 'guizo']],
  armando: [[0, 'madeira'], [150, 'madeira', { tom: 1.2 }]], toppers: [[0, 'madeira', { tom: 0.7 }]], moto: [[0, 'motor']], bruto: [[0, 'grunhido']],
  fogos: FOGUETES.flatMap(([hora]) => [[hora, 'foguete', { tom: 0.85 + (hora % 7) * 0.05 }], [hora + 900, 'explosao', { tom: 0.85 + (hora % 5) * 0.08 }]]),
};
const PINHEIRO = [[0, 'galho'], [640, 'floco', { vol: 0.7 }]], BATUQUE = BATIDAS.map(({ t, som, f }) => [t, som, { vol: f }]);
// A altura da voz de cada personagem.
const VOZES = { bruto: 150, filosofo: 185, danca: 330 };

// O trote das renas: forte, fraca, média, fraca.
const TROTE = [1, 0.4, 0.65, 0.4], PISADA = 340;

const ADIANTA = 90; // agenda um pouquinho antes: o relógio do som é mais firme que o dos quadros

export function criarSonoplastia({ mundo, eu, cenario, lugar, palcoAberto, rolando, jogando, emNeve }) {
  const visto = new WeakMap(), tocados = new Map(), baloes = new Map(), naVila = new Set();
  let cenas = [], local = eu.local, achou = cenario.mamulengo.emCasa, pinga = 0, inicio = performance.now(), guizo = 0, trote = -1, primeira = true;

  // Quanto se ouve daqui o que acontece ali. null = não se ouve.
  function ouvir(p, alcance = 760) {
    if (p === eu) return { vol: 1, pan: 0 };
    const dx = p.x - eu.x, d = hypot(dx, (p.y - eu.y) * 1.2); if (d > alcance) return null;
    return { vol: (1 - d / alcance) ** 1.4 * 0.85, pan: dx / 650 };
  }
  const soa = (p, som, { vol = 1, tom = 1 } = {}, em = 0) => { const o = ouvir(p); return o && tocar(som, { vol: vol * o.vol, pan: o.pan, tom, em }); };
  // vivo(): se ficar falso (a pessoa saiu andando), o resto do roteiro é cancelado, e o som
  // comprido (o que tem "ate": até que ms ele toca) para no meio.
  const encenar = (p, t0, roteiro, vivo = () => true, tom = 1) => { if (roteiro) cenas.push({ p, t0, vivo, tom, lista: [...roteiro].sort((a, b) => a[0] - b[0]), i: 0 }); };
  const largar = () => { for (const c of cenas) calar(c.canal); cenas = []; };
  const ali = (p) => p.local === eu.local && !jogando(); // no tabuleiro e nos minijogos não se ouve a vila
  const timbre = (p) => 0.86 + ((p.semente ?? 0) / 6.28) * 0.36; // cada um ri num tom, sempre o mesmo

  function andar(cena, agora) {
    while (cena.i < cena.lista.length) {
      const [ms, som, o = {}] = cena.lista[cena.i], falta = cena.t0 + ms - agora;
      if (falta > ADIANTA) return true;
      cena.i++;
      if (falta > -180) { const canal = soa(cena.p, som, { vol: o.vol, tom: (o.tom ?? 1) * cena.tom }, max(0, falta)); if (o.ate) { cena.canal = canal; cena.ate = cena.t0 + o.ate; } } // atrasado demais (a aba dormiu): pula
    }
    return agora < (cena.ate ?? 0);
  }

  function pessoa(p, agora) {
    let v = visto.get(p);
    if (!v) { visto.set(p, (v = { acao: p.acao, uso: p.uso, gesto: p.gesto, nevado: p.nevadoEm, balao: p.balao, passo: 0, risco: 0 })); }
    const aqui = ali(p);
    if (p.acao !== v.acao) {
      v.acao = p.acao; const a = p.acao;
      if (a && aqui && a.tipo === 'emote') encenar(p, a.t0, GESTOS[a.nome], () => p.acao === a, ['rir', 'chorar'].includes(a.nome) ? timbre(p) : 1);
      if (a && aqui && a.tipo === 'tambor') encenar(p, a.t0, BATUQUE, () => p.acao === a);
    }
    if (p.uso !== v.uso) { v.uso = p.uso; if (p.uso && aqui) encenar(p, p.uso.t0, USOS[p.item]); }
    if (p.gesto !== v.gesto) { v.gesto = p.gesto; if (p.gesto && aqui) encenar(p, p.gesto.t0, [[0, 'porta', { vol: 0.6 }], [600, 'papel', { vol: 0.6 }]]); }
    if (p.balao !== v.balao) { v.balao = p.balao; if (p.balao && aqui) soa(p, 'balao', { tom: timbre(p) }); }
    // passos: um a cada meia volta das pernas, com o som do chão que está pisando
    const passo = floor(p.fase / PI), andando = p.caminho.length > 0;
    if (passo !== v.passo) { v.passo = passo; if (andando && passo && aqui && !p.voo) soa(p, p.local ? 'tabua' : emNeve(p.x, p.y) ? 'neve' : 'pedra', { vol: p === eu ? 0.55 : 0.3, tom: 0.94 + (passo % 2) * 0.1 }); }
    if (p.patina > 0.5 && andando && agora > v.risco) { v.risco = agora + 380; soa(p, 'gelo', { vol: p === eu ? 1 : 0.6 }); }
  }
  // Quem não é jogador fala em sílabas inventadas (menos quem tem voz gravada: vozes.js).
  function personagem(nome, f, voz) {
    if (!f || f.balao === baloes.get(nome)) return;
    baloes.set(nome, f.balao); const o = f.balao && !f.balao.comVoz && !primeira && ouvir(f, 420); if (o) conversar(voz, f.balao.texto, o);
  }

  return {
    quadro(agora) {
      mudarClima(jogando() ? 'jogo' : rolando() ? 'creditos' : palcoAberto() ? 'palco' : !eu.local ? 'vila' : eu.local < 0 ? 'cabana' : 'casa');
      if (eu.local !== local) { local = eu.local; largar(); tocar('porta', { vol: 0.6 }); } // entrou ou saiu
      for (const p of mundo.pessoas.values()) {
        pessoa(p, agora);
        if (!naVila.has(p.id)) { naVila.add(p.id); if (agora - inicio > 6000 && p !== eu) tocar('chegou', { vol: 0.6 }); }
      }
      for (const id of naVila) if (!mundo.pessoas.has(id)) naVila.delete(id);

      // o que foi mexido na praça
      if (!eu.local) for (const [nome, t0] of Object.entries(cenario.mexidos)) {
        if (tocados.get(nome) === t0) continue; tocados.set(nome, t0);
        const onde = nome === 'fogos' ? eu : nome === 'pinguim' ? cenario.pinguim : cenario.ondeFica(nome); if (onde) encenar(onde, t0, /^p\d/.test(nome) ? PINHEIRO : TOQUES[nome]);
      } else for (const [nome, t0] of Object.entries(cenario.mexidos)) tocados.set(nome, t0);
      if (!eu.local) for (const m of cenario.moedas) if (m.pega && agora - m.em < 250 && visto.get(m) !== m.em) { visto.set(m, m.em); tocar(m.valor > 1 ? 'estrela' : 'moeda'); }
      if (cenario.mamulengo.emCasa && !achou) { achou = true; if (!primeira) tocar('achado'); }

      // bola de neve chegando, em gente ou no chão
      for (const e of mundo.efeitos) if (e.tipo === 'neve' && !visto.has(e)) { visto.set(e, true); if (e.local === eu.local) encenar(e.ate, e.chega, [[0, 'floco']]); }
      // guizos enquanto o trenó passeia
      const voando = eu.local ? null : eu.voo ? eu : [...mundo.pessoas.values()].find((q) => q.voo);
      if (!voando) guizo = 0;
      else {
        const ms = agora - voando.voo.t0 - EMBARQUE;
        if (ms < -200) { if (agora > guizo) { guizo = agora + 1300; soa(voando, 'guizo', { vol: 0.35 }); } } // esperando: só uma sacudida de vez em quando
        else { // no ar: cada pisada é marcada um pouco antes, na hora exata, para o ritmo não depender da tela
          const n = max(0, floor(ms / PISADA) + 1);
          if (n !== trote) {
            trote = n; const em = n * PISADA - ms;
            soa(voando, 'guizo', { vol: 0.7 * TROTE[n % 4] * max(0.45, 1 - ms / 8000) }, em); // vai ficando ao fundo
            if (n % 5 === 0) soa(voando, 'brisa', { vol: 0.7 }, em);
          }
        }
      }
      // estalinhos de lenha perto da fogueira ou da lareira
      if (agora > pinga) { pinga = agora + 90 + random() * 420; const perto = eu.local > 0 ? 0.35 : eu.local ? 0 : max(0, 1 - hypot(eu.x - FOGUEIRA.x, eu.y - FOGUEIRA.y) / 420); if (perto > 0.05 && !palcoAberto()) tocar('estalo', { vol: perto, pan: eu.local ? 0.2 : (FOGUEIRA.x - eu.x) / 500 }); }

      const l = lugar();
      personagem('dono', l.falante, eu.local > 0 ? 520 : eu.local ? 125 : 260);
      if (!eu.local) { for (const [nome, f] of Object.entries(cenario.falantes)) personagem(nome, f, VOZES[nome] ?? 240); personagem('mamulengo', cenario.mamulengo, 125); }

      if (jogando()) largar();
      cenas = cenas.filter((c) => { if (c.vivo()) return andar(c, agora); calar(c.canal); return false; });
      primeira = false;
    },
    fechar() { largar(); mudarClima('mudo'); },
  };
}
