// IMAGEM — prepara qualquer imagem escolhida para caber no banco.
// Ela é redesenhada pequena aqui mesmo antes de subir: fica leve, perde dados
// escondidos (como o local da foto) e mantém o fundo transparente.
const MAX_IMAGEM = 150000;

export async function prepararImagem(arquivo) {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await carregar(url, true);
    const w = img.naturalWidth || 300, h = img.naturalHeight || 300; // alguns SVG não dizem o tamanho
    for (const lado of [360, 280, 200, 140, 90]) {
      const k = Math.min(1, lado / Math.max(w, h));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      // navegador sem WebP (alguns iPhones) devolve PNG sozinho, que também serve
      const dados = cv.toDataURL('image/webp', 0.85);
      if (dados.length <= MAX_IMAGEM) return dados;
    }
    throw new Error('imagem grande demais');
  } finally { URL.revokeObjectURL(url); }
}

// Para o mural: a mesma foto em dois tamanhos, sem os dados escondidos da câmera.
export async function prepararFoto(arquivo) {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await carregar(url), w = img.naturalWidth, h = img.naturalHeight;
    const emTamanho = (lado, qualidade) => {
      const k = Math.min(1, lado / Math.max(w, h)), cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
      const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.imageSmoothingQuality = 'high'; c.drawImage(img, 0, 0, cv.width, cv.height);
      const dados = cv.toDataURL('image/webp', qualidade);
      return { l: cv.width, a: cv.height, dados: dados.startsWith('data:image/webp') ? dados : cv.toDataURL('image/jpeg', qualidade) }; // iPhone não grava WebP
    };
    const ate = (limite, tentativas) => { for (const t of tentativas) { const r = emTamanho(...t); if (r.dados.length <= limite) return r; } throw new Error('foto grande demais'); };
    const grande = ate(700000, [[1600, 0.84], [1600, 0.7], [1280, 0.7], [960, 0.65]]), mini = ate(100000, [[440, 0.78], [360, 0.7], [240, 0.6]]);
    return { foto: grande.dados, mini: mini.dados, l: grande.l, a: grande.a };
  } finally { URL.revokeObjectURL(url); }
}

export function carregar(src, aceitaSemTamanho = false) {
  return new Promise((ok, falha) => {
    const img = new Image();
    img.onload = () => (img.naturalWidth || aceitaSemTamanho ? ok(img) : falha(new Error('imagem vazia')));
    img.onerror = () => falha(new Error('imagem inválida'));
    img.src = src;
  });
}
