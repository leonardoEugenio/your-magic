# Spec: Informações na tela (HUD)

> feature: be44-hud-informacoes
> status: rascunho

## Contexto

O usuário pediu para arrumar o que o jogo mostra: só a munição que a arma da mão gasta (ou o ícone da arma
corpo a corpo), vida e munição na largura da barra de itens, um placar de bandeiras em pixel art que comemora
quando um time pontua, um topo no formato da imagem enviada (FPS e ping à esquerda, recursos no meio, menu à
direita, que abre com Esc), balões de ajuda bem visíveis em cima do que se vai usar e um menu de construção em
roda, aberto com C. A arte nova sai da skill `pixel-art`.

## Histórias

### US-143 — Ver só a munição que importa

Como jogador, quero ver só a munição que a arma da mão gasta, encostada na barra de munição, para saber de
relance quanto ainda tenho para atirar.

#### AC-430 — Só a munição da arma da mão aparece, antes da barra

- **Dado** um jogador com uma arma de distância na mão (ex.: pistola, que gasta munição leve) levando munição dos três tipos
- **Quando** o rodapé aparece
- **Então** antes da barra de munição aparece só o ícone da munição leve com a quantidade que ele leva; os contadores de munição média e pesada não aparecem

#### AC-431 — Arma corpo a corpo mostra o ícone da arma

- **Dado** um jogador com o soco (mão vazia) ou uma arma corpo a corpo (espada, machado, picareta) na mão
- **Quando** o rodapé aparece
- **Então** antes da barra de munição aparece o ícone da arma da mão (o punho no soco), sem contador de munição

#### AC-432 — Vida e munição na largura da barra de itens

- **Dado** a partida aberta numa tela de computador
- **Quando** o rodapé aparece
- **Então** a faixa de vida e munição começa e termina junto com a fileira de itens logo abaixo (espaços, mochila e loja), com no máximo 2 px de diferença em cada ponta

### US-144 — Acompanhar o placar das bandeiras

Como jogador, quero um placar de bandeiras bonito, no estilo do jogo, que comemore quando um time pontua, para
perceber na hora que alguém capturou uma bandeira.

#### AC-433 — Placar em pixel art

- **Dado** uma partida com placar Vermelho 1 × Azul 0, vencendo com 3
- **Quando** o placar aparece no alto da área do jogo
- **Então** ele é desenhado com a folha de pixel art `hud/placar` como na imagem de referência do usuário (placa de pedra com rebites dourados, gema no topo, estandarte vermelho e azul com torre, caixas dos números com moldura dourada, espadas cruzadas com louros e uma plaquinha pendurada embaixo), em tamanho grande, com os números em dígitos de pixel art na cor de cada time e "Vence com 3" na plaquinha; o leitor de tela lê "Placar: Vermelho 1, Azul 0, vence com 3"

#### AC-434 — O placar comemora quando um time pontua

- **Dado** o placar mostrando Vermelho 0 × Azul 0
- **Quando** o time azul captura uma bandeira (o placar passa a 0 × 1)
- **Então** o lado azul do placar anima (pula e brilha, com um "+1" subindo) por cerca de 1,2 s e depois volta ao normal; o lado vermelho não anima

### US-145 — Topo limpo, com menu

Como jogador, quero um topo enxuto (desempenho à esquerda, recursos no meio, menu à direita), para ver o que
importa e achar as opções da sala num lugar só.

#### AC-435 — O topo tem desempenho, recursos e o botão de menu

- **Dado** a partida aberta
- **Quando** o topo aparece
- **Então** o topo é uma barra de pedra em pixel art (folha `hud/topo`) que corre a tela toda, com friso dourado e losangos: à esquerda uma pílula de pedra com o FPS e o ping, ao lado uma pílula dourada com os materiais e o material industrial, no meio o placar das bandeiras (pendurado na barra) e à direita o botão dourado de menu; os botões "Cheats" e "Trocar de time" não ficam mais soltos no topo

#### AC-436 — Esc ou o ícone abrem o menu, na moldura da loja

- **Dado** a partida aberta sem nenhuma janela nem o modo construção
- **Quando** o jogador aperta Esc ou clica no ícone de menu
- **Então** abre o menu na mesma moldura da loja (parede de pedra e chão da caverna) com "Cheats" (só em desenvolvimento), "Trocar de time" e "Sair da sala"; Esc de novo, ou o botão de fechar, fecha o menu

