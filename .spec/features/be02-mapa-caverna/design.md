# Design: Mapa da caverna

> feature: be02-mapa-caverna

## Visão geral

```
navegador                      servidor (server.ts)
┌──────────────┐  move       ┌─────────────────────────────────────────┐
│ use-room     │ ──────────▶ │ room-socket ─▶ cave-session             │
│ use-move-keys│             │                 │  cave.ts  (regras)    │
│ cave-view    │ ◀────────── │                 │  vision.ts (visão)    │
│ cave-hud     │  view       │                 │  map.ts   (geração)   │
└──────────────┘ (por jogador)└─────────────────────────────────────────┘
```

O servidor é a autoridade: o cliente só envia a intenção (`move` + direção)
e recebe uma `view` própria, já recortada pela visão do jogador. Células
escondidas nem saem do servidor.

## Contrato compartilhado (`app/types/cave.ts`)

Fixado aqui para que as tarefas de regras (T-005) e de visão (T-006) possam
ser feitas em paralelo sobre os mesmos tipos.

```ts
export const MAP_WIDTH = 100;
export const MAP_HEIGHT = 60;
export const VIEW_WIDTH = 21;
export const VIEW_HEIGHT = 15;
export const MOVE_COOLDOWN_MS = 100;

// Célula do mapa, um caractere por célula (compacto para enviar na view).
// "#" parede · "." caminho · "X" rocha da borda · "r" bandeira vermelha ·
// "b" bandeira azul · " " escondida (só na view)
export type CellChar = "#" | "." | "X" | "r" | "b";
export type ViewChar = CellChar | " ";

export type Direction = "up" | "down" | "left" | "right";
export type Position = { x: number; y: number };

export type Weapon = { name: string; range: number; cooldownMs: number };
export const STARTING_PUNCH: Weapon = { name: "soco", range: 1, cooldownMs: 100 };

export type CaveMap = {
  width: number;
  height: number;
  cells: CellChar[];              // índice = y * width + x
  flags: Record<Team, Position>;  // centro de cada base
};

export type CavePlayer = {
  id: string; username: string; team: Team; position: Position;
  points: number; weapon: Weapon; lastMoveAt: number; lastPunchAt: number;
};

export type Cave = { map: CaveMap; players: Map<string, CavePlayer> };

export type PlayerView = {
  rows: string[];                 // VIEW_HEIGHT linhas de VIEW_WIDTH ViewChar
  players: { username: string; team: Team; x: number; y: number }[]; // relativos à janela
  points: number;
  team: Team;
  arrowAngle: number;             // graus, 0 = direita, 90 = baixo (eixo y da tela)
};
```

## Geração (`app/game/map.ts`)

- `generateMap(seed)` com PRNG determinístico (`mulberry32` em `app/lib/random.ts`).
- Tudo começa como `#`; borda vira `X`.
- Bases 5 × 5: bandeira vermelha em (5, 30), azul em (94, 30).
- Bolsões: passeio aleatório de 2 a 6 células a partir de um ponto sorteado;
  aceito só se todas as células estiverem a distância (Chebyshev) ≥ 2 de
  qualquer base, da borda e de outro bolsão — assim a base fica cercada de
  parede e os bolsões não se fundem. Repete até 5% do mapa estar vazio
  (limite de tentativas para nunca travar).

## Regras (`app/game/cave.ts`)

- `createCave(seed)`, `spawnPlayer`, `switchTeam`, `removePlayer`,
  `act(cave, id, direction, now)`.
- Nascimento: primeira célula de caminho da base (ordem de leitura) sem
  ninguém; se todas ocupadas, a primeira.
- `act`: alvo `.` → anda (se passou `MOVE_COOLDOWN_MS`); alvo `#` → soco
  (se passou `weapon.cooldownMs`): vira `.`, +1 ponto; alvo `X`/`r`/`b` →
  nada. `now` injetado (testável sem relógio real).

## Visão (`app/game/vision.ts`)

- `buildView(cave, playerId)`: janela 21 × 15 centrada no jogador; uma célula
  é visível se a linha reta (Bresenham) do jogador até ela não atravessa
  parede nem rocha antes de chegar nela. Fora do mapa = escondida.
- `arrowAngle(from, to)`: `atan2(dy, dx)` em graus.

## Servidor (`app/services/cave-session.ts` + `room-socket.ts`)

- `cave-session` guarda a caverna atual e cuida do ciclo de vida: entra ao
  escolher time, renasce ao trocar, sai ao desconectar, mapa novo quando o
  último jogador com time sai.
- Semente: `MAP_SEED` (variável de ambiente) se existir; senão aleatória.
- Mensagem nova cliente→servidor: `{ type: "move", direction }`.
- Mensagem nova servidor→cliente: `{ type: "view", view: PlayerView }`,
  enviada a cada jogador com time depois de qualquer mudança.

## Tela

- `cave-view`: grade 21 × 15 de células (`data-cell`, `data-x`, `data-y`)
  com marcadores de jogador.
- `cave-hud`: "Pontos de construção: N" e a seta (`aria-label="Seta para a
  bandeira inimiga"`, `data-angle`).
- `use-move-keys`: WASD/setas → `move`.
- O painel dos times (be01) continua ao lado, para trocar de time.
