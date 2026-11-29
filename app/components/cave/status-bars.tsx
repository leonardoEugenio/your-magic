"use client";

import type { CSSProperties } from "react";
import sheet from "@/public/sprites/hud/status.json";
import { useWaitProgress } from "@/app/hooks/use-wait-progress";
import { MAX_HEALTH, type WeaponWait } from "@/app/types/cave";
import type { SlotView } from "@/app/types/weapon";

// Pixel art da skill pixel-art (be23): moldura em 3 partes, preenchimentos e ícones.
const SHEET_URL = "/sprites/hud/status.png";
const SCALE = 2;
const CAP_PX = 6 * SCALE;
const BAR_PX = 16 * SCALE;
const GAP_Y_PX = 4 * SCALE;
const GAP_H_PX = 8 * SCALE;

type FrameName = keyof typeof sheet.frames;

// Mostra um pedaço da folha esticado para caber no elemento (sem suavizar).
// `trimTop`/`height` recortam só uma faixa do quadro (usado no preenchimento).
function frameStyle(name: FrameName, trimTop = 0, height?: number): CSSProperties {
  const { x, y, w, h } = sheet.frames[name].frame;
  const shownH = height ?? h;
  const { w: sheetW, h: sheetH } = sheet.meta.size;
  return {
    backgroundImage: `url(${SHEET_URL})`,
    backgroundRepeat: "no-repeat",
    backgroundSize: `${(sheetW / w) * 100}% ${(sheetH / shownH) * 100}%`,
    backgroundPosition: `${(x / (sheetW - w)) * 100}% ${((y + trimTop) / (sheetH - shownH)) * 100}%`,
    imageRendering: "pixelated",
  };
}

type BarProps = {
  label: string;
  icon: FrameName;
  fill: FrameName;
  // Fração cheia da barra (0 a 1).
  fraction: number;
  now: number;
  max: number;
  // Texto dentro da barra e lido pelo leitor de tela.
  text: string;
  wait?: WeaponWait;
  dataAttr: string;
};

function Bar({ label, icon, fill, fraction, now, max, text, wait, dataAttr }: BarProps) {
  const progress = useWaitProgress(wait);
  return (
    <div className="flex min-w-0 items-center gap-1" data-bar={dataAttr}>
      <span aria-hidden="true" className="shrink-0" style={{ width: BAR_PX, height: BAR_PX, ...frameStyle(icon) }} />
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={now}
        aria-valuetext={text}
        data-waiting={progress ? "true" : undefined}
        className="relative min-w-0 flex-1"
        style={{ height: BAR_PX, filter: progress ? "grayscale(1) brightness(0.8)" : undefined }}
      >
        <div className="absolute inset-y-0 flex w-full">
          <span className="shrink-0" style={{ width: CAP_PX, ...frameStyle("moldura-esq") }} />
          <span className="min-w-0 flex-1" style={frameStyle("moldura-meio")} />
          <span className="shrink-0" style={{ width: CAP_PX, ...frameStyle("moldura-dir") }} />
        </div>
        <span className="absolute overflow-hidden" style={{ left: CAP_PX, right: CAP_PX, top: GAP_Y_PX, height: GAP_H_PX }}>
          <span
            data-part="fill"
            className="block h-full transition-[width] duration-150"
            style={{ width: `${fraction * 100}%`, ...frameStyle(fill, 4, 8) }}
          />
        </span>
        <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold leading-none text-white [text-shadow:1px_1px_0_#000]">
          {text}
        </span>
        {progress && (
          <svg
            aria-hidden="true"
            data-part="wait-border"
            data-wait-from={progress.startFraction}
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          >
            {/* Traço que contorna a borda no sentido horário, do canto de cima à esquerda. */}
            <rect
              key={`${progress.startFraction}-${progress.remainingMs}`}
              x="1"
              y="1"
              width="calc(100% - 2px)"
              height="calc(100% - 2px)"
              pathLength={100}
              fill="none"
              stroke="#e5e7eb"
              strokeWidth="2"
              strokeDasharray="100 100"
              className="wait-border"
              style={{ "--wait-from": 100 * (1 - progress.startFraction), animationDuration: `${progress.remainingMs}ms` } as CSSProperties}
            />
          </svg>
        )}
      </div>
    </div>
  );
}

type StatusBarsProps = {
  health: number;
  // Arma na mão (null quando não há).
  slot: SlotView | null;
  weaponWait?: WeaponWait;
};

// Faixa logo acima da barra de armas: vida com 2/3 da largura e munição com 1/3 (be23).
export function StatusBars({ health, slot, weaponWait }: StatusBarsProps) {
  // A vida pode ter casas decimais; a tela mostra arredondado para cima.
  const shownHealth = Math.ceil(Math.max(0, Math.min(MAX_HEALTH, health)));
  const hasAmmo = slot?.status === "pronta" && slot.ammo !== null && slot.ammoCapacity !== null;
  const ammo = hasAmmo ? slot.ammo : 1;
  const capacity = hasAmmo ? slot.ammoCapacity : 1;

  return (
    <div data-hud="status-bars" className="flex w-full max-w-xl flex-col gap-1">
      <div className="flex w-full gap-3">
        <div className="min-w-0 basis-2/3">
          <Bar label="Vida" icon="coracao" fill="vida" fraction={shownHealth / MAX_HEALTH} now={shownHealth} max={MAX_HEALTH} text={String(shownHealth)} dataAttr="health" />
        </div>
        <div className="min-w-0 basis-1/3">
          <Bar
            label="Munição"
            icon="municao-icone"
            fill="municao"
            fraction={capacity ? ammo / capacity : 1}
            now={ammo}
            max={capacity}
            text={hasAmmo ? `${ammo}/${capacity}` : "∞"}
            wait={weaponWait}
            dataAttr="ammo"
          />
        </div>
      </div>
      {hasAmmo && ammo === 0 && (
        <p role="alert" className="text-center text-sm font-semibold text-red-400">
          Sem munição: aperte R
        </p>
      )}
    </div>
  );
}