#### AC-437 — Os botões do menu fazem o que dizem

- **Dado** o menu aberto
- **Quando** o jogador escolhe "Cheats", "Trocar de time" ou "Sair da sala"
- **Então** o menu fecha e, na ordem, abre o menu de cheats, abre a lista de times ou sai da sala

#### AC-438 — Esc fecha o que está aberto antes de abrir o menu

- **Dado** a loja, o inventário, o mapa, a lista de times ou o modo construção abertos
- **Quando** o jogador aperta Esc
- **Então** o menu não abre (Esc continua fechando o que estava aberto)

### US-146 — Ver a ajuda de cada interação

Como jogador, quero que a ajuda de interação apareça bem destacada em cima da coisa que vou usar, para não
deixar passar que dá para apertar F ali.

#### AC-439 — A ajuda aparece num balão em cima do que se vai usar
<!-- Alterado por be61-construcoes-da-base: o armazém não é mais comprado na loja: a casa nasce com ele quebrado. Entra o convite "F: Para consertar (...)" (armazém e estação de cura), na mesma vez da loja e do armazém, ganhando o que estiver mais perto. -->

- **Dado** um jogador perto da loja, do armazém, de uma torreta do time ou com uma poção na mão colado num aliado ferido
- **Quando** a tela mostra o convite da tecla F
- **Então** o convite aparece num balão de pixel art (folha `hud/balao`, com a tecla F desenhada) preso ao mapa em cima da loja, do armazém, da torreta ou do aliado; a faixa de texto embaixo do boneco não aparece mais

#### AC-449 — Os textos de ajuda e de evento são grandes e chamam atenção
<!-- Alterado por be61-construcoes-da-base: o armazém não é mais comprado na loja: a casa nasce com ele quebrado. Entra o convite "F: Para consertar (...)" (armazém e estação de cura), na mesma vez da loja e do armazém, ganhando o que estiver mais perto. -->

- **Dado** qualquer texto de ajuda ou de evento na tela (F para abrir a loja ou o armazém, F para recarregar a torreta, F para curar, "Sem munição: aperte R", o aviso de quem está com a sua bandeira e o tempo da mineradora)
- **Quando** ele aparece
- **Então** ele aparece no destaque dos avisos da bandeira: letra grande (pelo menos 18 px, em negrito, com sombra), moldura grossa na cor do tipo (dourado para o que dá para fazer, vermelho para o que falta ou é perigo) com brilho, e uma entrada com quique e pulsar leve enquanto está na tela; a tecla (F, R) vem desenhada como uma tecla dourada

#### AC-440 — A view diz onde ficam o armazém e a torreta

- **Dado** um jogador perto do armazém do time e de uma torreta do time
- **Quando** o servidor monta a view dele
- **Então** o armazém e o convite de recarga da torreta trazem a célula do mapa onde cada um está

### US-147 — Escolher a construção numa roda

Como jogador, quero escolher o que construir numa roda que abre com C, para trocar de peça rápido, com o mouse
ou com os números, sem uma barra comprida tampando a tela.

#### AC-441 — C abre a roda com todas as peças

- **Dado** a partida aberta
- **Quando** o jogador aperta C
- **Então** abre uma roda de pixel art (folha `hud/construcao`) com todas as peças do menu de construção em círculo, cada uma com o número, o nome e o preço; no centro fica o C com um X para fechar o modo construção; e o texto de ajuda "Esquerdo: construir · Direito: remover · C: sair ou trocar"

#### AC-442 — Escolher uma peça liga o modo com ela

- **Dado** a roda aberta
- **Quando** o jogador clica numa peça ou aperta o número dela
- **Então** a roda fecha, toca o som `clique-mineradora-v1` e o modo construção fica ligado com essa peça: cada clique constrói ela até o jogador trocar de peça ou sair do modo

#### AC-443 — C troca ou sai; o X do centro sai

- **Dado** o modo construção ligado com uma peça
- **Quando** o jogador segura C (a roda abre de novo para trocar), aperta e solta C rápido (menos de 250 ms) ou clica no X do centro da roda
- **Então** segurar abre a roda; o toque rápido e o X fecham a roda e desligam o modo construção; toda vez que a roda fecha sem escolher, toca o som `espada-corta-ar-v2`

