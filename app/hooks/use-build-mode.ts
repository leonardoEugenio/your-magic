"use client";

import { useEffect, useState } from "react";
import { inFrontOfDoor, inRoom } from "@/app/game/house-area";
import { selfPosition, type SelfMotion } from "@/app/lib/self-prediction";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView } from "@/app/types/cave";
import { BUILD_REACH, inBuildArea, MENU_BUILD_TYPES, isWallPiece, STRUCTURES, TOWER_DIRECTIONS, TOWER_STEP, type BuildableType, type TowerDirection } from "@/app/types/structure";

// Modo construção (fase A): C liga e desliga, Esc sai, 1 a N escolhem a peça
// (sem trocar a arma enquanto o modo está ligado). O mouse aponta a célula.

const CENTER_X = Math.floor(VIEW_WIDTH / 2);
const CENTER_Y = Math.floor(VIEW_HEIGHT / 2);

export type Cell = { x: number; y: number };

const isTyping = (target: EventTarget | null) => target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;

// O que o modo construção entrega (o retorno de useBuildMode).
export type BuildMode = ReturnType<typeof useBuildMode>;

export function useBuildMode(enabled: boolean) {
  const [active, setActive] = useState(false);
  const [item, setItem] = useState<BuildableType>("muro");
  const [hover, setHover] = useState<Cell | null>(null);
  // Para que lado a Torre de Vigia se estende a partir da entrada (R gira).
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    // Fase de captura: chega antes do teclado do jogo, que trocaria a arma.
    function onKey(event: KeyboardEvent) {
      if (isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key.toLowerCase();
      // Sair do modo também desfaz a escolha do armazém (ele só entra no modo pela loja).
      if (key === "c" && !event.repeat) {
        setActive((on) => !on);
        setItem((current) => (current === "armazem" ? "muro" : current));
      } else if (key === "escape") {
        setActive(false);
        setItem((current) => (current === "armazem" ? "muro" : current));
      }
      else if (key === "r" && !event.repeat) {
        // Com o modo ligado, R gira a torre (e não recarrega a arma).
        let consumed = false;
        setActive((on) => {
          consumed = on;
          return on;
        });
        if (consumed) {
          setTurn((current) => (current + 1) % TOWER_DIRECTIONS.length);
          event.stopImmediatePropagation();
        }
      }
      else if (/^[1-9]$/.test(key) && MENU_BUILD_TYPES[Number(key) - 1]) {
        let consumed = false;
        setActive((on) => {
          if (on) setItem(MENU_BUILD_TYPES[Number(key) - 1]);
          consumed = on;
          return on;
        });
        if (consumed) event.stopImmediatePropagation();
      }
    }
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [enabled]);

  // Compra do armazém na loja: o modo liga já com ele na mão (o preço sai ao colocar).
  const placeWarehouse = () => {
    setItem("armazem");
    setActive(true);
  };
  // Colocou (ou desistiu): sai do modo.
  const stop = () => {
    setActive(false);
    setItem((current) => (current === "armazem" ? "muro" : current));
  };

  return { active: active && enabled, item, setItem, hover, setHover, direction: TOWER_DIRECTIONS[turn], placeWarehouse, stop };
}

// Célula do mapa sob o mouse. A câmera segue o próprio boneco (no centro).
// `frame`: o quadro do jogo (a célula vem do tamanho dele); o mouse pode estar em qualquer lugar da tela.
export function cellUnderMouse(event: { clientX: number; clientY: number }, view: PlayerView, motion: SelfMotion | undefined, frame: HTMLElement | null): Cell {
  const box = (frame ?? document.body).getBoundingClientRect();
  const cell = box.width / VIEW_WIDTH;
  const self = motion?.ready ? selfPosition(motion, performance.now()) : { x: view.origin.x + CENTER_X, y: view.origin.y + CENTER_Y };
  return {
    x: Math.floor((event.clientX - box.left) / cell + self.x - CENTER_X),
    y: Math.floor((event.clientY - box.top) / cell + self.y - CENTER_Y),
  };
}

// As células que a peça ocupa: uma, ou duas na torre (a entrada e a plataforma).
export function buildCells(item: BuildableType, at: Cell, direction: TowerDirection): Cell[] {
  if (item !== "torre") return [at];
  const step = TOWER_STEP[direction];
  return [at, { x: at.x + step.x, y: at.y + step.y }];
}

// Dá para construir aqui? Mesma conta do servidor; quem decide é ele.
export function canBuildAt(view: PlayerView, item: BuildableType, at: Cell, motion?: SelfMotion, direction: TowerDirection = "right"): boolean {
  const self = motion?.ready ? selfPosition(motion, performance.now()) : view.selfAt;
  const { base } = view;
  if (!self || !base) return false;
  // Do telhado não se constrói.
  if (view.selfFloor === 1) return false;
  // Cheat "construir sem limites": só conta o chão livre.
  const free = view.cheats?.includes("freeBuild") === true;
  const cellFree = (cell: Cell) =>
    view.rows[cell.y - view.origin.y]?.[cell.x - view.origin.x] === "." &&
    !(view.structures ?? []).some((s) => view.origin.x + s.x === cell.x && view.origin.y + s.y === cell.y);
  const warehouse = item === "armazem";
  const cellOk = (cell: Cell) => {
    // Dentro do cômodo só o armazém, e nunca na bandeira nem na frente da porta.
    if (!warehouse && (view.houses ?? []).some((house) => inRoom(house, cell.x, cell.y))) return false;
    if (warehouse && ((view.houses ?? []).some((house) => inFrontOfDoor(house, cell.x, cell.y)) || (cell.x === base.x && cell.y === base.y))) return false;
    if (!free && !inBuildArea(base, cell.x, cell.y, base.radius)) return false;
    if (!free && Math.hypot(cell.x - self.x, cell.y - self.y) > BUILD_REACH) return false;
    return cellFree(cell);
  };
  const cells = buildCells(item, at, direction);
  // A torre fica no lugar de um muro, não atrás dele.
  if (item === "torre") {
    const step = TOWER_STEP[direction];
    const behind = { x: cells[1].x + step.x, y: cells[1].y + step.y };
    const there = (view.structures ?? []).find((s) => view.origin.x + s.x === behind.x && view.origin.y + s.y === behind.y);
    if (there && isWallPiece(there.type)) return false;
  }
  const { cost, industrialCost = 0 } = STRUCTURES[item];
  // O armazém sai dos materiais do jogador; as outras peças, do armazém do time (sem armazém, não se constrói).
  const stock = warehouse ? { points: view.points, industrial: view.industrial ?? 0 } : view.warehouse;
  return cells.every(cellOk) && (free || (stock !== undefined && stock.points >= cost && stock.industrial >= industrialCost));
}
