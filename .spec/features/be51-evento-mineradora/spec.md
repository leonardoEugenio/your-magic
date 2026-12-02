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

## Histórias

### US-162 — Segurar a mineradora por 30 s para ganhar o prêmio

Como jogador que encaixou a bateria, quero ficar 30 s no círculo da mineradora, para que meu time ganhe um prêmio grande de uma vez.

#### AC-494 — Encaixar a bateria começa um evento de 30 s, com quem encaixou no controle

- **Dado** um jogador com bateria no encaixe da mineradora desligada
- **Quando** ele encaixa a bateria
- **Então** a mineradora liga por 30 s (a faixa do alto conta 30 s), quem encaixou fica no controle e a mineradora não dá mais minério aos poucos (ninguém ganha nada antes do fim)

#### AC-495 — No fim dos 30 s, quem está no controle ganha 100 de industrial e 200 materiais

- **Dado** o evento ligado com o jogador do controle dentro do círculo
- **Quando** passam os 30 s
- **Então** ele ganha 100 de material industrial e 200 materiais, recebe o aviso "Missão cumprida", a mineradora desliga e os aliados e inimigos não ganham nada

#### AC-496 — O círculo do evento aparece em volta da mineradora

- **Dado** a mineradora ligada à vista de um jogador (de qualquer time)
- **Quando** o servidor monta a view dele
- **Então** a view da mineradora traz o círculo (centro no meio da mineradora, raio de 4 células) e a tela o desenha em azul brilhante; desligada, não há círculo

### US-163 — O controle passa para um aliado

Como jogador do time que ligou a mineradora, quero que o controle passe para mim se quem estava nele morrer, para que a missão não se perca.

#### AC-497 — Quem está no controle morre ou sai: o aliado no círculo assume

- **Dado** o evento ligado com o jogador do controle e um aliado vivo dentro do círculo
- **Quando** o do controle morre (ou sai do círculo)
- **Então** o aliado que está há mais tempo no círculo fica no controle, recebe o aviso "Você está no controle" e o evento continua sem prazo de 3 s

#### AC-498 — Inimigo no círculo não pega o controle

- **Dado** o evento ligado e só um inimigo dentro do círculo
- **Quando** o jogador do controle morre
- **Então** o inimigo não fica no controle nem ganha o prêmio no fim (começa o prazo de 3 s do time)

### US-164 — 3 s para voltar ou a missão é perdida

Como time que ligou a mineradora, quero 3 s para voltar ao círculo quando todos saem ou morrem, para que um passo em falso não jogue a bateria fora.

#### AC-499 — Ninguém do time no círculo: 3 s para um aliado voltar

- **Dado** o evento ligado e nenhum jogador vivo do time dentro do círculo
- **Quando** um aliado vivo (ou quem estava no controle) entra no círculo antes de 3 s
- **Então** ele fica no controle, o prazo some e o evento continua contando os mesmos 30 s

#### AC-500 — Passados os 3 s sem ninguém, a missão é perdida

- **Dado** o evento ligado e nenhum jogador vivo do time dentro do círculo
- **Quando** passam 3 s sem ninguém do time voltar (ou os 30 s acabam sem ninguém no círculo)
- **Então** a mineradora desliga, ninguém ganha nada, a bateria está gasta (só liga de novo com outra bateria) e o time recebe o aviso "Missão perdida"

### US-165 — Avisos que explicam o evento

Como jogador, quero avisos simples sobre o evento, para que eu entenda o que fazer sem ler regra nenhuma.

#### AC-501 — Ao ligar, o aviso explica o evento de forma simples

- **Dado** um jogador que encaixa a bateria
- **Quando** a mineradora liga
- **Então** o time dele recebe o aviso grande "Evento da mineradora" dizendo para ficar 30 s no círculo azul para ganhar 100 de industrial e 200 materiais, e o time inimigo recebe o alerta de que o inimigo ligou a mineradora e precisa ser derrubado do círculo

#### AC-502 — Fora do círculo, o alerta mostra o contador para voltar

- **Dado** o evento ligado e ninguém do time da bateria no círculo
- **Quando** o servidor monta a view de um jogador desse time e a tela a desenha
- **Então** a view traz quanto falta dos 3 s e a tela mostra o alerta "Fora do evento! Volte ao círculo ou a missão será perdida!" com o contador (00:03, 00:02…); o time inimigo não recebe esse contador

#### AC-503 — O balão "F: ligar a mineradora" diz quanto tempo ficar e o que se ganha

- **Dado** um jogador com bateria perto do encaixe da mineradora desligada
- **Quando** a tela mostra o balão do F
- **Então** abaixo de "F: ligar a mineradora" vêm, em letra menor, as linhas "Permaneça na área por 30 segundos e receba:", "100 Matéria industrial" e "200 de matéria" (os números vêm das regras do evento)

## Fora de escopo

- Mudar o preço da bateria, a loja ou o encaixe (tecla F, alcance do encaixe).
- Mostrar o nome de quem está no controle na tela (só o aviso para quem assume).
- O painel de regras do exemplo do usuário (o aviso do jogo faz esse papel).

## Suposições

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