#### AC-444 — Número de um item do inventário sai do modo construção

- **Dado** o modo construção ligado e a roda fechada
- **Quando** o jogador aperta o número de um espaço da barra que tem item
- **Então** o modo construção desliga e a arma desse espaço vai para a mão; o número de um espaço vazio não desliga o modo

#### AC-445 — Os sons da roda estão no catálogo

- **Dado** o catálogo de sons do jogo
- **Quando** se olha os sons da roda de construção
- **Então** `roda-fecha` toca `espada-corta-ar-v2` e `roda-escolhe` toca `clique-mineradora-v1`, os dois aprovados na `gerar-audio`, no centro (sem lado), com os arquivos em `public/sounds`

#### AC-450 — A torreta da roda tem desenho próprio

- **Dado** a roda de construção aberta
- **Quando** o jogador olha a casa da torreta
- **Então** ela mostra a torreta inteira em pixel art (pé, corpo na cor do time, cúpula e cano), da folha `hud/construcao`, e não só a base

#### AC-451 — A peça escolhida aparece num card com a descrição

- **Dado** o modo construção ligado com uma peça e a roda fechada
- **Quando** o jogador olha a tela
- **Então** aparece um card com o desenho da peça, o nome, o preço, uma descrição do que ela faz (com a vida e, na torreta, o alcance, a rajada e o dano do catálogo) e a ajuda dos botões; na torreta, o card diz qual bala ela usa (munição média, do armazém, com o ícone) e quanto F recarrega

#### AC-456 — Os avisos do alto ficam abaixo do placar

- **Dado** o placar pendurado no meio do topo
- **Quando** aparece um card de evento (bandeira roubada, ponto, mineradora ligada…), a seta da sua bandeira ou o tempo da mineradora
- **Então** eles ficam logo abaixo do placar, sem ficar por cima dele (em tela estreita, onde o placar cabe no topo, ficam logo abaixo do topo)

### US-148 — Ver como cada jogador está indo

Como jogador, quero ver ao lado do menu uma tabela com todos os jogadores da sala, para saber quem está
abatendo, morrendo, capturando e com a conexão ruim.

#### AC-446 — O servidor conta abates, mortes e capturas de cada jogador

- **Dado** uma partida com jogadores dos dois times
- **Quando** um jogador abate um inimigo (com arma, explosão ou a torreta dele), morre ou captura a bandeira inimiga
- **Então** o abate conta para quem abateu (o dono, no caso da torreta), a morte conta para quem morreu e a captura conta para quem levou a bandeira; abater um aliado ou a si mesmo não conta abate

#### AC-447 — A view traz a tabela da sala com o ping de cada um

- **Dado** uma partida com jogadores que já mediram o ping
- **Quando** o servidor monta a view de qualquer jogador
- **Então** ela traz a tabela de todos os jogadores da sala (nome, time, abates, mortes, capturas e o último ping que o navegador de cada um informou), o time vermelho primeiro e, dentro do time, quem tem mais capturas e depois mais abates em cima

#### AC-448 — A tabela aparece ao lado do menu

- **Dado** o menu do Esc aberto
- **Quando** o jogador olha a tela
- **Então** ao lado dos botões do menu aparece a tabela com as colunas Nome | Time | Abates | Mortes | Capturas | Ping, uma linha por jogador, a linha do próprio jogador destacada e o time na cor dele; em tela estreita a tabela vai para baixo dos botões

### US-149 — Usar a tecla F para ligar a mineradora e pegar a bandeira

Como jogador, quero ligar a mineradora com a bateria e pegar a bandeira inimiga apertando F, como as outras
ações do jogo, para não pegar a bandeira sem querer e saber o que fazer quando chego perto.

#### AC-452 — F pega a bandeira inimiga; só encostar não pega mais

- **Dado** um jogador vivo, no chão e sem bandeira, a menos de 0,7 célula da bandeira inimiga (na casa dela ou caída e já liberada)
- **Quando** ele aperta F
- **Então** ele pega a bandeira, como antes; se só encostar nela sem apertar F, a bandeira continua onde está

#### AC-453 — F encaixa a bateria e liga a mineradora

