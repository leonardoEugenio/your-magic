# Spec: Sons dos equipamentos — biblioteca para aprovação

> feature: be24-sons-equipamentos
> status: rascunho

## Contexto

O jogo não tem som. Antes de pôr áudio na partida, queremos uma biblioteca de efeitos dos equipamentos gerada
localmente pela skill `gerar-audio` (Mirli/Soundbox), com 5 opções de cada som para o dono do produto escolher.
Nada toca no jogo nesta feature: ela termina na galeria de aprovação.

O jogo é multiplayer: um som é ouvido por quem está até uma distância definida da fonte, cada vez mais baixo quanto mais
longe. Por isso (1) os sons são gerados **secos** (microfone perto, sem eco), já que a distância quem aplica é o jogo; e
(2) a queda do volume é **parametrizada** num perfil de audição reutilizável (alcance, distância de volume cheio, volume,
curva), que serve para estes 6 sons e para qualquer outra fonte de som futura (magias, construções...).

Os 9 sons (efeito do catálogo `.claude/skills/gerar-audio/efeitos.json`):

| som pedido | categoria/efeito | equipamento no jogo |
|---|---|---|
| tiro | `disparos-projeteis/tiro-pistola` | Pistola |
| flecha voando | `disparos-projeteis/flecha-voo` | Arco (só o voo, sem impacto) |
| flecha acertando | `disparos-projeteis/flecha-acerta` | Arco (toc de madeira ao atingir algo) |
| dash | `dash-movimento/dash` | dash da Espada |
| explosão | `explosoes/bomba` | C4 e mina terrestre |
| bloco quebrando | `colisoes-blocos/bloco-quebra` | Picareta / golpe no bloco |
| clique da mineradora | `maquinas/clique-mineradora` | mineradora com bateria |
| acerto em jogador | `socos-impactos/acerto-jogador` | qualquer arma que acerta um jogador (toca para quem acertou) |
| dano recebido | `socos-impactos/dano-recebido` | qualquer dano (toca para quem levou) |

## Histórias

### US-083 — Opções de som dos equipamentos para escolher

Como dono do produto, quero ouvir 5 opções de som para cada equipamento, geradas localmente e guardadas com seus
originais, para escolher qual entra no jogo antes de qualquer integração.

#### AC-267 — Cada um dos 9 sons tem 5 variações diferentes na biblioteca

- **Dado** a biblioteca da skill `gerar-audio` depois da geração
- **Quando** se olha a pasta `originais/` de cada um dos 9 efeitos da tabela
- **Então** há as variações `v1` a `v5`, cada uma com seu arquivo de metadados, todas com o prompt do catálogo e sementes (seed) diferentes entre si

#### AC-268 — Cada variação é um WAV curto e válido

- **Dado** os metadados de cada variação
- **Quando** se confere o áudio que foi copiado do Mirli
- **Então** é WAV a 44,1 kHz e o hash SHA-256 registrado bate com o arquivo (quando o WAV está no disco); e cada variação **aprovada** (`biblioteca/aprovados.json`) dura mais de 0,04 s e no máximo a duração do catálogo mais 0,5 s

#### AC-269 — A licença do modelo fica registrada e permite uso comercial

- **Dado** os metadados de cada variação
- **Quando** se confere com que modelo ela foi gerada
- **Então** constam o modelo, o nome da licença e o uso comercial, e o uso comercial é `yes` ou `conditional` (nunca `no` nem vazio)

### US-084 — Ouvir mais baixo o que está mais longe

Como jogador, quero ouvir o que acontece perto de mim e cada vez mais baixo o que está longe, até não ouvir mais,
para saber de onde vem a ação sem ouvir o mapa inteiro.

#### AC-271 — O volume cai com a distância conforme o perfil de audição

