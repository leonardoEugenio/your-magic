# Design: Controles, barra de armas e boneco

> feature: be03-controles-armas-boneco

## Contrato (já commitado antes das faixas)

`app/types/cave.ts`:

```ts
export const SLOT_COUNT = 9;

export type CavePlayer = {
  id; username; team; position; points;
  facing: Direction;            // para onde o boneco olha (e bate)
  slots: (Weapon | null)[];     // SLOT_COUNT espaços; slots[0] = STARTING_PUNCH
  selectedSlot: number;         // 0..8
  steps: number;                // passos dados (anima as pernas)
  punches: number;              // socos dados, inclusive no ar (anima o braço)
  lastMoveAt; lastPunchAt;
};

export type SpriteState = { username; team; facing; weapon: string | null; steps; punches };
export type VisiblePlayer = SpriteState & { x; y };
export type PlayerView = {
  rows; players: VisiblePlayer[];
  self: SpriteState;            // o próprio boneco (sempre no centro)
  slots: (string | null)[];     // nome da arma de cada espaço da barra
  selectedSlot: number;
  points; team; arrowAngle;
};
```

`app/lib/room-messages.ts` (cliente → servidor):

```ts
{ type: "move", direction }               // só anda ou bloqueia; sempre vira
{ type: "attack" }                        // Espaço
{ type: "selectSlot", slot: 0..8 }        // teclas 1..9
{ type: "cycleSlot", delta: 1 | -1 }      // rodinha: baixo = +1, cima = -1
```

## Regras (`app/game/cave.ts`)

- `move`: vira para `direction`; alvo `.` → anda (intervalo de passo) e
  `steps += 1`; qualquer outro alvo → bloqueado.
- `attack`: arma = `slots[selectedSlot]`; vazio → nada. Respeita
  `weapon.cooldownMs`; quando o soco sai, `punches += 1` e, se o alvo
  (`position + facing × 1`) for `#`, vira `.` e `points += 1`.
- `selectSlot` / `cycleSlot` com volta (`(i + delta + 9) % 9`).
- Nascimento: Vermelho olha para a direita, Azul para a esquerda.

## Tela

- `page.tsx`: com time → caverna em tela cheia + HUD + barra; botão "Trocar
  de time" abre a lista de times (`TeamBoard`) por cima; escolher fecha.
- `weapon-bar.tsx`: `aria-label="Barra de armas"`, 9 espaços com
  `data-slot`, `data-selected`, número e nome da arma.
- `use-move-keys.ts`: WASD/setas → `move`; Espaço → `attack`
  (`preventDefault`); `1`..`9` → `selectSlot`; rodinha → `cycleSlot`
  (listener `{ passive: false }`).
- `player-sprite.tsx`: SVG do boneco — corpo neutro, faixa na cor do time
  (`data-team`), olhos deslocados para `facing` (`data-facing`), dois braços,
  duas pernas, mão do lado de `facing` com o desenho da arma
  (`data-weapon`), username acima. `data-pose`: `parado` | `andando` (~200 ms
  depois que `steps` muda; pernas alternam pela paridade de `steps`) |
  `batendo` (~150 ms depois que `punches` muda, braço esticado).
