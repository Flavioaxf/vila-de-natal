// MURAL — o quadro de recordações, no canto de cima da vila.
//
// Duas partes: o desenho do mural no mapa (criarMuralDaVila) e a janela com as
// fotos (criarMural). As fotos NÃO ficam no site, que é público: moram no banco,
// e só quem entrou com o código recebe. Cada uma tem dois tamanhos: a miniatura,
// que enche o quadro, e a grande, baixada só quando alguém clica.

import { api } from './api.js';
import { MURAL } from './mapa.js';
import { carimbo, objeto, poligono, caixa, bola } from './cenario.js';
import { prepararFoto } from './imagem.js';
import { tocar } from './som.js';

const $ = (id) => document.getElementById(id);

// ---------- no mapa ----------
// Fotinhas de mentira: [x, y, giro, céu, chão]. As de verdade aparecem na janela.
const FOTINHAS = [
  [-74, -104, -0.09, '#8fc3d8', '#4f8468'], [-37, -108, 0.05, '#e9b27a', '#a4483f'], [1, -103, -0.04, '#b7a3d0', '#5e88a3'], [39, -108, 0.08, '#f0cf7a', '#7f8d5a'], [76, -103, -0.06, '#9fd0c0', '#8d5f7d'],
  [-60, -66, 0.07, '#f2b8a0', '#5e88a3'], [-21, -68, -0.07, '#8fc3d8', '#c98a4b'], [20, -65, 0.04, '#f0cf7a', '#4f8468'], [60, -68, -0.05, '#b7a3d0', '#a4483f'],
];
function desenharMural(c) {
  for (const x of [-101, 87]) { caixa(c, x, -140, 14, 140, 2, '#5a3820'); caixa(c, x, -140, 4, 140, 2, '#74492b'); }
  for (const x of [-94, 94]) bola(c, x, 0, 17, '#fff', 6);
  caixa(c, -104, -138, 208, 102, 5, '#7b4a2a'); caixa(c, -97, -131, 194, 88, 3, '#c79a63');
  c.fillStyle = 'rgba(90,56,32,.16)'; for (let i = 0; i < 90; i++) c.fillRect(-95 + ((i * 53) % 188), -129 + ((i * 37) % 83), 2, 2); // cortiça
  c.fillStyle = 'rgba(40,20,10,.2)'; c.fillRect(-97, -131, 194, 7);
  FOTINHAS.forEach(([x, y, giro, ceu, terra], i) => {
    c.save(); c.translate(x, y); c.rotate(giro);
    caixa(c, -15, -15, 32, 34, 1, 'rgba(40,20,10,.25)'); caixa(c, -16, -17, 32, 34, 1, '#fffdf6'); c.fillStyle = ceu; c.fillRect(-13, -14, 26, 22);
    c.save(); c.beginPath(); c.rect(-13, -14, 26, 22); c.clip(); bola(c, 0, 10, 20, terra, 8);
    for (const [dx, cor] of i % 2 ? [[-5, '#5a3820'], [5, '#26392f']] : [[0, '#5a3820']]) { bola(c, dx, 8, 5.5, cor, 8); bola(c, dx, -3, 3.8, '#e9c19c'); }
    c.restore(); bola(c, 0, -15, 2.4, i % 2 ? '#c8323a' : '#e8b23a'); c.restore();
  });
  // telhadinho com neve e a placa
  poligono(c, [[-122, -134], [0, -176], [122, -134], [116, -126], [0, -164], [-116, -126]], '#7b4a2a');
  c.beginPath(); c.moveTo(-124, -135); c.quadraticCurveTo(-60, -164, 0, -183); c.quadraticCurveTo(60, -164, 124, -135); c.quadraticCurveTo(96, -138, 78, -148); c.quadraticCurveTo(40, -154, 0, -168); c.quadraticCurveTo(-40, -154, -78, -148); c.quadraticCurveTo(-96, -138, -124, -135); c.fillStyle = '#fff'; c.fill();
  caixa(c, -62, -158, 124, 25, 5, '#123829'); c.strokeStyle = '#e8b23a'; c.lineWidth = 1.5; c.strokeRect(-58, -154, 116, 17);
  c.fillStyle = '#f6ecd8'; c.font = '600 17px "Crimson Text", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Recordações', 0, -145);
}
const luzes = Array.from({ length: 13 }, (_, i) => [-96 + i * 16, -37 + Math.sin((i / 12) * Math.PI * 3) ** 2 * 5]);
export const criarMuralDaVila = (E) => objeto(carimbo(260, 200, 130, 188, E, desenharMural), MURAL.x, MURAL.y, 1, luzes);

