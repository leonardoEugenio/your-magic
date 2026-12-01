# Spec: Ritmo do soco

> feature: be07-ritmo-do-soco
> status: auditada

## Contexto

O boneco quebra blocos rápido demais: o soco tinha intervalo de 100 ms e, ao
segurar Espaço e andar ao mesmo tempo, cavava um bloco a cada 100 ms. O soco
passa a ter intervalo de 200 ms — o Espaço quebra no máximo um bloco a cada
200 ms e o golpe automático ao encostar (o dobro do intervalo da arma, be06)
um a cada 400 ms. Como o soco é a base de preço das armas criadas por IA
(be05), uma arma mais rápida que 200 ms passa a contar como vantagem. Esta
feature altera AC-016 (be02), AC-037 (be03) e AC-065 (be06).

## Histórias

### US-022 — Cavar num ritmo justo

Como jogador, quero que quebrar blocos leve um tempo, para que cavar até a
bandeira inimiga seja um esforço e não uma corrida.

#### AC-070 — Com o Espaço, o soco bate num bloco no máximo a cada 300 ms

<!-- Alterado por be21-golpe-no-bloco: era 200 ms; o soco em bloco tem o mesmo intervalo da Picareta. -->

- **Dado** um jogador com o soco selecionado que acabou de bater numa parede com Espaço
- **Quando** ele aperta Espaço de novo contra uma parede antes de passar 300 ms
- **Então** a segunda parede continua inteira
- **E** depois de 200 ms o soco volta a quebrar

#### AC-071 — Encostar quebra no máximo um bloco a cada 1200 ms

<!-- be21-golpe-no-bloco: com o soco, encostar agora espera 600 ms (2 × 300 ms, AC-241); a parede leva 2 golpes (be11). -->

- **Dado** um jogador com o soco selecionado, segurando a direção contra um corredor de paredes
- **Quando** ele encosta numa parede e continua andando
- **Então** cada golpe encostado espera 600 ms do anterior
- **E** como a parede leva 2 golpes, quebra no máximo um bloco a cada 1200 ms

#### AC-072 — Espaço e andar juntos não cavam mais rápido

- **Dado** um jogador com o soco selecionado diante de um corredor de paredes
- **Quando** ele segura Espaço e anda contra as paredes por 2 segundos
- **Então** ele quebra no máximo 3 blocos (um a cada 600 ms: 2 golpes com 300 ms entre golpes em bloco, be21), nunca mais que isso

## Fora de escopo

- Mudar o intervalo de andar (continua 100 ms).
- Mudar o ritmo de outras armas: cada arma criada por IA segue o próprio `cooldown`.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-043 | O soco passa a ter intervalo de 200 ms também na base de preço das armas (o valor "soco" de `cooldown` na tabela de campos da be05) | confirmada | Usuário escolheu "Soco passa a 200 ms" em 2026-11-28 |
| ASM-044 | Espaço e encostar dividem o mesmo relógio do último golpe, então juntos não passam do ritmo do Espaço | confirmada | Comportamento já existente (be06); reafirmado pelo usuário em 2026-11-28 |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-028 | Como aplicar o limite de 200 ms por bloco? | respondida | O soco passa a ter intervalo de 200 ms (Espaço 200 ms, encostar 400 ms) |
