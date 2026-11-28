"use client";

import { useEffect } from "react";
import { WEAPON_TYPE_LABEL } from "@/app/components/cave/weapon-bar";
import { WeaponGlyph } from "@/app/components/cave/weapon-glyph";
import type { SlotView } from "@/app/types/weapon";

// Quanto tempo o cartão fica na tela antes de sumir sozinho.
export const REVEAL_DURATION_MS = 2500;

// Explosão de partículas do cartão (be10): duas ondas que saem do centro do cartão.
const PARTICLE_COLORS = ["#fbbf24", "#a855f7", "#f5f3ff", "#c4b5fd"];
const WAVES = [
  { count: 24, minDistance: 90, maxDistance: 170, delayMs: 0 },
  { count: 16, minDistance: 50, maxDistance: 110, delayMs: 120 },
];
export const PARTICLE_DURATION_MS = 900;

export type RevealParticle = { x: number; y: number; size: number; color: string; delayMs: number };

// Posição final (px a partir do centro), tamanho, cor e atraso de cada partícula.
// Sem sorteio: o "acaso" vem do índice, então o desenho é o mesmo a cada revelação.
export function revealParticles(): RevealParticle[] {
  return WAVES.flatMap((wave, waveIndex) =>
    Array.from({ length: wave.count }, (_, index) => {
      const angle = ((index + waveIndex * 0.5) / wave.count) * 2 * Math.PI;
      const spread = (index * 0.618) % 1;
      const distance = wave.minDistance + spread * (wave.maxDistance - wave.minDistance);
      return {
        x: Math.round(Math.cos(angle) * distance),
        y: Math.round(Math.sin(angle) * distance),
        size: 3 + ((index * 5) % 6),
        color: PARTICLE_COLORS[(index + waveIndex) % PARTICLE_COLORS.length],
        delayMs: wave.delayMs + (index % 3) * 40,
      };
    }),
  );
}

const PARTICLES = revealParticles();

type ForgeRevealProps = {
  slot: SlotView;
  onClose: () => void;
};

// Cartão da arma recém-criada, no centro da caverna (be10). Some sozinho ou ao
// ser clicado; fora do cartão os cliques e as teclas continuam indo para o jogo.
export function ForgeReveal({ slot, onClose }: ForgeRevealProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, REVEAL_DURATION_MS);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div role="status" aria-label="Arma criada" className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
      <button
        type="button"
        onClick={onClose}
        tabIndex={-1}
        className="forge-reveal pointer-events-auto flex w-60 flex-col items-center gap-1 border-4 border-cave-gold bg-cave-panel px-4 py-3 text-center text-violet-100 shadow-[0_0_0_2px_#1a1025,0_0_24px_#fbbf24]"
      >
        <span className="text-xs uppercase tracking-widest text-cave-gold">Arma criada!</span>
        <svg data-icon="weapon" viewBox="0 0 20 20" shapeRendering="crispEdges" aria-hidden="true" className="h-16 w-16">
          <WeaponGlyph handX={10} weapon={slot.name} weaponType={slot.weaponType} />
        </svg>
        <strong className="text-lg leading-tight">{slot.name}</strong>
        <span className="text-xs">Tipo: {WEAPON_TYPE_LABEL[slot.weaponType]}</span>
        <span className="text-sm font-semibold text-cave-gold">custa {slot.price} pontos de matéria</span>
      </button>
      <span aria-hidden="true" data-testid="reveal-particles" className="absolute left-1/2 top-1/2">
        {PARTICLES.map((particle, index) => (
          <span
            key={index}
            data-particle
            className="reveal-particle absolute left-0 top-0 rounded-full"
            style={
              {
                width: particle.size,
                height: particle.size,
                backgroundColor: particle.color,
                boxShadow: `0 0 6px ${particle.color}`,
                animationDelay: `${particle.delayMs}ms`,
                "--particle-x": `${particle.x}px`,
                "--particle-y": `${particle.y}px`,
              } as React.CSSProperties
            }
          />
        ))}
      </span>
    </div>
  );
}
