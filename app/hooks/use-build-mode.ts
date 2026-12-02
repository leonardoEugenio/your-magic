"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { playLocalSound } from "@/app/lib/sound-player";
import { inFrontOfDoor, inRoom } from "@/app/game/house-area";
import { selfPosition, type SelfMotion } from "@/app/lib/self-prediction";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView } from "@/app/types/cave";
import { BUILD_REACH, inBuildArea, MENU_BUILD_TYPES, isWallPiece, STRUCTURES, TOWER_DIRECTIONS, TOWER_STEP, type BuildableType, type TowerDirection } from "@/app/types/structure";

// Modo construção com a roda (be44): C abre a roda com as peças; clicar numa peça ou apertar o número
// dela liga o modo com essa peça (constrói até trocar ou sair). Com o modo ligado: segurar C abre a roda
// de novo para trocar, um toque rápido em C (menos de 250 ms) sai, Esc sai, R gira a torre e o número de
// um espaço da barra com item sai do modo e deixa a arma ir para a mão. O mouse aponta a célula.

const CENTER_X = Math.floor(VIEW_WIDTH / 2);
const CENTER_Y = Math.floor(VIEW_HEIGHT / 2);
// Soltar C antes disso é um toque rápido (ASM-310).
export const TAP_MS = 250;

export type Cell = { x: number; y: number };

const isTyping = (target: EventTarget | null) => target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
const notWarehouse = (current: BuildableType): BuildableType => (current === "armazem" ? "muro" : current);

// O que o modo construção entrega (o retorno de useBuildMode).
export type BuildMode = ReturnType<typeof useBuildMode>;

// `slots`: a barra de itens (o número de um espaço com item sai do modo, AC-444).
export function useBuildMode(enabled: boolean, slots: readonly unknown[] = []) {
  const [active, setActiveState] = useState(false);
  const [wheelOpen, setWheelState] = useState(false);
  const [item, setItem] = useState<BuildableType>("muro");
  const [hover, setHover] = useState<Cell | null>(null);
  // Para que lado a Torre de Vigia se estende a partir da entrada (R gira).
  const [turn, setTurn] = useState(0);
  // Cópias para os ouvintes do teclado lerem o valor atual; `press` guarda o último C apertado.
  const now = useRef({ active: false, wheel: false, slots });
  const press = useRef({ at: 0, wasActive: false });

  const setActive = (on: boolean) => {
    now.current.active = on;
    setActiveState(on);
    // Sair do modo também desfaz a escolha do armazém (ele só entra no modo pela loja).
    if (!on) setItem(notWarehouse);
  };
  const setWheel = (open: boolean) => {
    now.current.wheel = open;
    setWheelState(open);
  };
  // A roda fecha sem escolher (C, X, Esc, clique fora); `leave` também desliga o modo.
  const closeWheel = (leave: boolean) => {
    setWheel(false);
    if (leave) setActive(false);
    playLocalSound("roda-fecha");
  };
  // Escolheu uma peça na roda: o modo liga com ela.
  const pick = (type: BuildableType) => {
    setItem(type);
    setActive(true);
    setWheel(false);
    playLocalSound("roda-escolhe");
  };
  const actions = useRef({ closeWheel, pick, setActive, setWheel });
  useLayoutEffect(() => {
    now.current.slots = slots;
    actions.current = { closeWheel, pick, setActive, setWheel };
  });

  useEffect(() => {
    if (!enabled) return;
    // Fase de captura: chega antes do teclado do jogo, que trocaria a arma.
    function onKeyDown(event: KeyboardEvent) {
      if (isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
      const { active: on, wheel, slots: bar } = now.current;
      const act = actions.current;
      const key = event.key.toLowerCase();
      if (key === "c") {
        if (event.repeat) return;
        if (wheel) return act.closeWheel(false);
        press.current = { at: performance.now(), wasActive: on };
        act.setWheel(true);
      } else if (key === "escape") {
        if (wheel) act.closeWheel(true);
        else if (on) act.setActive(false);
      } else if (key === "r" && on && !wheel && !event.repeat) {
        // Com o modo ligado, R gira a torre (e não recarrega a arma).
        setTurn((current) => (current + 1) % TOWER_DIRECTIONS.length);
        event.stopImmediatePropagation();
      } else if (/^[1-9]$/.test(key)) {
        const index = Number(key) - 1;
        if (wheel) {
          if (MENU_BUILD_TYPES[index]) act.pick(MENU_BUILD_TYPES[index]);
          event.stopImmediatePropagation();
        } else if (on) {
          // Espaço com item: sai do modo e a arma vai para a mão. Vazio: fica no modo.
          if (bar[index]) act.setActive(false);
          else event.stopImmediatePropagation();
        }
      }
    }
    // Toque rápido em C com o modo ligado: fecha a roda e sai do modo.
    function onKeyUp(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "c" || !now.current.wheel) return;
      const { at, wasActive } = press.current;
      if (wasActive && performance.now() - at < TAP_MS) actions.current.closeWheel(true);
    }
    window.addEventListener("keydown", onKeyDown, { capture: true });
    window.addEventListener("keyup", onKeyUp, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      window.removeEventListener("keyup", onKeyUp, { capture: true });
    };
  }, [enabled]);

  // Compra do armazém na loja: o modo liga já com ele na mão (o preço sai ao colocar).
  const placeWarehouse = () => {
    setItem("armazem");
    setActive(true);
  };
  // Colocou (ou desistiu): sai do modo.
  const stop = () => setActive(false);

  return {
    active: active && enabled,
    wheelOpen: wheelOpen && enabled,
    item,
    setItem,
    pick,
    closeWheel,
    hover,
    setHover,
    direction: TOWER_DIRECTIONS[turn],
    placeWarehouse,
    stop,
  };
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
