// VOZES — as falas dos lojistas, do filósofo e do dançarino, gravadas por gente do grupo.
//
// Cada fala tem um código (S01, C05, T12...), o mesmo do documento de dublagem.
// Para uma gravação entrar no jogo:
//   1. salve o áudio como assets/vozes/S01.mp3
//   2. escreva S01 na lista GRAVADAS, aqui embaixo
//   3. escreva em LEGENDAS o que a pessoa diz, com o segundo de cada frase
// Fala que não está na lista continua com o balão e a vozinha de sílabas.
// Outras versões da mesma fala: S19b, S19c... O jogo escolhe a que está há mais
// tempo sem tocar.

import { baixarVoz, tocarVoz, conversar, tocar, calar } from './som.js';

const GRAVADAS = ('F01 F02 F03 F04 F05 F06 F07 '
  + 'Q01 Q01b Q02 Q02b '
  + 'C01 C02 C03 C04 C05 C06 C07 C07b C08 C09 C09b C10 C11 C11b C12 C13 C13b C13c C14 C14b C14c C15 C15b C16 C16b C17 C17b C18 C18b C19 C19b C19c C20 C21 C21b C22 C22b '
  + 'C23 C24 C25 C26 C27 C28 C29 C30 C31 C32 C33 C33b C34 C35 C36 C37 C38 C39 C40 C41 C42 C43 C44 C45 C46 C47 C47b C48 C49 C50 C51 C52 '
  + 'S01 S02 S03 S04 S05 S06 S07 S08 S09 S10 S11 S12 S13 S14 S15 S16 S17 S18 S19 S20 S21 S22 S23 S24 S25 S26 S27 S28 S29 S30 S31 S32 S33 S34 S35 S36 '
  + 'T01 T02 T03 T04 T05 T06 T07 T08 T09 T10 T11 T12 T13 T14 T15 T15b T16 T16b T17 T17b T18 T18b T19 T20 T21 T22 T23 T24 T25 T26 T27 T28 T29 T30 T31 T32 T33 T34 T35 T36 T37 T38 T39 T40 T41 T42 T43 T44 T45 T46 T47 T48 T49 T50 T51').split(' ').filter(Boolean);

const endereco = (nome) => new URL(`../assets/vozes/${nome}.mp3`, import.meta.url).href;
const versoes = (codigo) => (codigo ? GRAVADAS.filter((x) => x === codigo || x.slice(0, -1) === codigo) : []);
const ESPERA = 1200; // ms que a primeira fala aguarda o áudio chegar da internet

// Baixa de antemão as falas de um personagem: letra é C, S, T ou F.
export const prepararVozes = (letra) => { for (const x of GRAVADAS) if (x[0] === letra) baixarVoz(endereco(x)); };

