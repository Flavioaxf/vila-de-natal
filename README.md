# Vila de Natal

Mundinho multiplayer no navegador para a confraternização de 27/12/2026.

## Rodar no computador

```
node servidor-local.mjs
```

Abra http://localhost:5173. Sem o Supabase configurado, o jogo entra em **modo demonstração**: código `0000`, e cada aba do navegador é uma pessoa.

## Ligar o Supabase

1. Crie o projeto em supabase.com (plano Free, região São Paulo).
2. Em **SQL Editor**, cole e rode `supabase/01_vila.sql`, `supabase/02_amigo_secreto.sql`, `supabase/03_noite.sql`, `supabase/04_loja.sql`, `supabase/05_jogos.sql`, `supabase/06_tabuleiro.sql`, `supabase/08_mural.sql`, `supabase/09_final.sql` e `supabase/10_emotes.sql`, nesta ordem. Se rodar o 02 de novo, rode o 03 em seguida. Se rodar o 03, o 04 ou o 06 de novo, termine com o 09.
3. Copie `supabase/participantes.exemplo.sql` para `supabase/participantes.sql`, troque os nomes e rode. **O resultado mostra o código de cada pessoa uma única vez**: copie na hora.
4. Em **Connect**, copie a URL e a *publishable key* para `js/config.js`. Nunca use a *secret key* no site.

Para acrescentar alguém, rode `cadastrar` de novo com o nome novo (quem já existe é ignorado). Para quem perdeu o código: `select public.trocar_codigo('Nome');`

## A noite do dia 27

Quem está marcado como organizador vê um botão vermelho com o próximo passo e o botão **Moderador**, com todas as fases. A ordem: sorteio na árvore, hora de embrulhar (15 minutos, com "+5 min"), abertura dos presentes, premiação, créditos, tabuleiro e festa livre.

- **Antes da festa:** no Moderador, em Premiação, cadastre cada categoria com os indicados, as imagens e quem venceu (no empate, marque todos: cada um sobe com o seu troféu), ou importe todas de um `.json`. As imagens ficam no banco, nunca no repositório.
- **Créditos:** depois da última categoria, "Passar os créditos" mostra os vencedores, o elenco, as vozes, a música e a equipe. Quando acabam, a promessa aparece uma palavra por vez, e o tabuleiro abre sozinho para todos, com as rodadas marcadas no Moderador. Os tempos e as palavras ficam em `FINAL` e `PROMESSA`, em `js/palco.js`; a música rápida que toca até o tabuleiro ficar pronto é `frenesi`, em `js/som.js`. Para não esperar, aperte "Abrir o tabuleiro". Os vencedores só entram se todas as categorias já foram reveladas. As listas são `EQUIPE`, `VOZES` e `MUSICA`, em `js/noite.js`: nome vazio não aparece.
- **Discurso:** depois de revelar, a tela fica parada até o apresentador apertar "Próxima categoria".
- **Hora de embrulhar:** quando o último presente chega à árvore, a abertura começa sozinha. Se o tempo acabar antes, o apresentador decide.
- **Sorteio:** participa quem está na vila na hora. Dá para desmarcar, tirar e incluir pessoas no Moderador.
- **Testar com pouca gente:** em Moderador, "Ligar o modo teste" põe 5 bonecos no sorteio e inventa os vencedores. "Encerrar o teste" limpa tudo. **Encerre antes da festa.**
- **Deixar tudo novo para a festa:** rode o `07_reset.sql` uma vez (ele só cria o comando) e, depois do último teste, `select public.zerar_para_a_festa();`. Zera personagens, moedas, compras, casas, sorteio, presentes, biscoitos e tabuleiro, e todos digitam o código de novo. Nomes, códigos e a premiação ficam.
- **Depois de um ensaio com gente de verdade:** "Zerar o ensaio" apaga o sorteio e os presentes. Categorias e cadastros ficam.

## Moedas e loja

São 80 moedas, e cada pessoa pega cada uma uma única vez: 70 comuns (valem 1) e 10 estrelas escondidas (valem 5). O total é 120, e comprar tudo custa 761 (143 na Dona Cômoda, 454 no Seu Cabideiro, 164 na Tia Poltrona): cada um precisa escolher. O saldo é calculado no banco.

