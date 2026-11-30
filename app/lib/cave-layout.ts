import type { Mover } from "@/app/lib/smooth-motion";
import { VIEW_WIDTH } from "@/app/types/cave";

// Medidas da janela da caverna na tela, para o laço de quadros (use-cave-renderer).

// Posição na tela da camada da câmera e de cada outro boneco.
// `cell`: px por célula (da medida guardada: ler o tamanho aqui forçaria o layout).
export function placeDom(cell: number, layer: HTMLElement | null, camera: Mover, others: Map<string, Mover>) {
  if (!layer || cell === 0) return;
  layer.style.transform = `translate3d(${-camera.x * cell}px, ${-camera.y * cell}px, 0)`;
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
