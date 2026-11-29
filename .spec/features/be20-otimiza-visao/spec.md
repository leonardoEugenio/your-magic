# Spec: Otimização da visão e da sombra

> feature: be20-otimiza-visao
> status: rascunho

<!--
  Como ler este arquivo (o formato é verificado por `onp-spec audit`):
  - US-xxx = história de usuário · AC-xxx = critério de aceite
    ASM-xxx = suposição · Q-xxx = pergunta em aberto
    São códigos de rastreio: ligam a especificação às tarefas e aos testes.
  - Toda história de usuário precisa de pelo menos um critério de aceite.
  - Todo critério de aceite precisa de Dado/Quando/Então completos.
  - Os códigos são únicos no projeto inteiro (nunca reutilize um número).
  - Suposições e Perguntas em aberto são OBRIGATÓRIAS: se não há nenhuma,
    escreva "Nenhuma." — mas desconfie: quase toda feature esconde uma.
-->

## Contexto

Com o mapa de 160 × 60 (be19) e a visão sem limite de distância (be18), a
visão e a sombra ficaram caras. Medição antes desta feature: montar a view de
um jogador custava ~11 ms no servidor (linha de visão até as 9.600 células do
mapa, refeita a cada mira e a cada tick); pintar a sombra no navegador custava
~33 ms por view (imagem de 341 × 339 pixels); cada view pesava ~11 KB, dos
quais ~9,6 KB eram a visão do mapa inteiro (`sightRows`). Com vários
jogadores o servidor satura e a tela engasga. Esta feature deixa tudo mais
barato **sem mudar o que cada jogador enxerga**.

## Histórias

<!-- História de usuário: quem precisa, o que precisa e por quê. -->

### US-068 — Servidor leve com vários jogadores

Como jogador numa partida cheia, quero que o servidor calcule a visão de todos
rápido, para que o jogo não trave quando muita gente mira e anda ao mesmo
tempo.

#### AC-227 — A visão otimizada é idêntica à de antes

- **Dado** um mapa gerado e jogadores em várias posições dele
- **Quando** a visão de cada um é calculada
- **Então** as células visíveis são exatamente as mesmas do cálculo anterior (linha reta célula a célula, com a regra das quinas)

#### AC-228 — Mirar sem andar não recalcula a visão

- **Dado** um jogador parado numa célula
- **Quando** ele só mira ou um projétil anda (nova view sem mudar de célula nem o mapa)
- **Então** a view reaproveita a visão anterior e é montada em menos de 1 ms em média

#### AC-229 — Andar recalcula a visão mais rápido que antes

- **Dado** um jogador no mapa de 160 × 60
- **Quando** ele muda de célula e a visão precisa ser recalculada
- **Então** a view é montada em menos de 6 ms em média (antes: ~11 ms)

#### AC-230 — Parede quebrada atualiza a visão na hora

- **Dado** um jogador parado diante de uma parede que esconde um corredor
- **Quando** a parede é quebrada (soco, picareta, explosão ou mina)
- **Então** a próxima view já mostra o corredor que estava atrás

#### AC-231 — Célula acesa usa a mesma linha de visão

- **Dado** uma célula acesa por um tiro ou explosão dentro da janela
- **Quando** a view é montada
- **Então** ela aparece acesa só se o jogador tiver linha de visão até ela, como antes

### US-069 — Mensagens menores na rede

Como jogador com internet comum, quero que cada atualização da caverna seja
pequena, para que o jogo responda rápido mesmo com várias views por segundo.

#### AC-232 — A visão do mapa só vai quando muda

- **Dado** um jogador conectado que já recebeu a visão do mapa
- **Quando** chega uma view nova sem que a visão dele tenha mudado
- **Então** a mensagem vem sem a visão do mapa (sem `sightRows`); quando a visão muda, ela vem de novo

#### AC-233 — A tela guarda a última visão recebida

- **Dado** a tela com uma visão do mapa já recebida
- **Quando** chega uma view sem a visão do mapa
- **Então** a tela continua usando a última visão recebida

#### AC-236 — Várias miras viram uma view só por tick

- **Dado** dois jogadores que se veem
- **Quando** um deles mexe a mira várias vezes dentro do mesmo tick (50 ms)
- **Então** os jogadores recebem no máximo uma view por tick por causa da mira, e ela já traz a última mira; andar continua mandando a view na hora

### US-070 — Sombra leve no navegador

Como jogador num computador fraco, quero que a sombra da visão seja barata de
desenhar, para que a tela não engasgue a cada atualização.

#### AC-234 — A sombra cobre só o mapa, com a mesma escuridão

- **Dado** uma view e a memória do que o jogador já explorou
- **Quando** a sombra é calculada
- **Então** ela tem um pixel por célula do mapa (160 × 60) e cada célula tem a mesma escuridão de antes (visível, explorada, desconhecida ou acesa)

#### AC-235 — Calcular a sombra leva menos de 5 ms

- **Dado** uma view no mapa de 160 × 60 com parte dele explorada
- **Quando** a sombra é calculada
- **Então** o cálculo leva menos de 5 ms em média (antes: ~33 ms)

## Fora de escopo

- Mudar o que o jogador enxerga (raio, quinas, luz de tiros e explosões).
- Trocar o algoritmo de linha de visão (ex.: shadowcasting).

## Suposições

<!-- O que estamos ASSUMINDO sem confirmação. Status: aberta | confirmada | invalidada -->

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-131 | A visão de um jogador só depende da célula dele e das células do mapa; guardar o resultado até uma das duas mudar não altera nada do jogo | confirmada | AC-227 (mesmo resultado do cálculo antigo) e AC-230 (parede quebrada invalida) passam |
| ASM-132 | Fora do mapa a sombra fica totalmente escura, como já era na faixa em volta da janela | confirmada | Implementado na T-089: quatro faixas opacas em volta do mapa |
| ASM-133 | Os tempos dos critérios de aceite são medidos na máquina de desenvolvimento, com folga para não oscilar | confirmada | Medido: view sem andar 0,27 ms · com recálculo 2,1 ms · sombra 1,7 ms |

## Perguntas em aberto

<!-- O que ainda não sabemos. Status: aberta | respondida -->

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-059 | As views disparadas por mira devem ser juntadas e mandadas no próximo tick (até 50 ms depois), em vez de na hora? | respondida | Sim: a mira entra no próximo tick; andar continua imediato (AC-236) |
