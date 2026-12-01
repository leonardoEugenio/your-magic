# Spec: Passos que se ouvem no escuro

> feature: be41-passos-audiveis
> status: rascunho

## Contexto

Na escuridão da caverna o inimigo que está fora da visão é invisível e silencioso. O usuário pediu som de passos
nos jogadores, para que quem está perto consiga ouvir alguém andando no escuro. O passo é ouvido até 5 células
de distância. O som vem da skill `gerar-audio` (efeito `dash-movimento/passos-terra`: um passo só, grave, na terra da caverna).

## Histórias

### US-138 — Ouvir quem anda perto de mim no escuro

Como jogador, quero ouvir os passos de quem anda perto de mim, mesmo sem enxergá-lo, para perceber um inimigo
chegando no escuro.

#### AC-417 — Andar faz um som de passo a cada célula andada

- **Dado** um jogador parado no chão da caverna
- **Quando** ele anda 3 células
- **Então** o jogo registra 3 sons de passo (`passo`), cada um na posição do jogador naquele momento; encostado numa parede (sem sair do lugar), no dash e no empurrão da explosão não há passo

#### AC-418 — O passo é ouvido até 5 células, mesmo sem ver quem andou

- **Dado** um passo dado numa célula
- **Quando** o servidor reparte os sons entre os jogadores
- **Então** quem está a até 5 células (inimigo ou aliado, com ou sem parede no meio, fora da visão) recebe o som, mais baixo quanto mais longe; a 6 células já não recebe

#### AC-419 — O passo é discreto, mono e de uma variação aprovada

- **Dado** o catálogo de sons do jogo
- **Quando** se olha o som `passo`
- **Então** ele usa arquivos aprovados na `gerar-audio`, em mono, com a altura variando a cada toque, e fica abaixo dos sons de ação (mais baixo que o clique da mineradora); os outros sons do catálogo não passam de 15 dB de diferença (o passo ficou de fora na be43, a pedido do usuário)

## Fora de escopo

- Andar agachado/devagar sem fazer barulho (mirar com a luneta deixa o passo mais lento, mas ele ainda soa).
- Som diferente por tipo de chão (telhado, escada, casa): é o mesmo passo em pedra.
- Mostrar na tela de onde veio o passo (só o som, com o lado esquerdo/direito do estéreo).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-292 | "Passar por 5 células" = ouvido por quem está a até 5 células do centro de quem andou (alcance 5,5: a 5 ouve, a 6 não), cheio até 1 célula e caindo suave até o fim. | aberta | — |
| ASM-293 | Um passo soa a cada célula andada (a cada 2 trocas de perna), não a cada troca: a 5 células/s, 10 sons por segundo viraria um chiado contínuo. | aberta | — |
| ASM-294 | Todos no alcance ouvem, inclusive o próprio jogador e os aliados: o pedido fala dos inimigos, mas ouvir os próprios passos dá a noção de quanto barulho se faz. | aberta | — |
| ASM-295 | O passo fica a −31 dB efetivos (como o zumbido da mineradora): é o som que mais se repete no jogo e não pode cansar. | aberta | — |
| ASM-296 | O passo usa uma variação aprovada pelo usuário na `gerar-audio`. | confirmada | O usuário pediu passo na terra de caverna, um passo só e mais grave, e escolheu a `passos-terra-v5` (cortada no fim do 1º impacto, 0,30 s). O passo de pedra saiu do jogo. |

## Perguntas em aberto

Nenhuma.
