# Spec: Be61 construções da base (armazém consertável e estação de cura)

> feature: be61-construcoes-da-base
> status: rascunho

## Contexto

O armazém deixa de ser vendido na loja: cada casa já nasce com um armazém quebrado, que o time conserta.
Uma segunda construção no mesmo estilo, a estação de cura, cura os aliados dentro da casa. Preços, posições e
ritmo de cura ficam num só lugar (`app/game/base-buildings.ts`) para ajustar depois. O espantalho de teste
sai do jogo em produção.

## Histórias

### US-181 — Consertar o armazém da casa

Como jogador, quero consertar o armazém que já está na minha casa, para guardar recursos e construir sem passar
pela loja.

#### AC-557 — Cada casa nasce com o armazém quebrado, no canto de cima que a loja não usa

- **Dado** uma partida nova
- **Quando** as casas são erguidas
- **Então** cada casa tem um armazém quebrado dentro do cômodo, no canto de cima do lado da porta (vermelho: superior direito; azul: superior esquerdo), com a textura de quebrado
- **E** o time não tem estoque, não constrói peças e o armazém não é vendido na loja nem aparece no modo construir

#### AC-558 — Perto dele, o balão diz o que falta
<!-- Alterado por ajuste direto depois da be61: o preço saiu do título e virou uma segunda linha menor, com ícones (era "F: Para consertar (60 materiais) o Armazém"). -->

- **Dado** um jogador dentro da própria casa, ao alcance do armazém quebrado
- **Quando** a tela desenha os convites
- **Então** o balão sobre o armazém diz "F: Para consertar o Armazém" e, na linha de baixo, em letra menor, a quantidade que falta de cada material ao lado do ícone dele (60 materiais)
- **E** quem está fora da casa, ou é do outro time, não recebe o convite

#### AC-559 — F entrega o que o jogador tem, até completar

- **Dado** um jogador com 25 materiais ao alcance do armazém quebrado, que precisa de 60
- **Quando** ele aperta F
- **Então** os 25 saem dele e faltam 35; quando o time completa os 60, o armazém fica inteiro, vazio e funcionando como antes (F ou Tab abre)
- **E** nunca se cobra mais do que falta; sem nenhum material que falte, F não gasta nada e a tela avisa

#### AC-560 — Destruído, volta a quebrado

- **Dado** um armazém consertado
- **Quando** um inimigo o destrói
- **Então** ele volta à textura de quebrado, o estoque se perde e o conserto começa do zero
- **E** o próprio time não o desmonta

### US-182 — Estação de cura

Como jogador, quero uma estação de cura na minha casa, para recuperar vida sem gastar poção.

#### AC-561 — A estação nasce quebrada no canto oposto à loja e é consertada com F
<!-- Alterado por ajuste direto depois da be61: a estação saiu do meio da parede de baixo para o canto de baixo do lado da porta, como na imagem de referência. -->
<!-- Alterado por ajuste direto depois da be61: o preço saiu do título e virou uma segunda linha menor, com ícones. -->

<!-- Alterado por ajuste direto depois da be61: o balcão passou a bloquear a passagem (antes dava para andar por cima). -->
- **Dado** uma partida nova
- **Quando** um jogador do time chega perto dela (canto de baixo do lado da porta, dentro do cômodo) e aperta F
- **Então** o balão diz "F: Para consertar a Estação de Cura", com o que falta embaixo (50 materiais e 20 industriais, cada um com o ícone), e o F entrega o que ele tem, até completar 50 materiais e 20 industriais; quebrada ou pronta, o balcão barra o corpo (andar, dash e nascimento), os tiros e os golpes como a loja, sem tapar a visão, e não quebra

