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

#### AC-208 — A visão e a luz seguem sem limite por linha reta

- **Dado** um jogador e terreno em linha reta sem paredes entre eles
- **Quando** a distância ultrapassa o antigo raio de nove células
- **Então** o terreno aparece iluminado e jogadores nessa linha ficam visíveis, mesmo fora da janela central

#### AC-209 — Paredes e quinas bloqueiam a visão e a luz

- **Dado** uma parede no caminho ou duas paredes formando uma quina diagonal
- **Quando** a visão é atualizada
- **Então** terreno e jogadores atrás do bloqueio permanecem ocultos e sem luz

## Fora de escopo

- Alterar armas, dano ou alcance de ataque.
- Permitir visão através de paredes.

## Suposições

<!-- O que estamos ASSUMINDO sem confirmação. Status: aberta | confirmada | invalidada -->

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-118 | O novo raio de visão adequado é nove células, mantendo a linha de visão bloqueada por paredes | confirmada | Definido a partir do pedido para ampliar a visão e evitar perder inimigos |
| ASM-119 | A visão fora da janela central deve persistir como terreno explorado no cliente | confirmada | O jogador esclareceu que a luz média deve ser infinita e só paredes ou quinas devem bloquear jogadores e informações novas |

## Perguntas em aberto

<!-- O que ainda não sabemos. Status: aberta | respondida -->

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
Nenhuma.