// ---------- legendas ----------
// O que é dito em cada gravação, palavra por palavra: [segundo em que começa, frase].
// Para corrigir uma legenda, basta mudar o texto aqui.
const LEGENDAS = {
  Q01: [[0, 'Várias queixas.']],
  Q01b: [[0, 'Várias queixas.']],
  Q02: [[0, 'Várias queixas...'], [1.5, 'de você.']],
  Q02b: [[0, 'Várias queixas...'], [1.5, 'de você.']],
  F01: [[0, 'Veja você:'], [2.3, 'entregaram a coisa mais poderosa do mundo'], [4.9, 'a um sujeitinho descalço,'], [7.6, 'e tudo o que ele queria era voltar para a horta.'], [11.8, 'Isso,'], [13.2, 'meu caro,'], [14.5, 'é liberdade.']],
  F02: [[0, 'Porque livre não é quem pode tudo.'], [3.2, 'Quem pode tudo vira empregado daquilo que pode.'], [7.1, 'Repare que o senhor da torre'], [8.7, 'nunca tirou um dia de férias.']],
  F03: [[0, 'Já o jardineiro,'], [2.3, 'que não era dono de nada,'], [4.4, 'carregou o amigo nas costas,'], [6.7, 'montanha acima,'], [8.6, 'sem ninguém mandar.'], [10.8, 'Só é livre quem poderia ter ficado em casa.']],
  F04: [[0, 'E ele ficaria em casa muito bem,'], [2.5, 'porque lá se faz um segundo café da manhã.'], [6.8, 'Mas... eu me perdi.'], [10.6, 'Você tinha perguntado as horas?']],
  F05: [[0, 'Sempre me perguntam das águias.'], [3.7, '“Por que não foram voando?”'], [7.8, 'E eu devolvo:'], [9.3, 'e você, por que não foi voando atrás do que queria?']],
  F06: [[0, 'O caminho curto leva você ao lugar.'], [3.5, 'O caminho comprido leva o lugar até você.'], [7, 'Saíram nove pela porta,'], [9.4, 'e nenhum deles voltou sendo o mesmo.']],
  F07: [[0, 'Além disso,'], [1.7, 'a águia também é livre,'], [3.6, 'inclusive para dizer que hoje não dá.'], [7, 'Pouca gente para e considera o lado da águia.'], [11.4, 'Muitas poucas pessoas.']],
  C01: [[0, 'Ah, oi! Que bom que você chegou!'], [2.9, 'Vamos, entre!'], [4.2, 'Pode comprar qualquer coisa ou podemos só conversar.']],
  C02: [[0, 'Pode entrar, bem.'], [1.5, 'A loja é pequena, mas a gaveta é funda.']],
  C03: [[0, 'Ah, oi, bem! Pode entrar.'], [2.1, 'Escolhe qualquer coisa aí.']],
  C04: [[0, 'Oi, bem! Voltou rápido!'], [2.4, 'Já gastou tudo ou veio só ver a véia aqui?']],
  C05: [[0, 'Ah, boa compra!']],
  C06: [[0, 'Ah, bem, faltaram moedas.'], [2.3, 'Agora escuta a sua avó:'], [5.3, 'dá uma volta na rua e vê se você não encontra mais algumas.'], [9.4, 'Aí você volta aqui e compra.']],
  C07: [[0, 'Ah, bem, isso aí você já levou.'], [2.7, 'Tá esquecidinho?'], [4.2, '(risadinha)'], [5.4, 'Isso aí já é seu!']],
  C07b: [[0, 'Bem, esse você já levou.'], [2.2, 'Como você tá esquecidinho!']],
  C08: [[0, 'Prontinho, bem! Pode levar!']],
  C09: [[0, 'Prontinho. Agora já é seu.'], [2.6, 'Pode experimentar aqui na loja mesmo.'], [5.2, 'Só cuidado para não derrubar nada,'], [7.6, 'senão vai ter que pagar.']],
  C09b: [[0, 'Prontinho, bem, agora é todinho seu.'], [2.6, 'Pode experimentar aqui mesmo,'], [4.6, 'só não derruba nada, por favor.'], [6.8, 'Vai fazer uma bagunça.']],
  C10: [[0, 'Volte sempre!'], [1.6, 'E fecha a porta quando sair, porque a neve entra.']],
  C11: [[0, 'Ah, essa aí tem história.']],
  C11b: [[0, 'Ah, essa aí...'], [2.5, 'tem história.']],
  C12: [[0, 'Não, bem, esse não está à venda.'], [3.5, 'É de estimação.']],
  C13: [[0, 'Ah, bem, não me pergunte de onde veio não,'], [2.7, 'porque eu também não perguntei.']],
  C13b: [[0, 'Ah, não me pergunte de onde veio não.'], [2.4, 'Eu também não perguntei.']],
  C13c: [[0, 'Ah, bem, não me pergunte de onde veio não,'], [2.7, 'que eu também não perguntei.']],
  C14: [[0, 'Ah, bem, eu só tiro o pó.']],
  C14b: [[0, 'Ah, bem, eu só tiro o pó.']],
  C14c: [[0, 'Ah, bem, e eu só tiro o pó.']],
  C15: [[0, 'Ah, essa dá trabalho! Pode caprichar!']],
  C15b: [[0, 'Essa dá trabalho. Capriche!']],
  C16: [[0, 'Ah, bem, cuidado com a coluna, meu filho!'], [3.7, 'Você vai pegar uma hérnia de disco!']],
  C16b: [[0, 'Ah, bem, cuidado com a coluna!']],
  C17: [[0, 'Eu não entendo muito dessas coisas,'], [2.1, 'mas os jovens entendem, então eu costumo vender.']],
  C17b: [[0, 'É, bem, eu também não entendi muito bem,'], [2.4, 'mas se vende, pode comprar.']],
  C18: [[0, 'Depois dessa, ninguém discute.']],
  C18b: [[0, 'Depois dessa, ninguém discute.']],
  C19: [[0, '(risadinha)']],
  C19b: [[0, '(risadinha)']],
  C19c: [[0, '(risadinha)']],
  C20: [[0, 'Hum...'], [1.2, 'E aí, bem, vai levar o quê?']],
  C21: [[0, 'Ahá! Muito bem, bem!']],
  C21b: [[0, 'Ahá!']],
  C22: [[0, 'Ih...'], [1.3, 'Faltou moeda, bem.']],
  C22b: [[0, 'Ih, hoje não vai dar pra levar nada não, bem.']],
  C23: [[0, 'Apareceu hoje cedo, bem.'], [2.5, 'Não vi quem deixou,'], [4.2, 'mas eu vi que tava cheio de agulha de pinheiro.']],
  C24: [[0, 'É leitura puxada, bem.'], [2.5, 'Quem começa é bom começar com um copo de água do lado.']],
  C25: [[0, 'Olha como ela tá linda!'], [2.5, 'Tão os dois se casando.'], [4.2, 'Ele tá uma fofura'], [6.4, 'e bem nervoso.'], [8.4, '(risadinha)']],
  C26: [[0, 'Esse eu não vendo não, bem.'], [1.9, 'Dá ruim pra mim!']],
  C27: [[0, 'Bem, o turno começava às seis,'], [3.3, 'mas largaram ali'], [5.2, 'e nunca mais vieram buscar.']],
  C28: [[0, 'Bem, nessas bolas só encosta craque.'], [3.5, 'Eu só tiro o pó,'], [5.2, 'com muito respeito.']],
  C29: [[0, 'Ah, tem alguma coisa estranha nesse refrigerante.'], [4.2, 'Eu dei uma cheirada...'], [5.7, 'Não, não gostei.'], [7, 'Fechei, e eu também não faço mais perguntas.']],
  C30: [[0, 'Eu só vi voando uma vez,'], [2.6, 'e com uma pontaria que ninguém mais esperava,'], [6.2, 'nem mesmo quem tava na frente.']],
  C31: [[0, 'Isso aí ajuda a pagar o almoço, bem,'], [2.9, 'mas a fila é por sua conta.']],
  C32: [[0, 'Ah, isso eu uso todo dia depois do almoço, bem.']],
  C33: [[0, 'Cuidado pra quem você mandar isso, bem!']],
  C33b: [[0, 'Cuidado para quem você manda isso, bem!']],
  C34: [[0, 'Ô, bem, você pode chorar à vontade.'], [3.7, 'Pode chorar,'], [5.1, 'só não molha o balcão, por favor.']],
  C35: [[0, 'Ah, quando eu tinha sua idade, bem,'], [2.8, 'eu também fazia essas coisas.'], [4.9, 'Hoje, só de olhar, eu fico tonta.'], [7.6, '(risadinha)']],
  C36: [[0, 'É lindo, bem,'], [1.8, 'mas depois quem varre sou eu.'], [4.4, 'Ai, ai.']],
  C37: [[0, 'Por favor, longe dos ouvidos dessa veinha.']],
  C38: [[0, 'Ah, com essa aí,'], [1.6, 'todo mundo vai saber qual é seu time de coração.']],
  C39: [[0, 'É só ficar bem paradinho assim, bem.'], [3.1, 'Confia na velhinha.'], [4.5, 'Eu não sei por quê, mas os jovens adoram.']],
  C40: [[0, 'Uma vez me disseram que braço pra trás corria mais.'], [3.9, 'É mentira,'], [4.9, 'mas eu acho tão engraçado essas coisas que jovem acredita.']],
  C41: [[0, 'Uma mão no chapéu e a outra apontando?'], [3, 'Nossa!'], [4.1, 'Quem vê já toma o aviso!']],
  C42: [[0, 'Eu não sei de onde é que vem esse barulho,'], [2.2, 'mas todo mundo que faz essa pose'], [4, 'sai esse sonzinho muito estranho.']],
  C43: [[0, 'O último que tentou, bem, fazer essa pose'], [2.7, 'ficou assim até hoje.']],
  C44: [[0, 'Ah, bem, essa pose faz sucesso quando você usa uma capa.'], [5, 'Infelizmente a veinha aqui não vende,'], [7.1, 'mas o meu primo, o Seu Criado-Mudo, vende.']],
  C45: [[0, 'Essa pose é tão linda,'], [2.1, 'mas só de ver meu joelho dói!']],
  C46: [[0, 'Ai, meu Deus, essa pose...'], [1.8, 'Essas fitas grudam em tudo!'], [4.1, 'E depois quem tem que arrumar sou eu!']],
  C47: [[0, 'Vê só, você junta bastante ar'], [3.2, 'e você vai soltar um grito muito comprido.'], [7, 'Só não aponta pra loja, por favor, pra não quebrar nada.']],
  C47b: [[0, 'Precisa juntar bastante ar'], [2.6, 'e soltar um grito bem comprido.'], [5.8, 'Só não aponta pra loja!']],
  C48: [[0, 'Costumam dizer que demora uns três episódios,'], [3.3, 'mas a véia aqui consegue fazer em segundos.']],
  C49: [[0, 'Gostei!'], [1.4, 'Tem bom gosto.']],
  C50: [[0, 'Ah, mas isso aí sai bastante também, bem.']],
  C51: [[0, 'Ah, falta um pouquinho de moeda,'], [2.4, 'mas você junta mais um pouquinho, que logo dá.']],
  C52: [[0, 'É todinho seu, bem.'], [2.1, 'Depois você vai contar pra véia o que você achou.']],
  S01: [[0, 'Oh là là...'], [1.5, 'Dá pra salvar, mon ami.'], [3.3, 'Escolha uma peça e olhe no espelho.']],
  S02: [[0, 'Entre, mon amour, entre.'], [2.1, 'Alguém precisa cuidar desse visual.']],
  S03: [[0, 'Já vi armários piores, chéri.'], [2.8, 'Não muitos.']],
  S04: [[0, 'Voltou! Bien sûr.'], [2.9, 'Uma peça só nunca basta.']],
  S05: [[0, 'Olha quem voltou, e quase chique!'], [3.7, 'Quase, mon ami.']],
  S06: [[0, 'Olhe no espelho, mon amour,'], [2, 'e me diga se não são moedas bem gastas.']],
  S07: [[0, 'Faltam moedas, chéri.'], [2.2, 'Mas olhar no espelho é de graça.']],
  S08: [[0, 'Mas já é seu, mon amour.'], [2.4, 'Use com moderação.'], [4.2, 'Ou não.']],
  S09: [[0, 'Magnifique!'], [1.6, 'Excelente escolha!'], [3.1, 'Agora é só vestir!']],
  S10: [[0, 'Voilà!'], [1.6, 'Agora sim!']],
  S11: [[0, 'Mon Dieu, que diferença.'], [3.5, 'Eu me emociono.']],
  S12: [[0, 'Très chic!'], [1.2, 'Caiu como uma luva.'], [3.4, 'E olha que é um armário!']],
  S13: [[0, 'Já vai tirar?'], [2.1, "C'est la vie."], [3.8, 'O gosto é seu.']],
  S14: [[0, 'Au revoir, mon amour.'], [2.2, 'Ande como quem merece essa roupa.']],
  S15: [[0, 'Um conjunto?'], [1.7, 'Agora estamos conversando, mon ami.']],
  S16: [[0, 'Tirou essa?'], [1.7, 'Eu não ia dizer nada, chéri,'], [3.7, 'mas concordo.']],
  S17: [[0, 'Pardon,'], [1.6, 'o conjunto passou do seu bolso.'], [4.3, 'Tire uma peça.'], [5.6, 'Vai doer, eu sei.']],
  S18: [[0, 'Levou tudo!'], [1.3, 'Magnifique!'], [2.8, 'Eu sabia que havia bom gosto aí.'], [5.2, 'Em algum lugar.']],
  S19: [[0, 'Hummm...'], [1.6, 'intéressant.']],
  S20: [[0, 'Non, non, non.']],
  S21: [[0, 'Oh là là!']],
  S22: [[0, '(suspiro)']],
  S23: [[0, 'Boina verde, recém-chegada.'], [3.2, 'Dessa eu nunca vendo uma só, mon chéri.'], [6.7, 'Elas andam em bando.']],
  S24: [[0, 'Sobre esse colar eu só falo bem, chéri.'], [2.8, 'Já vi muitas guerras começarem por menos.']],
  S25: [[0, 'Cuidado com esse bigode, mon amour.'], [2.7, 'Já teve gente suspirando'], [4, 'só de abrir a caixa.']],
  S26: [[0, 'Um mestre das fantasias já vestiu esse par.'], [3, 'Não recomendo, mon ami,'], [5.4, 'para quem tem pavio curto.']],
  S27: [[0, 'Seis joias numa luva só.'], [2.1, "S'il vous plaît,"], [3.5, 'não estale os dedos aqui.']],
  S28: [[0, 'Quimono de treino.'], [1.7, 'O antigo dono vivia dizendo'], [3.3, 'que ainda não era a forma final.'], [5.2, 'Mon Dieu, que demora!']],
  S29: [[0, 'Manto de nuvens.'], [2.1, 'Quem usa isso costuma andar em dupla e falar sozinho.'], [5.1, 'Que charme, non?']],
  S30: [[0, 'Casaco de colegial,'], [2.2, 'com corrente e tudo.'], [4, 'Fica très chic em quem sabe parar no lugar certo.']],
  S31: [[0, 'Traje de herói.'], [2, 'A identidade secreta não vem junto,'], [3.9, 'pardon.']],
  S32: [[0, 'O dono legítimo está de férias.'], [2.8, 'Devolva antes que ele note,'], [4.8, "d'accord?"]],
  S33: [[0, 'Peruca?'], [0.9, 'Non!'], [2.9, 'Isso é rock na veia.'], [5.2, 'Fica ótimo em fotos no espelho.']],
  S34: [[0, 'Hum,'], [1, 'cartola de rena estudada.'], [3.5, 'Se elogiar, chéri,'], [5.1, 'ela finge que nem ligou.']],
  S35: [[0, 'Oui, é queijo.'], [2.9, 'Non, não pergunte.'], [4.9, 'Essa peça tirou muita gente do sério.']],
  S36: [[0, 'Já esfreguei três vezes, mon ami.'], [3, 'O rosa voltou.'], [4.6, 'A lembrança daquela noite,'], [6.8, 'hélas, também.']],
  T01: [[0, 'Entra, meu bem.'], [1.6, 'Está frio aí fora.'], [5.2, 'Escolha uma peça e veja no quadro como fica na sua casa.']],
  T02: [[0, 'Ô de casa!'], [2.8, 'Quer dizer...'], [4.3, 'a casa é minha.'], [5.9, 'Pode olhar tudo, querido.']],
  T03: [[0, 'Voltou, meu bem?'], [2.5, 'Eu nem cochilei desta vez.'], [5.5, 'Hum...'], [6.3, 'só um pouquinho.']],
  T04: [[0, 'Olha só quem veio!'], [2.7, 'Sente aqui.'], [4.3, 'Em mim não, na outra.']],
  T05: [[0, 'Suas coisas estão todas aqui, meu bem.'], [3.8, 'É só escolher e pôr no lugar.']],
  T06: [[0, 'Oh, que gracinha!'], [3.1, 'Já viu no quadro como...']],
  T07: [[0, 'Ainda faltam algumas moedas, meu bem.'], [3.6, 'Eu guardo para você.'], [5.6, 'Se eu lembrar.']],
  T08: [[0, 'Já é seu, meu bem.'], [2.6, 'É só pôr no lugar.']],
  T09: [[0, 'Pronto! É seu!'], [2.6, 'Quer que eu já mande pôr em casa?']],
  T10: [[0, 'Mandei entregar.'], [1.7, 'Vai lá ver!'], [3.2, 'Ficou um aconchego!']],
  T11: [[0, 'Prontinho!'], [1.5, 'Já está no lugar!']],
  T12: [[0, 'Ficou lindo!'], [2, 'Me chame para o café!']],
  T13: [[0, 'Guardei para você, meu bem.'], [2.7, 'É só pedir de volta.']],
  T14: [[0, 'Vá com cuidado, meu bem.'], [2.5, 'E leve um casaco.']],
  T15: [[0, '(ronco)']],
  T15b: [[0, '(ronco)']],
  T16: [[0, '(bocejo)']],
  T16b: [[0, '(bocejo)']],
  T17: [[0, 'Hã? Quem?'], [2.1, 'Ah! É você, meu bem!']],
  T17b: [[0, 'Hã? Hã? Quem?'], [3.1, 'Ah! É você, meu bem!']],
  T18: [[0, '(risadinha)']],
  T18b: [[0, '(risadinha)']],
  T19: [[0, 'Eu guardei esta fatia para quem faltou no aniversário.'], [5.3, 'Já faz um tempinho, querido.'], [7.9, 'Eu não comeria.']],
  T20: [[0, 'Oh!'], [1.1, 'Essas eu não vendo.'], [3.1, 'Tem gente que gosta tanto delas'], [6.2, 'que vem aqui só para olhar.']],
  T21: [[0, 'Acho que não era para estar mordido.'], [2.8, 'Eu só cochilei um minutinho.'], [4.7, 'Eu juro.']],
  T22: [[0, 'Esse eu olho e já me dá um sono...'], [5.8, '(bocejo)'], [8.6, 'Hã?'], [9.7, 'Ah!'], [10.8, 'São oito moedas, meu bem.']],
  T23: [[0, 'Lê-se da direita para a esquerda, me avisaram.'], [5, 'Eu li três vezes e dormi nas três.']],
  T24: [[0, 'Pisca umas letrinhas verdes.'], [3.2, 'Um moço de óculos escuros olhou'], [5.8, 'e disse que eram biscoitos.']],
  T25: [[0, 'O sol é quadrado, meu bem.'], [2.5, 'Não é defeito.'], [4.3, 'Eu também perguntei.']],
  T26: [[0, 'Bonito, não é?'], [2.1, 'Só não atravesse de meia.']],
  T27: [[0, 'Ei! Fala baixo.'], [2.4, 'Lá fora, no espaço, ninguém escuta.'], [7.2, 'Aqui dentro eu escuto pouco também.']],
  T28: [[0, 'Só não cave reto para baixo.'], [2.8, 'Já perdi um cliente assim.']],
  T29: [[0, 'Ei!'], [1, 'Sapato fica na porta!'], [4, 'Bota de Natal também!']],
  T30: [[0, 'É tapete, viu?'], [2.4, 'Já tive que avisar duas pessoas hoje.']],
  T31: [[0, 'Se não funcionar, assopre.'], [3.6, 'Sempre deu certo.'], [5.9, 'Ninguém sabe por quê.']],
  T32: [[0, 'Os pontinhos amarelos mudam de lugar.'], [3.5, 'São sete...'], [6.5, 'Ou eu cochilei no meio.']],
  T33: [[0, 'Para levar uma coisa,'], [2.1, 'tem de deixar outra do mesmo valor.'], [5.5, 'No meu caso, são moedas.']],
  T34: [[0, 'Ei!'], [1.1, 'Esse sofá é meu primo!'], [3.3, 'Trate com carinho.']],
  T35: [[0, 'Dizem que faz jogar melhor.'], [2.8, 'O moço que comprou perdeu do mesmo jeito,'], [6.2, 'só que sentado bonito.']],
  T36: [[0, 'Todo mundo briga por ele e ninguém senta direito.'], [5.3, 'Eu sou bem mais macia.']],
  T37: [[0, 'Entrou embaixo, não sai mais.'], [3.5, 'O gato veio junto e não aceita devolução.']],
  T38: [[0, 'São três peixinhos.'], [4.3, 'Eu contava para dormir,'], [6.3, 'mas nunca passei do segundo.']],
  T39: [[0, 'Ai, isso apita a noite toda!'], [4.3, 'Mas eu não escuto nada.'], [6.5, 'Eu durmo muito bem.']],
  T40: [[0, 'Tem luz até onde não precisa.'], [3.1, 'Um lado é para trabalhar, me juraram.']],
  T41: [[0, 'Está tudo na caixa?'], [1.7, 'Então vale o dobro.'], [3.9, 'Tirou da caixa?'], [5.7, 'Então é seu mesmo.']],
  T42: [[0, 'É maior que você, meu bem!'], [3.7, 'Pelo jeito, é assim que se usa.']],
  T43: [[0, 'Abre para algum lugar.'], [2.5, 'Vinte minutinhos, entra e sai.'], [6, 'Foi o que me disseram.']],
  T44: [[0, 'Marca a hora certinha.'], [3.4, 'Foi ele que me acordou agora.']],
  T45: [[0, 'Quanto mais zeros, mais a pessoa sorri na foto.'], [5.2, 'Vai entender.']],
  T46: [[0, 'São três vidas.'], [2.8, 'Uma já está pela metade.'], [5.7, 'Cuide-se, querido.']],
  T47: [[0, 'Vêm três.'], [1.6, 'O antigo dono usava uma em cada mão,'], [4.8, 'e a outra...'], [7.7, 'prefiro não lembrar.']],
  T48: [[0, 'Lembra aquele episódio em que todos vão ao festival.'], [5.1, 'Sempre tem um.']],
  T49: [[0, 'Falha um pouquinho,'], [1.7, 'mas dizem que assim tem mais charme.']],
  T50: [[0, 'Com as sete você faz um pedido.'], [3.7, 'Um moço pediu mais cabelo.'], [5.9, 'Loiro, ainda por cima.']],
  T51: [[0, 'Com isso ninguém dorme.'], [3.2, 'Ninguém, tirando...'], [8.8, '(ronco)']],
};
let mostrar = () => {}, naTela = () => {}, relogios = [];
// Quem desenha a legenda das lojas se apresenta aqui: recebe a frase, ou null para apagar.
// (O filósofo tem a legenda dele, no próprio balão: veja "legenda", em falar.)
export const aoLegendar = (fn) => { mostrar = fn; };
function apagarLegenda() { relogios.forEach(clearTimeout); relogios = []; const apaga = naTela; naTela = () => {}; apaga(null); } // avisa uma vez só
function legendar(frases, ms, onde) {
  apagarLegenda(); naTela = onde;
  relogios = frases.map(([s, frase]) => setTimeout(onde, s * 1000, frase));
  relogios.push(setTimeout(onde, ms + 250, null));
}

