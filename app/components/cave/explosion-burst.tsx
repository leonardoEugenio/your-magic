"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { VisibleExplosion } from "@/app/types/cave";

// Explosão a até 5 células do jogador treme a tela por 400 ms (ASM-101).
export const SHAKE_DISTANCE = 5;
const SHAKE_MS = 400;

type Kind = "fire" | "smoke" | "rock";
type Particle = { key: string; x: number; y: number; size: number; color: string; kind: Kind; delay: number };

// Cada tipo: cores, quantidade, giro inicial, alcance relativo e classe CSS.
const KINDS: Record<Kind, { colors: string[]; count: number; turn: number; reach: number; className: string }> = {
  fire: { colors: ["#fde68a", "#fbbf24", "#f97316", "#ef4444"], count: 24, turn: 0, reach: 1, className: "explosion-particle rounded-full" },
  smoke: { colors: ["#6b7280", "#4b5563", "#9ca3af"], count: 12, turn: 0.4, reach: 0.8, className: "explosion-smoke rounded-full" },
  rock: { colors: ["#78716c", "#57534e", "#a8a29e"], count: 12, turn: 0.2, reach: 1, className: "explosion-rock" },
};

function sizeOf(kind: Kind, i: number): number {
  if (kind === "smoke") return 0.7;
  if (kind === "rock") return 0.25;
  return 0.35 + (i % 3) * 0.1;
}

// Espalhamento fixo (sem aleatório): mesmo desenho a cada explosão, ângulos
// em volta do centro e distâncias entre 55% e 100% do raio.
function particlesFor(radius: number): Particle[] {
  const particles: Particle[] = [];
  let i = 0;
  for (const kind of Object.keys(KINDS) as Kind[]) {
    const { colors, count, turn, reach } = KINDS[kind];
    for (let index = 0; index < count; index++, i++) {
      const angle = (index / count) * Math.PI * 2 + turn;
      const distance = radius * (0.55 + ((i * 37) % 10) / 22) * reach;
      particles.push({
        key: `${kind}${index}`,
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
        size: sizeOf(kind, i),
        color: colors[index % colors.length],
        kind,
        delay: kind === "smoke" ? 80 : (i % 4) * 15,
      });
    }
  }
  return particles;
}

const cells = (n: number) => `calc(var(--cell) * ${n})`;

// Explosão de C4 (be15): clarão que cresce até o raio, fagulhas de fogo e
// fumaça espalhando a partir da célula. Some sozinha em 600 ms (só CSS).
// `left`/`top` em células do mapa: quem chama posiciona dentro da câmera.
export function ExplosionBurst({ explosion, left, top }: { explosion: VisibleExplosion; left: number; top: number }) {
  return (
    <div
      data-explosion={explosion.id}
      data-radius={explosion.radius}
      aria-hidden="true"
      className="pointer-events-none absolute z-10"
      style={{ left: cells(left), top: cells(top), width: "var(--cell)", height: "var(--cell)" }}
    >
      <span
        data-part="explosion-flash"
        className="explosion-flash absolute left-1/2 top-1/2 rounded-full"
        style={{ width: cells(explosion.radius * 2 + 1), height: cells(explosion.radius * 2 + 1) }}
      />
      {particlesFor(explosion.radius).map((particle) => (
        <span
          key={particle.key}
          data-part="explosion-particle"
          data-smoke={particle.kind === "smoke" ? "true" : undefined}
          data-kind={particle.kind}
          className={`absolute left-1/2 top-1/2 ${KINDS[particle.kind].className}`}
          style={
            {
              width: cells(particle.size),
              height: cells(particle.size),
              background: particle.color,
              animationDelay: `${particle.delay}ms`,
              "--particle-x": cells(particle.x),
              "--particle-y": cells(particle.y),
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

// Liga o tremor quando chega uma explosão nova perto do jogador (`center` =
// célula dele na view). Cada explosão só treme a tela uma vez.
export function useExplosionShake(explosions: readonly VisibleExplosion[], center: { x: number; y: number }): boolean {
  const [shaking, setShaking] = useState(false);
  const seen = useRef(new Set<number>());

  useEffect(() => {
    const fresh = explosions.filter((explosion) => !seen.current.has(explosion.id));
    for (const explosion of fresh) seen.current.add(explosion.id);
    const near = fresh.some((explosion) => Math.hypot(explosion.x - center.x, explosion.y - center.y) <= SHAKE_DISTANCE);
    if (!near) return;
    setShaking(true);
    const timer = setTimeout(() => setShaking(false), SHAKE_MS);
    return () => clearTimeout(timer);
  }, [explosions, center.x, center.y]);

  return shaking;
}
