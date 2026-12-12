import type { PlayerView } from "@/app/types/cave";

// A tela de cada jogador vai pela rede só com o que mudou desde a última enviada a ele (só rede: a tela
// remontada no navegador é igual à que o servidor montou).
// - `same`: partes iguais às da tela anterior; o navegador reaproveita as dele (o mesmo objeto, então o
//   React nem redesenha o que depende só delas).
// - `sightPatch` / `memoryPatch`: só as linhas da visão do mapa / da memória do mapa que mudaram.
// - Visão ou memória do mapa ausentes (sem patch): continuam as últimas recebidas, como antes (be20).
export type SentView = Partial<PlayerView> & {
  same?: string[];
  sightPatch?: Record<number, string>;
  memoryPatch?: Record<number, string>;
};

// O que já foi enviado a um jogador (no servidor). `lastText`: a última tela inteira (formato antigo).
export type DeltaMemory = { fields: Map<string, string>; sight?: string[]; explored?: string[]; memoryVersion?: number; lastText?: string };

// O navegador que sabe remontar a tela em pedaços pede o formato novo ao conectar (`?v=2`). Quem não pede
// (uma aba aberta com o código anterior, durante um deploy) continua recebendo a tela inteira.
const VIEW_DELTA_QUERY = "v=2";
export const withViewDelta = (url: string) => `${url}${url.includes("?") ? "&" : "?"}${VIEW_DELTA_QUERY}`;
export const acceptsViewDelta = (url: string | undefined) => new RegExp(`[?&]${VIEW_DELTA_QUERY}(&|$)`).test(url ?? "");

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
    if (value === undefined || key === "sightRows" || key === "memoryRows") continue;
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
  if (view.memoryRows && view.memoryVersion !== memory.memoryVersion) {
    const patch = rowPatch(view.memoryRows, memory.explored);
    if (!patch || Object.keys(patch).length > 0) parts.push(patch ? `"memoryPatch":${JSON.stringify(patch)}` : `"memoryRows":${JSON.stringify(view.memoryRows)}`);
    memory.explored = view.memoryRows;
    memory.memoryVersion = view.memoryVersion;
  }
  if (!changed) return null;
  if (same.length > 0) parts.push(`"same":${JSON.stringify(same)}`);
  return `{"type":"view","view":{${parts.join(",")}}}`;
}

// Servidor, formato antigo (be20): a tela inteira, sem a visão do mapa quando ela não mudou e sem a memória
// do time quando a versão é a mesma; null se o texto é igual ao da última enviada.
export function encodeFullView(view: PlayerView, memory: DeltaMemory): string | null {
  const sameSight = view.sightRows !== undefined && memory.sight !== undefined && sameRows(view.sightRows, memory.sight);
  const sameMemory = view.memoryVersion !== undefined && memory.memoryVersion === view.memoryVersion;
  const text = JSON.stringify({ type: "view", view: { ...view, ...(sameSight && { sightRows: undefined }), ...(sameMemory && { memoryRows: undefined }) } });
  if (view.sightRows) memory.sight = view.sightRows;
  if (view.memoryVersion !== undefined) memory.memoryVersion = view.memoryVersion;
  if (text === memory.lastText) return null;
  memory.lastText = text;
  return text;
}

function applyPatch(rows: string[], patch: Record<number, string>): string[] {
  const next = [...rows];
  for (const [y, row] of Object.entries(patch)) next[Number(y)] = row;
  return next;
}

// Navegador: a tela inteira, a partir dos pedaços e da tela anterior.
export function decodeView(sent: SentView, previous: PlayerView | null): PlayerView {
  const { same, sightPatch, memoryPatch, ...rest } = sent;
  const view = rest as Record<string, unknown>;
  if (previous && same) for (const key of same) view[key] = (previous as Record<string, unknown>)[key];
  const merged = view as PlayerView;
  if (!merged.sightRows && previous?.sightRows) merged.sightRows = sightPatch ? applyPatch(previous.sightRows, sightPatch) : previous.sightRows;
  if (!merged.memoryRows && previous?.memoryRows && merged.memoryVersion !== undefined) merged.memoryRows = memoryPatch ? applyPatch(previous.memoryRows, memoryPatch) : previous.memoryRows;
  return merged;
}
