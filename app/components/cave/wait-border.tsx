"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { WaitProgress } from "@/app/hooks/use-wait-progress";

// Traço da espera (be23, AC-266): contorna a borda da barra no sentido horário,
// a partir do canto de cima à esquerda, e completa a volta quando a espera
// acaba. O tracejado é calculado em pixels a partir do tamanho medido da barra
// (perímetro), sem depender de `pathLength` do SVG.
const INSET = 1;

export function WaitBorder({ progress }: { progress: WaitProgress }) {
  const svg = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const element = svg.current;
    if (!element) return;
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      setSize((current) => (current.width === width && current.height === height ? current : { width, height }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const width = Math.max(0, size.width - 2 * INSET);
  const height = Math.max(0, size.height - 2 * INSET);
  const perimeter = 2 * (width + height);
  const from = perimeter * (1 - progress.startFraction);
  return (
    <svg ref={svg} aria-hidden="true" data-part="wait-border" data-wait-from={progress.startFraction} className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
      <rect
        // Recomeça a animação a cada espera nova (ou quando a barra muda de tamanho).
        key={`${progress.startFraction}-${progress.remainingMs}-${perimeter}`}
        x={INSET}
        y={INSET}
        width={width}
        height={height}
        className="wait-border"
        style={{ strokeDasharray: `${perimeter} ${perimeter}`, "--wait-from": `${from}px`, animationDuration: `${progress.remainingMs}ms` } as CSSProperties}
      />
    </svg>
  );
}
