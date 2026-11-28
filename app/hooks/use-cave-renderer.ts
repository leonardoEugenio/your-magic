"use client";

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { createCaveScene, type SceneInput } from "@/app/lib/cave-scene";
import type { Explored } from "@/app/lib/explored";
import { advance, createMover, setTarget, type Mover } from "@/app/lib/smooth-motion";
import { VIEW_WIDTH, type PlayerView } from "@/app/types/cave";

// Desenho da caverna com PixiJS (WebGL) e o laço de quadros (be15). A cada
// quadro, na taxa do monitor, a câmera e os outros jogadores andam em
// velocidade constante até a última posição do servidor (smooth-motion). Os
// bonecos e projéteis da página são movidos direto pelo estilo, sem o React.

type Options = {
  host: RefObject<HTMLDivElement | null>;
  frame: RefObject<HTMLDivElement | null>;
  cameraLayer: RefObject<HTMLDivElement | null>;
  view: PlayerView;
  explored: Explored;
  shadow: boolean;
  username: string;
};

export function useCaveRenderer({ host, frame, cameraLayer, view, explored, shadow, username }: Options) {
  const input = useRef<SceneInput>({ view, explored, shadow });
  const camera = useRef<Mover>(createMover(view.origin.x, view.origin.y));
  const others = useRef(new Map<string, Mover>());
  const syncScene = useRef<(() => void) | null>(null);

  // Cada view nova: alvos novos para a câmera e para os outros jogadores.
  useLayoutEffect(() => {
    input.current = { view, explored, shadow };
    setTarget(camera.current, view.origin.x, view.origin.y);
    const seen = new Set<string>();
    for (const other of view.players) {
      if (other.username === username) continue;
      seen.add(other.username);
      const x = view.origin.x + other.x;
      const y = view.origin.y + other.y;
      const mover = others.current.get(other.username);
      if (mover) setTarget(mover, x, y);
      else others.current.set(other.username, createMover(x, y));
    }
    // Quem saiu da visão é esquecido; ao voltar, aparece direto no lugar.
    for (const name of others.current.keys()) if (!seen.has(name)) others.current.delete(name);
    placeDom(frame.current, cameraLayer.current, camera.current, others.current);
    syncScene.current?.();
  });

  useEffect(() => {
    const hostElement = host.current;
    if (!hostElement) return;
    let cancelled = false;
    let destroy = () => {};

    void (async () => {
      let PIXI: typeof import("pixi.js");
      try {
        PIXI = await import("pixi.js");
      } catch {
        return; // sem PixiJS (ambiente de teste): a página continua sem o desenho
      }
      const app = new PIXI.Application();
      try {
        await app.init({ resizeTo: hostElement, backgroundAlpha: 0, antialias: false, autoDensity: true, resolution: window.devicePixelRatio || 1, preference: "webgl" });
      } catch {
        return; // navegador sem WebGL
      }
      if (cancelled) return app.destroy(true);
      app.canvas.dataset.caveCanvas = "";
      app.canvas.style.position = "absolute";
      app.canvas.style.inset = "0";
      hostElement.appendChild(app.canvas);

      const scene = createCaveScene(PIXI, app.stage);
      syncScene.current = () => scene.sync(input.current);
      syncScene.current();
      destroy = () => {
        syncScene.current = null;
        app.destroy(true, { children: true, texture: true, textureSource: true });
      };

      app.ticker.add((ticker) => {
        advance(camera.current, ticker.deltaMS);
        for (const mover of others.current.values()) advance(mover, ticker.deltaMS);
        const frameElement = frame.current;
        const cell = cellSize(frameElement);
        if (frameElement && cell > 0) {
          // O canvas cobre a tela; a janela fica centralizada na área do jogo.
          const hostBox = hostElement.getBoundingClientRect();
          const frameBox = frameElement.getBoundingClientRect();
          scene.place(camera.current.x, camera.current.y, cell, frameBox.left - hostBox.left, frameBox.top - hostBox.top, app.renderer.resolution);
        }
        placeDom(frameElement, cameraLayer.current, camera.current, others.current);
      });
    })();

    return () => {
      cancelled = true;
      destroy();
    };
    // O laço lê tudo por refs: a cena é criada uma vez por montagem.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

// Posição na tela da camada da câmera e de cada outro boneco.
function placeDom(frame: HTMLElement | null, layer: HTMLElement | null, camera: Mover, others: Map<string, Mover>) {
  const cell = cellSize(frame);
  if (!layer || cell === 0) return;
  layer.style.transform = `translate3d(${-camera.x * cell}px, ${-camera.y * cell}px, 0)`;
  for (const element of layer.querySelectorAll<HTMLElement>("[data-sprite-of]")) {
    const mover = others.get(element.dataset.spriteOf ?? "");
    if (mover) element.style.transform = `translate3d(${mover.x * cell}px, ${mover.y * cell}px, 0)`;
  }
}

function cellSize(frame: HTMLElement | null): number {
  return frame ? frame.clientWidth / VIEW_WIDTH : 0;
}
