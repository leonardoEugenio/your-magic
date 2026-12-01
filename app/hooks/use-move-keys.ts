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
// Teclas que abrem atalhos do navegador ou do sistema (e engolem o keyup do resto).
const SHORTCUT_KEYS = new Set(["alt", "meta", "control", "os"]);

// Com teclas seguradas, a intenção é reenviada neste ritmo; quem decide se o
// passo ou o golpe acontece é o servidor, pelos intervalos de cada ação.
export const HOLD_REPEAT_MS = 50;
// Quanto a soltada de uma tecla espera para ter certeza de que não foi a repetição do sistema.
const RELEASE_DELAY_MS = 12;

export type CaveControls = {
  // Movimento livre (be15): direção em cada eixo, -1, 0 ou 1.
  onMove: (dx: number, dy: number) => void;
  onAttack: () => void;
  onSelectSlot: (slot: number) => void;
  onCycleSlot: (delta: 1 | -1) => void;
  // Tecla R: recarrega a arma de distância (be08).
  onReload?: () => void;
  // Tecla F: perto da loja ou do armazém abre eles; senão detona os C4 plantados (be14).
  onDetonate?: () => void;
  // Tecla L: abre o catálogo da loja de qualquer lugar (só consulta longe dela).
  onCatalog?: () => void;
  // Tecla G: solta a bandeira (pique bandeira) ou o item da mão.
  onDrop?: () => void;
};

// A tecla física (a mesma no keydown e no keyup, com ou sem Shift); sem `code`, o caractere.
const keyId = (event: KeyboardEvent) => event.code || event.key.toLowerCase();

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

    // Teclas de andar seguradas, da mais antiga para a mais recente. Cada tecla física
    // conta à parte (W e a seta para cima juntas: soltar uma não solta a outra).
    let heldKeys: { id: string; direction: Direction }[] = [];
    let attackHeld = false;

    // Em cada eixo vale a tecla apertada por último: trocar de A para D sem soltar o A
    // vira para a direita na hora (antes as duas se anulavam e o boneco parava).
    function axis(negative: Direction, positive: Direction): number {
      const last = (direction: Direction) => heldKeys.findLastIndex((held) => held.direction === direction);
      if (last(negative) === last(positive)) return 0;
      return last(positive) > last(negative) ? 1 : -1;
    }
    function moveHeld() {
      const dx = axis("left", "right");
      const dy = axis("up", "down");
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
      // Um atalho do navegador ou do sistema pode engolir o keyup do que estava segurado.
      if (SHORTCUT_KEYS.has(event.key.toLowerCase())) return releaseAll();
      if (isTypingTarget(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
      const direction = DIRECTION_BY_KEY[event.key.toLowerCase()];

      if (direction || event.key === ATTACK_KEY) {
        // preventDefault também evita que o Espaço role a página.
        event.preventDefault();
        const id = keyId(event);
        // Apertou de novo antes de a soltada valer: era só a repetição do sistema.
        clearTimeout(releasing.get(id));
        releasing.delete(id);
        const known = direction ? heldKeys.some((held) => held.id === id) : attackHeld;
        // A repetição do navegador dá lugar ao ritmo próprio, mas uma tecla que repete e
        // não está na lista (o estado foi limpo) volta a valer — sem isso ela "morria".
        if (event.repeat && known) return;
        if (direction) heldKeys = [...heldKeys.filter((held) => held.id !== id), { id, direction }];
        else attackHeld = true;
        return direction ? moveHeld() : onAttack();
      }

      const { onReload, onDetonate, onDrop, onCatalog } = controlsRef.current;

      if (event.key.toLowerCase() === "g" && onDrop) {
        event.preventDefault();
        if (!event.repeat) onDrop();
        return;
      }

      if (event.key.toLowerCase() === "l" && onCatalog) {
        event.preventDefault();
        if (!event.repeat) onCatalog();
        return;
      }

      if (event.key.toLowerCase() === "r" && onReload) {
        event.preventDefault();
        if (!event.repeat) onReload();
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

    // O keyup não passa pela trava de modificadores: soltar a tecla sempre vale. A
    // soltada espera um instante: o Linux (X11) repete tecla como "soltou + apertou" no
    // mesmo momento, e sem a espera a tecla segurada parecia solta e parava de andar.
    const releasing = new Map<string, ReturnType<typeof setTimeout>>();
    function handleKeyUp(event: KeyboardEvent) {
      const id = keyId(event);
      if (event.key === ATTACK_KEY || event.code === "Space") attackHeld = false;
      clearTimeout(releasing.get(id));
      releasing.set(
        id,
        setTimeout(() => {
          releasing.delete(id);
          heldKeys = heldKeys.filter((held) => held.id !== id);
        }, RELEASE_DELAY_MS),
      );
    }

    // Trocar de aba ou de janela, abrir um menu ou usar um atalho solta tudo,
    // senão o boneco seguiria andando sem ninguém apertar nada.
    function releaseAll() {
      heldKeys = [];
      attackHeld = false;
      releasing.forEach((timer) => clearTimeout(timer));
      releasing.clear();
    }
    function handleVisibility() {
      if (document.hidden) releaseAll();
    }
    // O menu do botão direito engole o keyup de tudo o que estava segurado; no
    // jogo o botão direito é o golpe especial, então o menu nem abre.
    const blockMenu = (event: Event) => event.preventDefault();
    // Selecionar texto ou arrastar algo com o mouse (clicar rápido seleciona palavras)
    // começa um "arrastar e soltar" do navegador, que engole o keyup de todas as teclas.
    const blockDrag = (event: Event) => {
      if (!isTypingTarget(event.target)) event.preventDefault();
    };

    // Listener não passivo: só assim o preventDefault impede a página de rolar.
    function handleWheel(event: WheelEvent) {
      if (event.deltaY === 0) return;
      event.preventDefault();
      onCycleSlot(event.deltaY > 0 ? 1 : -1);
    }

    const repeat = setInterval(sendHeld, HOLD_REPEAT_MS);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp, { capture: true });
    window.addEventListener("blur", releaseAll);
    window.addEventListener("contextmenu", blockMenu);
    window.addEventListener("dragstart", blockDrag);
    window.addEventListener("selectstart", blockDrag);
    window.addEventListener("dragend", releaseAll);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      clearInterval(repeat);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp, { capture: true });
      window.removeEventListener("blur", releaseAll);
      window.removeEventListener("contextmenu", blockMenu);
      window.removeEventListener("dragstart", blockDrag);
      window.removeEventListener("selectstart", blockDrag);
      window.removeEventListener("dragend", releaseAll);
      releasing.forEach((timer) => clearTimeout(timer));
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("wheel", handleWheel);
    };
  }, [enabled]);
}
