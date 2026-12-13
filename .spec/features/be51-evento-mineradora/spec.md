# Spec: Evento de permanência da mineradora

> feature: be51-evento-mineradora
> status: rascunho

## Contexto

Hoje a bateria liga a mineradora (a "extratora") por 5 minutos e ela entrega 1 minério industrial a cada 5 s
para quem está no ferro-velho. O usuário quer um **evento**: quem encaixou a bateria precisa ficar **30 s** num
**círculo azul brilhante** em volta da mineradora. No fim, quem está no controle ganha **100 de material
industrial e 200 materiais**. Se ele morrer, o controle passa para um aliado que está no círculo; se ninguém do
time ficar no círculo, há **3 s** para voltar, senão a missão é perdida e é preciso outra bateria. O time vê um
aviso explicando o evento ao ligar e um alerta com contador quando sai do círculo (no estilo dos avisos que o
jogo já tem; o exemplo do usuário é só referência visual).

> Alterado por be63-premio-dividido: o prêmio (hoje 60 de industrial e 160 materiais, `fe88f5e`) é dividido pelo tempo de cada jogador no círculo, com 50% a menos para o inimigo, e o "controle" deixou de existir. O texto acima é o pedido da época.

## Histórias

### US-162 — Segurar a mineradora por 30 s para ganhar o prêmio

<!-- Alterado por be63-premio-dividido: o prêmio é dividido (US-185). -->

Como jogador que encaixou a bateria, quero ficar 30 s no círculo da mineradora, para que meu time ganhe um prêmio grande de uma vez.

#### AC-494 — Encaixar a bateria começa um evento de 30 s

<!-- Alterado por be63-premio-dividido: sem "quem encaixou fica no controle". -->

- **Dado** um jogador com bateria no encaixe da mineradora desligada
- **Quando** ele encaixa a bateria
- **Então** a mineradora liga por 30 s (a faixa do alto conta 30 s) para o time dele e não dá mais minério aos poucos (ninguém ganha nada antes do fim)

#### AC-495 — No fim dos 30 s, o prêmio de 60 de industrial e 160 materiais é pago

<!-- Alterado por be63-premio-dividido: dividido pelo tempo; 50/120 (era 100/200, mudado em fe88f5e). -->

- **Dado** o evento ligado com um aliado sozinho no círculo
- **Quando** passam os 30 s
- **Então** ele ganha 60 de material industrial e 160 materiais, recebe o alerta "Saldo da extração", a mineradora desliga e quem não esteve no círculo não ganha nada (com mais gente no círculo, divide: AC-573 e AC-574)

#### AC-496 — O círculo do evento aparece em volta da mineradora

- **Dado** a mineradora ligada à vista de um jogador (de qualquer time)
- **Quando** o servidor monta a view dele
- **Então** a view da mineradora traz o círculo (centro no meio da mineradora, raio de 4 células) e a tela o desenha em azul brilhante; desligada, não há círculo

### US-163 — O controle passa para um aliado

<!-- Alterado por be63-premio-dividido: não há mais controle; um aliado no círculo mantém o evento. -->

Como jogador do time que ligou a mineradora, quero que o controle passe para mim se quem estava nele morrer, para que a missão não se perca.

#### AC-497 — Quem encaixou morre ou sai: com um aliado no círculo o evento continua

<!-- Alterado por be63-premio-dividido: não há mais controle nem aviso "Você está no controle". -->

- **Dado** o evento ligado, quem encaixou e um aliado vivo dentro do círculo
- **Quando** quem encaixou morre (ou sai do círculo)
- **Então** o evento continua sem prazo de 3 s

#### AC-498 — Com o inimigo sozinho no círculo a missão continua

<!-- Alterado por be63-premio-dividido: não há mais controle. -->
<!-- Alterado por be63-premio-dividido: o inimigo sozinho segura o evento e leva o prêmio (antes começava o prazo de 3 s). -->

- **Dado** o evento ligado e só um inimigo dentro do círculo
- **Quando** os 30 s acabam
- **Então** não há prazo de 3 s, o time da bateria não recebe e o inimigo recebe o prêmio com 50% a menos

### US-164 — 3 s para voltar ou a missão é perdida

Como time que ligou a mineradora, quero 3 s para voltar ao círculo quando todos saem ou morrem, para que um passo em falso não jogue a bateria fora.

#### AC-499 — Círculo vazio: 3 s para alguém entrar

<!-- Alterado por be63-premio-dividido: não há mais controle. -->
<!-- Alterado por be63-premio-dividido: o prazo é do círculo vazio, não do time. -->

- **Dado** o evento ligado e ninguém vivo dentro do círculo
- **Quando** um jogador de qualquer time entra antes de 3 s
- **Então** o prazo some e o evento continua contando os mesmos 30 s

