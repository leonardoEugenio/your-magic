# Spec: Torreta automática

> feature: be39-torreta
> status: rascunho

## Contexto

O time só se defende com quem está jogando. O usuário pediu torretas que atiram sozinhas contra os jogadores
inimigos. Por enquanto existe uma só, mas o motor guarda os nove parâmetros de toda torreta para que as próximas
mudem só números no catálogo:

| Parâmetro | Torreta |
|---|---|
| Alcance | 8 células |
| Espera entre rajadas | 1000 ms |
| Dano por tiro | 8 |
| Tiros por rajada | 4 |
| Dispersão | 8° |
| Cadência (entre tiros da rajada) | 150 ms |
| Taxa de acerto | 75% |
| Aquisição de alvo | 200 ms |
| Velocidade de rotação | 180°/s |
| Custo | 100 de matéria + 20 de material industrial |
| Recarga (tecla F, perto dela) | 50 tiros por 25 de matéria + 5 de material industrial |

Perto da torreta do próprio time aparece "F para recarregar 50 por 25 materiais + 5 industriais"; sem saldo, a
mensagem é "Materiais insuficientes". O tiro usa a arte da bala da pistola. Sons novos (skill `gerar-audio`): o
tiro único de metralhadora e a recarga. Arte nova (skill `pixel-art`): a torreta no mapa (por time, com o cano que
gira) e o ícone do menu de construção.

A torreta é uma peça do **menu de construção** (tecla C), ao lado do muro, do portão e da torre de vigia: ela não é
vendida na loja (decisão do usuário, depois de testar a primeira versão, em que ela era item da loja).

## Histórias

### US-130 — Construir uma torreta na base

Como jogador, quero construir uma torreta pelo menu de construção e colocá-la na base do meu time, para defender a
bandeira mesmo quando ninguém está lá.

#### AC-390 — O menu de construção tem a torreta com o preço e os números da tabela

- **Dado** o menu de construção (tecla C)
- **Quando** se olha as peças
- **Então** está lá a "Torreta", depois da torre de vigia, por 100 de matéria + 20 de material industrial (o menu mostra os dois), com os nove parâmetros da tabela no catálogo das torretas; a loja não vende torreta

#### AC-391 — Construir a torreta cobra os dois preços; sem saldo, nada é cobrado

- **Dado** um jogador no modo construção com a torreta escolhida
- **Quando** ele constrói com 100 de matéria e 20 de material industrial (ou com menos de um deles)
- **Então** os dois preços saem do saldo; faltando matéria a construção é recusada com "Matéria insuficiente para construir", faltando industrial com "Material industrial insuficiente para construir", e o saldo não muda; a prévia da célula fica vermelha sem saldo

#### AC-392 — Clicar com a torreta escolhida a coloca na célula, com 50 tiros

- **Dado** um jogador no modo construção com a torreta escolhida
- **Quando** ele clica numa célula de chão livre dentro da área de construção da própria base e ao alcance de construir
- **Então** a torreta aparece naquela célula, do time dele, com 50 tiros e vida de 200, e toca o som de construção colocada; fora da base, longe, em célula ocupada ou dentro da casa, a torreta não é colocada, nada é cobrado e aparece o aviso do motivo (os mesmos da construção)

#### AC-393 — A torreta é uma construção: bloqueia o corpo e cai com dano inimigo

- **Dado** uma torreta no mapa
- **Quando** alguém tenta passar pela célula dela, atira nela, ou um inimigo a golpeia ou a explode
- **Então** ninguém atravessa a célula, os tiros param nela (sem tirar vida, como em toda construção), só o dano inimigo tira vida (2 C4 a derrubam) e, com a vida zerada, ela some do mapa

### US-131 — A torreta atira sozinha nos inimigos

Como jogador, quero que a torreta mire e atire em rajadas no inimigo que chega perto, seguindo os nove parâmetros,
para que ela seja uma defesa de verdade e previsível.