// ---------- não repetir ----------
// Lembra quando cada gravação tocou, para a loja não virar disco riscado.
const tocouEm = new Map(), DESCANSO = 40000; // ms até a mesma gravação poder voltar
const ultima = (nome) => tocouEm.get(nome) ?? -Infinity;
const maisDescansada = (lista) => { const cedo = Math.min(...lista.map(ultima)), iguais = lista.filter((x) => ultima(x) === cedo); return iguais[Math.floor(Math.random() * iguais.length)]; };
// Entre várias falas [texto, código], devolve a que está há mais tempo sem ser ouvida.
export function escolherFala(falas) {
  const quando = falas.map(([, codigo]) => { const v = versoes(codigo); return v.length ? Math.min(...v.map(ultima)) : -Infinity; });
  const cedo = Math.min(...quando), iguais = falas.filter((_, i) => quando[i] === cedo);
  return iguais[Math.floor(Math.random() * iguais.length)];
}

// ---------- falar ----------
// Uma fala por vez: a nova corta a que estiver no meio, com a legenda junto.
let atual = null, vez = 0, terminaEm = 0;
const RESPIRO = 160; // ms de silêncio depois de um corte, para uma fala não atropelar a outra
export function calarVoz() { vez++; calar(atual); atual = null; terminaEm = 0; apagarLegenda(); }