// ---------- a janela ----------
// ganchos: token(), organizador() -> pode tirar foto?
export function criarMural(ganchos) {
  const janela = $('mural'), quadro = $('mural-fotos'), aviso = $('mural-aviso'), perto = $('mural-perto'), foto = $('mural-foto');
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const minis = new Map(), grandes = new Map(); // o que já foi baixado não é pedido de novo
  let lista = [], atual = -1, vez = 0;

  async function abrir() {
    const minha = ++vez;
    voltar(false); tocar('papel'); janela.showModal(); quadro.scrollTop = 0;
    if (!lista.length) aviso.textContent = 'Pendurando as fotos...';
    try {
      const nova = (await api.muralLista(ganchos.token())) ?? [];
      if (minha !== vez) return;
      if (atual < 0) { lista = nova; pintar(); } // com uma foto aberta, não troca a lista por baixo
      aviso.textContent = lista.length ? '' : 'O mural ainda está vazio. As fotos chegam logo!';
      const faltam = lista.filter((f) => !minis.has(f.id)).map((f) => f.id);
      for (let i = 0; i < faltam.length && minha === vez && janela.open; i += 12) { // de 12 em 12, para ir aparecendo
        for (const m of (await api.muralMinis(ganchos.token(), faltam.slice(i, i + 12))) ?? []) { minis.set(m.id, m.mini); const img = quadro.querySelector(`[data-id="${m.id}"] img`); if (img) img.src = m.mini; }
      }
    } catch (e) {
      console.error(e);
      if (minha === vez) aviso.textContent = e.code === 'PGRST202' ? 'O mural ainda está vazio. As fotos chegam logo!' : 'As fotos não carregaram. Feche e abra o mural de novo.';
    }
  }

  function pintar() {
    quadro.replaceChildren(...lista.map((f, i) => {
      const b = document.createElement('button'), img = new Image(), razao = f.l / f.a;
      b.type = 'button'; b.dataset.id = f.id; b.setAttribute('aria-label', `Ver a foto ${i + 1} de ${lista.length} de perto`);
      b.style.setProperty('--razao', razao); b.style.setProperty('--giro', `${((f.id * 37) % 7 - 3) * 0.7}deg`); // cada uma torta do seu jeito, sempre igual
      img.alt = ''; img.draggable = false; if (minis.has(f.id)) img.src = minis.get(f.id);
      b.append(img); b.onclick = () => aproximar(i, b);
      return b;
    }));
  }

  // ---------- ver de perto ----------
  // Mostra a miniatura na hora, esticada, e troca pela grande quando ela chega.
  async function aproximar(i, origem) {
    atual = (i + lista.length) % lista.length;
    const f = lista[atual], id = f.id;
    foto.style.setProperty('--razao', f.l / f.a); foto.src = grandes.get(id) ?? minis.get(id) ?? '';
    foto.alt = `Foto ${atual + 1} de ${lista.length}`; $('mural-conta').textContent = `${atual + 1} de ${lista.length}`;
    $('mural-tirar').hidden = !ganchos.organizador(); $('mural-antes').hidden = $('mural-depois').hidden = lista.length < 2;
    const abrindo = perto.hidden; perto.hidden = false; quadro.inert = true;
    if (abrindo) { tocar('papel', { vol: 0.6 }); $('mural-voltar').focus({ preventScroll: true }); }
    if (!calma) {
      const a = origem?.getBoundingClientRect(), b = foto.getBoundingClientRect();
      // a foto sai do lugar dela no quadro e cresce até o meio da tela
      foto.animate(a ? [{ transform: `translate(${a.x + a.width / 2 - b.x - b.width / 2}px, ${a.y + a.height / 2 - b.y - b.height / 2}px) scale(${a.width / b.width})` }, { transform: 'none' }] : [{ opacity: 0.3 }, { opacity: 1 }], { duration: a ? 280 : 160, easing: 'cubic-bezier(.2,.8,.3,1)' });
    }
    await buscar(id);
    if (lista[atual]?.id === id && grandes.has(id)) foto.src = grandes.get(id);
    if (lista.length > 1 && lista[atual]?.id === id) buscar(lista[(atual + 1) % lista.length].id); // a próxima já vem vindo
  }
  const pedidos = new Map();
  function buscar(id) {
    if (grandes.has(id)) return Promise.resolve();
    if (!pedidos.has(id)) pedidos.set(id, api.muralFoto(ganchos.token(), id).then((dados) => { if (dados) grandes.set(id, dados); }).catch((e) => console.error(e)).finally(() => pedidos.delete(id)));
    return pedidos.get(id);
  }
  function voltar(foco = true) {
    const id = lista[atual]?.id; atual = -1; perto.hidden = true; quadro.inert = false;
    if (foco) quadro.querySelector(`[data-id="${id}"]`)?.focus();
  }

  $('mural-fechar').onclick = () => janela.close();
  $('mural-voltar').onclick = () => voltar();
  $('mural-antes').onclick = () => aproximar(atual - 1);
  $('mural-depois').onclick = () => aproximar(atual + 1);
  perto.onclick = (ev) => { if (ev.target === perto) voltar(); };
  janela.addEventListener('click', (ev) => { if (ev.target === janela) janela.close(); }); // clicou fora do quadro
  janela.addEventListener('cancel', (ev) => { if (!perto.hidden) { ev.preventDefault(); voltar(); } }); // Esc: primeiro larga a foto
  janela.addEventListener('close', () => { vez++; voltar(false); });
  janela.addEventListener('keydown', (ev) => {
    if (perto.hidden || lista.length < 2) return;
    if (ev.key === 'ArrowLeft') aproximar(atual - 1); else if (ev.key === 'ArrowRight') aproximar(atual + 1); else return;
    ev.preventDefault();
  });
  // no celular, passar o dedo de lado troca de foto
  let dedo = null;
  perto.addEventListener('pointerdown', (ev) => { dedo = ev.isPrimary ? { x: ev.clientX, y: ev.clientY } : null; });
  perto.addEventListener('pointerup', (ev) => {
    if (!dedo) return;
    const dx = ev.clientX - dedo.x, dy = ev.clientY - dedo.y; dedo = null;
    if (lista.length > 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) aproximar(atual + (dx < 0 ? 1 : -1));
  });

  // ---------- organizadores ----------
  $('mural-tirar').onclick = async () => {
    const f = lista[atual];
    if (!f || !confirm('Tirar esta foto do mural? Para voltar, será preciso colocar o arquivo de novo.')) return;
    try {
      const r = await api.muralTirar(ganchos.token(), f.id); if (!r.ok) throw new Error(r.erro);
      lista = lista.filter((x) => x.id !== f.id); minis.delete(f.id); grandes.delete(f.id); voltar(false); pintar();
      aviso.textContent = lista.length ? '' : 'O mural ainda está vazio. As fotos chegam logo!';
    } catch (e) { console.error(e); voltar(false); aviso.textContent = 'Não consegui tirar a foto. Tente de novo.'; }
  };
  // No Moderador: escolhe vários arquivos de uma vez. Uma foto repetida é ignorada.
  $('mural-por').onchange = async (ev) => {
    const arquivos = [...ev.target.files].sort((a, b) => a.name.localeCompare(b.name, 'pt', { numeric: true })), dizer = (t) => { $('mural-situacao').textContent = t; };
    ev.target.value = ''; if (!arquivos.length) return;
    ev.target.disabled = true; let postas = 0, repetidas = 0; const falhas = [];
    try {
      for (const [i, arquivo] of arquivos.entries()) {
        dizer(`Colocando ${i + 1} de ${arquivos.length}...`);
        let pronta; try { pronta = await prepararFoto(arquivo); } catch { falhas.push(arquivo.name); continue; }
        const r = await api.muralPor(ganchos.token(), pronta);
        if (!r.ok) throw Object.assign(new Error(r.erro), { doBanco: true });
        if (r.repetida) repetidas++; else postas++;
      }
      dizer([`${postas === 1 ? '1 foto colocada' : `${postas} fotos colocadas`} no mural.`, repetidas && `${repetidas} já ${repetidas === 1 ? 'estava' : 'estavam'} lá.`, falhas.length && `Este aparelho não abre: ${falhas.join(', ')}.`].filter(Boolean).join(' '));
    } catch (e) {
      console.error(e);
      dizer(e.doBanco ? e.message : e.code === 'PGRST202' ? 'Falta rodar o 08_mural.sql no Supabase.' : `A conexão falhou depois de ${postas} fotos. Escolha os mesmos arquivos de novo: as que já entraram são puladas.`);
    } finally { ev.target.disabled = false; }
  };

  return { abrir, fechar: () => janela.close() };
}
