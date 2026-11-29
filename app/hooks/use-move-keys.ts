"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import type { Direction } from "@/app/types/cave";

const DIRECTION_BY_KEY: Record<string, Direction> = {
  w: "up",
  arrowup: "up",
  a: "left",
  arrowleft: "left",
  s: "down",
  arrowdown: "down",
  d: "right",
  arrowright: "right",
};

const ATTACK_KEY = " ";

// Com teclas seguradas, a intenção é reenviada neste ritmo; quem decide se o
// passo ou o golpe acontece é o servidor, pelos intervalos de cada ação.
export const HOLD_REPEAT_MS = 50;

export type CaveControls = {
  // Movimento livre (be15): direção em cada eixo, -1, 0 ou 1.
  onMove: (dx: number, dy: number) => void;
  onAttack: () => void;
  onSelectSlot: (slot: number) => void;
  onCycleSlot: (delta: 1 | -1) => void;
  // Tecla R: recarrega a arma de distância (be08).
  onReload?: () => void;
  // Tecla B: abre a loja · tecla F: detona os C4 plantados (be14).
  onOpenShop?: () => void;
  onDetonate?: () => void;
};

function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
}

// Teclado e mouse viram intenções: WASD/setas andam, Espaço bate, 1 a 9
// escolhem o espaço da barra e a rodinha passa para o próximo (baixo) ou o
// anterior (cima). O navegador só repete a última tecla apertada, então as
// teclas de andar e o Espaço são guardados enquanto estão seguradas e
// reenviados juntos — assim dá para andar e bater ao mesmo tempo.
//
// Os controles ficam num ref (be15): a página passa funções novas a cada
// redesenho, e se o efeito dependesse delas seria refeito a cada view do
// servidor — esquecendo as teclas seguradas (o boneco andava só 1 bloco).
export function useMoveKeys(enabled: boolean, controls: CaveControls) {
  const controlsRef = useRef(controls);
  useLayoutEffect(() => {
    controlsRef.current = controls;
  });

  useEffect(() => {
    if (!enabled) return;

    // Direções seguradas, da mais antiga para a mais recente (vale a última).
    let heldDirections: Direction[] = [];
    let attackHeld = false;

    // Soma das teclas seguradas: duas juntas andam na diagonal.
    function heldVector(): [number, number] {
      const has = (direction: Direction) => heldDirections.includes(direction);
      return [Number(has("right")) - Number(has("left")), Number(has("down")) - Number(has("up"))];
    }
    function moveHeld() {
      const [dx, dy] = heldVector();
      if (dx !== 0 || dy !== 0) controlsRef.current.onMove(dx, dy);
    }
    const onAttack = () => controlsRef.current.onAttack();
    const onSelectSlot = (slot: number) => controlsRef.current.onSelectSlot(slot);
    const onCycleSlot = (delta: 1 | -1) => controlsRef.current.onCycleSlot(delta);

    function sendHeld() {
      moveHeld();
      if (attackHeld) onAttack();
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (isTypingTarget(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
      const direction = DIRECTION_BY_KEY[event.key.toLowerCase()];

      if (direction || event.key === ATTACK_KEY) {
        // preventDefault também evita que o Espaço role a página.
        event.preventDefault();
        if (event.repeat) return; // a repetição do navegador dá lugar ao ritmo próprio
        if (direction) heldDirections = [...heldDirections.filter((held) => held !== direction), direction];
        else attackHeld = true;
        return direction ? moveHeld() : onAttack();
      }

      const { onReload, onOpenShop, onDetonate } = controlsRef.current;

      if (event.key.toLowerCase() === "r" && onReload) {
        event.preventDefault();
        if (!event.repeat) onReload();
        return;
      }

      if (event.key.toLowerCase() === "b" && onOpenShop) {
        event.preventDefault();
        if (!event.repeat) onOpenShop();
        return;
      }

      if (event.key.toLowerCase() === "f" && onDetonate) {
        event.preventDefault();
        if (!event.repeat) onDetonate();
        return;
      }

      if (/^[1-9]$/.test(event.key)) {
        event.preventDefault();
        onSelectSlot(Number(event.key) - 1);
      }
    }

    function handleKeyUp(event: KeyboardEvent) {
      const direction = DIRECTION_BY_KEY[event.key.toLowerCase()];
      if (direction) heldDirections = heldDirections.filter((held) => held !== direction);
      if (event.key === ATTACK_KEY) attackHeld = false;
    }

    // Trocar de aba ou de janela solta tudo, senão o boneco seguiria andando.
    function releaseAll() {
      heldDirections = [];
      attackHeld = false;
    }

    // Listener não passivo: só assim o preventDefault impede a página de rolar.
    function handleWheel(event: WheelEvent) {
      if (event.deltaY === 0) return;
      event.preventDefault();
      onCycleSlot(event.deltaY > 0 ? 1 : -1);
    }

    const repeat = setInterval(sendHeld, HOLD_REPEAT_MS);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", releaseAll);
    window.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      clearInterval(repeat);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", releaseAll);
      window.removeEventListener("wheel", handleWheel);
    };
  }, [enabled]);
}
