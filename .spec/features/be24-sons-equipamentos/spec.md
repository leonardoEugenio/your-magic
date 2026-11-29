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

Os 6 sons (efeito do catálogo `.claude/skills/gerar-audio/efeitos.json`):

| som pedido | categoria/efeito | equipamento no jogo |
|---|---|---|
| tiro | `disparos-projeteis/tiro-pistola` | Pistola |
| flecha | `disparos-projeteis/flecha` | Arco |
| dash | `dash-movimento/dash` | dash da Espada |
| explosão | `explosoes/bomba` | C4 e mina terrestre |
| bloco quebrando | `colisoes-blocos/bloco-quebra` | Picareta / golpe no bloco |
| clique da mineradora | `maquinas/clique-mineradora` | mineradora com bateria |

## Histórias

### US-083 — Opções de som dos equipamentos para escolher

Como dono do produto, quero ouvir 5 opções de som para cada equipamento, geradas localmente e guardadas com seus
originais, para escolher qual entra no jogo antes de qualquer integração.

#### AC-267 — Cada um dos 6 sons tem 5 variações diferentes na biblioteca

- **Dado** a biblioteca da skill `gerar-audio` depois da geração
- **Quando** se olha a pasta `originais/` de cada um dos 6 efeitos da tabela
- **Então** há as variações `v1` a `v5`, cada uma com seu arquivo de metadados, todas com o prompt do catálogo e sementes (seed) diferentes entre si

#### AC-268 — Cada variação é um WAV curto e válido

- **Dado** os metadados de cada variação
- **Quando** se confere o áudio que foi copiado do Mirli
- **Então** é WAV a 44,1 kHz, com duração maior que 0,2 s e no máximo a duração do catálogo mais 0,5 s, e o hash SHA-256 registrado bate com o arquivo (quando o WAV está no disco)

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

#### AC-272 — Perfil de audição inválido é recusado

- **Dado** um perfil de audição vindo de catálogo ou de outra fonte (ex.: magia gerada por IA)
- **Quando** ele é validado
- **Então** é recusado se o alcance não estiver entre 1 e 40 células, se o volume cheio passar do alcance, se o volume não estiver entre 0 e 1 ou se a curva for desconhecida

#### AC-273 — Cada um dos 6 sons tem perfil de audição e prompt seco

- **Dado** o catálogo da skill `gerar-audio`
- **Quando** se olham os 6 efeitos dos equipamentos
- **Então** cada um tem um perfil de audição válido, e o prompt pede som seco (`close mic` e `dry`), sem ambiente de caverna

#### AC-270 — Nenhum som entra no jogo sem aprovação

- **Dado** o código do jogo (`app/`) e os arquivos públicos (`public/`)
- **Quando** se procura por arquivos de áudio ou referência à biblioteca de sons
- **Então** não há nenhum `.wav`/`.ogg`/`.mp3` em `public/`, e o código do jogo não aponta para arquivo de áudio nem para a biblioteca/`prontos` da skill `gerar-audio`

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
| ASM-165 | "tiro" é o da Pistola e "flecha" é o disparo do Arco (corda + flecha voando) | aberta | — |
| ASM-166 | O modelo usado é o Stable Audio 3.0 SFX (licença Stability AI Community, uso comercial condicional a receita anual < US$ 1 mi), aceito pelo usuário em 2026-11-29 | confirmada | escolheu "Baixar e gerar teste" sabendo da condição |
| ASM-168 | Alcances (em células; a visão é 9): explosão 20, tiro 14, bloco quebrando 10, flecha 8, clique da mineradora 7, dash 6. Volume cheio até 2 células; explosão até 4 | aberta | — |
| ASM-169 | A distância é a euclidiana entre o centro de quem ouve e o da fonte; paredes não abafam o som (por enquanto) | aberta | — |
| ASM-170 | A curva `suave` é a smoothstep (`1 − (3t² − 2t³)`), igual em espírito à luz da caverna, que cai devagar nas pontas | aberta | — |
| ASM-167 | Os WAVs originais ficam fora do git (só os metadados com hash são versionados); o teste confere o hash quando o WAV está no disco | aberta | — |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-062 | Qual das 5 variações fica em cada som? | aberta | — (galeria de aprovação) |