- **Antes da festa, para apagar as moedas dos testes:** `select public.zerar_loja();`
- **Mudar um preço:** `update public.itens set preco = 7 where id = 'confete';`
- **Peça para a casa:** acrescente em `CASA` e desenhe no objeto da parte, em `js/decoracao.js`; o preço vai no `04_loja.sql` com o id `parte-valor` (ex.: `piso-gelo`). Móvel novo de chão também precisa do tamanho em `TAMANHOS`, em `js/casa.js`.
- **Relíquias da prateleira:** o desenho e a fala ficam em `js/reliquias.js`, na lista da loja que vai expor. As cinco primeiras da Dona Cômoda estão em `js/loja.js`.
- **Referência no mapa:** posição em `RECANTOS` (`js/mapa.js`); clique, fala e desenho em `js/recantos.js`.
- **Regra das falas:** sempre indiretas. Descrevem a coisa; não citam de quem é nem explicam a piada.
- **Roupa nova:** nome, cor da manga e `loja: true` em `OPCOES.roupa` (`js/avatar.js`); desenho em `js/roupas.js`; preço com o id `roupa-valor`.
- **Pose nova:** acrescente em `js/poses.js` com o id `pose-valor` e ponha o preço no `04_loja.sql`.
- **Adereço novo:** desenhe em `js/avatar.js`, marque com `loja: true` e ponha o preço no `04_loja.sql` com o id `parte-valor` (ex.: `gorro-mago`). O `04_loja.sql` pode ser rodado de novo sem perder dados.
- Se rodar o `01_vila.sql` de novo, rode o `04_loja.sql` em seguida.

## Celular

`js/controles.js` cuida do joystick e do botão de ação. O botão mostra o verbo do que está perto ("Entrar na loja", "Tocar o sino"), e é assim que se entra nos lugares. Tocar no mapa continua funcionando. No computador esse botão não aparece: valem o mouse, as setas ou WASD, e a tecla E faz o papel do botão. A vila convida a deitar o aparelho; nos minijogos a tela já se desenha deitada, mesmo com a rotação travada.

## Minijogos

No **Moderador**, "Jogar" chama todos que estão na vila e "Treinar" abre só para você, sem guardar nada. Cada pessoa aperta "Estou pronto"; quando todos apertam, começa. "Começar já" larga só com quem está pronto. Se alguém sair no meio, a partida fecha sozinha 7 segundos depois do tempo.

- **Biscoitos** são o prêmio pela colocação (10, 8, 7, 6...) e somam o placar da noite. Não se misturam com as moedas da loja. "Zerar o placar" apaga tudo, útil depois do ensaio.
- **Rede:** o banco sorteia uma semente e marca a hora da largada, então cada navegador monta os mesmos obstáculos sozinho. Pela rede vai só o caminho de cada um, num recado a cada 1,9 s com 12 pessoas. Isso gasta uns 77 dos 100 eventos por segundo do plano grátis.
- **Jogo novo:** crie `js/jogos/nome.js` com a ficha e a função `criar` (o começo de `js/jogos.js` explica cada parte) e acrescente na lista `JOGOS`.

## Tabuleiro

Um jogo de trilha com 53 casas e uma largada, num mapa só dele, separado da vila. No **Moderador**, escolha as rodadas e aperte "Abrir o tabuleiro". Com 12 pessoas, cada rodada leva uns 4 minutos.

Antes das regras, todos assistem à construção do tabuleiro, por uns 9 segundos (o desenho está em `campo.construir`, em `js/campo.js`).

1. **Largada:** todos começam juntos num terreno cercado, abaixo da trilha. Quem sai não volta: nenhuma casa leva para lá, e as trocas de lugar não usam esse terreno.
2. **Vez:** joga uma pessoa por vez, numa fila sorteada. A jogada se resolve inteira (dado, caminhada, compras, efeito da casa) antes da próxima, e todos assistem. São 45 segundos para começar, e cada escolha garante pelo menos mais 25. Se o tempo acaba, o boneco anda só com o dado; depois de duas rodadas sem jogar, a fila deixa de esperar por essa pessoa, até ela voltar.
   - **Ver tabuleiro:** o botão (ou a tecla M) mostra o mapa inteiro. Na sua vez, ele marca onde cada número do dado cai e, numa bifurcação, onde cada caminho termina. Um toque aproxima, e arrastar passeia.
3. **Trilha:** verde dá 3 biscoitos, vermelha tira 3 (o dobro nas duas últimas rodadas), presente é surpresa, trenó leva ao ponto seguinte, o Mamulengo apronta (é ele, ou a cartola, que troca as pessoas de lugar) e a casa laranja chama a revolução. Passar pela partida dá 5.
   - **Revolução do porrete:** junta os biscoitos de todos e reparte por igual. Acontece no máximo uma vez por partida, e só se a diferença entre o mais rico e o mais pobre for de 8 ou mais; fora disso, a casa paga 4 biscoitos.
4. **Paradas:** são os tapetes entre as casas. Não gastam passo: ao passar por um, o boneco para, a pessoa escolhe e ele anda o que faltava.
   - **Três lojas:** um item no máximo por parada, ou seguir sem comprar. No bolso cabe um item só.
   - **Fogueira:** descansar rende biscoitos, mas a caminhada termina ali.
   - **Sino:** apostar 4 biscoitos; metade das vezes ele toca e paga 10.
   - **Lago:** cortar pelo gelo adianta 3 casas.
