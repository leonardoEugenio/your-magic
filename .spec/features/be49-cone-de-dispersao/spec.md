# Spec: Cone branco da dispersão na frente da arma

> feature: be49-cone-de-dispersao
> status: rascunho

## Contexto

A Pistola e a Sniper espalham o tiro sem mirar ou andando (be48). O usuário quer ver isso: um triângulo branco
translúcido saindo da boca da arma, com a abertura da dispersão, que abre e fecha animado conforme o jogador
anda, para ou mira, como na imagem de referência. Só quem segura a arma vê o próprio cone.

## Histórias

### US-159 — Ver a dispersão da minha arma

Como jogador de Pistola ou Sniper, quero ver um cone branco na frente da arma com a abertura da dispersão, para saber quando o tiro vai sair espalhado e quando vai sair reto.

#### AC-485 — O cone sai da ponta da arma, abre andando e fecha parado

- **Dado** um jogador com a Pistola (6°) ou a Sniper (10°) pronta na mão
- **Quando** ele anda e depois para
- **Então** o cone sai da boca do cano desenhada da arma (Pistola: pixel x 15, y 6; Sniper: x 16, y 8,5 do quadro de 16 × 16), girada e espelhada junto com a arma, o mesmo lugar do clarão do tiro e aponta para a mira; andando, abre até a dispersão da arma (6° ou 10° para cada lado); parado, mirando ou não, o alvo da abertura é 0°; conta como andando por 150 ms depois do último passo (a mesma regra do servidor)

#### AC-486 — A abertura muda animada, sem pulo

- **Dado** um cone aberto em 10°
- **Quando** o jogador passa a mirar parado
- **Então** a abertura vai fechando aos poucos a cada quadro (metade do caminho em cerca de 60 ms, nunca passando do alvo), e abre do mesmo jeito ao voltar a andar

#### AC-487 — Só o próprio jogador vê, e só com arma que espalha

- **Dado** a tela do jogo
- **Quando** o jogador segura uma arma sem dispersão (Arco, Shotgun, Espada, soco) ou nenhuma arma pronta
- **Então** não há cone; o cone nunca é desenhado para os outros jogadores (a view só traz a dispersão das armas do próprio jogador)

## Fora de escopo

- Cone para as armas dos outros jogadores.
- Mudar a regra de dispersão do servidor (be48).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-340 | O cone tem 1,5 bloco de comprimento, branco e bem transparente (miolo quase invisível, bordas suaves), como na imagem; fechado (parado) fica só uma linha fina que some. | aberta | — |
| ASM-341 | "Andando" na tela = a posição prevista do próprio boneco mudou nos últimos 150 ms (o servidor usa o último passo recebido, com a mesma janela). | aberta | — |

## Perguntas em aberto

Nenhuma.
