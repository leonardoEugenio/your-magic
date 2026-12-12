"use client";

import { useEffect, useRef, useState } from "react";
import { stepCave } from "@/app/game/step-cave";
import { buildView } from "@/app/game/vision";
import type { SelfMotion } from "@/app/lib/self-prediction";
import { createSelfMotion, selfPosition } from "@/app/lib/self-prediction";
import { TICK_MS, type Scene, type Step } from "@/app/lib/tutorial/script";
import { createWorld, type World } from "@/app/lib/tutorial/world";
import type { PlayerView, Position } from "@/app/types/cave";

// Roda a mini-partida de um passo do tutorial no navegador: a cada tique faz as ações que venceram, avança
// o jogo e tira a mesma view que o servidor mandaria para quem assiste ("eu").

// Cada mini-partida é uma "partida" nova: a tela não mistura o mapa já visto de uma com a outra.
let rounds = 0;

export function buildStep(scene: Scene, step: Step): World {
  const world = createWorld(scene.center);
  scene.setup(world);
  step.setup?.(world);
  return world;
}

// `aiming` e `lookAngle`: o que a tela sabe do próprio jogador sem esperar a view.
export type Frame = { view: PlayerView; anchor: Position; aiming: boolean; lookAngle: number };

function frameOf(world: World, step: Step, round: number, now: number): Frame {
  const view = { ...buildView(world.cave, "eu", now), round };
  const me = world.player("eu");
  const anchor = typeof step.who === "string" ? { ...world.player(step.who).exact } : world.at(step.who[0], step.who[1]);
  return { view, anchor, aiming: me.aiming === true, lookAngle: me.lookAngle };
}

export function useTutorialArena(scene: Scene, step: Step) {
  const [state] = useState(() => {
    const world = buildStep(scene, step);
    rounds += 1;
    return { world, round: rounds, first: frameOf(world, step, rounds, Date.now()) };
  });
  const [frame, setFrame] = useState(state.first);
  // O próprio boneco e a câmera andam liso, como na partida (a previsão do navegador).
  const [selfMotion] = useState<SelfMotion>(createSelfMotion);
  const drawStart = useRef<number | null>(null);

  useEffect(() => {
    const { world, round } = state;
    const started = Date.now();
    const pending = [...(step.acts ?? [])].sort((a, b) => a.at - b.at);
    const tick = () => {
      const now = Date.now();
      while (pending.length > 0 && pending[0].at <= now - started) pending.shift()!.run(world, now);
      stepCave(world.cave, () => now);
      const me = world.player("eu");
      const clock = performance.now();
      const from = selfMotion.ready ? selfPosition(selfMotion, clock) : { ...me.exact };
      Object.assign(selfMotion, { ready: true, from, to: { ...me.exact }, since: clock });
      drawStart.current = me.drawingSince === undefined ? null : (drawStart.current ?? clock);
      setFrame(frameOf(world, step, round, now));
    };
    tick();
    const timer = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(timer);
  }, [state, step, selfMotion]);

  return { frame, selfMotion, drawStart };
}