- **Dado** um perfil de audição com alcance `range`, volume cheio até `fullVolumeRange`, volume base `volume` e curva `falloff` (`linear` ou `suave`)
- **Quando** se calcula o volume de um som a `d` células de quem ouve
- **Então** até `fullVolumeRange` o volume é `volume`; de `range` em diante é 0; no meio cai sem subir nunca (na `linear`, metade do caminho dá metade do volume; na `suave`, a queda começa e termina devagar)

#### AC-274 — O som vem do lado de onde está a fonte (estéreo)

- **Dado** um perfil de audição com `pan` (0 a 1, padrão 0,8) e uma fonte a `dx` células na horizontal de quem ouve
- **Quando** se calcula o pan do som (−1 = só fone esquerdo, +1 = só direito)
- **Então** fonte à esquerda dá pan negativo e à direita positivo, proporcional a `dx` dividido pela distância e multiplicado por `pan`; fonte exatamente em cima, embaixo ou no mesmo lugar dá 0; com `pan` 0 o som fica sempre no centro

#### AC-272 — Perfil de audição inválido é recusado

- **Dado** um perfil de audição vindo de catálogo ou de outra fonte (ex.: magia gerada por IA)
- **Quando** ele é validado
- **Então** é recusado se o alcance não estiver entre 1 e 50 células (era 40; a be34 subiu para a mineradora), se o volume cheio passar do alcance, se o volume não estiver entre 0 e 1, se a curva for desconhecida ou se o `pan` não estiver entre 0 e 1

#### AC-273 — Cada um dos 9 sons tem perfil de audição e prompt seco

- **Dado** o catálogo da skill `gerar-audio`
- **Quando** se olham os 9 efeitos dos equipamentos
- **Então** cada um tem um perfil de audição válido, e o prompt pede som seco (`close mic` e `dry`), sem ambiente de caverna

#### AC-270 — Só os sons aprovados entram no jogo

- **Dado** o código do jogo (`app/`) e os arquivos públicos (`public/`)
- **Quando** se procura por arquivos de áudio ou referência à biblioteca de sons
- **Então** todo `.wav`/`.ogg`/`.mp3` de `public/` está em `public/sounds/` e é uma variação aprovada (`biblioteca/aprovados.json`); o código do jogo não aponta para a biblioteca/`prontos` da skill `gerar-audio`, e só o catálogo (`app/lib/sound-catalog.ts`) monta caminho de arquivo de áudio

## Fora de escopo

- Tocar som no jogo, mandar o evento de som do servidor para quem está no alcance, mixagem: só depois da aprovação, em
  outra feature (é mudança de arquitetura). Esta feature entrega só a regra pura do volume e os perfis.
