# Spec: Be18 alcance sombra

> feature: be18-alcance-sombra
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

O jogador perde inimigos porque o raio de visão da caverna é curto. Aumentar o
raio de visão e a janela mostrada permite detectar inimigos mais longe, desde
que não haja uma parede bloqueando a linha de visão.

## Histórias

<!-- História de usuário: quem precisa, o que precisa e por quê. -->

### US-063 — Ver inimigos mais distantes

Como jogador, quero enxergar mais longe na caverna, para perceber inimigos antes
que eles cheguem perto.

<!-- Critério de aceite: o resultado observável que um teste consegue checar.
     Escreva para GENTE: título e Então descrevem o que o usuário vê
     ("a tela avisa X"), não o detalhe técnico ("endpoint retorna 403") —
     o detalhe pode ir entre parênteses. -->

#### AC-206 — O alcance maior mostra inimigos até nove células

- **Dado** um jogador em um corredor aberto
- **Quando** um inimigo está a nove células dele
- **Então** o inimigo e o terreno ao redor aparecem na caverna

#### AC-207 — A visão ampliada continua bloqueada por paredes

- **Dado** um jogador e um inimigo a nove células, com uma parede entre eles
- **Quando** a caverna é atualizada
- **Então** o inimigo permanece oculto atrás da parede

#### AC-208 — A luz alcança a bandeira pelo corredor reto

- **Dado** um corredor reto já explorado que leva até uma bandeira
- **Quando** o jogador está a até 22 células da bandeira, no mesmo corredor
- **Então** a luz clareia o corredor e deixa a bandeira mais visível que a memória ao redor

#### AC-209 — A luz do corredor respeita paredes e áreas desconhecidas

- **Dado** uma parede no caminho ou células que nunca foram exploradas
- **Quando** a luz do corredor é desenhada
- **Então** ela não atravessa a parede e mantém desconhecido no escuro

## Fora de escopo

- Alterar armas, dano ou alcance de ataque.
- Permitir visão através de paredes.

## Suposições

<!-- O que estamos ASSUMINDO sem confirmação. Status: aberta | confirmada | invalidada -->

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-118 | O novo raio de visão adequado é nove células, mantendo a linha de visão bloqueada por paredes | confirmada | Definido a partir do pedido para ampliar a visão e evitar perder inimigos |
| ASM-119 | O facho extra do corredor clareia apenas terreno conhecido; a visão do servidor continua limitada ao raio normal | confirmada | O pedido e a imagem apontam para clarear a bandeira no corredor sem revelar áreas desconhecidas |

## Perguntas em aberto

<!-- O que ainda não sabemos. Status: aberta | respondida -->

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
Nenhuma.
