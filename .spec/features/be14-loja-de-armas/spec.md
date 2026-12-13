# Spec: Loja de armas e equipamentos

> feature: be14-loja-de-armas
> status: rascunho

## Contexto

Por enquanto saímos da ideia de criar armas por IA (be05/be08/be10): o pedido
livre é imprevisível e depende de uma API externa. No lugar dela entra uma
**loja** com armas e equipamentos prontos — picareta, espada, arco, pistola e
explosivo C4 — comprados com **pontos de matéria** (ganhos ao quebrar
paredes). Preço e atributos de cada item são fixos e decididos pelo servidor.

De carona, corrige o bug das bandeiras: na caverna a célula da bandeira
(`r`/`b`) era desenhada como chão comum, então a bandeira nunca aparecia.

Hoje os jogadores não têm vida: as armas só quebram paredes. Os itens se
diferenciam pelo jeito de cavar (dano, alcance, tiros e explosão).

### Catálogo

<!-- Tabela da época da be14. Valores de hoje (ajuste direto de 2026-12-12, economia de ataque): Picareta 10; Espada 25; Machado 40; Shotgun 90 + 15 industrial (alcance 8); C4 40 + 5 industrial (recarga igual). Arco 55; Pistola 100 + 10 industrial. A fonte dos números é app/game/shop-catalog.ts. -->

| Item | Categoria | Tipo | Preço | Atributos |
|---|---|---|---|---|
| Picareta | equipamento | corpo a corpo | 6 | dano 2 (quebra parede em 1 golpe), alcance 1, intervalo 250 ms |
| Espada | arma | corpo a corpo | 8 | dano 1, alcance 2, raio de impacto 1, intervalo 200 ms |
| Arco | arma | distância | 10 | dano 1, alcance 7, velocidade 12, intervalo 400 ms, 6 flechas, recarga 1 |
| Pistola | arma | distância | 14 | dano 2, alcance 8, velocidade 30, intervalo 250 ms, 8 balas, recarga 2 |
| C4 | equipamento | explosivo plantado | 20 | explosão em círculo de raio 2, dano 2, intervalo 300 ms, 3 cargas, recarga 3 |

## Histórias

### US-043 — Comprar armas e equipamentos prontos

Como jogador, quero comprar armas e equipamentos prontos com meus pontos de
matéria, para saber exatamente o que vou ganhar e quanto custa.

#### AC-136 — A loja abre e mostra o catálogo

- **Dado** um jogador perto da loja da própria casa
- **Quando** ele aperta F (be44: o botão "Loja" da barra e a tecla B saíram; a loja só abre na base)
- **Então** abre o painel "Loja" com Picareta, Espada, Arco, Pistola e C4, cada um com nome, descrição e preço em pontos de matéria
- **E** o botão "Fechar" ou a tecla Esc fecham o painel

#### AC-137 — Comprar com saldo põe o item pronto na barra

<!-- Alterado por ajuste direto de 2026-12-12 (economia de ataque): a Picareta custa 10 (era 15 no código). -->

- **Dado** um jogador com 8 pontos de matéria e espaço livre na barra
- **Quando** ele compra a Picareta (preço 10)
- **Então** a Picareta aparece pronta no primeiro espaço livre e já fica na mão
- **E** o saldo passa a 2 pontos de matéria

#### AC-138 — Sem saldo ou sem espaço a compra é recusada

<!-- Alterado por ajuste direto de 2026-12-12 (economia de ataque): a Picareta custa 10 (era 15 no código). -->

- **Dado** um jogador com 5 pontos de matéria, ou com a barra cheia
- **Quando** ele tenta comprar a Picareta (preço 10)
- **Então** o botão "Comprar" da Picareta fica desabilitado e explica o motivo ("Faltam 1 de matéria" ou "Barra cheia")
- **E** se o pedido chegar mesmo assim ao servidor, ele recusa com o aviso "Matéria insuficiente para comprar" ou "Sem espaço livre na barra", e saldo e barra não mudam

#### AC-139 — Preço e atributos são do servidor

- **Dado** um jogador na caverna
- **Quando** o cliente pede a compra de um item que não existe no catálogo, ou manda preço/atributos junto do pedido
- **Então** um item desconhecido é recusado como mensagem inválida
- **E** o preço e os atributos enviados são ignorados: vale o catálogo do servidor

#### AC-140 — A forja por IA sai da tela

- **Dado** o jogo rodando com a configuração padrão
- **Quando** o jogador entra na caverna
- **Então** o campo "Descreva sua arma" e o botão "Criar arma" não aparecem
- **E** a loja é o único jeito de conseguir armas novas

### US-044 — Cavar com cada item do jeito dele

Como jogador, quero que cada item cave de um jeito diferente, para escolher o
melhor para cada situação.

#### AC-141 — Picareta quebra a parede com o dobro da força do soco

<!-- Alterado por be19-mapa-zonas: a Picareta bate com a força do soco (1 de dano) numa área de 2×2; a parede roxa cai no 2º golpe. -->
<!-- Alterado por be21-golpe-no-bloco: a Picareta quebra um bloco por golpe (o da frente), como o soco, com o dobro do dano (2). -->

- **Dado** um jogador com a Picareta na mão, de frente para uma parede inteira
- **Quando** ele bate (Espaço ou andando contra a parede)
- **Então** a parede da frente quebra no primeiro golpe e ele ganha 1 ponto de matéria

#### AC-142 — Espada alcança duas células

