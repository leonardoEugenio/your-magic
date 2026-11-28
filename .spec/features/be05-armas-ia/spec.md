# Spec: Armas criadas por IA

> feature: be05-armas-ia
> status: rascunho

## Contexto

Hoje o jogador só tem o soco. Com esta feature ele descreve qualquer arma em
texto livre (o prompt) e o Gemini a transforma num objeto todo parametrizado
(dano, alcance, trajetória, explosão, efeitos de status…), sempre dentro dos
limites do jogo. Quanto mais a arma se afasta do soco, mais cara ela fica; o
preço é pago com **pontos de matéria** (o novo nome dos pontos de construção,
ganhos quebrando paredes). Sem pontos suficientes, a arma fica em construção na
barra e enche sozinha a cada parede quebrada. Esta feature também muda o texto
"Pontos de construção" de be02-mapa-caverna e be03-controles-armas-boneco para
"Pontos de matéria". Nesta etapa a arma criada só age no mapa pelo alcance e
pelo intervalo; os demais parâmetros ficam guardados para a feature de combate.

## Histórias

### US-015 — Criar uma arma descrevendo-a

Como jogador, quero escrever o que imagino ("espada de fogo que explode") e
receber uma arma de verdade na barra, para lutar do meu jeito.

#### AC-043 — Com pontos suficientes, a arma vai para a barra e para a mão

- **Dado** um jogador com 10 pontos de matéria, o soco no espaço 1 e os espaços 2 a 9 vazios
- **Quando** ele escreve "espada de fogo" na forja, clica em "Criar arma" e a IA devolve uma arma de preço 4
- **Então** o espaço 2 mostra o nome da arma e os pontos de matéria caem para 6
- **E** o espaço 2 fica selecionado e a arma aparece na mão do boneco

#### AC-044 — Arma concluída faz uma animação roxa

- **Dado** um jogador que outro jogador enxerga
- **Quando** uma arma dele fica pronta (na hora da compra ou ao terminar de construir)
- **Então** o boneco dele brilha roxo por cerca de 600 ms, na tela dele e na de quem o enxerga

#### AC-045 — Enquanto a IA trabalha, a forja espera

- **Dado** um jogador que acabou de clicar em "Criar arma" com um prompt preenchido
- **Quando** a IA ainda não respondeu
- **Então** no lugar do campo e do botão aparece a barra "Criando “<prompt>”…" até a resposta, e não dá para pedir outra arma (revisto na be08, AC-083)
- **E** com o campo do prompt vazio o botão "Criar arma" fica desativado

#### AC-046 — Falha da IA não gasta nada

- **Dado** um jogador com 5 pontos de matéria
- **Quando** ele pede uma arma e a IA falha (erro, demora mais de 20 s ou resposta que não é JSON)
- **Então** a forja mostra "Não foi possível criar a arma. Tente de novo."
- **E** os pontos de matéria continuam 5 e a barra não muda

#### AC-047 — Barra sem espaço livre não chama a IA

- **Dado** um jogador com os 9 espaços da barra ocupados (prontos ou em construção)
- **Quando** ele pede uma arma
- **Então** a forja mostra "Sem espaço livre na barra" e a IA não é chamada

#### AC-048 — Digitar na forja não mexe o boneco

- **Dado** um jogador com o campo do prompt em foco
- **Quando** ele digita "wasd 2 " (letras de movimento, número e Espaço)
- **Então** o texto aparece no campo, o boneco não anda, não bate e a seleção da barra não muda

#### AC-069 — Erro da API aparece num toast

- **Dado** um jogador na caverna
- **Quando** ele pede uma arma e a API da IA responde com erro (ex.: "API key not valid", status 400)
- **Então** aparece um toast no canto da tela com o erro da API (status e mensagem dela)
- **E** o toast some sozinho depois de cerca de 6 s ou ao clicar em "Fechar", e a chave da API nunca aparece nele

### US-016 — Construir a arma aos poucos

Como jogador sem pontos suficientes, quero que a arma fique em construção e
encha conforme eu quebro paredes, para não perder o que a IA criou.

#### AC-049 — Sem pontos, a arma fica em construção com barra de progresso

- **Dado** um jogador com 2 pontos de matéria e os espaços 2 a 9 vazios
- **Quando** ele cria uma arma de preço 5
- **Então** o espaço 2 mostra o nome da arma com uma barra de progresso em 2/5
- **E** os pontos de matéria passam a 0 (os 2 foram para a arma)

#### AC-050 — Quebrar parede enche a arma em construção

