# Spec: Sons da cura, da munição e do passo

> feature: be43-sons-cura-municao
> status: rascunho

## Contexto

Três ajustes de som pedidos pelo usuário: o passo (be41) está alto demais; a cura (be40) ainda tocava o som
provisório e passa a tocar bolhas na água (arquivo enviado pelo usuário): enquanto a poção é aplicada e, ao curar,
uma bolha de 200 ms no lugar da lata de refrigerante; e quando a munição de uma
arma acabou e ele tenta atirar, o próprio jogador ouve um "plin" metálico (`cura-plin-v5`, gerado na skill
`gerar-audio`) — antes, o gatilho seco era mudo.

## Histórias

### US-141 — Ouvir o que acontece sem que o passo encubra

Como jogador, quero ouvir a cura com o som certo e o passo mais discreto, para que o barulho de andar não
canse e a cura soe como bolhas de uma poção.

#### AC-425 — O passo fica mais baixo

- **Dado** o catálogo de sons do jogo
- **Quando** se olha o som `passo`
- **Então** ele fica a cerca de −46 dB efetivos (15 dB abaixo dos −31 de antes), o único som fora dos 15 dB de diferença do catálogo; os outros continuam cabendo neles

#### AC-426 — Bolhas enquanto a poção é aplicada e uma bolha quando cura

- **Dado** um jogador que começa a aplicar uma poção (nele ou num aliado)
- **Quando** a aplicação começa e, 800 ms depois, a cura acontece
- **Então** o som `cura-bolhas` (corte de 800 ms) toca em quem está sendo curado no começo, e o `cura-bolha-fim` (corte de 200 ms) toca quando a cura acontece; a lata de refrigerante não toca mais

#### AC-429 — Os sons de bolha são os cortes aprovados, em mono

- **Dado** o catálogo de sons do jogo
- **Quando** se olha `cura-bolhas` e `cura-bolha-fim`
- **Então** eles tocam os cortes aprovados na `gerar-audio` (`cura-bolhas-c1`, 0,8 s; `cura-bolha-fim-c1`, 0,2 s), em mono, ouvidos até 6 células, a cerca de −27 dB efetivos; o arquivo da lata saiu de `public/sounds`

### US-142 — Saber que a munição acabou

Como jogador, quero ouvir um aviso quando tento atirar com a arma sem munição, para recarregar ou trocar de
arma sem precisar olhar a barra.

#### AC-427 — Tentar atirar sem munição toca o "plin" só para quem tentou

- **Dado** um jogador com uma arma de distância (ou C4) sem munição
- **Quando** ele tenta atirar (ou plantar)
- **Então** o jogo registra o som `sem-municao` na posição dele, que só ele recebe; com o botão segurado o som repete no ritmo da arma, não a cada pedido; o tiro com munição (inclusive o último) não toca o som, nem o arco enquanto a flecha volta sozinha

#### AC-428 — O "plin" é a variação aprovada, em mono, sem lado

- **Dado** o catálogo de sons do jogo
- **Quando** se olha o som `sem-municao`
- **Então** ele toca a `cura-plin-v5` aprovada na `gerar-audio`, em mono, no centro (sem lado), a cerca de −25 dB efetivos (como a moeda da compra)

## Fora de escopo

- Munição da torreta (não é arma do jogador).
- Som no tiro que esvazia a arma.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-300 | "Passo mais baixo" = 6 dB a menos (de −31 para −37 dB), o máximo que cabe nos 15 dB de diferença do catálogo. | invalidada | O usuário pediu 15 dB a menos (−46 dB); o passo fica fora da regra dos 15 dB do catálogo. |
| ASM-301 | "A munição acabar" = o tiro (ou C4 plantado) que deixa a arma com 0 de munição. | invalidada | O usuário testou: o gatilho seco ficava mudo. O som passou para a tentativa de atirar sem munição. |
| ASM-302 | O "plin" é um som pessoal: só quem ficou sem munição ouve, na própria posição, como a moeda da compra. | aberta | — |
| ASM-303 | O volume das bolhas fica como o do som provisório da cura (−27 dB, como a construção). | aberta | — |
| ASM-304 | Trechos do arquivo: as bolhas de 0,10 a 0,90 s (o primeiro grupo de bolhas) e a bolha do fim de 0,94 a 1,14 s (uma bolha forte que some). Se a aplicação for cancelada, as bolhas que já começaram terminam de tocar. | aberta | — |
| ASM-305 | O arquivo de bolhas (Pixabay, krnbeatz, pelo nome) tem a Pixabay Content License, que permite uso comercial e modificação; não foi conferido na página. | aberta | — |

## Perguntas em aberto

Nenhuma.