// Fala com a gravação ou, sem ela, com o som de reserva ou as sílabas.
//   texto: null = só a voz gravada interessa (sem ela, silêncio)
//   aoComecar(ms): avisa quanto dura, para mexer a boca do boneco
//   legenda(frase): onde mostrar o que é dito, se não for na legenda das lojas
//   repete: true = pode dizer de novo, mesmo que tenha acabado de dizer
export async function falar({ codigo, texto, som, altura = 300, vol = 1, atraso = 0, aoComecar = () => {}, legenda = mostrar, repete = false }) {
  const espera = Math.max(atraso, performance.now() < terminaEm ? RESPIRO : 0);
  calarVoz();
  const minha = vez, opcoes = versoes(codigo), nome = maisDescansada(opcoes), frases = LEGENDAS[nome];
  if (nome && !repete && performance.now() - ultima(nome) < DESCANSO) { aoComecar(0); return; } // acabou de dizer isso: fica quieta, só a descrição muda
  const [gravacao] = await Promise.all([
    nome ? Promise.race([baixarVoz(endereco(nome)), new Promise((ok) => setTimeout(ok, ESPERA + espera, null))]) : null,
    espera ? new Promise((ok) => setTimeout(ok, espera)) : null,
  ]);
  if (minha !== vez) return; // enquanto baixava, já veio outra fala
  // sem a gravação (internet lenta), as sílabas dizem o que está na legenda
  const dito = frases?.map((f) => f[1]).join(' ') ?? texto;
  let ms = 0;
  if (gravacao) { ms = gravacao.duration * 1000; atual = tocarVoz(gravacao, { vol }); }
  else if (som) { atual = tocar(som, { vol: vol * 0.6 }); return; }
  else if (dito) { ms = Math.max(500 + dito.length * 38, frases ? frases.at(-1)[0] * 1000 + 1800 : 0); atual = conversar(altura, dito, { vol: vol * 0.75 }); }
  else return;
  if (nome) tocouEm.set(nome, performance.now());
  terminaEm = performance.now() + ms; aoComecar(ms);
  if (frases) legendar(frases, ms, legenda); // vale também com o som desligado
}
