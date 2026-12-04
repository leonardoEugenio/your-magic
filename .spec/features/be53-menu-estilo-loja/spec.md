# Spec: Menu da partida no estilo da loja

> feature: be53-menu-estilo-loja
> status: rascunho

## Contexto

O menu do Esc (be44) já usa a moldura da loja, mas por dentro tem outra cara: título dourado pequeno,
botões grandes de pedra roxa centralizados e a tabela da sala solta no chão. O usuário pediu que ele
fique parecido com a loja: a mesma faixa de topo, a coluna da esquerda no estilo das categorias e um
painel escuro com borda de pedra para o conteúdo.

## Histórias

### US-170 — Ver o menu da partida com a mesma cara da loja

Como jogador, quero que o menu do Esc tenha o mesmo visual da loja (topo, coluna da esquerda e painel),
para que as janelas do jogo pareçam parte do mesmo jogo.

#### AC-509 — O topo do menu é igual ao topo da loja

- **Dado** a partida aberta
- **Quando** o jogador abre o menu (Esc ou o ícone do topo)
- **Então** o menu começa com a mesma faixa escura do topo da loja: "MENU" em letras brancas grandes à esquerda e, à direita, o mesmo botão quadrado de fechar da loja (borda de pedra, fundo de painel, avermelha ao passar o mouse), que continua fechando o menu

#### AC-510 — Os botões do menu parecem as categorias da loja

- **Dado** o menu aberto
- **Quando** o jogador olha a coluna da esquerda
- **Então** "Cheats" (só em desenvolvimento), "Trocar de time" e "Sair da sala" aparecem um embaixo do outro como as categorias da loja: emblema de pixel art à esquerda, nome em maiúsculas, borda grossa de pedra escura e fundo escuro; com cheats ligados, "Cheats" mostra quantos numa plaquinha à direita (como o número de itens de cada categoria) em vez de "(2)"; "Sair da sala" tem borda e fundo avermelhados; os três continuam clareando ao passar o mouse, afundando ao apertar e apagados quando desativados (AC-106)

#### AC-511 — A tabela da sala fica num painel como o da loja

- **Dado** o menu aberto com jogadores na sala
- **Quando** o jogador olha à direita dos botões (embaixo, em tela estreita)
- **Então** a tabela da sala aparece dentro de um painel escuro com borda grossa de pedra, como a grade de itens e a telinha de detalhes da loja, ocupando o resto da largura do menu

#### AC-512 — O menu abre e fecha com os sons da loja

- **Dado** a partida aberta
- **Quando** o jogador abre o menu e depois o fecha (Esc, o botão de fechar ou um dos botões)
- **Então** ao abrir toca o mesmo som de abrir da loja ("menu-abre") e ao fechar o mesmo som de fechar da loja ("menu-fecha"), uma vez cada

## Documentação que muda

Nenhum número ou regra muda. O AC-436 (be44) diz "na mesma moldura da loja" e continua verdadeiro; o
AC-448 (tabela ao lado dos botões, embaixo em tela estreita) também. O AC-106 (estados dos botões) vale
igual para os botões novos. Nenhum texto que o jogador lê cita o visual antigo.

## Fora de escopo

- Mudar o que os botões fazem ou acrescentar opções novas ao menu.
- Arte nova: os emblemas vêm de folhas que já existem.
- Mudar a loja.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-360 | Os emblemas reaproveitam arte existente: "Cheats" usa o emblema das poções, "Trocar de time" o dos itens do mundo (torre com bandeira) e "Sair da sala" o X de fechar do topo. | aberta | — |
| ASM-361 | "Sair da sala" fica avermelhado (borda e fundo) para continuar parecendo a ação perigosa, como era no menu antigo. | aberta | — |
| ASM-363 | "Adicione o mesmo som ao fechar também" foi lido como: o menu ganha os sons da loja, "menu-abre" ao abrir e "menu-fecha" ao fechar (antes ele não tocava nada). | aberta | — |
| ASM-362 | O menu mantém a largura atual (até ~56 rem com a tabela) e só aparece a coluna da esquerda + o painel; não ganha a terceira coluna da loja. | aberta | — |

## Perguntas em aberto

Nenhuma.
