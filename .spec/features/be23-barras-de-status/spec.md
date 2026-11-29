# Spec: Barras de status — vida e munição em cima da barra de armas

> feature: be23-barras-de-status
> status: rascunho

## Contexto

A vida fica sozinha no topo da tela e a munição aparece só como texto embaixo
da barra de armas, então o jogador precisa olhar para dois lugares. Também
não há nenhum sinal de que a arma está esperando (intervalo entre ataques,
recarga, espera do soco no bloco): o clique simplesmente não sai. Esta feature
põe as duas barras juntas, em pixel art, logo acima da barra de armas, e mostra
a espera como um progresso cinza contornando a barra de munição.

## Histórias

### US-081 — Vida e munição num lugar só, em pixel art

Como jogador, quero ver a minha vida e a munição da arma na mão juntas, logo
acima da barra de armas, para acompanhar tudo sem tirar o olho da ação.

#### AC-261 — As barras ficam em cima da barra de armas: vida com 2/3, munição com 1/3

- **Dado** um jogador na caverna
- **Quando** a tela desenha o rodapé
- **Então** logo acima da barra de armas aparece uma faixa com a barra de vida à esquerda, ocupando 2/3 da largura, e a barra de munição à direita, ocupando 1/3
- **E** a barra cheia fica preenchida de ponta a ponta do vão da moldura, sem bordas vazias
- **E** cada barra tem o seu ícone em pixel art (coração na vida, munição na munição), moldura em pixel art da folha `public/sprites/hud/status.png` + `.json`, gerada pela skill pixel-art, e desenho pixelado (sem suavizar)

#### AC-262 — A barra de vida mostra a vida atual

- **Dado** um jogador com 67 de 100 de vida (66,6 no servidor)
- **Quando** a tela desenha a barra de vida
- **Então** o preenchimento ocupa 67% da barra e o número 67 aparece nela (`role="progressbar"`, nome "Vida", valor 67 de 100)
- **E** com a vida em 0 a barra fica vazia

#### AC-263 — A barra de munição mostra a carga da arma na mão

- **Dado** um jogador com a Pistola (4 de 6 balas) na mão
- **Quando** a tela desenha a barra de munição
- **Então** o preenchimento ocupa 4/6 da barra e aparece "4/6" (`role="progressbar"`, nome "Munição", valor 4 de 6)
- **E** com uma arma sem munição na mão (soco, Espada, Picareta) a barra aparece cheia, com "∞"
- **E** com a carga em 0 a barra fica vazia e o aviso "Sem munição: aperte R" aparece em cima das barras

#### AC-264 — A vida no topo e o texto de munição saem

- **Dado** um jogador na caverna
- **Quando** a tela desenha os HUDs
- **Então** o HUD de cima não tem mais a barra de vida, e o texto "Munição 4/6 · R recarrega" embaixo da barra de armas não aparece mais (as barras novas substituem os dois)

### US-082 — Ver quando a arma está esperando

Como jogador, quero ver quanto falta para a minha arma voltar a funcionar,
para saber por que o ataque não saiu e quando posso atacar de novo.

#### AC-265 — O servidor diz quanto falta da espera da arma na mão

- **Dado** um jogador com a arma na mão
- **Quando** ele acabou de atacar (intervalo entre ataques), está recarregando (R da Pistola, flecha do Arco voltando sozinha) ou o soco acabou de acertar um bloco (espera de 300 ms do soco no bloco)
- **Então** a view dele traz a espera atual da arma na mão: quanto falta (`remainingMs`) e quanto ela dura no total (`totalMs`), a mais longa delas se houver mais de uma
- **E** sem espera nenhuma, a view não traz espera

#### AC-266 — A espera vira um progresso cinza que contorna a barra de munição

- **Dado** a tela com uma espera de 600 ms que acabou de começar
- **Quando** a barra de munição é desenhada
- **Então** a barra fica cinza (aparência de desabilitada) e um traço cinza claro vai contornando a borda dela, do começo até completar a volta, em 600 ms, a partir da fração que já tinha passado
- **E** terminada a espera, o traço some e a barra volta às cores normais

## Fora de escopo

- Estamina ou qualquer recurso novo (a barra da direita é a munição).
- Mudar a vida, a munição ou o tempo de qualquer espera.
- Mostrar a espera de outras armas da barra (só a arma na mão).
- A barrinha de vida em cima do boneco (continua como está).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-154 | A barra da direita é a munição, e não uma estamina nova. | confirmada | O usuário escolheu "Munição" em 2026-11-29. |
| ASM-155 | As esperas mostradas são o intervalo entre ataques, a recarga (R da Pistola e a flecha do Arco voltando) e a espera do soco no bloco. O dash conta como intervalo entre ataques da Espada. | confirmada | O usuário escolheu essas três em 2026-11-29. |
| ASM-156 | A vida do topo e o texto de munição saem; o aviso "Sem munição: aperte R" continua, junto da barra nova. | confirmada | O usuário escolheu "Tirar, as barras novas substituem" em 2026-11-29. |
| ASM-157 | Arma sem munição (soco e corpo a corpo) mostra a barra de munição cheia com "∞", e a espera aparece nela do mesmo jeito. | confirmada | O usuário escolheu "Cheia com ∞" em 2026-11-29. |
| ASM-158 | A vida é sempre vermelha (cor do coração), sem mudar de cor por faixa como a barra antiga (verde, amarelo, vermelho). | confirmada | O usuário escolheu "Sempre vermelha" em 2026-11-29. |
| ASM-159 | O traço contorna a barra no sentido horário a partir do canto de cima à esquerda; a tela anima sozinha a partir do `remainingMs` da última view (sem esperar outra view). | aberta | — |
| ASM-162 | "Os alertas como o de recarga devem aparecer em cima das barras" = os avisos da arma (sem munição, recarga) ficam logo acima das barras de status; o erro do jogo continua no topo da caverna. | aberta | — |
| ASM-160 | O golpe automático (andar contra a parede) não aparece como espera: a espera do soco no bloco mostrada é a do Espaço (300 ms). | aberta | — |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-061 | O que a barra da direita mostra, que esperas aparecem e se o HUD antigo sai. | respondida | Munição; intervalo entre ataques, recarga e espera do soco no bloco; o HUD antigo sai. |