5. **Estrela:** quem passa pelo Armando com 20 biscoitos escolhe se compra uma estrela. Com menos, segue andando. Depois da venda, ele muda de casa.
6. **Minijogo:** um por rodada. Os biscoitos da colocação entram no tabuleiro e também no placar da noite. Começa em até 40 segundos com quem estiver pronto.

No fim saem três prêmios surpresa, cada um valendo uma estrela, e o pódio. Quem jogou ganha moedas para as lojas da vila: 150 para o 1º, 100 para o 2º, 75 para o 3º e 50 para os outros. No empate, os dois recebem o mesmo. Os valores ficam em `tabuleiro_premiar`, no `09_final.sql`, e em `premioDe`, em `js/trilha.js`. Cada partida terminada paga de novo, então zere as moedas depois dos testes. Quem chega atrasado entra na rodada seguinte pela faixa do topo. Se algo travar, use **Moderador → Não esperar mais** dentro do tabuleiro.

- **Regras:** estão todas em `js/trilha.js`, sem nada de tela. Mude ali `PRECO`, `COMECO`, `VOLTA`, `FACES` e `RETA_FINAL`. As casas e os tapetes ficam em `TRECHOS`, os itens e preços em `ITENS`, e a revolução em `REVOLUCAO`.
- **A jogada:** é um texto de algarismos, um para cada escolha (usar o item, por onde ir, o que comprar, levar ou não a estrela). `caminhar()` lê esse texto e devolve o passo a passo que a tela mostra.
- **Como todos veem o mesmo:** o banco guarda a etapa, o estado e uma semente por rodada. Cada navegador calcula a rodada com `rodar()`, que resolve uma pessoa por vez e dá sempre a mesma resposta para a mesma entrada, e só depois encena. Enquanto alguém escolhe, as escolhas já feitas vão pela rede, para os outros verem o boneco andar. O primeiro da fila entrega a conta ao banco; se ele sumir, o seguinte entrega.

## Som

`js/som.js` monta cada som na hora, com ondas e ruído. São gravados apenas as vozes dos personagens (`assets/vozes/`) e a música de fundo (`assets/musica/vila.mp3`), feitas por gente do grupo, o grito da corneta (`assets/sons/corneta.mp3`) e o trecho da pose dramática (`assets/sons/pose-dramatica.mp3`). O navegador só libera o som depois do primeiro clique ou toque. A música para durante a premiação, para não atrapalhar os discursos.

- **Emote novo:** acrescente em `js/gestos.js` (sozinho) ou `js/juntos.js` (dupla e trio) e ponha o preço em `10_emotes.sql`. Sem `loja: true`, ele é de graça e não precisa do banco.
- **Som novo:** acrescente em `SONS`, em `js/som.js`. Para tocá-lo num gesto, ponha uma linha em `GESTOS`, `USOS` ou `TOQUES`, em `js/sonoplastia.js`: `[quando em ms, 'nome do som', { vol, tom }]`.
- **Trocar a música:** ponha outro mp3 no lugar de `assets/musica/vila.mp3`. Se ela ficar alta ou baixa demais, mude `FORCA`, em `js/som.js`.
- **Passagem entre as músicas:** `CHEGA` e `VAI`, em `js/som.js`, são os segundos que a música frenética leva para crescer e para sumir. `SOME_NOS_CREDITOS` é a descida da música no fim dos créditos.
- **Tempo do envelope:** em `js/palco.js`, `VENCEU` é quando o cartão mostra o nome e `CARTAO`, quanto ele fica na tela. `LACRE`, `ABA`, `SAI` e `VIRA` são os passos da abertura.
- **Trocar o grito da corneta:** ponha outro mp3 no lugar de `assets/sons/corneta.mp3`, com até 3 segundos e sem silêncio no começo. O volume dele é o `0.5` em `corneta`, em `js/som.js`.
- **Trocar a música da pose dramática:** ponha outro mp3 no lugar de `assets/sons/pose-dramatica.mp3`, com 4,2 segundos, o tempo da pose. O volume é o `0.55` em `dramatica`, em `js/som.js`. Ela para se a pessoa andar.
- **Volumes de fábrica:** `PADRAO`, em `js/som.js`. Cada pessoa muda os seus no menu, e a escolha fica guardada no navegador dela.

## Amigo secreto

Depois do sorteio, cada um entra na própria casa, clica na mesa e monta o presente. Ele fica guardado no armário da pessoa, que pode pegá-lo na mão e deixá-lo embaixo da árvore da praça. Se o amigo de alguém mudar, o presente dessa pessoa é desfeito.

