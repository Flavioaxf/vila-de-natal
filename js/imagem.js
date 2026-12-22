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

export function carregar(src, aceitaSemTamanho = false) {
  return new Promise((ok, falha) => {
    const img = new Image();
    img.onload = () => (img.naturalWidth || aceitaSemTamanho ? ok(img) : falha(new Error('imagem vazia')));
    img.onerror = () => falha(new Error('imagem inválida'));
    img.src = src;
  });
}