#### AC-394 — Só o inimigo vivo, à vista e no alcance vira alvo

- **Dado** uma torreta e jogadores em volta
- **Quando** o jogo escolhe o alvo dela
- **Então** o alvo é o inimigo vivo mais perto, no chão, a até 8 células do centro dela e com linha de visão livre (parede, rocha ou construção no caminho tapam); aliado, morto, quem está no telhado ou além do alcance nunca é alvo

#### AC-395 — Aquisição e rotação: mira antes de atirar

- **Dado** uma torreta sem alvo, com o cano apontando para um lado
- **Quando** um inimigo entra no alcance e à vista
- **Então** o cano gira para ele a no máximo 180° por segundo e o primeiro tiro só sai depois de 200 ms com o mesmo alvo e com o cano apontado para ele (dentro da metade da dispersão); trocar de alvo recomeça os 200 ms

#### AC-396 — Rajada de 4 tiros a cada 150 ms, depois 1000 ms de espera

- **Dado** uma torreta com alvo adquirido e munição
- **Quando** ela atira
- **Então** saem 4 tiros, um a cada 150 ms, cada um gastando 1 da munição; depois da rajada ela espera 1000 ms antes da próxima; sem alvo no meio da rajada, a rajada acaba ali; com a munição zerada, ela não atira

#### AC-397 — Taxa de acerto e dispersão decidem para onde vai cada bala

- **Dado** uma torreta atirando num alvo
- **Quando** sai cada tiro
- **Então** em 75% dos tiros a bala sai na direção do alvo com um desvio sorteado dentro de ±4° (metade da dispersão de 8°); nos outros 25% ela sai desviada para fora do corpo do alvo (passa ao lado); o sorteio é do servidor

#### AC-398 — A bala da torreta tira 8 de vida de inimigo e conta como projétil

- **Dado** uma bala de torreta voando
- **Quando** ela encosta num inimigo do time da torreta
- **Então** ele perde 8 de vida (a armadura desconta como projétil), a bala some e, se ele morrer, a tela de morte diz que foi uma torreta; o aliado a bala atravessa, e parede ou construção param a bala

#### AC-399 — Cada tiro toca o som de metralhadora e a bala é a da pistola

- **Dado** uma torreta atirando
- **Quando** sai um tiro
- **Então** o servidor emite o som `tiro-metralhadora` (um tiro único) na posição dela e a tela desenha a bala com a mesma arte da bala da pistola

### US-132 — Recarregar a torreta com F

Como jogador, quero recarregar a torreta do meu time apertando F perto dela, para mantê-la atirando.

#### AC-400 — Perto da própria torreta aparece o convite de recarga

- **Dado** um jogador vivo a até 1,5 célula do centro de uma torreta do próprio time
- **Quando** a tela desenha o jogo
- **Então** aparece "F para recarregar 50 por 25 materiais + 5 industriais"; se ele não tem 25 de matéria ou 5 de material industrial, aparece "Materiais insuficientes"; longe, morto ou perto de uma torreta inimiga, não aparece nada

#### AC-401 — F perto da própria torreta recarrega 50 tiros

- **Dado** um jogador perto de uma torreta do próprio time
- **Quando** ele aperta F
- **Então** com saldo, a torreta ganha 50 tiros (até no máximo 200), saem 25 de matéria e 5 de industrial e toca o som `recarga-torreta`; sem saldo, nada muda e ele recebe o aviso "Materiais insuficientes"; com a torreta cheia (200), nada é cobrado; longe de torreta, F continua detonando o C4

### US-133 — Ver e ouvir a torreta

Como jogador, quero ver a torreta no mapa (e no menu de construção) com o cano virando para o alvo e ouvir os tiros e a recarga, para saber
de longe que há uma defesa ali e onde ela mira.

#### AC-402 — A torreta aparece no mapa, por time, com o cano no ângulo do servidor