- **Dado** um jogador com uma bateria na barra ou na mochila, perto do encaixe de uma mineradora desligada
- **Quando** ele aperta F
- **Então** a bateria encaixa, a mineradora liga como antes e a bateria sai do inventário; o clique com a bateria na mão não encaixa mais

#### AC-454 — A tela mostra o balão do F em cima da bandeira e da mineradora, e o do G no boneco

- **Dado** um jogador que pode pegar a bandeira inimiga ou encaixar a bateria
- **Quando** o servidor monta a view dele
- **Então** a view diz onde está a bandeira ou o encaixe, a tela mostra o balão "F: Para pegar a bandeira" ou "F: ligar a mineradora" em cima dele, e F vai para o servidor; com a bandeira na mão, um balão menor que os outros fica em cima do próprio boneco com "Leve a bandeira para sua base / G Para soltar" (a faixa que ficava embaixo da área do jogo sai)

#### AC-455 — A ordem do F
<!-- Alterado por be61-construcoes-da-base: o armazém não é mais comprado na loja: a casa nasce com ele quebrado. Entra o convite "F: Para consertar (...)" (armazém e estação de cura), na mesma vez da loja e do armazém, ganhando o que estiver mais perto. -->

- **Dado** mais de uma ação do F ao alcance
- **Quando** o jogador aperta F
- **Então** vale a primeira desta ordem: curar o aliado, recarregar a torreta, pegar a bandeira, ligar a mineradora, abrir a loja, abrir o armazém, detonar o C4

## Fora de escopo

- Trocar os botões do mouse no modo construção (ver ASM-306).
- Colocar o armazém comprado na loja: continua com a barra de colocar de hoje, sem roda. (be61: o armazém não é mais comprado nem colocado; ele se conserta na casa.)
- Mudar regras do jogo (preços, alcance, placar): só a tela muda; o servidor só passa a dizer onde ficam o armazém e a torreta.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-306 | O pedido diz "Mouse direito para construir, esquerdo para remover", mas hoje o esquerdo constrói e o direito remove. Mantive os botões de hoje e o texto de ajuda diz o que acontece de verdade ("Esquerdo: construir · Direito: remover"). | aberta | — |
| ASM-307 | A seta para a bandeira inimiga, que não aparece na imagem, continua no topo, dentro da pílula do meio, depois dos recursos. | invalidada | O usuário pediu para apagar a bússola da bandeira inimiga: ela saiu do topo, da view do servidor (`arrowAngle`) e das specs antigas (US-007/AC-020 da be02, AC-090 da be09). |
| ASM-308 | Esc primeiro fecha o que estiver aberto (loja, inventário, mapa, times, cheats, modo construção); só abre o menu quando nada está aberto. | aberta | — |
| ASM-309 | "Sair da sala" sai direto, sem confirmação, como o botão que já existe na lista de times. | aberta | — |
| ASM-310 | Toque rápido em C = soltar antes de 250 ms. Com o modo desligado, o toque abre a roda e ela fica aberta para escolher com o mouse; C de novo fecha. | aberta | — |
| ASM-311 | O balão do aliado acompanha a posição do aliado que chega na view (não a prevista quadro a quadro). | aberta | — |
| ASM-312 | "Cheats" no menu só em desenvolvimento, como hoje; em produção o menu tem só "Trocar de time" e "Sair da sala". | aberta | — |
| ASM-314 | "kills" = abates de inimigos; a torreta credita o abate ao dono enquanto ele está no time dela (como o nome na lápide, ASM-278). Os números zeram a cada partida nova e ficam ao trocar de time. | aberta | — |
| ASM-315 | O ping da tabela é o que o navegador de cada jogador mede (o mesmo do topo) e manda junto da próxima medição; quem ainda não mediu aparece com "–". | aberta | — |
| ASM-316 | A bateria vale em qualquer espaço da barra ou da mochila: não precisa estar na mão para o F encaixar. | aberta | — |
| ASM-317 | Com a mineradora já ligada (ou sem bateria no inventário), F perto dela não mostra balão e faz o que já fazia (detona o C4). | aberta | — |
| ASM-318 | Clicar com a bateria na mão não faz nada (nem encaixa, nem soca). | aberta | — |
| ASM-313 | No soco, o ícone antes da barra é o punho que já aparece na barra de armas; nas outras armas corpo a corpo, o mesmo desenho da arma da barra. | aberta | — |

## Perguntas em aberto

Nenhuma.