#### AC-500 — Passados os 3 s sem ninguém, a missão é perdida

<!-- Alterado por be63-premio-dividido: a outra bateria só entra 10 s depois do fim (AC-579). -->
<!-- Alterado por be63-premio-dividido: a missão só se perde com o círculo vazio. -->

- **Dado** o evento ligado e ninguém vivo dentro do círculo
- **Quando** passam 3 s sem ninguém entrar (ou os 30 s acabam com ele vazio)
- **Então** a mineradora desliga, ninguém ganha nada, a bateria está gasta e o time dela recebe o aviso "Missão perdida"

### US-165 — Avisos que explicam o evento

Como jogador, quero avisos simples sobre o evento, para que eu entenda o que fazer sem ler regra nenhuma.

#### AC-501 — Ao ligar, o aviso explica o evento de forma simples

<!-- Alterado por be63-premio-dividido: texto novo com a divisão; 50/120 (era 100/200). -->

- **Dado** um jogador que encaixa a bateria
- **Quando** a mineradora liga
- **Então** o time dele recebe o aviso grande "Evento da mineradora" dizendo para ficar 30 s no círculo azul e que o prêmio de 60 de industrial e 160 materiais é dividido pelo tempo no círculo, e o time inimigo recebe o alerta de que o inimigo ligou a mineradora

#### AC-502 — Fora do círculo, o alerta mostra o contador para voltar

- **Dado** o evento ligado e ninguém do time da bateria no círculo
- **Quando** o servidor monta a view de um jogador desse time e a tela a desenha
- **Então** (com o círculo vazio, be63) a view traz quanto falta dos 3 s e a tela mostra o alerta "Fora do evento! Volte ao círculo ou a missão será perdida!" com o contador (00:03, 00:02…); o time inimigo não recebe esse contador

#### AC-503 — O balão "F: ligar a mineradora" diz quanto tempo ficar e o que se ganha

<!-- Alterado por be63-premio-dividido: texto novo com a divisão; 50/120 (era 100/200). -->

- **Dado** um jogador com bateria perto do encaixe da mineradora desligada
- **Quando** a tela mostra o balão do F
- **Então** abaixo de "F: ligar a mineradora" vêm, em letra menor, as linhas "Fique 30 segundos na área e divida pelo tempo:", "60 Matéria industrial" e "160 de matéria" (os números vêm das regras do evento)

## Fora de escopo

- Mudar o preço da bateria, a loja ou o encaixe (tecla F, alcance do encaixe).
- Mostrar o nome de quem está no controle na tela (só o aviso para quem assume).
- O painel de regras do exemplo do usuário (o aviso do jogo faz esse papel).

## Suposições

> Alterado por be63-premio-dividido: a ASM-354 não vale mais (o prêmio é dividido), e o "controle" das ASM-351 e ASM-352 deixou de existir.

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-348 | "Extratora" é a mineradora do ferro-velho (be19) e "200 de matéria" são 200 materiais (`points`, o saldo da loja). | aberta | — |
| ASM-349 | O evento substitui os 5 minutos e a entrega de 1 minério a cada 5 s (e a regra de quem recebe pela maioria na área, do be19). A máquina continua clicando a cada 5 s e zumbindo, só como som. | aberta | — |
| ASM-350 | O círculo tem raio de 4 células a partir do meio da mineradora (cabe no ferro-velho 8 × 8) e conta a posição contínua do boneco, no chão (andar 0) e vivo. | aberta | — |
| ASM-351 | Sair do círculo vivo também passa o controle a um aliado que está nele (não só morrer). Quem saiu não pega o controle de volta enquanto o aliado estiver dentro. | aberta | — |
| ASM-352 | Durante os 3 s, qualquer aliado vivo (não só quem estava no controle) que entrar no círculo retoma. O relógio dos 30 s não para durante os 3 s; se os 30 s acabam com ninguém do time no círculo, a missão é perdida. | aberta | — |
| ASM-353 | A bateria não explode mais no fim (quem ganhou está colado nela); nem no fim com prêmio, nem na missão perdida. | aberta | — |
| ASM-354 | O prêmio vai todo para quem está no controle no fim, não é dividido com o time. | aberta | — |
| ASM-356 | O texto do balão segue o pedido do usuário ao pé da letra ("Matéria industrial", "de matéria"), mesmo o resto do jogo dizendo "material industrial" e "materiais". | aberta | — |
| ASM-355 | O alerta com contador aparece para todo o time da bateria (qualquer aliado pode voltar), vivo ou morto. | aberta | — |

## Perguntas em aberto

Nenhuma.
