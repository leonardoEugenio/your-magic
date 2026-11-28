# Spec: Sala única e escolha de time

> feature: be01-sala-escolha-time
> status: auditada

## Contexto

Antes de existir partida, o jogador precisa entrar no site, informar seu
username e escolher um time (Vermelho ou Azul) na única sala do jogo, vendo em
tempo real quem está em cada time. O estado da sala vive na memória do servidor
e é sincronizado com os navegadores via WebSocket.

## Histórias

### US-001 — Entrar na sala com um username

Como jogador, quero entrar na sala informando meu username, para que os outros
jogadores saibam quem eu sou.

#### AC-001 — Nome válido entra na sala pelo time escolhido

- **Dado** a sala com vagas e nenhum jogador chamado "merlin"
- **Quando** o jogador informa o nome "merlin" e escolhe o time Azul
- **Então** ele entra na caverna e seu nome aparece na lista do time Azul

#### AC-002 — Username inválido é recusado

- **Dado** a tela inicial
- **Quando** o jogador tenta entrar com um username com menos de 3 ou mais de 16 caracteres, ou com caracteres fora de letras, números e "_"
- **Então** a tela avisa "Username deve ter de 3 a 16 caracteres (letras, números ou _)"
- **E** o jogador não entra na sala

#### AC-003 — Username repetido é recusado

- **Dado** um jogador "merlin" já na sala
- **Quando** outro jogador tenta entrar com "Merlin" (maiúsculas e minúsculas não diferenciam)
- **Então** a tela avisa "Este username já está em uso"
- **E** o segundo jogador não entra na sala

### US-002 — Escolher um time

Como jogador na sala, quero escolher o time Vermelho ou Azul, para defender
minha bandeira junto com meus colegas.

#### AC-004 — Jogador escolhe um time

- **Dado** um jogador na sala, sem time
- **Quando** ele escolhe o time Vermelho
- **Então** seu nome aparece na lista do time Vermelho e some da lista "Sem time"

#### AC-005 — Time cheio não aceita mais jogadores

- **Dado** o time Azul com 5 jogadores
- **Quando** um sexto jogador tenta entrar no time Azul
- **Então** a tela avisa "Time cheio"
- **E** o jogador continua onde estava

#### AC-006 — Jogador troca de time

- **Dado** um jogador no time Vermelho e o time Azul com vaga
- **Quando** ele escolhe o time Azul
- **Então** seu nome sai da lista do Vermelho e aparece na lista do Azul

### US-003 — Ver a sala em tempo real

Como jogador na sala, quero ver na hora quem entra, troca de time ou sai, para
saber como os times estão formados sem recarregar a página.

#### AC-007 — Mudança de outro jogador aparece sem recarregar

- **Dado** dois jogadores, "merlin" e "morgana", com a sala aberta
- **Quando** "morgana" escolhe o time Azul
- **Então** a tela de "merlin" mostra "morgana" no time Azul em até 2 segundos, sem recarregar

#### AC-008 — Jogador que sai libera vaga e username

- **Dado** "morgana" no time Azul
- **Quando** ela fecha a aba (a conexão cai)
- **Então** "morgana" some da lista para os demais jogadores
- **E** a vaga no time e o username "morgana" ficam livres para outro jogador

## Fora de escopo

- Mais de uma sala, criação ou listagem de salas.
- Persistência em banco: reiniciar o servidor esvazia a sala.
- Login, senha ou conta.
- Reconectar com o mesmo jogador após recarregar a página.
- Iniciar partida, mapa, bandeira e magias.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-001 | O estado da sala fica só na memória do processo do servidor (reiniciar esvazia a sala) | confirmada | Usuário pediu "armazenamento no servidor simples" |
| ASM-002 | Username tem de 3 a 16 caracteres (letras, números ou _) e a unicidade ignora maiúsculas/minúsculas | confirmada | Confirmada pelo usuário em 2026-11-28 |
| ASM-003 | O jogador pode trocar de time livremente enquanto não há partida | confirmada | Confirmada pelo usuário em 2026-11-28 |
| ASM-004 | Fechar ou recarregar a aba tira o jogador da sala (sem reconexão nesta feature) | confirmada | Confirmada pelo usuário em 2026-11-28 |
| ASM-005 | O jogo roda em servidor Node próprio (servidor customizado do Next com WebSocket); deploy serverless como Vercel não é suportado | confirmada | Confirmada pelo usuário em 2026-11-28 |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-001 | Quantos times e qual o limite por time? | respondida | 2 times (Vermelho e Azul), até 5 jogadores cada |
| Q-002 | Pode entrar no time que já tem mais jogadores? | respondida | Pode, livre; só o limite de vagas bloqueia |
| Q-003 | Como o jogador se identifica? | respondida | Username digitado, sem login |
| Q-004 | Como a sala é sincronizada entre os jogadores? | respondida | WebSocket já nesta feature |