- Editar os sons (cortar, normalizar, converter para `.ogg`): só depois da escolha, em arquivo novo ao lado do original.
- Os outros efeitos do catálogo (socos, magia, cura...).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-163 | "click da mina da mineradora" é o clique mecânico da **mineradora** (a máquina que produz minério com a bateria), não a mina terrestre; ganha uma categoria nova `maquinas` | aberta | — |
| ASM-164 | "explosão" usa o efeito `bomba` do catálogo, servindo para C4 e mina terrestre; a bomba de teste (gerada com eco de caverna) é descartada da biblioteca e as 5 variações saem com o prompt seco | aberta | — |
| ASM-165 | "tiro" é o da Pistola e "flecha" é o disparo do Arco (corda + flecha voando) | invalidada | 2026-11-29: o usuário recusou as 5 flechas (vinham com o impacto junto). Virou dois sons: `flecha-voo` (só a flecha viajando) e `flecha-acerta` (toc de madeira ao atingir algo). As recusadas ficam em `biblioteca/_recusados/` |
| ASM-171 | O dash leva um elétrico bem sutil, sem estalo de raio e sem chiado (pedido do usuário em 2026-11-29). 1ª tentativa ("electric static fizz") recusada por chiar demais; 2ª: "very faint soft electric hum underneath". As recusadas ficam em `biblioteca/_recusados/dash-movimento/` | confirmada | pedido do usuário |
| ASM-172 | Acerto e dano (pedido do usuário em 2026-11-29): `acerto-jogador` toca só para quem acertou (`ouvinte: atacante`); `dano-recebido` toca cheio para quem levou e, para os outros, pelo perfil de audição (`ouvinte: atingido`, alcance 6). Sem voz/grito: só impacto | aberta | — |
| ASM-173 | Estéreo pela posição horizontal (pedido do usuário em 2026-11-29): `pan = pan_do_perfil × dx / distância`; o vertical (em cima/embaixo) não tem como ir para dois canais e fica só no volume. Na integração o WAV aprovado vira mono (arquivo novo) para o pan do jogo não brigar com o estéreo do arquivo; `acerto-jogador` tem `pan` 0 | aberta | — |
| ASM-174 | O mínimo de duração do AC-268 era 0,2 s (palpite); baixou para 0,1 s em 2026-11-29 porque o usuário aprovou o `acerto-jogador` de ~0,13 s, e depois para 0,04 s porque aprovou o "pim" do `dano-recebido` de ~0,045 s. O mínimo só pega arquivo vazio/quebrado | confirmada | aprovação do usuário |
| ASM-175 | Bloco quebrando é um "toc" seco, curto e agradável (pedido do usuário em 2026-11-29), não escombros caindo: a 1ª tentativa ("shattering into rubble, crumbling rocks") foi recusada e está em `biblioteca/_recusados/colisoes-blocos/bloco-quebra-escombros` | confirmada | pedido do usuário |
| ASM-176 | Dano recebido é um "pim" agudo e simples (pedido do usuário em 2026-11-29), não impacto no corpo: a 1ª tentativa ("dull heavy body impact thud") foi recusada e está em `biblioteca/_recusados/` | confirmada | pedido do usuário |
| ASM-177 | A faixa de duração do AC-268 vale só para as variações aprovadas (as que vão para o jogo); as não escolhidas são opções e podem sair curtas demais (ex.: `clique-mineradora` v3 e v5 com ~0,08 s). Decidido em 2026-11-29 sem objeção do usuário | aberta | — |
| ASM-197 | AC-270 mudou em 2026-11-29 (be29): de "nenhum som no jogo" para "só os aprovados no jogo", quando o usuário pediu para ligar os sons | confirmada | pedido do usuário |
| ASM-166 | O modelo usado é o Stable Audio 3.0 SFX (licença Stability AI Community, uso comercial condicional a receita anual < US$ 1 mi), aceito pelo usuário em 2026-11-29 | confirmada | escolheu "Baixar e gerar teste" sabendo da condição |
| ASM-168 | Alcances (em células; a visão é 9): explosão 20, tiro 14, bloco quebrando 10, flecha 8, clique da mineradora 7, dash 6. Volume cheio até 2 células; explosão até 4 | aberta | — |
| ASM-169 | A distância é a euclidiana entre o centro de quem ouve e o da fonte; paredes não abafam o som (por enquanto) | aberta | — |
| ASM-170 | A curva `suave` é a smoothstep (`1 − (3t² − 2t³)`), igual em espírito à luz da caverna, que cai devagar nas pontas | aberta | — |
| ASM-167 | Os WAVs originais ficam fora do git (só os metadados com hash são versionados); o teste confere o hash quando o WAV está no disco | aberta | — |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-062 | Qual das 5 variações fica em cada som? | respondida | Parcial (2026-11-29): tiro = v1 e v2 (o jogo sorteia entre as duas); flecha-voo = v3; bomba = v4; acerto-jogador = v1, v3 e v5 (intercaladas); flecha-acerta = v4; dash = v3 e v5 (intercaladas). clique-mineradora = v4; bloco-quebra = v1, v3 e v5 (intercaladas); dano-recebido = v3 e v5 (intercaladas) |
