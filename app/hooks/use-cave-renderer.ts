"use client";

import { hitStopped } from "@/app/lib/hit-stop";
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { createCaveScene, type SceneInput } from "@/app/lib/cave-scene";
import type { Explored } from "@/app/lib/explored";
import { loadSprites } from "@/app/lib/sprites";
import { selfPosition, type SelfMotion } from "@/app/lib/self-prediction";
import { advance, createMover, setTarget, type Mover } from "@/app/lib/smooth-motion";
import { approachZoom, cellSize, centeredCamera, measure, placeDom, zoomFor, type Layout } from "@/app/lib/cave-layout";
import type { LaserAim } from "@/app/lib/aim-laser";
import { heldAimedInaccuracyOf, heldInaccuracyOf } from "@/app/lib/scope-view";
import { createQualityWatch } from "@/app/lib/quality";
import type { PlayerView } from "@/app/types/cave";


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
  selfMotion?: SelfMotion;
  // Para onde o próprio jogador mira (o boneco dele olha para lá, sem esperar o servidor).
  lookAngle?: number;
  // Mirando com luneta (botão direito): a tela se afasta e, na sniper e na pistola, aparece o laser.
  scope?: LaserAim;
  // Arco: quando o próprio jogador começou a puxar a corda (a animação é daqui, sem esperar o servidor).
  drawStart?: RefObject<number | null>;
};