#### AC-562 — A estação aparece no jogo: balcão quebrado, depois balcão com poções e a área no chão
<!-- Alterado por ajuste direto depois da be61: era uma laje rachada que virava um círculo verde com cruz numa célula só. -->
- **Dado** uma casa com a estação de cura
- **Quando** ela está quebrada e depois de consertada
- **Então** quebrada é um balcão rachado com os frascos caídos; pronta é um balcão de tampo vermelho com o pano de cruz vermelha e três poções em cima, e uma área verde animada cobre o piso do cômodo inteiro (5 × 5), sem passar pelas paredes; nos cantos a linha passa por baixo das construções

#### AC-567 — As casas têm piso de pedra
<!-- Criado por ajuste direto depois da be61. -->
- **Dado** o interior de uma casa
- **Quando** ele é desenhado
- **Então** o piso é de lajes de pedra cinza-azuladas, diferente do chão roxo da caverna

#### AC-563 — Cura 5 por segundo quem está dentro da casa

- **Dado** a estação do time consertada e um aliado ferido dentro do cômodo da própria casa
- **Quando** passa 1 segundo
- **Então** ele ganha 5 de vida, até o máximo dele; inimigos, mortos, quem está no telhado ou fora do cômodo não ganham nada, e estação quebrada não cura

#### AC-564 — Dano recente segura a cura por 3 segundos

- **Dado** um jogador se curando na estação
- **Quando** ele leva dano
- **Então** a cura para e só volta depois de 3 segundos sem dano

#### AC-565 — Quem se cura vê "+5", bolhas e ouve o som

- **Dado** um jogador sendo curado pela estação
- **Quando** cada cura cai
- **Então** sobe um "+5" verde em cima do boneco (o quanto curou), as bolhas de cura aparecem em volta dele e o som de bolhas toca

### US-183 — Sem espantalho em produção

Como dono do jogo, quero o espantalho de teste fora do ambiente de produção, para os jogadores não o verem.

#### AC-566 — Em produção não há espantalho

- **Dado** o servidor com `NODE_ENV=production`
- **Quando** uma partida é criada
- **Então** nenhum espantalho existe; fora da produção eles continuam como no be47

## Documentação que muda

- be47 AC-473: os espantalhos só existem fora da produção.
- be44 AC-438/AC-455 (convites e ordem do F): entram os convites de conserto, na mesma vez da loja e do armazém.
- be40 AC-414: sem mudança de regra (a cura do aliado continua em primeiro).
- Manual e tutorial (`game-manual.tsx`, `lib/tutorial/scenes-base.ts`), mensagens de erro e descrições: o armazém se conserta, não se compra.
- Testes antigos que compravam ou colocavam o armazém passam a usar o armazém consertado.

## Fora de escopo

- Novas construções além do armazém e da estação.
- Destruir a estação de cura.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-389 | O conserto do armazém custa os 60 materiais que ele custava na loja | aberta | — |
| ASM-390 | O material do conserto sai do bolso de quem aperta F; o que já foi entregue fica valendo para o time todo | aberta | — |
| ASM-391 | O armazém consertado continua quebrável pelo inimigo (500 de vida, 5 C4) e não se desmonta | aberta | — |
| ASM-392 | A estação de cura bloqueia como a loja (até o ajuste do balcão, não bloqueava) e não pode ser destruída: consertada, vale até o fim da partida | aberta | — |
| ASM-393 | O alcance do conserto é 2 células, só de dentro do cômodo | aberta | — |
| ASM-394 | A cura cai em pulsos de 5 a cada segundo; o primeiro vem 1 s depois de o jogador poder se curar | aberta | — |
| ASM-395 | O "+N" verde aparece em qualquer cura (também na poção) e os aliados à vista também o veem | aberta | — |
| ASM-396 | "Canto superior esquerdo" é o canto de cima que a loja não usa, espelhado entre os times | confirmada | O usuário escolheu "Espelhar" em 2026-12-12 |
| ASM-397 | "Dentro da base" é o cômodo da casa do próprio time | confirmada | O usuário escolheu "Dentro da casa" em 2026-12-12 |

## Perguntas em aberto

Nenhuma.
