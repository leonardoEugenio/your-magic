# Spec: Saque com os dois inventários lado a lado

> feature: be55-saque-lado-a-lado
> status: rascunho

## Contexto

No saque da lápide (be54), o painel "Lápide de {nome}" entra em cima do próprio inventário, e a janela
fica alta demais e não cabe na tela. O usuário pediu os dois lado a lado, cada um com o nome em cima: à
esquerda o inventário de quem saqueia, à direita o do jogador saqueado.

## Histórias

### US-173 — Saquear vendo os dois inventários lado a lado

Como jogador saqueando uma lápide, quero ver o meu inventário e o do morto lado a lado, cada um com o
nome em cima, para arrastar os itens sem a janela sair da tela.

#### AC-522 — No saque, os dois inventários ficam lado a lado com o nome em cima

- **Dado** o inventário aberto com o painel da lápide (depois dos 3 s do saque)
- **Quando** o jogador olha a janela numa tela larga
- **Então** aparecem duas colunas lado a lado: à esquerda "Mochila de {seu nome}" com a sua mochila, a sua barra, a sua armadura e as áreas de vender e jogar fora; à direita "Lápide de {nome}" com a mochila, a barra e a armadura do morto; o nome de cada um fica no topo da sua coluna; o boneco grande e o painel "Seus recursos" não aparecem no saque, para a janela caber numa tela de 1280 × 720

#### AC-523 — Em tela estreita, a lápide vai para baixo

- **Dado** o inventário aberto com o painel da lápide
- **Quando** a tela é estreita (celular)
- **Então** as duas colunas ficam uma embaixo da outra: primeiro "Mochila de {seu nome}", depois "Lápide de {nome}"

#### AC-524 — Sem saque, o inventário continua como era

- **Dado** o inventário aberto sem painel da lápide
- **Quando** o jogador olha a janela
- **Então** ele aparece como antes: mochila e barra à esquerda, o boneco com a armadura à direita, sem o título "Mochila de {nome}"

## Documentação que muda

O AC-518 (be54) diz que o inventário abre "com o painel 'Lápide de {nome}' mostrando os itens dela" e
continua verdadeiro; muda só onde o painel fica (ao lado, não em cima). O comentário do `GravePanel`
("o painel … no inventário") continua certo. Nenhum número ou regra muda.

## Fora de escopo

- Mudar como os itens saem da lápide (continua arrastando, um por um).
- Mudar o inventário fora do saque.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-371 | No saque o boneco grande e o painel "Seus recursos" saem (os materiais da lápide chegam sozinhos, e a lista de recursos esticava a janela além de 720 px), e a armadura do jogador fica ao lado da mochila. | aberta | — |
| ASM-372 | O título da coluna da esquerda é "Mochila de {nome do jogador}", combinando com "Lápide de {nome}" à direita. | aberta | — |

## Perguntas em aberto

Nenhuma.
