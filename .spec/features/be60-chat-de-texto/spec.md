# Spec: Be60 chat de texto

> feature: be60-chat-de-texto
> status: rascunho

## Contexto

Os jogadores não têm como combinar jogadas dentro da partida. O usuário pediu um chat de texto simples, em
pixel art, no canto inferior direito, para falar com o time ou com todos.

## Histórias

### US-180 — Conversar durante a partida

Como jogador, quero escrever para o meu time ou para todos sem sair do jogo, para combinar jogadas.

#### AC-550 — Enter abre o chat e envia a mensagem

- **Dado** uma partida, sem outra janela aberta
- **Quando** o jogador aperta Enter, escreve e aperta Enter de novo
- **Então** o chat abre no canto inferior direito, a mensagem é enviada no modo mostrado e o chat fecha
- **E** com o chat aberto o boneco não anda nem ataca pelo teclado; Esc (ou Enter sem texto) fecha sem enviar

#### AC-551 — Tab troca entre todos e equipe

- **Dado** o chat aberto, que começa em "Todos"
- **Quando** o jogador aperta Tab
- **Então** o modo passa para "Equipe" (e volta para "Todos" no próximo Tab), sem abrir a mochila
- **E** o modo escolhido continua valendo na próxima vez que o chat abrir

#### AC-552 — Mensagem para todos chega aos dois times

- **Dado** uma partida com jogadores dos dois times
- **Quando** alguém envia uma mensagem para todos
- **Então** todos os jogadores da sala recebem o texto, o nome e o time de quem escreveu

#### AC-553 — Mensagem de equipe não chega ao adversário

- **Dado** uma partida com jogadores dos dois times
- **Quando** alguém envia uma mensagem para a equipe
- **Então** só os jogadores do mesmo time a recebem (quem decide é o servidor)

#### AC-554 — O chat some quando não há conversa

- **Dado** o chat fechado
- **Quando** não há mensagem nenhuma, ou passaram 60 segundos sem mensagem nova
- **Então** nada do chat aparece na tela
- **E** uma mensagem nova o faz aparecer de novo

#### AC-555 — O servidor recusa mensagem vazia ou grande demais

- **Dado** uma mensagem de chat em branco, com mais de 120 caracteres ou com modo inválido
- **Quando** ela chega ao servidor
- **Então** ninguém a recebe

#### AC-556 — Na lápide, Enter é do chat e Espaço renasce

- **Dado** o jogador morto, já podendo renascer
- **Quando** ele aperta Enter, ou escreve no chat uma mensagem com espaços
- **Então** ele não renasce; o Espaço fora do chat (ou o botão) continua renascendo

## Documentação que muda

- `app/components/menu/game-manual.tsx`: a lista de teclas ganha o Enter (chat).
- `app/components/cave/death-screen.tsx`: o Enter deixa de renascer. O botão já dizia "Renascer (Espaço)" e
  nenhum critério de aceite antigo descrevia o Enter.

## Fora de escopo

- Chat no lobby (antes da partida).
- Histórico salvo, filtro de palavrões, silenciar jogador e botões de chat para tela de toque.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-385 | "60 mim" do pedido quer dizer 60 segundos sem mensagem nova, e não 60 minutos | aberta | — |
| ASM-386 | A frase do pedido ("quando não tiver mensagem...") quer dizer que o chat fechado some por completo | aberta | — |
| ASM-387 | Enter envia e fecha o chat; o modo (todos/equipe) fica lembrado enquanto a partida dura | aberta | — |
| ASM-388 | A mensagem tem no máximo 120 caracteres e a tela guarda as 8 últimas | aberta | — |

## Perguntas em aberto

Nenhuma.
