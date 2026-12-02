# Spec: Balanço da Espada e do Machado

> feature: be46-balanco-espada-machado
> status: rascunho

## Contexto

O usuário achou a Espada e o Machado fracos: os golpes tiram pouca vida (10 e 20) e o giro do machado "não
pega direito" — dura demais, tem alcance curto (1,5 bloco) e o boneco anda devagar girando. Esta feature
rebalanceia as duas armas da loja e melhora a aparência do giro.

## Histórias

### US-152 — Espada mais forte

Como jogador, quero que a Espada tire mais vida no golpe e no dash, para que ela valha a pena na luta.

#### AC-466 — O golpe da Espada tira 28 de vida

- **Dado** um jogador com a Espada na mão e um inimigo com 100 de vida colado na frente dele
- **Quando** ele dá o golpe normal (clique esquerdo) no inimigo
- **Então** o inimigo fica com 72 de vida

#### AC-467 — O dash da Espada tira 33 de vida

- **Dado** um jogador com a Espada na mão e um inimigo com 100 de vida no caminho do dash
- **Quando** ele dá o dash (clique direito) atravessando o inimigo
- **Então** o inimigo fica com 67 de vida, e a loja mostra "Dano do dash: 33" na Espada

### US-153 — Machado mais forte e giro que pega

Como jogador, quero que o Machado bata mais forte e que o giro acerte quem está perto de mim, para que o
giro sirva para limpar inimigos em volta.

#### AC-468 — O golpe do Machado tira 45 de vida

- **Dado** um jogador com o Machado na mão e um inimigo com 100 de vida colado na frente dele
- **Quando** ele dá o golpe normal (clique esquerdo) no inimigo
- **Então** o inimigo fica com 55 de vida

#### AC-469 — O giro dura 3 segundos e tira 10 a cada 200 ms

- **Dado** um jogador com o Machado e um inimigo com 100 de vida a 1 bloco dele
- **Quando** ele começa a girar (clique direito) e passam 450 ms
- **Então** o inimigo levou 3 golpes de 10 (0, 200 e 400 ms) e está com 70 de vida; aos 3 segundos o giro acaba e a loja mostra "Giro: 3 s, 10 a cada 0,2 s"

#### AC-470 — O giro acerta até 2 blocos, inclusive colado no boneco

- **Dado** um jogador girando o Machado com três inimigos: um na mesma célula que ele (colado), um a 2 blocos e um a 3 blocos
- **Quando** o giro dá o primeiro golpe
- **Então** o inimigo colado e o de 2 blocos levam 10 de vida cada; o de 3 blocos não leva nada

#### AC-471 — Girando, o boneco anda 1,5 vez mais rápido

- **Dado** um jogador com o Machado
- **Quando** ele anda pelo mesmo tempo girando e sem girar
- **Então** girando ele percorre 1,5 vez a distância que percorre sem girar, e a tela dele prevê o passo nessa mesma velocidade (não puxa o boneco de volta)

#### AC-472 — A animação do giro mostra o alcance de 2 blocos

- **Dado** um jogador girando o Machado na tela
- **Quando** o giro é desenhado
- **Então** o rastro do giro tem o raio de 2 blocos (32 px), mostra a área atingida e gira mais rápido que antes (uma volta em menos de 340 ms)

### US-156 — Arco mais forte e mais rápido de puxar

Como jogador de arco, quero que a flecha tire mais vida e que a corda chegue mais rápido ao máximo, para o arco valer a pena.

#### AC-480 — A flecha tira 35 e a corda fica pronta mais cedo

- **Dado** um jogador com o Arco
- **Quando** ele puxa a corda e solta a flecha num inimigo
- **Então** a flecha tira 35 de vida; a corda fica meio puxada a partir de 250 ms (era 350) e no máximo a partir de 650 ms (era 900)

## Fora de escopo

- Mudar o preço, o alcance do golpe normal, a espera do dash ou a espera entre giros (8 s).
- Mudar outras armas ou as armas criadas pela IA.
- Consertar os testes antigos que já estavam quebrados antes desta feature (be22 e outros em `__tests__/game`).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-327 | "Diminua o tempo dele" é a duração do giro: de 5 s para 3 s. O dano do giro (10 a cada 200 ms, pedido pelo usuário; antes 15 a cada 100 ms e 5 a cada 200 ms) é próprio do giro e não usa o dano do golpe (45). | aberta | — |
| ASM-328 | "Velocidade 1.5" é um multiplicador: girando, o boneco anda 1,5× a velocidade normal (antes andava 1×). | aberta | — |
| ASM-329 | O dano do dash vira um campo próprio da arma (`dashPlayerDamage`); sem ele, o dash usa o dano do golpe como antes. | aberta | — |
| ASM-330 | "Hitbox de 2 unidades" é o alcance do giro medido do centro do boneco (2 blocos, mais metade do corpo do inimigo, como já era com 1,5). | aberta | — |
| ASM-336 | "Aumentar um pouco a velocidade de puxar a corda" = cerca de 30% mais rápido: meio puxado em 250 ms e no máximo em 650 ms (alcance e velocidade de cada nível iguais). | aberta | — |

## Perguntas em aberto

Nenhuma.
