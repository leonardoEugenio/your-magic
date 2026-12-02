import type { PlayerView } from "@/app/types/cave";

// A tela de cada jogador vai pela rede só com o que mudou desde a última enviada a ele (só rede: a tela
// remontada no navegador é igual à que o servidor montou).
// - `same`: partes iguais às da tela anterior; o navegador reaproveita as dele (o mesmo objeto, então o
//   React nem redesenha o que depende só delas).
// - `sightPatch` / `teamPatch`: só as linhas da visão do mapa / da memória do time que mudaram.
// - Visão ou memória do time ausentes (sem patch): continuam as últimas recebidas, como antes (be20).
export type SentView = Partial<PlayerView> & {
  same?: string[];
  sightPatch?: Record<number, string>;
  teamPatch?: Record<number, string>;
};

// O que já foi enviado a um jogador (no servidor).
export type DeltaMemory = { fields: Map<string, string>; sight?: string[]; team?: string[]; teamVersion?: number };

export const newDeltaMemory = (): DeltaMemory => ({ fields: new Map() });

const sameRows = (a: string[], b: string[]) => a === b || (a.length === b.length && a.every((row, y) => row === b[y]));

// Só as linhas que mudaram; null quando não compensa (sem a anterior, tamanho diferente ou metade mudou).
function rowPatch(rows: string[], last: string[] | undefined): Record<number, string> | null {
  if (!last || last.length !== rows.length) return null;
  const patch: Record<number, string> = {};
  let count = 0;
  for (let y = 0; y < rows.length; y++) {
    if (rows[y] === last[y]) continue;
    patch[y] = rows[y];
    if (++count > rows.length / 2) return null;
  }
  return patch;
}

// Servidor: o texto da mensagem com a tela em pedaços, ou null se nada mudou (não precisa enviar).
export function encodeView(view: PlayerView, memory: DeltaMemory): string | null {
  const parts: string[] = [];
  const same: string[] = [];
  const fields = new Map<string, string>();
  let changed = false;
  for (const [key, value] of Object.entries(view)) {
    if (value === undefined || key === "sightRows" || key === "teamRows") continue;
    const json = JSON.stringify(value);
    fields.set(key, json);
    if (memory.fields.get(key) === json) same.push(key);
    else {
      parts.push(`${JSON.stringify(key)}:${json}`);
      changed = true;
    }
  }
  for (const key of memory.fields.keys()) if (!fields.has(key)) changed = true;
  memory.fields = fields;
  if (view.sightRows && !(memory.sight && sameRows(view.sightRows, memory.sight))) {
    const patch = rowPatch(view.sightRows, memory.sight);
    parts.push(patch ? `"sightPatch":${JSON.stringify(patch)}` : `"sightRows":${JSON.stringify(view.sightRows)}`);
    memory.sight = view.sightRows;
    changed = true;
  }
  if (view.teamRows && view.teamVersion !== memory.teamVersion) {
    const patch = rowPatch(view.teamRows, memory.team);
    if (!patch || Object.keys(patch).length > 0) parts.push(patch ? `"teamPatch":${JSON.stringify(patch)}` : `"teamRows":${JSON.stringify(view.teamRows)}`);
    memory.team = view.teamRows;
    memory.teamVersion = view.teamVersion;
  }
  if (!changed) return null;
  if (same.length > 0) parts.push(`"same":${JSON.stringify(same)}`);
  return `{"type":"view","view":{${parts.join(",")}}}`;
}

function applyPatch(rows: string[], patch: Record<number, string>): string[] {
  const next = [...rows];
  for (const [y, row] of Object.entries(patch)) next[Number(y)] = row;
  return next;
}

// Navegador: a tela inteira, a partir dos pedaços e da tela anterior.
export function decodeView(sent: SentView, previous: PlayerView | null): PlayerView {
  const { same, sightPatch, teamPatch, ...rest } = sent;
  const view = rest as Record<string, unknown>;
  if (previous && same) for (const key of same) view[key] = (previous as Record<string, unknown>)[key];
  const merged = view as PlayerView;
  if (!merged.sightRows && previous?.sightRows) merged.sightRows = sightPatch ? applyPatch(previous.sightRows, sightPatch) : previous.sightRows;
  if (!merged.teamRows && previous?.teamRows && merged.teamVersion !== undefined) merged.teamRows = teamPatch ? applyPatch(previous.teamRows, teamPatch) : previous.teamRows;
  return merged;
}
