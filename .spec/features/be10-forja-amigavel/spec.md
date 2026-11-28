# Spec: Forja mais amigável

> feature: be10-forja-amigavel
> status: pronta

## Contexto

A forja (be05/be08/be09) funciona, mas é poluída: enquanto a arma é criada o
botão "Criando…" e a área de mensagem disputam espaço com a barra, o campo
guarda o texto já enviado, o sucesso é só uma frase verde e o campo fica
encostado à esquerda. Esta feature deixa a criação mais clara e celebra a arma
nova. Revê o AC-104 e o AC-105 (be09) e o AC-045 (be05) no ponto do campo.

## Histórias

### US-033 — Pedir uma arma sem poluição na tela

Como jogador, quero um campo de pedido centralizado e uma barra de carregamento
limpa, para entender de relance o que está acontecendo na forja.

#### AC-107 — Carregando, só a barra aparece

- **Dado** um jogador que pediu a arma "arco de gelo"
- **Quando** a IA ainda não respondeu, ou a arma está em construção
- **Então** a forja mostra só a barra de carregamento
- **E** não aparece o botão ("Criando…"/"Construindo…") nem a área de mensagem ao lado da barra

#### AC-108 — Enviar o pedido limpa o campo

- **Dado** um jogador que escreveu "arco de gelo" no campo da forja
- **Quando** ele envia o pedido (botão "Criar arma" ou Enter)
- **Então** quando o campo volta a aparecer, ele está vazio
- **E** a barra de carregamento continua mostrando "Criando “arco de gelo”…" enquanto a IA trabalha
- **E** se a IA falhar, o campo volta com "arco de gelo" para o jogador tentar de novo

#### AC-110 — Campo de pedido centralizado

- **Dado** um jogador na caverna, com a forja livre
- **Quando** o HUD inferior é exibido (no computador e no celular)
- **Então** o campo e o botão "Criar arma" ficam centralizados na horizontal da tela (diferença de no máximo 2 px entre o centro deles e o centro da tela)
- **E** um erro da forja aparece centralizado, logo abaixo do campo, sem mudar a posição do campo nem do botão

### US-034 — Ver a arma que acabei de criar

Como jogador, quero um momento de impacto quando a arma fica pronta, para
sentir a recompensa e saber exatamente o que ganhei.

#### AC-109 — A tela treme e mostra a arma criada

- **Dado** um jogador que pediu a arma "espada 3"
- **Quando** a IA cria a arma e ela já fica pronta (há pontos de matéria)
- **Então** a tela treme por um instante (cerca de 0,4 s)
- **E** um cartão aparece no centro da caverna com o ícone do tipo, o nome "Arma espada 3", o tipo e "custa 3 pontos de matéria"
- **E** o cartão some sozinho depois de cerca de 2,5 s, ou antes, ao ser clicado
- **E** com o cartão na tela as teclas continuam movendo o boneco

#### AC-120 — Explosão de partículas ao revelar a arma

- **Dado** um jogador cuja arma acabou de ficar pronta
- **Quando** o cartão da arma aparece
- **Então** pelo menos 32 partículas saem do centro do cartão em todas as direções (as quatro diagonais da tela recebem partículas)
- **E** as partículas têm tamanhos e distâncias variados, nas cores dourado, roxo e branco
- **E** cada partícula some (desbota) em até 1,2 s, antes de o cartão sumir

#### AC-111 — Arma em construção só é revelada quando fica pronta

- **Dado** um jogador sem pontos de matéria que pediu a arma "lança 3"
- **Quando** a IA cria a arma e ela entra em construção
- **Então** a tela não treme e nenhum cartão aparece
- **E** quando a construção termina, a tela treme e o cartão de "Arma lança 3" aparece

## Fora de escopo

- Mudar as regras da forja (preço, IA, construção, um pedido por vez).
- Som na revelação e `prefers-reduced-motion`.
- Revelar o soco ou armas que já estavam na barra antes do pedido.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-064 | "Status ao lado da barra" é o botão "Criando…/Construindo…" e a área de mensagem; o sucesso verde é substituído pelo cartão de revelação e o erro continua aparecendo | confirmada | Usuário escolheu "Botão e mensagem" em 2026-11-28 |
| ASM-065 | A revelação é um cartão central que dura ~2,5 s (ou fecha ao clicar), com tremor de ~0,4 s, e não bloqueia as teclas do jogo | confirmada | Usuário escolheu "Cartão central 2,5s" em 2026-11-28 |
| ASM-066 | Se a IA falhar, o pedido volta ao campo; no sucesso o campo fica vazio | confirmada | Usuário escolheu "Restaura o texto" em 2026-11-28 |
| ASM-067 | Arma em construção é revelada quando fica pronta, não quando a IA responde | confirmada | Usuário escolheu "Quando fica pronta" em 2026-11-28 |
| ASM-073 | "Mais partículas" é uma explosão única de 40 partículas em CSS (duas ondas, ~1 s), sem chuva contínua durante os 2,5 s do cartão | aberta | — |

## Perguntas em aberto

Nenhuma.
