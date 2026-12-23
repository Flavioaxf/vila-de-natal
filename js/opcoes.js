// OPÇÕES — a fileira de botões para escolher cada parte (madeira, papel, fita...).
// Serve para o armário e para o presente. "escolha" é alterado direto.
export function montarOpcoes(catalogo, escolha, aoMudar) {
  for (const [parte, opcoes] of Object.entries(catalogo)) {
    document.getElementById(`op-${parte}`).replaceChildren(...Object.entries(opcoes).map(([valor, op]) => {
      // rádios de verdade: teclado e leitor de tela funcionam de graça
      const rotulo = document.createElement('label'), radio = document.createElement('input');
      rotulo.className = 'opcao'; rotulo.title = op.nome;
      Object.assign(radio, { type: 'radio', name: parte, value: valor, checked: escolha[parte] === valor });
      radio.setAttribute('aria-label', op.nome);
      radio.onchange = () => { escolha[parte] = valor; aoMudar(parte); };
      rotulo.append(radio, document.createElement('canvas'));
      return rotulo;
    }));
  }
}

// Redesenha as miniaturas. desenhar(c, valores, parte) pinta uma delas.
export function pintarOpcoes(catalogo, escolha, desenhar) {
  for (const parte of Object.keys(catalogo)) {
    for (const r of document.querySelectorAll(`#op-${parte} label`)) {
      desenhar(prepararCanvas(r.querySelector('canvas'), 60, 72), { ...escolha, [parte]: r.firstChild.value }, parte);
    }
  }
}

// Ajusta o canvas à densidade da tela e devolve o contexto em pixels de CSS.
export function prepararCanvas(canvas, larg, alt) {
  const d = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(larg * d); canvas.height = Math.round(alt * d);
  const c = canvas.getContext('2d');
  c.scale(d, d);
  return c;
}
