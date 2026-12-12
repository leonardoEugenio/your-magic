# Spec: Passo fluido e vida do bloco

> feature: be11-passo-fluido-vida-do-bloco
> status: rascunho

## Contexto

Dois incômodos no ritmo do boneco:

1. **Andar trava.** O navegador reenvia a intenção de andar a cada 50 ms e o
   servidor aceita um passo a cada 100 ms exatos. Qualquer atraso de rede faz
   uma intenção chegar com 99 ms e ser recusada; o passo só sai na próxima,
   com 150 ms. O boneco alterna passos de 100 e 150 ms — anda aos trancos.
2. **O ritmo de cavar foi posto no lugar errado.** A be07 subiu o intervalo do
   soco para 200 ms para cavar mais devagar. Só que o soco é a base de preço
   de toda arma criada por IA (be05): o intervalo de todas as armas passou a
   ser medido contra 200 ms. O ritmo de cavar sai do soco e vai para a
   **parede**: cada parede tem **2 de vida**, cada golpe tira o **dano** da
   arma e o soco volta a **100 ms** com dano 1. Cavar com o soco continua no
   mesmo ritmo (2 golpes × 100 ms = 1 bloco a cada 200 ms).

Esta feature revê AC-016 (be02, intervalo do soco), AC-037 (be03), AC-065
(be06) e os testes de AC-070, AC-071 e AC-072 (be07) — os critérios da be07
continuam valendo, agora pela vida da parede.

## Histórias

### US-035 — Andar num ritmo constante

Como jogador, quero que o boneco ande num passo regular enquanto seguro a
tecla, para que o movimento pareça fluido e não aos trancos.

#### AC-112 — Segurar uma direção anda no ritmo certo, mesmo com atraso de rede

<!-- Movimento livre (d5c249f): passos de 1/4 de célula a cada 50 ms (5 células por segundo), até 4 guardados. -->

- **Dado** um jogador num corredor livre
- **Quando** ele segura uma direção por 1 segundo e os passos chegam ao servidor a cada 50 ms com atraso variável de até 20 ms
- **Então** nenhum passo é perdido e ele anda 5 células

#### AC-113 — Andar não fica mais rápido que 5 células por segundo

- **Dado** um jogador num corredor livre
- **Quando** pedidos de passo chegam a cada 10 ms por 2 segundos
- **Então** ele anda no máximo 11 células (5 por segundo, mais o primeiro lote de 4 passos guardados)

### US-036 — Cavar pela vida da parede, não pelo intervalo do soco

Como jogador, quero que quebrar uma parede dependa da vida dela e do dano da
minha arma, para que cavar leve tempo sem deixar todas as outras armas mais
caras ou mais lentas.

#### AC-114 — O soco volta a ter intervalo de 100 ms, base do preço das armas

- **Dado** o soco inicial e a tabela de campos da arma
- **Quando** o jogador bate com o soco duas vezes com 100 ms entre os golpes
- **Então** os dois golpes saem
- **E** o valor do soco em `cooldown` é 100 ms, então uma arma criada com intervalo de 100 ms não paga nada a mais por isso

#### AC-115 — Uma parede aguenta dois socos

<!-- be21-golpe-no-bloco: o segundo soco só sai 300 ms depois do primeiro (AC-241). -->

- **Dado** um jogador com o soco diante de uma parede inteira
- **Quando** ele bate uma vez
- **Então** a parede continua de pé, rachada, e ele não ganha ponto
- **E** no segundo soco a parede quebra e ele ganha 1 ponto de matéria

#### AC-116 — Cada golpe tira o dano da arma de cada parede atingida

- **Dado** uma arma com dano 2 (ou mais) e área de impacto, corpo a corpo ou de distância
- **Quando** o golpe ou o projétil atinge as paredes
- **Então** cada parede atingida perde o dano da arma e as que chegam a 0 quebram de uma vez
- **E** uma arma com dano 0 ainda tira 1 de vida

#### AC-117 — Com o soco, cavar continua no ritmo da be07

- **Dado** um jogador com o soco diante de um corredor de paredes
- **Quando** ele segura Espaço e anda contra as paredes por 2 segundos
- **Então** ele quebra no máximo 3 blocos (um a cada 600 ms, com os 300 ms entre golpes em bloco da be21)

#### AC-118 — Quem enxerga a parede rachada recebe a rachadura

- **Dado** uma parede que levou um soco e ainda está de pé
- **Quando** o servidor monta a view de quem a enxerga
- **Então** a view lista essa parede como rachada, na posição da janela
- **E** uma parede inteira ou fora da vista não aparece na lista

#### AC-119 — A parede rachada é desenhada com rachaduras

- **Dado** a view marca uma parede como rachada
- **Quando** a tela desenha a caverna
- **Então** essa parede aparece com rachaduras escuras por cima da pedra
- **E** as paredes inteiras continuam sem rachadura

## Fora de escopo

- Dano a jogadores (a vida dos bonecos é outra feature).
- Parede que se regenera com o tempo.
- Mais de um nível de rachadura (com vida 2, rachada = falta um golpe).
- Mudar o intervalo de andar (continua 100 ms em média).

## Suposições

> Hoje (be57-reinicio-ao-pontuar): a parede rachada ou quebrada volta inteira quando um time marca um ponto.

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-068 | O servidor aceita um passo até 20 ms antes dos 100 ms e desconta esse adiantamento do próximo, então a média continua 10 passos por segundo | confirmada | Usuário confirmou em 2026-11-28 |
| ASM-069 | O dano numa parede é o `damage` da arma arredondado para baixo, no mínimo 1; vale para a parede atingida, a área de impacto e a explosão | confirmada | Usuário confirmou em 2026-11-28 |
| ASM-070 | A parede rachada não se regenera: fica rachada até alguém quebrá-la | confirmada | Usuário confirmou em 2026-11-28 |
| ASM-071 | O ponto de matéria vem quando a parede quebra, não a cada golpe | confirmada | Usuário confirmou em 2026-11-28 |
| ASM-072 | O golpe automático (encostar) continua esperando o dobro do intervalo da arma (200 ms com o soco), dividindo o relógio com o Espaço | confirmada | Usuário confirmou em 2026-11-28 |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-042 | Quanta vida tem a parede e quanto cada golpe tira? | respondida | Parede com 2 de vida; cada golpe tira o dano da arma (soco = 1). Usuário escolheu em 2026-11-28 |
| Q-043 | A parede danificada muda de visual? | respondida | Sim, aparece rachada. Usuário escolheu em 2026-11-28 |
