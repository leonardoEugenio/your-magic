# Spec: Saque da lápide

> feature: be54-saque-lapide
> status: rascunho

## Contexto

Hoje morrer só custa tempo: o jogador espera 20 s na lápide e renasce na base com todas as armas, a armadura e
os materiais. Matar não rende nada além do placar. O usuário quer que a morte tenha peso e dê recompensa a quem
chega primeiro: ao morrer, o que o jogador levava fica numa **lápide** onde ele caiu. A lápide tem o convite
"F: Saquear corpo" no balão do F que o jogo já usa. Apertando F, em **3 s** os materiais da lápide vêm para
quem saqueou, e os itens são tirados **um por um**, arrastando para o próprio inventário. A lápide fica
**1 minuto** no mapa e o mapa guarda **no máximo 10**. Ideia escolhida a partir da proposta de balanceamento
(perder metade dos materiais ao morrer, com o "2" do usuário).

## Histórias

### US-171 — Morrer deixa uma lápide com o que o jogador levava

Como jogador, quero que a morte do inimigo deixe o que ele levava numa lápide, para que matar dê recompensa e morrer tenha peso.

#### AC-513 — Ao morrer, os itens e metade dos materiais vão para a lápide

> be56: vale a regra de saque da sala; este critério descreve o padrão (Saque completo com "Perder materiais").

- **Dado** um jogador com itens na barra, na mochila e na armadura, e 101 materiais
- **Quando** ele morre
- **Então** uma lápide aparece onde ele caiu com todos esses itens, 50 materiais e metade do material industrial (cada um arredondado para baixo); ele fica com 51 materiais, o resto do industrial e a munição, e renasce só com o soco (barra, mochila e armadura vazias)

#### AC-514 — A lápide some 1 minuto depois de cair

- **Dado** uma lápide no mapa
- **Quando** passa 1 minuto desde que ela caiu
- **Então** ela some com o que ainda tiver dentro (ninguém recebe o que sobrou)

#### AC-515 — O mapa guarda no máximo 10 lápides

- **Dado** 10 lápides no mapa
- **Quando** mais um jogador morre
- **Então** a lápide mais antiga some (com o que tiver dentro) e a nova aparece; continuam 10

#### AC-516 — A lápide continua no mapa depois que o dono renasce

- **Dado** uma lápide de um jogador que já renasceu, numa célula que outro jogador enxerga
- **Quando** o servidor monta a view desse outro jogador
- **Então** a view traz a lápide (posição e nome do dono) e a tela a desenha com o desenho da lápide; enquanto o dono ainda está morto, quem desenha a lápide é o próprio boneco caído (a view não manda a lápide duas vezes)

### US-172 — Saquear a lápide

Como jogador, quero saquear a lápide de quem morreu, para levar os materiais e escolher os itens que quero.

#### AC-517 — Perto da lápide aparece o balão "F: Saquear corpo"

- **Dado** um jogador vivo, no chão, sem a bandeira, a até 1,5 célula de uma lápide
- **Quando** a tela mostra os convites do F
- **Então** um balão em cima da lápide diz "F: Saquear corpo" (inimigo, aliado ou o próprio dono podem saquear)

#### AC-518 — F saqueia em 3 s: os materiais vêm e o painel da lápide abre

- **Dado** um jogador perto de uma lápide com 50 materiais
- **Quando** ele aperta F e continua perto por 3 s
- **Então** durante os 3 s o balão diz "Saqueando…" com os segundos que faltam; no fim ele ganha os 50 materiais e o material industrial da lápide (ela fica com 0 de cada) e o inventário abre com o painel "Lápide de {nome}" mostrando os itens dela

#### AC-519 — Afastar, morrer ou pegar a bandeira cancela o saque

- **Dado** um jogador saqueando uma lápide, antes dos 3 s
- **Quando** ele se afasta mais de 1,5 célula, morre, pega a bandeira ou a lápide some
- **Então** o saque acaba sem dar nada: os materiais e os itens continuam na lápide