- **Dado** um jogador com uma arma em construção em 2/5
- **Quando** ele quebra uma parede
- **Então** a barra de progresso passa a 3/5 e os pontos de matéria continuam 0

#### AC-051 — Ao completar, a arma fica pronta e vai para a mão

- **Dado** um jogador com uma arma em construção em 4/5 e o soco selecionado
- **Quando** ele quebra uma parede
- **Então** a arma fica pronta (sem barra de progresso), o espaço dela fica selecionado e ela aparece na mão
- **E** a animação roxa acontece (AC-044)

#### AC-052 — Arma em construção selecionada não bate

- **Dado** um jogador virado para uma parede com o espaço de uma arma em construção selecionado
- **Quando** ele aperta Espaço
- **Então** a parede continua inteira e a arma não enche

#### AC-053 — Uma arma em construção por vez (revisto na be08)

- **Dado** um jogador com uma arma em construção no espaço 2
- **Quando** ele pede outra arma
- **Então** a forja mostra "Termine a arma em construção primeiro" e a IA não é chamada

### US-017 — A arma sempre respeita as regras do jogo

Como dono do jogo, quero que qualquer prompt vire uma arma válida, com limites
e preço que o prompt não consegue burlar, para manter a partida equilibrada.

#### AC-054 — Valores fora do limite são ajustados

- **Dado** uma resposta da IA com dano 999999, alcance -3, um campo faltando e nome vazio
- **Quando** o servidor monta a arma
- **Então** o dano fica no máximo do jogo (100), o alcance no mínimo (1), o campo faltando recebe o valor do soco e o nome vira "Arma sem nome"

#### AC-055 — O preço nunca fica abaixo do piso do servidor

- **Dado** uma resposta da IA com uma arma de dano 100 e alcance 10 e preço 1
- **Quando** o servidor monta a arma
- **Então** o preço cobrado é o piso calculado pelo servidor (maior que 1)
- **E** se a IA pedir um preço maior que o piso, vale o preço da IA

#### AC-056 — Quanto mais longe do soco, maior o piso

- **Dado** uma arma idêntica ao soco
- **Quando** o servidor calcula o piso
- **Então** o piso é 1
- **E** aumentar a vantagem de qualquer parâmetro (ex.: dano 1 → 10, ou ligar a explosão) nunca diminui o piso, e aumenta quando o parâmetro tem peso

#### AC-057 — A IA recebe o prompt, as regras e o esquema da arma

- **Dado** o prompt "arco de gelo"
- **Quando** o servidor chama o Gemini
- **Então** a requisição leva o prompt do jogador, as instruções do jogo e o esquema da arma com todos os campos e limites, pedindo resposta em JSON
- **E** o esquema não tem gravity, gravity_effect, launch_force nem screen_shake, e a trajetória só aceita reta, curva ou espiral

#### AC-058 — Sem chave do Gemini, criar arma falha sem derrubar o servidor

- **Dado** o servidor rodando sem GEMINI_API_KEY no ambiente
- **Quando** um jogador pede uma arma
- **Então** a forja mostra a mensagem de falha (AC-046) e o jogo continua funcionando

### US-018 — Usar a arma criada

Como jogador, quero que a arma criada funcione e mostre o que ela é, para
saber o que tenho na mão.

#### AC-059 — O alcance da arma quebra a primeira parede no caminho

- **Dado** um jogador com uma arma de alcance 3 selecionada, virado para um corredor com a primeira parede a 3 células
- **Quando** ele aperta Espaço
- **Então** essa parede quebra e ele ganha 1 ponto de matéria
- **E** com a parede a 4 células nada quebra; o soco continua com alcance 1

#### AC-060 — O intervalo da arma vale entre golpes

- **Dado** um jogador com uma arma de intervalo 1000 ms que acabou de bater
- **Quando** ele aperta Espaço de novo 500 ms depois
- **Então** o golpe não sai; 1000 ms depois do primeiro, sai

#### AC-061 — O espaço mostra os detalhes da arma

- **Dado** um jogador com uma arma pronta no espaço 2
- **Quando** ele passa o mouse (ou o foco) sobre o espaço 2
- **Então** aparecem a descrição, o tipo e o preço da arma

#### AC-062 — A mão mostra o desenho do tipo da arma

- **Dado** um jogador com uma arma do tipo projétil selecionada
- **Quando** a tela da caverna é exibida
- **Então** a mão do boneco segura o desenho de projétil (um desenho por tipo), visível também para quem o enxerga

### US-019 — Pontos de matéria

