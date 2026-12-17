# Spec: Prêmio da mineradora dividido pelo tempo no círculo

> feature: be63-premio-dividido
> status: rascunho

## Contexto

No evento da mineradora (be51) o prêmio inteiro ia para uma pessoa só, quem estava no controle no fim. Agora ele é
**dividido pelo tempo que cada jogador passou no círculo** durante os 30 s. O inimigo que ficar no círculo também
só leva parte se terminar com mais gente no círculo, **com 50% a menos**, paga por fora (sem diminuir a do time). Se o time da bateria não estiver no círculo no fim, mas o inimigo estiver, só o inimigo recebe. O prêmio passa a 60 de material industrial e 160 materiais (era 50 e 120).

## Histórias

### US-185 — Dividir o prêmio da mineradora com quem ficou no círculo

Como jogador no evento da mineradora, quero receber pelo tempo que fiquei no círculo, para que todo mundo que disputou o ponto ganhe alguma coisa.

#### AC-573 — O time divide o prêmio pelo tempo de cada um no círculo

- **Dado** o evento ligado, um aliado no círculo os 30 s inteiros e outro só nos últimos 15 s
- **Quando** os 30 s acabam
- **Então** o primeiro recebe 40 de industrial e 106 materiais e o segundo 20 de industrial e 53 materiais (parte = tempo dele ÷ tempo somado do time, arredondado para baixo), e a mineradora desliga

#### AC-574 — O inimigo só ganha com vantagem de número

- **Dado** o evento ligado com aliados e inimigos no círculo
- **Quando** os 30 s acabam
- **Então** no 1 x 1 (ou com menos ou o mesmo número de inimigos) o inimigo não ganha nada; com mais inimigos que aliados no círculo, cada inimigo recebe por fora o tempo dele ÷ tempo de todos, com 50% a menos (2 x 1 os 30 s: 10 de industrial e 26 materiais cada), e o time da bateria recebe o prêmio inteiro

#### AC-575 — Quem morreu ou saiu do círculo mantém o tempo que já tinha

- **Dado** o evento ligado, com um jogador que ficou um pedaço no círculo e morreu (ou saiu), e um aliado no círculo até o fim
- **Quando** os 30 s acabam
- **Então** o que morreu ainda recebe a parte do tempo em que ficou (morto ou fora não conta tempo); quem saiu da sala fica fora da conta

#### AC-576 — Círculo vazio perde a missão; inimigo sozinho no fim leva só ele

- **Dado** o evento ligado
- **Quando** o círculo fica vazio por 3 s (ou os 30 s acabam vazio), ou os 30 s acabam só com inimigos nele
- **Então** no primeiro caso ninguém recebe nada; no segundo o time da bateria não recebe (mesmo com tempo contado) e os inimigos dividem o prêmio com 50% a menos (30 de industrial e 80 materiais)

#### AC-577 — Ao terminar o tempo, um alerta mostra o saldo da extração

- **Dado** o evento cumprido
- **Quando** os 30 s acabam
- **Então** todos os jogadores recebem o alerta "Saldo da extração" com quanto cada um ganhou (mesmo que zero) e a lista de quanto levou cada participante, com o nome escrito na cor do time (vermelho ou azul); o alerta fica 8 s na tela

#### AC-578 — Os textos do jogo contam que o prêmio é dividido

- **Dado** um jogador que lê o aviso de ligar (dos dois times), o balão do F, a descrição da bateria na loja ou o tutorial
- **Quando** o texto aparece
- **Então** ele diz que o prêmio é dividido pelo tempo no círculo, e o aviso ao inimigo diz que ele leva parte com 50% a menos (os números vêm das regras do evento)

### US-186 — Esperar antes de ligar a mineradora de novo

Como jogador, quero uma espera depois de cada extração, para que os times tenham um respiro antes da próxima disputa.

#### AC-579 — Depois da extração, 10 s até aceitar outra bateria

- **Dado** uma extração que acabou de terminar (cumprida ou perdida)
- **Quando** um jogador tenta encaixar outra bateria antes de 10 s
- **Então** o encaixe é recusado com um aviso, a bateria não é gasta e todos veem no alto da tela a contagem "Nova bateria em N s"; passados os 10 s, a contagem some e o encaixe volta a funcionar

## Fora de escopo

- Mudar o raio do círculo, os 30 s, os 3 s ou o preço da bateria.
- Mostrar na tela, durante o evento, a parte que cada um já juntou.

## Documentação que muda

- `be51-evento-mineradora`: Contexto, US-162, US-163, AC-494, AC-495, AC-497, AC-498, AC-499, AC-501, AC-503 e ASM-354. Os valores 100 e 200 que ainda estavam lá passam a 50 e 120 (commit `fe88f5e`).
- Textos do jogo: avisos (`notice-info.ts`), balão do F (`help-hints.tsx`), loja (`shop-catalog.ts`) e tutorial (`scenes-base.ts`).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-404 | O "controle" do evento (quem assume quando o outro morre, aviso "Você está no controle") deixa de existir, porque só servia para decidir quem levava o prêmio. O evento segue enquanto houver alguém no círculo, de qualquer time. | aberta | — |
| ASM-405 | A parte do inimigo é paga por fora: não sai da parte do time (o "ok" do usuário à proposta, 2026-12-12). | aberta | — |
| ASM-406 | Morrer não apaga o tempo já contado. Quem saiu da sala não entra na conta, e a parte dele é dividida entre os outros. | aberta | — |
| ASM-407 | O tempo do inimigo também conta durante o prazo de 3 s (o relógio do evento não para). | aberta | — |
| ASM-408 | Cada parte é arredondada para baixo; a sobra do arredondamento não é paga. | aberta | — |
| ASM-409 | O "saldo da extração" é o que cada um ganhou nesta extração (não o total que o jogador tem guardado). Missão perdida continua só com o aviso "Missão perdida". | aberta | — |
| ASM-411 | O novo prêmio de 60 de industrial e 160 materiais foi escolhido por mim ("melhorar a premiação"). | aberta | — |
| ASM-412 | Com o inimigo sozinho no círculo o prazo de 3 s não conta; ele só existe com o círculo vazio. O inimigo sozinho continua com 50% a menos. | aberta | — |
| ASM-414 | A vantagem de número é contada no instante em que os 30 s acabam (mais inimigos que aliados dentro do círculo); a parte de cada inimigo continua pelo tempo dele. | aberta | — |
| ASM-413 | Desconto do inimigo em 50% (era 25%, pedido do usuário em 2026-12-12). | confirmada | pedido do usuário |
| ASM-410 | A volta ao começo depois de um ponto (mapa novo) zera a espera de 10 s. | aberta | — |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-070 | Como o prêmio é dividido? | respondida | Pelo tempo no círculo (2026-12-12) |
| Q-071 | O inimigo no círculo entra na divisão? | respondida | Sim, leva parte com 50% a menos (2026-12-12) |