export function useCaveRenderer({ host, frame, cameraLayer, view, explored, shadow, username, selfMotion, lookAngle = 0, scope, drawStart }: Options) {
  const input = useRef<SceneInput>({ view, explored, shadow });
  const camera = useRef<Mover>(createMover(view.origin.x, view.origin.y));
  const others = useRef(new Map<string, Mover>());
  const syncScene = useRef<(() => void) | null>(null);
  const aim = useRef(lookAngle);
  const scoped = useRef(scope);
  const zoom = useRef(1);
  // Tamanho da célula na última medida do laço de quadros (0 = ainda não mediu).
  const measuredCell = useRef(0);

  // Cada view nova: alvos novos para a câmera e para os outros jogadores.
  useLayoutEffect(() => {
    input.current = { view, explored, shadow };
    aim.current = lookAngle;
    scoped.current = scope;
    setTarget(camera.current, view.origin.x, view.origin.y);
    const seen = new Set<string>();
    for (const other of view.players) {
      if (other.username === username) continue;
      seen.add(other.username);
      const x = other.at?.x ?? view.origin.x + other.x;
      const y = other.at?.y ?? view.origin.y + other.y;
      const mover = others.current.get(other.username);
      if (mover) setTarget(mover, x, y);
      else others.current.set(other.username, createMover(x, y));
    }
    // Quem saiu da visão é esquecido; ao voltar, aparece direto no lugar.
    for (const name of others.current.keys()) if (!seen.has(name)) others.current.delete(name);
    // A medida guardada pelo laço: ler o tamanho aqui, logo depois de o React mexer na página, forçaria
    // o navegador a refazer o layout na hora a cada tela que chega.
    placeDom(measuredCell.current || cellSize(frame.current), cameraLayer.current, camera.current, others.current, zoom.current);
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
        // autoStart desligado: a tela só é desenhada quando algo muda (abaixo).
        await app.init({ resizeTo: hostElement, autoStart: false, backgroundAlpha: 0, antialias: false, autoDensity: true, resolution: window.devicePixelRatio || 1, preference: "webgl" });
      } catch {
        return; // navegador sem WebGL
      }
      if (cancelled) return app.destroy(true);
      app.canvas.dataset.caveCanvas = "";
      app.canvas.style.position = "absolute";
      app.canvas.style.inset = "0";
      hostElement.appendChild(app.canvas);

      // A arte em PNG tem que estar pronta antes da primeira pintura do mapa
      // (a célula pintada não é refeita sozinha); se falhar, vale o desenho de reserva.
      await loadSprites();
      if (cancelled) return app.destroy(true);
      const scene = createCaveScene(PIXI, app.stage);
      // Desenha só quando algo muda: parado, a caverna não custa nada (PC
      // fraco, notebook na bateria, navegador sem placa de vídeo).
      let dirty = true;
      let placed = "";
      let frameId = 0;
      syncScene.current = () => {
        scene.sync(input.current);
        dirty = true;
      };
      syncScene.current();
      destroy = () => {
        stopWatching();
        syncScene.current = null;
        cancelAnimationFrame(frameId);
        app.destroy(true, { children: true, texture: true, textureSource: true });
      };

      let layout: Layout | null = null;
      const remeasure = () => {
        layout = null;
      };
      const resized = new ResizeObserver(remeasure);
      for (const element of [hostElement, frame.current, frame.current?.parentElement]) if (element) resized.observe(element);
      window.addEventListener("resize", remeasure);
      const stopWatching = () => {
        resized.disconnect();
        window.removeEventListener("resize", remeasure);
      };

      // PC no limite: canvas em resolução 1 (os pixels da arte continuam nítidos).
      const watchQuality = createQualityWatch(() => {
        app.canvas.style.imageRendering = "pixelated";
        if (app.renderer.resolution > 1) app.renderer.resize(app.renderer.screen.width, app.renderer.screen.height, 1);
        remeasure();
        dirty = true;
      });
      let last = performance.now();
      const tick = (now: number) => {
        frameId = requestAnimationFrame(tick);
        // O horário do quadro pode vir antes do último lido: nunca anda para trás.
        const elapsed = Math.max(0, now - last);
        last = Math.max(last, now);
        // Pausa do acerto: a tela segura o mesmo quadro por um instante (só o desenho espera).
        if (hitStopped(now)) return;
        watchQuality(elapsed);
        advance(camera.current, elapsed);
        zoom.current = approachZoom(zoom.current, zoomFor(scoped.current), elapsed, scoped.current?.scope.zoomMs);
        // Movimento livre: a câmera segue a previsão do próprio boneco, que
        // fica no centro da janela (com a mira, a tela se afasta em volta dele).
        if (selfMotion?.ready) Object.assign(camera.current, centeredCamera(selfPosition(selfMotion, now), zoom.current));
        for (const mover of others.current.values()) advance(mover, elapsed);
        // Bonecos e bandeiras animam (quadro do corpo, arma, bandeira tremulando).
        const view = input.current.view;
        const self = selfMotion?.ready ? selfPosition(selfMotion, now) : (view.selfAt ?? null);
        const animated = scene.update(now, { self, others: others.current, lookAngle: aim.current, selfDrawSince: drawStart?.current }, scoped.current, heldInaccuracyOf(view), scoped.current && heldAimedInaccuracyOf(view));
        const frameElement = frame.current;
        if (!frameElement) return;
        // O canvas cobre a tela; a janela fica centralizada na área do jogo.
        // Medida só quando o tamanho muda: medir a cada quadro força o navegador
        // a refazer o layout da página logo depois de cada view.
        layout ??= measure(hostElement, frameElement);
        const { cell, left, top, width, height } = layout;
        measuredCell.current = cell;
        if (cell === 0) return;
        const where = [camera.current.x, camera.current.y, cell, zoom.current, left, top, width, height, ...[...others.current.values()].flatMap((m) => [m.x, m.y])].join();
        if (where === placed && !dirty && !animated) return;
        placed = where;
        dirty = false;
        scene.place(camera.current.x, camera.current.y, cell / zoom.current, left, top, app.renderer.resolution);
        placeDom(cell, cameraLayer.current, camera.current, others.current, zoom.current);
        app.render();
      };
      frameId = requestAnimationFrame(tick);
    })();

    return () => {
      cancelled = true;
      destroy();
    };
    // O laço lê tudo por refs: a cena é criada uma vez por montagem.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