Como jogador, quero ver meus pontos com o nome de pontos de matéria, para
entender que eles constroem as armas.

#### AC-063 — O placar se chama "Pontos de matéria"

- **Dado** um jogador que acabou de entrar na caverna
- **Quando** a tela da caverna é exibida
- **Então** aparece "Pontos de matéria: 0" (e não mais "Pontos de construção")

## Fora de escopo

- Combate: vida dos jogadores, dano, projéteis voando, efeitos de status,
  explosões, empurrões e todos os outros parâmetros agindo em jogadores.
- Custo de energia por uso (resource_cost é guardado, não é cobrado).
- Cancelar, descartar, mover ou trocar armas entre espaços.
- Guardar as armas entre partidas ou depois de sair da caverna.
- Magias de cura e de construção.
- Pré-visualizar a arma antes de pagar.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-023 | "Pontos de construção" passam a se chamar "pontos de matéria" e são a moeda das armas | confirmada | Usuário em 2026-11-28 |
| ASM-024 | A IA define o preço pela vantagem da arma; o servidor calcula um piso pela distância do soco e cobra o maior dos dois | confirmada | Usuário em 2026-11-28 |
| ASM-025 | Sem pontos suficientes a arma fica em construção no espaço e enche sozinha; uma por vez (antes: várias, uma por espaço) | confirmada | Usuário em 2026-11-28; revista na be08 |
| ASM-026 | Ao concluir (na hora ou depois) a arma faz a animação roxa e fica selecionada, indo para a mão | confirmada | Usuário em 2026-11-28 |
| ASM-027 | Saem do esquema gravity, gravity_effect, launch_force, screen_shake e a trajetória parábola | confirmada | Usuário em 2026-11-28 |
| ASM-028 | Nesta feature a arma só age no mapa por alcance (max_range) e intervalo (cooldown); os demais parâmetros ficam guardados | confirmada | Usuário em 2026-11-28 |
| ASM-029 | Ao criar, os pontos atuais vão para a nova arma até o preço; cada ponto novo vai para a arma em construção mais à esquerda, e só sem nenhuma em construção vai para o saldo | aberta | — |
| ASM-030 | A arma ocupa o primeiro espaço vazio no momento em que a IA responde | aberta | — |
| ASM-031 | Valor fora do limite é ajustado ao limite (não rejeitado); campo ausente ou inválido recebe o valor do soco | aberta | — |
| ASM-032 | Gemini via API REST com GEMINI_API_KEY e modelo gemini-3.8-flash (o gemini-2.5-flash respondeu 404, "no longer available to new users", em 2026-11-28), trocável por GEMINI_MODEL; GEMINI_API_KEY_NAME, GEMINI_API_PROJECT e GEMINI_API_PROJECT_NUMBER não são necessários para autenticar com chave | aberta | — |
| ASM-033 | O pedido de arma vai pelo WebSocket do jogo (não por rota HTTP), porque o servidor detém os pontos e a barra | aberta | — |
| ASM-034 | Prompt de 3 a 300 caracteres e um pedido por vez por jogador; a IA tem 20 s para responder | aberta | — |
| ASM-035 | As armas criadas se perdem ao sair da caverna, como os pontos | aberta | — |
| ASM-036 | Nos testes E2E a IA é um gerador falso e previsível (WEAPON_AI=fake), sem chamar o Gemini | aberta | — |
| ASM-041 | O toast é só para erros da API da IA (falha, demora, resposta inválida, sem chave); "Sem espaço livre" e "pedido em andamento" continuam só na forja | aberta | — |
| ASM-042 | O texto do toast é o erro devolvido pelo Gemini (status + campo error.message), ou a causa local (sem chave, demora > 20 s, resposta não-JSON), cortado em 300 caracteres | aberta | — |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-020 | Pontos de matéria são os pontos de construção? | respondida | Sim, renomear |
| Q-021 | Como o preço encontra os pontos do jogador? | respondida | A IA define o preço; sem pontos aparece barra para concluir; com pontos, animação roxa e arma na mão |
| Q-022 | Qual o escopo, sem vida nos jogadores? | respondida | Gerar + preço + barra; combate em outra feature |
| Q-023 | Parâmetros sem sentido em 2D visto de cima ficam? | respondida | Remover |
| Q-024 | Como proteger o preço de prompts que tentam burlar? | respondida | IA define, servidor põe piso |
| Q-025 | Como a barra de progresso se completa? | respondida | Enche sozinha |
| Q-026 | Quantas armas em construção ao mesmo tempo? | respondida | Várias, uma por espaço |
