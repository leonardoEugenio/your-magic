# Spec: Be58 visao propria e reinicio

> feature: be58-visao-propria-e-reinicio
> status: rascunho

## Contexto

Depois do ponto, os blocos voltam no servidor mas a tela continua mostrando o mapa cavado. E a memória do mapa
era uma só por time, então cada jogador via o que os parceiros viam. O usuário pediu para corrigir os dois.

## Histórias

### US-178 — Ver só o que eu mesmo vi, sempre atualizado

Como jogador, quero que a minha tela mostre só o que eu mesmo já vi, com os blocos refeitos depois de um ponto,
para que eu não enxergue pelos outros nem jogue com um mapa velho.

#### AC-544 — A visão de um parceiro não aparece na minha tela

- **Dado** dois jogadores do mesmo time em partes diferentes do mapa
- **Quando** um deles vê um lugar que o outro nunca viu
- **Então** esse lugar continua preto para o outro, na tela, no minimapa e no mapa
- **E** o que um jogador viu quando era de um time não vai junto se ele trocar de time

#### AC-545 — Depois do ponto, a memória mostra os blocos de volta

<!-- Alterado por be62-mapa-novo-ao-pontuar: a memória é apagada (antes mostrava os blocos de volta). -->

- **Dado** um jogador que viu um bloco já quebrado e depois saiu de perto
- **Quando** um time marca um ponto que não encerra a partida
- **Então** esse lugar volta a ser sombra total para ele, até ser visto de novo
- **E** ele não ganha nenhum lugar que nunca tinha visto

#### AC-546 — A tela repinta o que mudou fora da visão

- **Dado** uma célula já desenhada em penumbra
- **Quando** a memória dela muda sem a célula voltar a ser vista
- **Então** a tela redesenha a célula com o conteúdo novo

## Documentação que muda

- Texto do mapa (tecla M) em `app/components/cave/world-map.tsx`: "o seu time já explorou" vira "você já explorou".
- Comentários da memória do mapa (`player-memory.ts`, `map-drawing.ts`, `minimap.tsx`, `use-explored.ts`, `types/cave.ts`).
- Nenhum critério de aceite antigo falava de visão do time (be02 já a deixava fora de escopo).

## Fora de escopo

- As setas e os pontos com a posição dos parceiros continuam aparecendo.
- O que o servidor mostra ao vivo (visão, lâmpadas, telhado) não muda.

## Suposições

> Hoje (be62-mapa-novo-ao-pontuar) a memória inteira é apagada a cada ponto, o que substitui a ASM-381.

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-380 | "Ver através da visão dos outros" é a memória do mapa compartilhada no time; cada jogador passa a ter a sua, inclusive no minimapa e no mapa | aberta | — |
| ASM-381 | No reinício ninguém esquece o que explorou; só os blocos que voltam são atualizados na memória | aberta | — |
| ASM-382 | A bandeira inimiga só aparece no mapa de quem viu a casa dela | aberta | — |

## Perguntas em aberto

Nenhuma.
