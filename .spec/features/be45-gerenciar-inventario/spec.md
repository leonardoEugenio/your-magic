# Spec: Gerenciar o inventário (vender e jogar fora)

> feature: be45-gerenciar-inventario
> status: rascunho

## Contexto

Hoje o inventário (Tab) só deixa trocar itens de lugar: não há como vender um item que sobrou nem se livrar
dele sem pô-lo na mão e apertar G. O usuário pediu que, na parte de baixo do inventário, haja onde arrastar
os itens para **vender** e para **jogar fora**. Quem decide tudo é o servidor; a tela só pede.

## Histórias

### US-150 — Vender um item que sobrou

Como jogador, quero arrastar um item do inventário para a área "Vender", perto da loja da minha casa, para
recuperar parte dos materiais que gastei nele.

#### AC-457 — Vender devolve metade do preço

- **Dado** um jogador perto da loja da própria casa com uma Espada comprada na loja (preço em materiais P e industrial I) na mochila
- **Quando** ele pede para vender a Espada
- **Então** o espaço dela fica vazio e ele ganha metade de P e metade de I em materiais e material industrial, arredondado para baixo; a venda toca o som de moeda só para ele

#### AC-458 — Longe da loja não vende

- **Dado** um jogador longe da loja da própria casa (ou perto da loja do outro time) com um item da loja no inventário
- **Quando** ele pede para vender o item
- **Então** nada muda (o item fica e os materiais não mudam) e a tela avisa "Só dá para vender na loja da sua casa (chegue perto dela)"

#### AC-459 — Item que não veio da loja não se vende

- **Dado** um jogador perto da própria loja com um item que não veio da loja no inventário
- **Quando** ele pede para vender esse item
- **Então** nada muda e a tela avisa "Este item não pode ser vendido: jogue fora"

#### AC-460 — A área "Vender" mostra o valor e o lugar certo para vender

- **Dado** o inventário aberto
- **Quando** o jogador arrasta um item da loja por cima da área "Vender" estando perto da própria loja
- **Então** a área mostra "Vender por" com os materiais (e o industrial, se houver) que ele vai receber; arrastando um item que não veio da loja ela mostra "Não vende"; longe da loja ela aparece apagada com o texto "Só na loja da sua casa"

#### AC-461 — Soltar na área "Vender" pede a venda

- **Dado** o inventário aberto com um item na mochila, na barra ou no espaço de armadura
- **Quando** o jogador arrasta o item e o solta em cima da área "Vender"
- **Então** a tela manda ao servidor o pedido de venda daquele espaço (e nenhum pedido de troca de lugar)

### US-151 — Jogar fora um item pelo inventário

Como jogador, quero arrastar um item do inventário para a área "Jogar fora", para me livrar dele sem precisar
pô-lo na mão e apertar G.

#### AC-462 — Jogar fora larga o item no chão

- **Dado** um jogador vivo, no chão (fora do telhado) e sem a bandeira, com um item em qualquer espaço do inventário (barra, mochila ou armadura)
- **Quando** ele pede para jogar o item fora
- **Então** o espaço fica vazio e o item cai no chão à frente dele, como na tecla G: qualquer um pode pegá-lo, e ele mesmo só depois de 1 s

#### AC-463 — Jogar fora segue as mesmas travas da tecla G

- **Dado** um jogador carregando a bandeira, no telhado ou com a partida já encerrada
- **Quando** ele pede para jogar um item fora
- **Então** nada muda: o item continua no inventário e nada cai no chão

#### AC-464 — Soltar na área "Jogar fora" pede para largar o item

- **Dado** o inventário aberto com um item em qualquer espaço
- **Quando** o jogador arrasta o item e o solta em cima da área "Jogar fora"
- **Então** a tela manda ao servidor o pedido de jogar fora aquele espaço (e nenhum pedido de troca de lugar)

#### AC-465 — As duas áreas ficam na parte de baixo do inventário

- **Dado** o inventário aberto
- **Quando** ele aparece
- **Então** logo abaixo da barra de atalhos há a faixa com as áreas "Vender" (moeda) e "Jogar fora" (lixeira), lado a lado, com a dica "Arraste um item até aqui"; elas não fazem nada ao serem clicadas

## Fora de escopo

- Vender pacote de munição, munição do estoque, recursos ou o armazém (não ocupam espaço no inventário).
- Vender por tecla ou por botão direito (só arrastando).
- Pedir confirmação antes de vender ou jogar fora.
- Recuperar a munição que estava carregada na arma vendida.

## Suposições

<!-- O que estamos ASSUMINDO sem confirmação. Status: aberta | confirmada | invalidada -->

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-319 | A venda devolve metade do preço (materiais e industrial), arredondado para baixo. | confirmada | Usuário escolheu "Metade do preço" (02/12/2026). |
| ASM-320 | Só se vende perto da loja da própria casa (mesma distância da compra). | confirmada | Usuário escolheu "Perto da própria loja" (02/12/2026). |
| ASM-321 | Jogar fora larga o item no chão, igual à tecla G. | confirmada | Usuário escolheu "Cai no chão" (02/12/2026). |
| ASM-322 | Itens que não vieram da loja não se vendem; só podem ser jogados fora. | confirmada | Usuário escolheu "Não, só jogar fora" (02/12/2026). |
| ASM-323 | O item lembra de que item da loja ele veio (marca no espaço); por isso um item da loja largado no chão e pego por outro jogador continua vendável por quem pegou. | aberta | — |
| ASM-324 | Armadura gasta (com a durabilidade menor) e arma descarregada valem o mesmo na venda: metade do preço cheio. A munição carregada na arma se perde. | aberta | — |
| ASM-325 | Vender usa o mesmo som de moeda da compra ("moeda-compra"). | aberta | — |
| ASM-326 | Vender ou jogar fora a arma da mão deixa o atalho vazio (vale o soco) e acaba com a mira, a corda do arco e o giro do machado, como no G. | aberta | — |

## Perguntas em aberto

<!-- O que ainda não sabemos. Status: aberta | respondida -->

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-064 | Quanto o jogador recebe ao vender? | respondida | Metade do preço (ASM-319). |
| Q-065 | Onde se pode vender? | respondida | Só perto da loja da própria casa (ASM-320). |
| Q-066 | Jogar fora destrói o item ou o larga no chão? | respondida | Larga no chão (ASM-321). |
| Q-067 | Itens que não vieram da loja podem ser vendidos? | respondida | Não, só jogar fora (ASM-322). |
