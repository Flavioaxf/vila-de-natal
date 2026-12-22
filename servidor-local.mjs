// Servidor só para desenvolver:  node servidor-local.mjs
// (Módulos JavaScript não carregam abrindo o index.html com dois cliques.)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('.', import.meta.url));
const porta = Number(process.env.PORT) || 5173;
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };

createServer(async (req, res) => {
  try {
    const caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const arquivo = normalize(join(raiz, caminho.endsWith('/') ? `${caminho}index.html` : caminho));
    if (!arquivo.startsWith(raiz.endsWith(sep) ? raiz : raiz + sep)) throw new Error('fora da pasta');
    const dados = await readFile(arquivo);
    res.writeHead(200, { 'Content-Type': `${tipos[extname(arquivo)] ?? 'application/octet-stream'}; charset=utf-8`, 'Cache-Control': 'no-store' });
    res.end(dados);
  } catch { res.writeHead(404).end('Não encontrado'); }
}).listen(porta, '127.0.0.1', () => console.log(`Vila em http://localhost:${porta}`));