- **Dado** uma torreta à vista de um jogador
- **Quando** a view chega à tela
- **Então** a view leva a posição, o time, a vida e o ângulo do cano dela (a munição só vai para o próprio time), e a tela desenha a base da torreta na cor do time com o cano girado nesse ângulo, com as texturas `construcoes/torreta-<time>` e `construcoes/torreta-cano`

#### AC-403 — A torreta tem ícone próprio no menu de construção

- **Dado** a folha de itens
- **Quando** o menu de construção mostra a torreta
- **Então** aparece o ícone `torreta` ao lado do nome, diferente do ícone genérico

#### AC-404 — Os sons de tiro e de recarga existem no catálogo de sons

- **Dado** o catálogo de sons do jogo
- **Quando** se procura `tiro-metralhadora` e `recarga-torreta`
- **Então** os dois existem, com arquivo WAV em `public/sounds` gerado pela skill `gerar-audio`, e o tiro é ouvido de mais longe que a recarga

## Fora de escopo

- Outras torretas (só existe uma, mas os nove parâmetros já ficam no catálogo).
- Torreta gerada pela IA, upgrades de torreta e trocar os números durante a partida.
- Torreta atirando em construções, em quem está no telhado ou em quem está dentro da torre de vigia por cima do muro.
- Recarregar a torreta do time inimigo, vender a torreta na loja ou movê-la depois de construída.
- Mostrar o cone de alcance da torreta na tela.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-270 | A torreta é uma peça do menu de construção e segue as mesmas regras de lugar das outras (área da base, alcance de construir, chão livre, fora da casa) | confirmada | O usuário testou a versão da loja e pediu: "mova ela para o menu de construções ao invés de deixar na loja" |
| ASM-271 | A torreta nasce com 50 tiros (uma recarga) e guarda no máximo 200; recarregar cheia não cobra | aberta | — |
| ASM-272 | Taxa de acerto: cada tiro sorteia; acertou (75%) → mira no alvo com desvio de até ±metade da dispersão; errou (25%) → desvio para fora do corpo do alvo (ângulo que passa a mais de meia largura de bala + meio corpo do centro dele). Velocidade e largura da bala iguais às da pistola | aberta | — |
| ASM-273 | Alvo: o inimigo vivo mais perto, no chão (andar 0), no alcance e à vista; a torreta é tratada como um atirador no chão | aberta | — |
| ASM-274 | A rajada só começa com o cano apontado para o alvo (diferença ≤ metade da dispersão); durante a rajada o cano continua seguindo o alvo; o alvo saiu → a rajada acaba e a espera de 1000 ms vale | aberta | — |
| ASM-275 | "Perto" para recarregar = até 1,5 célula do centro da torreta; só o time dono recarrega; F perto da própria torreta recarrega em vez de detonar o C4 | aberta | — |
| ASM-276 | Texto do convite com as duas moedas: "F para recarregar 50 por 25 materiais + 5 industriais"; a falta de qualquer uma mostra "Materiais insuficientes" (corrigido de "insulficientes") | aberta | — |
| ASM-277 | Vida da torreta: 200 (cai com 2 C4, como o portão; o muro cai com 1 desde a be52); desmontar devolve metade da matéria (50) e não devolve industrial | aberta | — |
| ASM-278 | Quem morre pela torreta vê "torreta" como causa e o dono da torreta como quem matou (se ainda está na partida) | aberta | — |
| ASM-279 | A torreta não tapa a visão dos jogadores (é baixa, não é parede), mas bloqueia o corpo e os tiros | aberta | — |
| ASM-280 | Até o áudio próprio ser escolhido (o usuário pediu para deixar para depois), `tiro-metralhadora` usa o tiro da pistola mais agudo e `recarga-torreta` o som de construção mais grave; as 5 variações de cada já foram geradas no Mirli | aberta | — |

## Perguntas em aberto

Nenhuma.
