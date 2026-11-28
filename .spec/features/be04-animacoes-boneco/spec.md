# Spec: Animações do boneco e da caverna

> feature: be04-animacoes-boneco
> status: auditada

## Contexto

O boneco do be03 muda de estado, mas quase nada se vê: a caverna pula uma célula
por passo, as pernas só trocam de lugar uma vez, o soco mal estica e a parede
some sem efeito. O rosto também não deixa claro para onde o boneco olha. Esta
feature torna o movimento, o golpe, a quebra e a direção visíveis. Ela refina
os critérios AC-033, AC-034 e AC-035 de be03-controles-armas-boneco.

## Histórias

### US-012 — Sentir o movimento

Como jogador, quero que andar pareça andar, para o jogo ter fluidez.

#### AC-038 — A caverna desliza a cada passo

- **Dado** um jogador parado na caverna
- **Quando** ele dá um passo para a direita
- **Então** a caverna desliza suavemente uma célula para a esquerda em cerca de 100 ms, em vez de pular
- **E** o boneco dele fica parado no centro da tela durante o deslize

#### AC-039 — Ciclo de caminhada enquanto anda

- **Dado** um jogador parado (boneco imóvel)
- **Quando** ele anda, ou segura a tecla de andar
- **Então** as pernas do boneco alternam várias vezes e o corpo balança de leve enquanto ele anda
- **E** cerca de 250 ms depois do último passo o boneco volta a ficar imóvel

### US-013 — Ver o golpe e a quebra

Como jogador, quero ver o soco acertar e a parede se partir, para sentir o
impacto.

#### AC-040 — O soco vai e volta

- **Dado** um jogador com o soco selecionado
- **Quando** ele aperta Espaço
- **Então** o braço recua, dispara até a célula da frente com o punho maior no impacto e volta, em cerca de 200 ms

#### AC-041 — A parede quebra em pedaços

- **Dado** uma parede que o jogador enxerga
- **Quando** ela é quebrada (por ele ou por outro jogador)
- **Então** a célula treme e solta destroços que somem em cerca de 300 ms, deixando o caminho aberto

### US-014 — Saber para onde o boneco olha

Como jogador, quero ver claramente para onde cada boneco está virado, para
saber onde ele vai bater.

#### AC-042 — Um desenho por direção

- **Dado** um boneco virado para uma direção
- **Quando** ele é exibido
- **Então** virado para baixo mostra o rosto de frente (dois olhos e boca)
- **E** virado para cima mostra as costas (sem rosto)
- **E** virado para a esquerda ou a direita mostra o perfil: um olho, a boca e o nariz do lado para onde olha

## Fora de escopo

- Deslize dos outros jogadores entre células (eles fazem o ciclo de caminhada, mas mudam de célula sem deslizar).
- Sons.
- Respeitar `prefers-reduced-motion` (fica para uma feature de acessibilidade).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-021 | Só os passos do próprio jogador fazem a caverna deslizar; os outros bonecos mudam de célula sem deslize | confirmada | Usuário em 2026-11-28 |
| ASM-022 | Durações: deslize ~100 ms (igual ao intervalo de passo), caminhada ~250 ms após o último passo, soco ~200 ms, destroços ~300 ms | confirmada | Usuário escolheu as animações com essas durações em 2026-11-28 |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-018 | Quais animações? | respondida | Deslize da caverna, ciclo de caminhada, soco vai e volta, parede em pedaços |
| Q-019 | Como mostrar para onde o boneco olha? | respondida | Desenho por direção: frente, costas e perfil |
