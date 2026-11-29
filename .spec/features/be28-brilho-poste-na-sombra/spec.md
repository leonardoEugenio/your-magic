# Spec: Be28 brilho poste na sombra

> feature: be28-brilho-poste-na-sombra
> status: pronta

## Contexto

Bug: o brilho colorido dos postes de luz do ferro-velho da mineradora é
desenhado por cima da sombra da visão e, depois que o poste aparece uma vez,
nunca apaga. Resultado: o jogador vê o brilho atravessando a sombra (área só
lembrada) e vazando para células pretas que ele nunca viu.

## Histórias

### US-088 — O brilho do poste respeita a sombra da visão

Como jogador, quero que o brilho dos postes de luz só apareça quando eu
enxergo o poste, para que a sombra não entregue o que está fora da minha
visão.

#### AC-283 — Poste fora da visão não brilha

- **Dado** um poste de luz que o jogador já viu, mas que agora está fora da visão dele (célula só lembrada, na sombra)
- **Quando** a cena da caverna recebe uma view nova
- **Então** o brilho desse poste fica apagado (invisível)

#### AC-284 — Poste nunca visto não brilha

- **Dado** um poste de luz que o jogador nunca viu (célula desconhecida, preta)
- **Quando** a cena da caverna recebe uma view nova
- **Então** não existe brilho nenhum para esse poste

#### AC-285 — Poste à vista brilha

- **Dado** um poste de luz que o jogador enxerga agora
- **Quando** a cena da caverna recebe uma view nova
- **Então** o brilho desse poste aparece (e volta a aparecer se o poste sai da visão e entra de novo)

#### AC-286 — O brilho fica embaixo da sombra

- **Dado** a cena da caverna montada
- **Quando** o brilho de um poste à vista se espalha para células vizinhas
- **Então** ele é desenhado abaixo da sombra da visão (na mesma camada da mineradora e das bandeiras), então a sombra escurece o brilho onde o jogador não enxerga e ele nunca aparece sobre as células pretas

## Fora de escopo

- A luz que o servidor acende em volta do poste (`litCells`, be18): continua igual, só vale onde há linha de visão.
- O sprite da mineradora e a barrinha da bateria (já ficam embaixo da sombra).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-184 | A "luz da mineradora" do pedido é o brilho colorido dos postes de luz do ferro-velho da mineradora (`lamp-scene`), o único brilho desenhado por cima da sombra | aberta | — |
| ASM-185 | "Enxergar o poste" é a célula do poste estar visível agora (na janela ou na linha de visão), não só lembrada | aberta | — |
| ASM-186 | Debaixo da sombra o brilho perde um pouco de força (a célula acesa ainda tem até 20% de escuridão); isso é aceitável em troca de não vazar | aberta | — |

## Perguntas em aberto

Nenhuma.