O Moderador faz tudo isso. Os comandos abaixo, no SQL Editor, são o plano B. Nenhuma destas funções mostra quem tirou quem; **não abra a tabela `sorteio`** se for participar.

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
| `js/noite.js` | Etapas da noite, faixa de aviso e painel do apresentador |
| `js/palco.js` | As cenas grandes: premiação, sorteio e abertura |
| `js/armando.js` | O Armando da praça: separa o SVG em camadas e anima cada uma |
| `js/atracoes.js` | Sino, trenó, fogueira, fogos, boneco de neve e pinguim: o que cada um faz e como é desenhado |
| `js/utensilios.js` | O que se segura e usa: confete, mão gigante, corneta e bola de neve |
| `js/emotes.js` | Os gestos (acenar, rir, dançar...), o menu e a plateia que reage no palco |
| `js/poses.js` | As poses de corpo inteiro que a Dona Cômoda vende |
| `js/gestos.js` | Os emotes mais novos, que a Dona Cômoda vende (dedo do meio, subir de nível, travou...) |
| `js/juntos.js` | Os emotes de dupla e trio: a pose de cada um e o que é desenhado entre eles |
| `js/entrada.js` | A primeira tela: o cenário de noite, o Armando que reage e as portas que se abrem |
| `js/silencio.js` | De quem, e se dos emotes, esta pessoa não quer ouvir o som |
| `js/roupas.js` | O desenho das roupas do armário |
| `js/premios.js` | O editor de categorias do Moderador |
| `js/trofeu.js`, `js/imagem.js` | Desenho do troféu; redução das imagens escolhidas |
| `supabase/03_noite.sql` | Etapas da noite, prêmios e ações do apresentador |
| `js/loja.js` | A barraca, a Dona Cômoda, as moedas, as compras e as relíquias da prateleira |
| `js/cabideiro.js` | A loja de adereços: a barraca, o Seu Cabideiro e o espelho de provar |
| `js/poltrona.js` | A loja de coisas para casa: a barraca, a Tia Poltrona e o quadro que mostra a sua casa |
| `js/decoracao.js` | O catálogo da casa (parede, piso, tapete, móveis...) e o desenho de cada peça |
| `js/geek.js` | O desenho das peças geek da casa (o catálogo e os nomes ficam em `decoracao.js`) |
| `js/som.js` | Fabrica os sons na hora, toca as vozes e a música gravadas e cuida dos volumes |
| `js/controles.js` | Joystick, botão de ação e teclas, para a vila e para os jogos |
| `js/jogos.js` | Apresenta os minijogos: regras, contagem, relógio, resultado e pódio |
| `js/trilha.js` | As casas, as paradas, os itens e as regras do tabuleiro, só contas |
| `js/tabuleiro.js` | O tabuleiro na tela: dado, caminhada, perguntas, avisos e fim |
| `js/campo.js` | O mapa do tabuleiro: chão, casinhas, lojas, árvore e lago |
| `js/itens.js` | O desenho dos itens vendidos no tabuleiro |
| `js/podio.js` | Pódio, confete e textos, usados pelos jogos e pelo tabuleiro |
| `js/jogos/` | Um arquivo por minijogo: corrida, pintura, memória, basquete, fuga, desenho, presentes e gelo. `comum.js` guarda o que mais de um usa |
| `js/sonoplastia.js` | Olha a vila a cada quadro e decide quando cada som toca |
| `js/mamulengo.js` | A sombra que aparece atrás das árvores, a lamparina e a cabana abandonada |
| `js/mural.js` | O mural de recordações: o desenho no mapa, a janela e as fotos de perto |
| `js/recantos.js` | As referências espalhadas pelo mapa: desenho, clique e falas |
| `js/reliquias.js` | As relíquias do grupo expostas nas lojas |
| `js/versao.js` | Percebe que saiu versão nova e atualiza os arquivos guardados no navegador |
| `supabase/04_loja.sql` | Moedas achadas, compras e preços |
| `supabase/05_jogos.sql` | Partida atual, resultados e biscoitos dos minijogos |
| `supabase/06_tabuleiro.sql` | Etapas, rodadas e jogadas do tabuleiro |
| `supabase/07_reset.sql` | O comando que apaga os testes antes da festa (o mural fica) |
| `supabase/08_mural.sql` | As fotos do mural, só para quem entrou com o código |

Ordem boa para estudar: `avatar.js`, `mapa.js`, `mundo.js`, `rede.js`, `main.js`, `noite.js`, `palco.js`.

## Limites para lembrar

- O plano grátis do Realtime aceita em média 100 eventos/s, e uma mensagem para N pessoas gasta N. O orçamento em `rede.js` cuida disso.
- O mapa tem 35 terrenos. A partir da 36ª pessoa, ela entra normalmente, mas sem casa.
- Projetos grátis do Supabase pausam depois de cerca de uma semana sem uso.
