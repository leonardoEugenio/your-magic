import type { LaserAim } from "@/app/lib/aim-laser";
import type { Mover } from "@/app/lib/smooth-motion";
import { VIEW_HEIGHT, VIEW_WIDTH } from "@/app/types/cave";

// Medidas da janela da caverna na tela, para o laço de quadros (use-cave-renderer).

// Posição na tela da camada da câmera e de cada outro boneco.
// `cell`: px por célula (da medida guardada: ler o tamanho aqui forçaria o layout).
// `zoom` (mira com luneta): a tela mostra `zoom` vezes mais células, então tudo
// o que é HTML (nomes, vidas, tiros) encolhe junto, e o próprio boneco também.
export function placeDom(cell: number, layer: HTMLElement | null, camera: Mover, others: Map<string, Mover>, zoom = 1) {
  if (!layer || cell === 0) return;
  const shrink = zoom === 1 ? "" : ` scale(${1 / zoom})`;
  layer.style.transform = `translate3d(${(-camera.x * cell) / zoom}px, ${(-camera.y * cell) / zoom}px, 0)${shrink}`;
  const selfSlot = layer.parentElement?.querySelector<HTMLElement>("[data-self-slot]");
  if (selfSlot) selfSlot.style.transform = shrink;
  for (const element of layer.querySelectorAll<HTMLElement>("[data-sprite-of]")) {
    const mover = others.get(element.dataset.spriteOf ?? "");
    if (mover) element.style.transform = `translate3d(${mover.x * cell}px, ${mover.y * cell}px, 0)`;
  }
}

export type Layout = { cell: number; left: number; top: number; width: number; height: number };

export function measure(host: HTMLElement, frame: HTMLElement): Layout {
  const hostBox = host.getBoundingClientRect();
  const frameBox = frame.getBoundingClientRect();
  return { cell: cellSize(frame), left: frameBox.left - hostBox.left, top: frameBox.top - hostBox.top, width: hostBox.width, height: hostBox.height };
}

export function cellSize(frame: HTMLElement | null): number {
  return frame ? frame.clientWidth / VIEW_WIDTH : 0;
}

// Mira com luneta: quantas vezes mais células a tela mostra (1 = sem mira).
export function zoomFor(aim: LaserAim | undefined): number {
  return aim ? (VIEW_WIDTH + 2 * aim.scope.cells) / VIEW_WIDTH : 1;
}

// O zoom vai até o alvo aos poucos, em uns 300 ms, sem tranco. A mira pode
// pedir outro tempo para se afastar: a da sniper é mais lenta.
const ZOOM_MS = 300;
export function approachZoom(current: number, target: number, elapsed: number, ms = ZOOM_MS): number {
  const next = current + (target - current) * Math.min(1, elapsed / ms);
  return Math.abs(target - next) < 0.002 ? target : next;
}

// Câmera (canto de cima e da esquerda, em células) com o próprio boneco no meio da tela.
export function centeredCamera(self: { x: number; y: number }, zoom: number): { x: number; y: number } {
  return { x: self.x + 0.5 - (VIEW_WIDTH * zoom) / 2, y: self.y + 0.5 - (VIEW_HEIGHT * zoom) / 2 };
}
