# Spec: Be62 mapa novo ao pontuar

> feature: be62-mapa-novo-ao-pontuar
> status: rascunho

## Contexto

Depois de um ponto (be57) os blocos voltavam iguais e cada jogador continuava lembrando o mapa todo, então já
sabia onde estavam o minério e a mineradora. O usuário pediu que o mapa volte à sombra total, que minério e
mineradora nasçam em lugares sorteados e que fiquem só os itens, os pontos e as construções.

## Histórias

### US-184 — Explorar de novo depois de cada ponto

Como jogador, quero que depois de um ponto o mapa volte a ser desconhecido, com os recursos em outros lugares,
para que cada rodada seja explorada do zero e ninguém leve vantagem pelo que já tinha visto.

#### AC-568 — A memória do mapa de todos é apagada

- **Dado** jogadores dos dois times que já exploraram longe das bases
- **Quando** um time marca um ponto que não encerra a partida
- **Então** a memória de cada um fica só com o que ele enxerga agora, de dentro da base
- **E** todo o resto é sombra total, na tela, no minimapa e no mapa

#### AC-569 — Minério e mineradora nascem em outros lugares

- **Dado** uma partida num mapa gerado
- **Quando** um time marca um ponto que não encerra a partida
- **Então** o minério é sorteado de novo (espelhado entre os dois lados) e a mineradora vai para outro lugar do meio, com o ferro-velho, os postes e as minas dela
- **E** a mineradora antiga não deixa nada para trás, e no ponto seguinte o sorteio muda de novo

#### AC-570 — A mineradora ligada desliga

- **Dado** uma mineradora ligada com bateria
- **Quando** um time marca um ponto que não encerra a partida
- **Então** ela aparece desligada no lugar novo, sem pagar o prêmio, e a bateria gasta não volta

#### AC-571 — Itens, pontos e construções continuam

- **Dado** construções dos times, itens no chão, C4 plantado, inventário, materiais e placar
- **Quando** um time marca um ponto que não encerra a partida
- **Então** tudo isso continua como estava (menos o ponto a mais no placar) e nenhum bloco nasce em cima de uma construção

#### AC-572 — A tela não guarda nada do mapa antigo

- **Dado** uma tela que já desenhou o mapa e a mineradora
- **Quando** chega a primeira view depois do ponto
- **Então** o desenho do mapa é limpo por inteiro, inclusive longe da janela, e a mineradora antiga some
- **E** só volta a ser desenhado o que o jogador enxerga

## Documentação que muda

- be57: AC-539 (os blocos não voltam mais iguais), AC-543 (texto do aviso), fora de escopo e ASM-379 (mineradora).
- be58: AC-545 (a memória não mostra mais os blocos de volta: é apagada) e ASM-381.
- `app/lib/notice-info.ts` (textos do ponto) e o comentário do topo de `app/game/round-reset.ts`.

## Fora de escopo

- Mudar os bolsões (os caminhos abertos), as bases ou as casas: continuam os mesmos da partida.
- Sortear um mapa novo entre uma partida e outra (já é assim).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-398 | "Apaga as informações do mapa" é apagar a memória inteira de todos, não só as células que mudaram | confirmada | Usuário pediu em 2026-12-12: "só fica os itens, pontos e construções" |
| ASM-399 | As construções continuam no jogo, mas só aparecem na tela quando o jogador as enxerga de novo | aberta | — |
| ASM-400 | "Itens" inclui inventário, mochila, itens no chão, lápides e C4 plantado | aberta | — |
| ASM-401 | Os bolsões não mudam: só o minério, a mineradora (com ferro-velho e minas) e a volta dos blocos | aberta | — |
| ASM-402 | O minério continua espelhado e a mineradora continua na faixa do meio, para nenhum time levar vantagem | aberta | — |
| ASM-403 | A mineradora ligada desliga no ponto e a bateria é perdida | aberta | — |

## Perguntas em aberto

Nenhuma.
