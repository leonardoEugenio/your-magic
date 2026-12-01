# Spec: Sons de construção, porta, mineradora, mina e troca de item

> feature: be34-sons-construcao-mineradora
> status: rascunho

## Contexto

A skill `gerar-audio` aprovou sons novos (`.claude/skills/gerar-audio/biblioteca/aprovados.json`) e o usuário pediu para
aplicá-los no jogo "conforme o planejado". Esta feature liga cada um à ação dele, usando o sistema de som da be29
(o servidor registra o som do mundo e manda só a quem ouve; o navegador toca com volume pela distância e lado pela direção):

- **Construção colocada** (`construcao-colocada-v4`) e **porta** abrindo/fechando (`porta-abre-v3`, `porta-fecha-v5`): sons do mundo.
- **Mineradora**: o som de partida com alarme ao encaixar a bateria (`mineradora-liga-v1`) e um **zumbido contínuo** enquanto
  ela minera (`mineradora-ligada-v1` e `-v2` em sequência), mais baixo, ouvidos por todos até **50 células**.
- **Bip da mina** (`bip-mina-sintetizado-v5`): toca **uma vez**, bem discreto, quando o jogador chega a ~10 células de uma mina terrestre; só ele ouve.
- **Troca de item** (`troca-item-v5`): som de interface bem baixo, no centro, quando o item da mão muda.

O som da moeda (compra na loja) e o da espada ainda não foram aprovados: ficam para depois.

## Histórias

### US-107 — Ouvir as construções e as portas

Como jogador, quero ouvir quando alguém coloca uma construção e quando alguém passa por uma porta, para saber o que está
acontecendo na base sem precisar ver.

#### AC-335 — Colocar uma construção toca o som de construção na célula construída

- **Dado** um jogador com matéria suficiente na área de construção do time
- **Quando** ele constrói um muro ou portão e a construção é aceita
- **Então** a caverna registra `construcao-colocada` na célula construída; uma construção recusada (sem matéria, fora da base, longe ou ocupado) não registra som

#### AC-336 — Entrar na célula da porta toca a porta abrindo e sair toca a porta fechando

- **Dado** uma porta da casa ou um portão construído
- **Quando** um jogador anda e entra na célula da porta, anda dentro dela, ou sai dela
- **Então** ao entrar a caverna registra `porta-abre` na célula da porta, ao sair registra `porta-fecha` na mesma célula, e andar dentro da mesma porta não registra nada

### US-108 — Ouvir a mineradora ligar e trabalhar

Como jogador, quero ouvir de longe quando a mineradora é ligada e enquanto ela minera, para saber que o outro time está
pegando minério.

#### AC-337 — Encaixar a bateria toca a partida da mineradora, ouvida até 50 células

- **Dado** uma mineradora desligada e um jogador com bateria ao alcance do encaixe
- **Quando** ele encaixa a bateria e ela é aceita
- **Então** a caverna registra `mineradora-liga` na posição da mineradora, todo jogador a menos de 50 células recebe o som e quem está a 50 ou mais não recebe; encaixe recusado não registra som

#### AC-338 — Enquanto a bateria dura, cada jogador até 50 células recebe onde está o zumbido

- **Dado** uma mineradora com bateria encaixada
- **Quando** o servidor monta a view de cada jogador
- **Então** a view traz o zumbido com a posição da mineradora relativa ao jogador (`dx`, `dy`) para quem está a menos de 50 células, a partir de 1,1 s depois do encaixe (o fim do som de partida) e até a bateria acabar; sem bateria, antes de 1,1 s ou a 50 células ou mais, a view não traz o zumbido

#### AC-339 — O navegador toca o zumbido sem parar, alternando as variações, até ele sumir da view

- **Dado** views com o zumbido da mineradora
- **Quando** ele aparece, continua nas views seguintes com outra distância, e depois some
- **Então** o navegador começa a tocar ao aparecer, emenda `mineradora-ligada-v1` e `-v2` alternando enquanto ele continua, ajusta volume e lado pela distância e direção a cada view (sem recomeçar o som) e para quando ele some

### US-109 — Ser avisado de perto de uma mina

Como jogador, quero um bip discreto quando chego perto de uma mina escondida, para ter uma chance de desviar.

