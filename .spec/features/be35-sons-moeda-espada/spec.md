# Spec: Som da moeda na compra e da espada cortando o ar

> feature: be35-sons-moeda-espada
> status: rascunho

## Contexto

A skill `gerar-audio` aprovou os dois sons que ficaram fora da be34 (`.claude/skills/gerar-audio/biblioteca/aprovados.json`)
e o usuário pediu para aplicá-los no jogo:

- **Moeda** (`moeda-compra-v1`, o ka-ching do arquivo de referência do usuário): ao finalizar uma compra na loja.
- **Espada cortando o ar** (`espada-corta-ar-b-v5`): no golpe normal da Espada.

Usa o sistema de som da be29/be34: o servidor registra o som do mundo e manda só a quem ouve; com `listenerId`, só esse
jogador recebe (como o bip da mina).

## Histórias

### US-112 — Ouvir a compra dar certo

Como jogador, quero ouvir um ka-ching quando a compra na loja dá certo, para ter a confirmação de que gastei e levei o item.

#### AC-344 — Comprar com sucesso toca a moeda só para quem comprou

- **Dado** um jogador na loja com saldo e espaço livre
- **Quando** ele compra um item e a compra é aceita
- **Então** a caverna registra `moeda-compra` na posição dele, entregue só a ele; uma compra recusada (sem saldo, sem material industrial ou sem espaço) não registra som

### US-113 — Ouvir a espada cortar o ar

Como jogador, quero ouvir o golpe da espada cortando o ar, meu e dos jogadores perto, para sentir o golpe e perceber um ataque vindo.

#### AC-345 — O golpe normal da Espada e do Machado toca o corte no ar na posição de quem golpeou

- **Dado** um jogador com a Espada ou o Machado na mão
- **Quando** ele dá o golpe normal (clique esquerdo ou Espaço), acertando ou não
- **Então** a caverna registra `espada-corta-ar` na posição dele, ouvido por quem está perto; o dash da Espada e o giro do Machado (golpes especiais) não tocam o corte, e o soco e a Picareta não tocam o corte

### US-114 — Os dois sons no catálogo, equilibrados

Como jogador, quero que os sons novos tenham volume parecido com os outros, para nenhum estourar nem sumir.

#### AC-346 — Moeda e espada estão no catálogo com arquivos aprovados, mono, e dentro do equilíbrio

- **Dado** o catálogo de sons e os arquivos de `public/sounds`
- **Quando** se confere `moeda-compra` e `espada-corta-ar`
- **Então** cada um tem parâmetros válidos e arquivo aprovado em WAV mono; a moeda toca no centro; os dois ficam abaixo da explosão e acima do clique da mineradora, e o catálogo todo continua cabendo em 15 dB (fora o passo, que a be43 deixou a −46 dB a pedido do usuário)

## Fora de escopo

- Som de moeda na forja ou ao ganhar matéria.
- Som de corte para o soco, a Picareta ou armas forjadas.
- Som do giro do Machado (`machado-giro`, ainda em geração na skill).
- Tirar o clique da troca de item que toca junto quando a compra põe o item na mão (ASM-228 da be34).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-231 | A moeda é pessoal: só quem comprou ouve, no centro | confirmada | pedido do usuário em 2026-11-30 ("o da compra é só do player") |
| ASM-232 | O corte toca em todo golpe normal da Espada (arma com dash) e do Machado (arma com giro), acertando ou não; o dash e o giro não tocam o corte | confirmada | pedido do usuário em 2026-11-30 ("aplicar para o machado, sempre que bater") |
| ASM-233 | O corte é ouvido até 6 células (perfil aprovado na skill) | aberta | — |
| ASM-234 | Volumes efetivos alvo: moeda −25 dB (como o acerto) e espada −27 (como o dash) | aberta | — |
| ASM-235 | O arquivo de referência da moeda (Pixabay, pelo nome) pode ser usado comercialmente no jogo; a origem fica para o usuário confirmar | aberta | — |

## Perguntas em aberto

Nenhuma.
