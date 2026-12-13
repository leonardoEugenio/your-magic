# Spec: Bandeiras para vencer

> feature: be42-bandeiras-para-vencer
> status: rascunho

## Contexto

Hoje a partida acaba na primeira bandeira capturada. O usuário pediu que, ao criar a sala, o anfitrião escolha
quantas bandeiras um time precisa capturar para vencer (o padrão sugerido é 3). Cada captura vale um ponto, a
bandeira volta para casa e a partida continua até um time chegar à meta.

## Histórias

### US-139 — Escolher quantas bandeiras vencem ao criar a sala

Como anfitrião, quero escolher ao criar a sala quantas bandeiras um time precisa capturar para vencer, para que a
partida dure o quanto o grupo quiser.

#### AC-420 — O cartão "Criar sala" oferece 1, 3 ou 5 bandeiras, com 3 já marcado

- **Dado** um jogador na tela inicial com nome válido
- **Quando** ele vê o cartão "Criar sala"
- **Então** vê a escolha "Bandeiras para vencer" com as opções 1, 3 e 5, com 3 marcado
- **E** ao escolher outra opção e clicar em "Criar", o pedido de criar a sala leva o número escolhido

#### AC-421 — A sala guarda a meta e o lobby mostra quantas bandeiras vencem

- **Dado** um pedido de criar sala com a meta de bandeiras
- **Quando** o servidor cria a sala
- **Então** o lobby mostra a meta escolhida a todos os jogadores da sala ("Vence quem capturar 5 bandeiras")
- **E** sem meta no pedido a sala fica com 3, e um número fora de 1, 3 ou 5 é recusado como mensagem inválida

### US-140 — Jogar até um time chegar à meta de bandeiras

Como jogador, quero que cada bandeira capturada conte um ponto e que a partida só acabe na meta, para ter chance
de virar o jogo.

#### AC-422 — Captura antes da meta vale um ponto e a partida continua
<!-- Alterado por be57-reinicio-ao-pontuar: o ponto agora reinicia a rodada (as duas bandeiras voltam, todos vão para as bases e os blocos minerados voltam). Depois be62-mapa-novo-ao-pontuar: minério e mineradora mudam de lugar e a memória do mapa é apagada -->

- **Dado** uma partida com meta de 3 bandeiras e o placar 0 a 0
- **Quando** um jogador leva a bandeira inimiga para dentro da própria casa
- **Então** o time dele fica com 1 ponto, a bandeira capturada volta para a casa do dono, o jogador fica sem ela e a partida segue sem vencedor
- **E** o time que pontuou recebe o aviso "Ponto!" e o outro time recebe o aviso "Bandeira capturada"

#### AC-423 — A captura que alcança a meta encerra a partida

- **Dado** uma partida com meta de 3 bandeiras e um time com 2 pontos
- **Quando** esse time captura mais uma bandeira
- **Então** a partida acaba com a vitória dele e a tela de vitória e derrota aparece como hoje
- **E** numa sala com meta de 1 bandeira a primeira captura já encerra a partida

#### AC-424 — O placar aparece durante a partida

- **Dado** uma partida em andamento
- **Quando** o jogador olha a tela do jogo
- **Então** vê o placar dos dois times e a meta (ex.: "Vermelho 1 × 0 Azul · vence com 3")
- **E** o placar começa em 0 × 0 a cada nova partida da sala

## Fora de escopo

- Mudar a meta depois que a sala foi criada.
- Limite de tempo na partida ou desempate.
- Mostrar a meta na lista de salas abertas.

## Suposições

> Hoje a ASM-298 não vale mais (be57-reinicio-ao-pontuar): o ponto devolve as duas bandeiras, leva todos às bases e refaz os blocos minerados (desde be62-mapa-novo-ao-pontuar, com minério e mineradora em outros lugares e o mapa de novo na sombra).

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-297 | "ou melhor 3" quer dizer que 3 é o padrão sugerido; as opções são 1, 3 e 5 (1 mantém o jogo atual, 5 para partidas longas). | aberta | — |
| ASM-298 | Ao pontuar, só a bandeira capturada volta para a casa; a bandeira do time que pontuou fica onde estiver (se estiver com o inimigo, continua com ele). Ninguém renasce e o mapa não muda. | aberta | — |
| ASM-299 | A tela de vitória mostra quem fez a última captura (a que alcançou a meta), como hoje. | aberta | — |

## Perguntas em aberto

Nenhuma.
