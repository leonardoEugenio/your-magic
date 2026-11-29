# Spec: Golpe automático corpo a corpo e teclas seguradas

> feature: be06-golpe-automatico
> status: auditada

## Contexto

Segurar Espaço e uma tecla de andar ao mesmo tempo não funciona: o navegador só
repete a última tecla apertada, então ou o boneco anda ou bate. Além disso, o
jogador quer que armas corpo a corpo quebrem a parede sozinhas quando ele anda
contra ela. Esta feature altera AC-025 de be03-controles-armas-boneco (andar
contra a parede só bloqueia) — agora isso vale só sem arma corpo a corpo.
Depende do contrato de armas da be05-armas-ia (`weapon_type`, `cooldown`,
`gainMatter`).

## Histórias

### US-020 — Cavar andando com arma corpo a corpo

Como jogador com uma arma corpo a corpo, quero quebrar a parede só de andar
contra ela, para cavar sem precisar apertar Espaço.

#### AC-064 — Encostar andando quebra a parede

- **Dado** um jogador com o soco (corpo a corpo) selecionado e uma parede logo acima dele
- **Quando** ele aperta W
- **Então** a parede vira caminho, ele continua no mesmo lugar olhando para cima e o braço faz a animação do soco
- **E** ele ganha o ponto, igual a quando quebra com Espaço

#### AC-065 — O golpe automático é mais lento que o Espaço

<!-- O soco em bloco tem espera própria desde a be21 (AC-241, AC-071); aqui vale uma arma corpo a corpo comum. -->

- **Dado** um jogador com uma arma corpo a corpo de intervalo 100 ms que acabou de quebrar uma parede andando contra ela
- **Quando** ele anda contra a próxima parede antes de passar 200 ms (o dobro do intervalo da arma)
- **Então** a parede continua inteira
- **E** depois de 200 ms o golpe automático volta a funcionar, enquanto o Espaço continua batendo a cada 100 ms

#### AC-066 — Rocha e espaço vazio continuam bloqueando; a bandeira não tem colisão

<!-- Fase B (7281775): a bandeira deixou de bloquear o corpo. -->

- **Dado** um jogador com o soco selecionado ao lado da borda de rocha (ou com um espaço vazio selecionado, diante de uma parede)
- **Quando** ele anda contra ela
- **Então** nada quebra, ele não ganha ponto e não há animação de soco
- **E** andando contra a bandeira ele passa por cima dela, e ela continua lá

### US-021 — Andar e bater ao mesmo tempo

Como jogador, quero segurar Espaço e uma direção ao mesmo tempo, para bater
enquanto ando.

#### AC-067 — Segurar Espaço e uma direção faz as duas coisas

- **Dado** um jogador na base, virado para a direita, com caminho livre à frente
- **Quando** ele segura D e Espaço juntos por cerca de 1 segundo
- **Então** o boneco anda várias células para a direita e bate várias vezes no caminho

#### AC-068 — Soltar a tecla para a ação

- **Dado** um jogador segurando D
- **Quando** ele solta a tecla
- **Então** o boneco para de andar na hora (nenhum passo depois de soltar)

## Fora de escopo

- Golpe automático para armas à distância (projétil, raio, explosiva, área).
- Controles de toque.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-037 | Só armas do tipo corpo a corpo (`weapon_type = corpo_a_corpo`) quebram ao encostar; espaço vazio, arma em construção ou à distância só bloqueiam | confirmada | Usuário em 2026-11-28 |
| ASM-038 | O golpe automático usa o dobro do intervalo da arma, contado desde o último golpe (automático ou Espaço); o Espaço segue no intervalo normal | confirmada | Usuário escolheu "cava, mas mais devagar" em 2026-11-28 |
| ASM-039 | Quebrar encostando dá o ponto e a animação iguais ao Espaço | confirmada | Usuário em 2026-11-28 |
| ASM-040 | Com as teclas seguradas, o navegador envia a intenção a cada 50 ms; o servidor continua aplicando os intervalos | confirmada | Detalhe técnico; o servidor é a autoridade (CLAUDE.md) |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-027 | Segurando a tecla contra uma parede, o que acontece? | respondida | Cava, mas mais devagar (dobro do intervalo da arma) |