#### AC-340 — Chegar a menos de 10 células de uma mina toca o bip uma vez, só para quem chegou

- **Dado** uma mina terrestre no mapa e jogadores andando
- **Quando** um jogador anda para menos de 10 células da mina, continua andando por perto, sai para 10 ou mais e volta
- **Então** ele recebe `bip-mina` uma vez ao chegar, nada enquanto continua por perto e de novo ao voltar; os outros jogadores não recebem esse bip, mesmo estando ao lado

### US-110 — Ouvir a troca do item da mão

Como jogador, quero um clique bem baixinho quando troco o item da mão, para confirmar a troca sem atrapalhar.

#### AC-341 — Mudar o espaço selecionado toca a troca de item, no centro

- **Dado** o espaço selecionado do próprio jogador na view
- **Quando** ele muda
- **Então** toca `troca-item` no volume do catálogo e com pan 0; a primeira view e views com o mesmo espaço não tocam

### US-111 — Sons novos no catálogo, equilibrados

Como dono do produto, quero os sons novos no mesmo catálogo dos outros, com os arquivos aprovados e o volume equilibrado,
para ajustar tudo num lugar só.

#### AC-342 — Os 7 sons novos estão no catálogo com arquivos aprovados em public/sounds

- **Dado** o catálogo de sons do jogo
- **Quando** ele é validado
- **Então** `construcao-colocada`, `porta-abre`, `porta-fecha`, `mineradora-liga`, `mineradora-ligada`, `bip-mina` e `troca-item` têm parâmetros válidos e arquivos aprovados que existem em `public/sounds/` (WAV mono); `mineradora-liga` e `mineradora-ligada` são ouvidos até 50 células; `troca-item` toca no centro

#### AC-343 — Os sons discretos ficam abaixo do clique e tudo cabe em 15 dB (fora o passo, que a be43 deixou a −46 dB a pedido do usuário)

- **Dado** o volume médio medido de cada arquivo (em dB) e o volume do catálogo
- **Quando** se calcula o volume efetivo de cada som
- **Então** `troca-item`, `bip-mina` e `mineradora-ligada` ficam abaixo do clique da mineradora, as portas e a construção ficam entre o clique e o tiro, a explosão continua o som mais alto e a diferença entre o mais alto e o mais baixo de todo o catálogo é de no máximo 15 dB

## Fora de escopo

- Som da moeda na compra e da espada cortando o ar (ainda sem variação aprovada).
- Porta com estado aberta/fechada (a porta continua deixando passar só o próprio time).
- Sons de porta no dash ou no empurrão da explosão.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-222 | A porta abre/fecha quando o jogador entra/sai da célula dela (porta da casa e portão construído) | confirmada | resposta do usuário em 2026-11-30 |
| ASM-223 | O bip da mina é ouvido só por quem se aproximou (aviso pessoal) | confirmada | resposta do usuário em 2026-11-30 |
| ASM-224 | O zumbido da mineradora toca em loop no navegador (tocador novo), a partir da posição que a view traz | confirmada | resposta do usuário em 2026-11-30 |
| ASM-225 | Mineradora ligando e zumbido são ouvidos até 50 células, com volume cheio até 2 e queda suave | confirmada | pedido do usuário em 2026-11-30 ("todos os jogadores em 50 blocos") |
| ASM-226 | O bip toca de novo quando o jogador sai para 10 células ou mais e volta; a distância é a euclidiana entre o centro do jogador e a célula da mina | aberta | — |
| ASM-227 | Só o andar conta para a porta e para o bip: dash e empurrão da explosão que levam o jogador não tocam | aberta | — |
| ASM-228 | A troca de item toca em toda mudança do espaço selecionado, inclusive quando a compra ou a forja põe o item na mão | aberta | — |
| ASM-229 | O zumbido começa 1,1 s depois do encaixe (duração do som de partida), para os dois não se sobreporem | aberta | — |
| ASM-230 | Volumes efetivos alvo: troca de item −33 dB, bip −32, zumbido −31, portas −28, construção −27, partida da mineradora −25 (clique −30, tiro −24, explosão −22,8) | aberta | — |

## Perguntas em aberto

Nenhuma.
