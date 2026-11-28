# Spec: Menu da sala mais interativo

> feature: menu-sala-interativo
> status: em-implementacao

## Contexto

A entrada e a escolha de time ainda usam etapas separadas e controles genéricos. O menu passa a seguir a referência enviada: nome e cartões de time na mesma tela, identidade de caverna roxa e entrada direta ao escolher um time.

## Histórias

### US-038 — Informar meu nome com clareza

Como jogador, quero saber onde informar meu nome e quando posso continuar, para entrar na sala sem dúvida.

#### AC-121 — Campo de nome orienta o jogador

- **Dado** um jogador ainda não conectado à sala
- **Quando** a tela de entrada aparece
- **Então** vê o título "Entrar na Sala", o rótulo "Seu nome" e um campo com o placeholder "Digite seu nome..."
- **E** o campo tem foco de teclado visível e uma orientação explica que deve escolher um time após informar o nome

#### AC-122 — Nome inválido não permite continuar

- **Dado** um jogador preenchendo o campo de nome
- **Quando** o texto não atende às regras existentes de 3 a 16 letras, números ou "_"
- **Então** os botões dos times ficam desabilitados
- **E** um nome válido habilita os botões dos times, que enviam o nome sem espaços externos ao escolher um deles

### US-039 — Escolher um time de relance

Como jogador na sala, quero comparar os dois times e entrar em um deles com um botão evidente, para começar a jogar rapidamente.

#### AC-123 — Cartões destacam os times e mostram ocupação

- **Dado** um jogador sem time na sala
- **Quando** a seleção de time aparece
- **Então** na mesma tela do campo de nome vê cartões separados para "Time Vermelho" e "Time Azul", com suas ilustrações de bandeira, cores próprias, contagem de jogadores e botões "Entrar no time"
- **E** o nome informado é preservado e os cartões se adaptam a telas estreitas sem rolagem horizontal

#### AC-124 — Time cheio não parece selecionável

- **Dado** um dos times com 5 jogadores
- **Quando** o jogador vê os cartões de time
- **Então** o cartão cheio mostra sua lotação e o botão correspondente fica desabilitado
- **E** o outro time continua selecionável

## Fora de escopo

- Alterar regras de sala, nomes, capacidade dos times ou sincronização em tempo real.
- Adicionar imagens externas ou fontes baixadas para reproduzir a referência.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-074 | A imagem fornecida define o fluxo: o jogador informa o nome e escolhe o time na mesma tela | confirmada | Definido pela referência enviada em 2026-11-28 |

## Perguntas em aberto

Nenhuma.
