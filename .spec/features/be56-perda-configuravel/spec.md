# Spec: Perda ao morrer configurável por sala

> feature: be56-perda-configuravel
> status: rascunho

## Contexto

Hoje (be54) toda sala tem a mesma regra: ao morrer, todos os itens e metade dos materiais vão para a lápide. O
usuário quer que quem cria a sala escolha quanto se perde: **Saque completo** (como hoje), **Saque parcial** (só
uma porcentagem dos itens) ou **Sem saque** (renasce com tudo), e se os **materiais e o material industrial**
também se perdem. Cada opção explica a regra num balão de ajuda (tooltip). Junto vem um bug: o balão da contagem
do saque fica piscando.

## Histórias

### US-174 — Escolher a regra de saque ao criar a sala

Como quem cria a sala, quero escolher quanto se perde ao morrer, para jogar do jeito que o meu grupo prefere.

#### AC-525 — Ao criar a sala dá para escolher entre os três modos

- **Dado** o cartão "Criar sala"
- **Quando** ele aparece
- **Então** há as opções "Saque completo" (já marcada), "Saque parcial" e "Sem saque", e a caixa "Perder materiais" já marcada; criar a sala sem mexer em nada usa Saque completo com perda de materiais

#### AC-526 — Saque parcial pede a porcentagem

- **Dado** o cartão "Criar sala"
- **Quando** o anfitrião escolhe "Saque parcial"
- **Então** aparece na mesma linha, à frente de "Saque parcial", o campo da porcentagem de itens perdidos, já com 50 e seguido do símbolo "%", que aceita de 1 a 100; com o campo vazio ou fora dessa faixa, o botão "Criar" fica desligado; nos outros modos o campo não aparece

#### AC-527 — Sem saque esconde a caixa de materiais

- **Dado** o cartão "Criar sala"
- **Quando** o anfitrião escolhe "Sem saque"
- **Então** a caixa "Perder materiais" some, porque nada se perde

#### AC-528 — Cada opção tem um tooltip com a regra

- **Dado** o cartão "Criar sala"
- **Quando** o anfitrião passa o mouse, foca ou toca no "?" de um modo ou da caixa de materiais
- **Então** um tooltip explica a regra dele; o de "Perder materiais" diz que valem os materiais e o material industrial e quanto se perde em cada modo

#### AC-529 — A sala guarda a regra escolhida e a mostra no lobby

- **Dado** uma sala criada com uma regra
- **Quando** os jogadores estão no lobby
- **Então** todos veem a regra em uma linha (ex.: "Saque parcial: 30% dos itens · perde materiais"), com o tooltip dela; e a partida usa essa regra

#### AC-530 — O servidor recusa regra inválida

- **Dado** um pedido de criar sala
- **Quando** o modo não é um dos três, ou a porcentagem não é um inteiro de 1 a 100
- **Então** o servidor responde "Mensagem inválida" e não cria a sala

### US-175 — A morte segue a regra da sala

Como jogador, quero que morrer tire de mim exatamente o que a regra da sala diz.

#### AC-531 — Saque completo: todos os itens e, se marcado, materiais e industrial

- **Dado** Saque completo com "Perder materiais" marcado, e um jogador com itens, 101 materiais e 7 de material industrial
- **Quando** ele morre
- **Então** todos os itens vão para a lápide, junto com 50 materiais e 3 de industrial (metade de cada, arredondada para baixo)

#### AC-532 — Saque parcial: perde a porcentagem dos itens, sorteados

- **Dado** Saque parcial de 50% e um jogador com 4 itens entre barra, mochila e armadura
- **Quando** ele morre
- **Então** 2 itens sorteados vão para a lápide e os outros 2 continuam nos mesmos espaços quando ele renasce; a quantidade é a porcentagem dos itens arredondada para o inteiro mais próximo (0,5 sobe)

#### AC-533 — Saque parcial: materiais e industrial perdem a mesma porcentagem

- **Dado** Saque parcial de 30% com "Perder materiais" marcado, e um jogador com 101 materiais e 7 de industrial
- **Quando** ele morre
- **Então** vão para a lápide 30 materiais e 2 de industrial (30%, arredondada para baixo)

#### AC-534 — Sem "Perder materiais", materiais e industrial ficam com o jogador

- **Dado** um modo de saque com "Perder materiais" desmarcado
- **Quando** o jogador morre
- **Então** ele fica com todos os materiais e todo o industrial; só os itens da regra vão para a lápide

#### AC-535 — Sem saque: renasce com tudo e ninguém saqueia

- **Dado** uma sala Sem saque
- **Quando** um jogador morre e renasce
- **Então** não aparece lápide para saquear, e ele volta com os mesmos itens, armadura, materiais e industrial

#### AC-536 — Quem saqueia recebe o material industrial junto

- **Dado** uma lápide com materiais e material industrial
- **Quando** um jogador completa os 3 s de saque
- **Então** ele ganha os dois, e a lápide fica com 0 de cada

### US-176 — Contagem do saque sem piscar

Como jogador saqueando, quero ver a contagem parada no lugar, para ler quanto falta.

#### AC-537 — O balão da contagem não pisca

- **Dado** um saque em andamento
- **Quando** o servidor manda telas novas com o tempo restante
- **Então** o balão é o mesmo (não é recriado nem repete a animação de entrada); só o número de segundos muda

#### AC-538 — O tempo do saque vai à tela em segundos inteiros

- **Dado** um saque em andamento
- **Quando** o servidor monta duas telas dentro do mesmo segundo
- **Então** as duas trazem o mesmo tempo restante (3000, 2000 ou 1000 ms)

## Documentação que muda

- be54 AC-513 (morre e o industrial fica com o jogador; sempre todos os itens e metade dos materiais): passa a valer a regra da sala; no padrão, metade do industrial também vai para a lápide.
- be54 AC-518 (no fim do saque vêm os materiais): vem também o material industrial.
- be54 ASM-364 e ASM-365: nota com a regra de hoje.
- be19 ASM-129 (industrial fica com o jogador ao morrer): nota histórica com a regra de hoje.
- Comentários em `app/game/grave.ts`, `app/game/health.ts` e `app/types/cave.ts`.

## Fora de escopo

- Mudar a regra depois que a sala foi criada.
- Perder munição (continua com o jogador em todos os modos).
- Mudar os 20 s de espera, os 3 s de saque, o minuto da lápide, a bandeira ou o placar.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-373 | Os nomes na tela são "Saque completo", "Saque parcial" e "Sem saque". A sala começa em Saque completo com "Perder materiais" marcado. | aberta | — |
| ASM-374 | A porcentagem vale sobre a quantidade de itens (barra, mochila e armadura contam 1 cada), e os perdidos são sorteados. Começa em 50 no campo. | aberta | — |
| ASM-375 | A munição não entra na perda: o pedido fala de materiais e material industrial. | aberta | — |
| ASM-376 | A regra aparece também no lobby, para quem entra saber como é a sala antes de começar. | aberta | — |
| ASM-377 | No Sem saque o corpo caído continua aparecendo nos 20 s de espera, só não há o que saquear. | aberta | — |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-069 | Com "Perder materiais" marcado, quanto se perde de materiais e industrial? | respondida | Acompanha o modo: metade dos dois no Saque completo; no Saque parcial, a mesma porcentagem dos itens (2026-12-12). |
