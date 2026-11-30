# Spec: Quinas da casa e escada indestrutíveis

> feature: be33-quinas-escada-indestrutiveis
> status: pronta

## Contexto

Com o C4 derrubando a casa (be32), a casa podia ser desmontada inteira. As 4
quinas da casa do spawn e a escada passam a ser indestrutíveis: nada tira
vida delas (C4, golpe, tiro) e o próprio time não consegue desmontá-las. O
resto da parede e a porta continuam quebrando como no be32.

## Histórias

### US-106 — Quinas e escada da casa não quebram

Como time defensor, quero que as quinas e a escada da casa fiquem sempre de
pé, para que a casa mantenha a forma e o telhado continue acessível.

#### AC-331 — As quinas da casa não quebram

- **Dado** as 4 quinas da casa inimiga
- **Quando** o jogador as acerta com C4 e golpes, com dano suficiente para derrubar qualquer construção
- **Então** as 4 quinas continuam de pé com a vida cheia

#### AC-332 — A escada da casa não quebra

- **Dado** a escada da casa inimiga
- **Quando** o jogador a acerta com dano suficiente para derrubar qualquer construção
- **Então** a escada continua de pé com a vida cheia

#### AC-333 — O resto da parede da casa continua quebrando

- **Dado** uma parede da casa inimiga que não é quina, ao lado de uma quina
- **Quando** o jogador a acerta com dano suficiente para derrubá-la
- **Então** essa parede cai e a quina ao lado fica

#### AC-334 — O próprio time não desmonta quinas nem escada

- **Dado** um jogador do time dono da casa, perto de uma quina e da escada
- **Quando** ele tenta desmontá-las
- **Então** as duas continuam de pé e ele não ganha matéria

## Fora de escopo

- Muros e portões construídos pelo jogador (continuam quebrando).
- Mudar o desenho das quinas e da escada.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-220 | "As quinas da base e a escada são indestrutíveis" é uma regra nova pedida (não um relato de bug): as 4 células de canto da parede da casa e a escada não levam dano de nada, nem com o truque de quebrar tudo de uma vez. | confirmada | Interpretação direta do pedido logo após o be32 deixar a casa quebrável. |
| ASM-221 | Indestrutível vale também para o próprio time: não dá para desmontar quina nem escada. | confirmada | Senão o time poderia tirar a escada da própria casa. |

## Perguntas em aberto

Nenhuma.