#### AC-520 — Os itens saem um por um, arrastando para o próprio inventário

- **Dado** um jogador que terminou o saque e continua perto da lápide
- **Quando** ele arrasta um item do painel da lápide para um espaço vazio da própria barra, mochila ou armadura
- **Então** o item sai da lápide e vai para aquele espaço; soltar num espaço ocupado, num lugar onde o item não cabe (armadura na barra, arma na armadura) ou já longe da lápide não muda nada

#### AC-521 — Só quem terminou o saque e está perto tira itens

- **Dado** um jogador que não fez os 3 s de saque nessa lápide, ou que fez e se afastou mais de 1,5 célula
- **Quando** ele pede para tirar um item dela
- **Então** o servidor recusa e o item fica na lápide; afastado, o painel da lápide some do inventário

## Documentação que muda

- be17 AC-203 (dono morre no próprio C4): "renasce mantendo armas e matéria" → renasce só com o soco e metade dos materiais; o resto fica na lápide.
- be37 AC-359 (renascer vestindo volta com a vida máxima nova) e AC-361 (a armadura continua vestida depois de morrer): a armadura vai para a lápide e ele renasce sem ela, com vida máxima 100.
- be16 ASM-093 (renasce mantendo armas e pontos de matéria): nota histórica com a regra de hoje.
- Comentário de `respawnPlayer` (`app/game/health.ts`): "mantendo armas e pontos de matéria".

## Fora de escopo

- Mudar o tempo na lápide (20 s), a bandeira que cai ao morrer (volta em 10 s) ou o placar de mortes.
- Botão direito ou "pegar tudo" no painel da lápide: só arrastar, como o usuário pediu.
- Guardar itens de volta na lápide.
- Aviso para o dono de que a lápide dele foi saqueada.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-364 | O "2" do usuário escolheu a ideia de perder parte dos materiais ao morrer, na opção "metade". Os "materiais" são o saldo da loja (`points`); o material industrial e a munição ficam com o jogador (como o be19 já diz do industrial). Hoje (be56) vale a regra da sala: no padrão, metade do industrial também vai para a lápide; a munição continua com o jogador. | aberta | — |
| ASM-365 | Como a lápide fica 1 minuto mesmo depois de o dono renascer, os itens têm que estar dentro dela: ao morrer, a barra, a mochila e a armadura inteiras vão para a lápide, e ele renasce só com o soco. Isso troca a ideia anterior de "ficar com as armas". Hoje (be56) isso vale no Saque completo, o padrão; no parcial só parte dos itens vai, e no Sem saque não há lápide. | aberta | — |
| ASM-366 | Qualquer jogador saqueia: o inimigo, o aliado e o próprio dono, que pode voltar para buscar o que deixou. | aberta | — |
| ASM-367 | O texto do balão segue o padrão dos convites que já existem ("F: Saquear corpo", como "F: Para pegar a bandeira"), em vez de "[F] Saquear corpo". | aberta | — |
| ASM-368 | Os materiais vão todos para o primeiro que termina os 3 s. Depois disso, quem fizer os 3 s de novo só ganha o painel dos itens. Mais de um jogador pode estar com o painel aberto ao mesmo tempo, e quem pede o item primeiro leva. | aberta | — |
| ASM-369 | "Perto" é até 1,5 célula do centro do boneco ao centro da lápide, no chão (andar 0). Durante os 3 s dá para andar, desde que continue perto (como a poção do be40). O F do saque vem depois do F de curar, recarregar a torreta, pegar a bandeira e ligar a mineradora, e antes da loja e do armazém. | aberta | — |
| ASM-370 | A lápide vazia (sem materiais e sem itens) continua no mapa até o minuto acabar, sem balão. | aberta | — |

## Perguntas em aberto

Nenhuma.
