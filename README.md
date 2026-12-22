# Vila de Natal

Mundinho multiplayer no navegador para a confraternização de 25/12/2026.

## Rodar no computador

```
node servidor-local.mjs
```

Abra http://localhost:5173. Sem o Supabase configurado, o jogo entra em **modo demonstração**: código `0000`, e cada aba do navegador é uma pessoa.

## Ligar o Supabase

1. Crie o projeto em supabase.com (plano Free, região São Paulo).
2. Em **SQL Editor**, cole e rode `supabase/01_vila.sql` e depois `supabase/02_amigo_secreto.sql`.
3. Copie `supabase/participantes.exemplo.sql` para `supabase/participantes.sql`, troque os nomes e rode. **O resultado mostra o código de cada pessoa uma única vez**: copie na hora.
4. Em **Connect**, copie a URL e a *publishable key* para `js/config.js`. Nunca use a *secret key* no site.

Para acrescentar alguém, rode `cadastrar` de novo com o nome novo (quem já existe é ignorado). Para quem perdeu o código: `select public.trocar_codigo('Nome');`

## Amigo secreto

Depois do sorteio, cada um entra na própria casa, clica na mesa e monta o presente. Ele fica guardado no armário da pessoa, que pode pegá-lo na mão e deixá-lo embaixo da árvore da praça. Se o amigo de alguém mudar, o presente dessa pessoa é desfeito.

Tudo no SQL Editor. Nenhuma destas funções mostra quem tirou quem; **não abra a tabela `sorteio`** se for participar.

| Quando | Rodar |
| --- | --- |
| Fazer o sorteio | `select public.sortear_amigo_secreto();` |
| Deixar alguém de fora | `select public.sortear_amigo_secreto(p_fora => array['Nome']);` |
| Alguém chegou depois (cadastre antes) | `select public.incluir_no_sorteio('Nome');` |
| Alguém desistiu | `select public.tirar_do_sorteio('Nome');` |
| Ver quem ainda não fez o presente | `select * from public.quem_falta_presente();` |

## Publicar no GitHub Pages

No plano grátis o repositório precisa ser **público**. Suba os arquivos e ative em Settings > Pages > Deploy from a branch > `main` / root. O `.gitignore` já deixa `supabase/participantes.sql` de fora.

## Onde está cada coisa

| Arquivo | Papel |
| --- | --- |
| `index.html`, `css/style.css` | As telas (entrada, armário, vila) e o visual |
| `js/config.js` | Chaves do Supabase e nomes da demonstração |
| `js/main.js` | Junta tudo: fluxo das telas, cliques, chat, mensagens recebidas |
| `js/api.js` | Perguntas ao banco: entrar, salvar avatar |
| `js/rede.js` | Tempo real entre os navegadores e o orçamento de mensagens |
| `js/mapa.js` | Posições das casas, obstáculos e busca de caminho |
| `js/mundo.js` | Movimento das pessoas, câmera, nomes e balões |
| `js/cenario.js` | Desenho do chão, casas, árvores e telão |
| `js/avatar.js` | Desenho e opções do armarinho |
| `supabase/01_vila.sql` | Banco do item 1 |
| `js/casa.js` | A sala dentro das casas |
| `js/bancada.js` | Montagem do presente, passo a passo, e a imagem escolhida |
| `js/gavetinha.js` | Desenho da Gavetinha, a ajudante da bancada |
| `js/presente.js` | Desenho e opções do presente |
| `js/inventario.js` | A janela de vasculhar o armário |
| `js/opcoes.js` | Os botões de escolher cada parte |
| `supabase/02_amigo_secreto.sql` | Sorteio e presentes |
| `supabase/03_proposta_casas_premios.sql` | Tabelas propostas para casas e premiações (ainda sem uso) |

Ordem boa para estudar: `avatar.js`, `mapa.js`, `mundo.js`, `rede.js`, `main.js`.

## Limites para lembrar

- O plano grátis do Realtime aceita em média 100 eventos/s, e uma mensagem para N pessoas gasta N. O orçamento em `rede.js` cuida disso.
- O mapa tem 35 terrenos. A partir da 36ª pessoa, ela entra normalmente, mas sem casa.
- Projetos grátis do Supabase pausam depois de cerca de uma semana sem uso.
