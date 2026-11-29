# Spec: Be12 mira livre

> feature: be12-mira-livre
> status: rascunho

<!--
  Como ler este arquivo (o formato é verificado por `onp-spec audit`):
  - US-xxx = história de usuário · AC-xxx = critério de aceite
    ASM-xxx = suposição · Q-xxx = pergunta em aberto
    São códigos de rastreio: ligam a especificação às tarefas e aos testes.
  - Toda história de usuário precisa de pelo menos um critério de aceite.
  - Todo critério de aceite precisa de Dado/Quando/Então completos.
  - Os códigos são únicos no projeto inteiro (nunca reutilize um número).
  - Suposições e Perguntas em aberto são OBRIGATÓRIAS: se não há nenhuma,
    escreva "Nenhuma." — mas desconfie: quase toda feature esconde uma.
-->

## Contexto

Hoje ataques e projéteis só seguem quatro direções. O jogador precisa mirar
com o mouse para atingir qualquer ângulo, com a direção decidida pelo servidor.

## Histórias

<!-- História de usuário: quem precisa, o que precisa e por quê. -->

### US-040 — Mirar e atacar livremente

Como jogador, quero apontar o mouse para qualquer direção e ver a mira em volta
do personagem, para escolher com precisão para onde meus ataques vão.

<!-- Critério de aceite: o resultado observável que um teste consegue checar.
     Escreva para GENTE: título e Então descrevem o que o usuário vê
     ("a tela avisa X"), não o detalhe técnico ("endpoint retorna 403") —
     o detalhe pode ir entre parênteses. -->

#### AC-125 — A mira acompanha o mouse

- **Dado** que o jogador está na caverna
- **Quando** ele move o mouse sobre a área de jogo
- **Então** a mira passa a apontar para a posição do mouse (o ângulo vai para o jogo); o círculo e o traço em volta do boneco foram retirados (commit 69329b7, decisão do dono do produto em 2026-11-29)

#### AC-126 — O ataque envia ao servidor o ângulo apontado

- **Dado** que a mira aponta em um ângulo que não é horizontal nem vertical
- **Quando** o jogador ataca pelo teclado ou clica na caverna
- **Então** o servidor recebe e usa o ângulo da mira para orientar o golpe

#### AC-127 — Projéteis percorrem a direção arbitrária

- **Dado** que um jogador dispara uma arma de distância mirando na diagonal
- **Quando** o projétil avança
- **Então** ele percorre células ao longo dessa direção e para na primeira colisão ou no alcance

#### AC-128 — Ângulos inválidos não alteram o estado do jogo

- **Dado** que uma mensagem de ataque contém um ângulo ausente, infinito ou fora do intervalo permitido
- **Quando** o servidor a recebe
- **Então** o ataque é rejeitado sem disparar nem gastar munição

## Fora de escopo

- Alterar o movimento do personagem, que continua controlado pelo teclado.
- Trajetórias curvas, ricochete ou efeitos novos de armas.

## Suposições

<!-- O que estamos ASSUMINDO sem confirmação. Status: aberta | confirmada | invalidada -->

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-075 | O ângulo é em graus, com zero à direita e cresce no sentido horário da tela | confirmada | Convenção da função atan2 usada pela tela |
| ASM-076 | Mover o mouse fora da área de jogo não muda o último ângulo mirado | confirmada | Decisão de implementação |
| ASM-077 | Golpes corpo a corpo percorrem a trajetória livre apontada, sem alterar o movimento | confirmada | Resultado esperado pela descrição da feature; o golpe para no primeiro bloqueio |

## Perguntas em aberto

<!-- O que ainda não sabemos. Status: aberta | respondida -->

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-044 | A mira afeta o movimento do personagem? | respondida | Não; afeta apenas ataques e projéteis |