<!-- be22 (AC-254): o dash anda até 3 células em 180 ms e racha a parede ao terminar. -->
<!-- Alterado pelo commit cb6ac7e (sniper, binóculo, machado e shotgun): a Espada não racha mais bloco; o golpe normal (clique esquerdo) alcança 1,5 bloco e para na parede. -->

- **Dado** um jogador com a Espada na mão, com caminho livre à frente e uma parede a 2 células
- **Quando** ele bate com o clique esquerdo
- **Então** o golpe alcança até 1,5 bloco e a parede a 2 células não leva nada (só soco, Picareta e C4 quebram bloco)

#### AC-143 — Arco dispara flechas de alcance 7

- **Dado** um jogador com o Arco recém-comprado
- **Quando** ele dispara
- **Então** sai uma flecha (projétil) que voa até 7 células
- **E** a carga começa com 1 flecha e cai para 0 (números da be16/be17)

#### AC-144 — Pistola dispara balas mais fortes e rápidas

- **Dado** um jogador com a Pistola recém-comprada, mirando uma parede inteira
- **Quando** ele dispara
<!-- Alterado pelo commit cb6ac7e (sniper, binóculo, machado e shotgun): tiro não quebra bloco; a bala para na parede. -->
- **Então** a bala anda mais rápido que a flecha e para na parede, sem quebrá-la
- **E** a carga começa com 6 balas e cai para 5 (números da be16/be17)

#### AC-145 — C4: Espaço planta o explosivo

- **Dado** um jogador com o C4 recém-comprado na mão
- **Quando** ele aperta Espaço
- **Então** um C4 fica plantado na célula onde ele está e aparece desenhado na caverna para quem enxerga a célula
- **E** a carga do C4 cai de 3 para 2
- **E** apertando Espaço de novo (depois do intervalo) ele planta outro, até a carga acabar

#### AC-146 — C4: a tecla F detona todos os C4 do jogador

- **Dado** um jogador que plantou C4 e se afastou
- **Quando** ele aperta a tecla F (com qualquer item na mão)
- **Então** todos os C4 dele explodem: as paredes a até 2 células de cada um quebram e ele ganha 1 ponto de matéria por parede quebrada
- **E** os C4 somem da caverna e nenhuma carga é gasta na detonação

#### AC-147 — C4 de quem sai da caverna some

- **Dado** um jogador com C4 plantado
- **Quando** ele sai da caverna (desconecta)
- **Então** os C4 dele somem sem explodir

### US-045 — Ver as bandeiras na caverna

Como jogador, quero ver a minha bandeira e a do adversário na caverna, para
saber o que proteger e o que capturar.

#### AC-148 — A bandeira aparece desenhada na cor do time

- **Dado** um jogador perto de uma bandeira (na janela de visão ou já explorada)
- **Quando** a caverna é desenhada
- **Então** a célula da bandeira mostra o desenho de uma bandeira sobre o chão: vermelha na base vermelha e azul na base azul

## Fora de escopo

- Vida e dano em jogadores (as armas continuam só quebrando paredes).
- Captura da bandeira (pegar, carregar, pontuar).
- Vender, trocar ou largar itens da barra.
- Arma "em construção" pela loja: só compra com saldo inteiro.
- Apagar o código da forja por IA: ele fica no repositório, desligado.

## Suposições

<!-- Valores de hoje (ajuste direto de 2026-12-12, economia de ataque): Picareta 10, Espada 25, C4 40 + 5 industrial, Arco 55, Pistola 100 + 10 industrial. -->

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-080 | A nova branch parte do trabalho da be13 commitado como "wip" | confirmada | Usuário escolheu "Commitar be13 antes" em 2026-11-28 |
| ASM-081 | A forja por IA sai da tela mas o código fica; ela só aparece com `NEXT_PUBLIC_WEAPON_FORGE=on` (o servidor dos testes E2E liga, para os testes antigos da forja continuarem valendo) | aberta | Usuário escolheu "Tirar da tela, manter código" em 2026-11-28; a chave de ambiente é palpite |
| ASM-082 | A compra só acontece com saldo inteiro; o item entra pronto e vai para a mão | confirmada | Usuário escolheu "Só compra com saldo" em 2026-11-28 |
| ASM-083 | C4: Espaço planta na célula do próprio jogador (vários seguidos, até a carga acabar); a tecla F detona todos os C4 dele, com qualquer item na mão | confirmada | Usuário escolheu "Planta e detona" e "Espaço planta, tecla F detona" em 2026-11-28 |
| ASM-084 | Preços da tabela do Catálogo (picareta 6, espada 8, arco 10, pistola 14, C4 20); os outros atributos são palpite. Depois: Espada 12 (be52), Pistola e C4 + 5 industrial (be48, be32) | confirmada | Usuário escolheu "Mais caros (x2)" em 2026-11-28 |
| ASM-085 | O botão "Loja" fica no HUD de cima, ao lado de "Trocar de time"; com a loja aberta, as teclas do jogo ficam paradas (como na lista de times) | aberta | — |
| ASM-086 | O bug das bandeiras é a célula `r`/`b` desenhada como chão comum na caverna (as imagens das bandeiras no menu de times carregam normalmente) | confirmada | Usuário respondeu "Sim, na caverna" em 2026-11-28 |
| ASM-087 | Pode comprar o mesmo item mais de uma vez, enquanto houver espaço livre na barra | aberta | — |

## Perguntas em aberto

Nenhuma.
