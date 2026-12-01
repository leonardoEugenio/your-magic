"use client";

import type { CSSProperties } from "react";
import sheet from "@/public/sprites/hud/status.json";
import { WaitBorder } from "@/app/components/cave/wait-border";
import { useWaitProgress } from "@/app/hooks/use-wait-progress";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { MAX_HEALTH, type WeaponWait } from "@/app/types/cave";
import { AMMO_KINDS, AMMO_LABEL, emptyAmmo, type AmmoKind } from "@/app/types/resources";
import type { SlotView } from "@/app/types/weapon";

// Pixel art da skill pixel-art (be23): moldura em 3 partes, preenchimentos e ícones.
const SHEET_URL = "/sprites/hud/status.png";
const SCALE = 2;
const CAP_PX = 6 * SCALE;
// O vão escuro começa 2 px dentro da ponta da moldura: o preenchimento vai de ponta a ponta dele.
const GAP_X_PX = 2 * SCALE;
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
  // Ocupa o espaço que sobra ao lado de outro item (a reserva de munição).
  grow?: boolean;
};

function Bar({ label, icon, fill, fraction, now, max, text, wait, dataAttr, grow = false }: BarProps) {
  const progress = useWaitProgress(wait);
  return (
    <div className={`flex min-w-0 items-center gap-1 ${grow ? "flex-1" : ""}`} data-bar={dataAttr}>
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
        <span className="absolute overflow-hidden" style={{ left: GAP_X_PX, right: GAP_X_PX, top: GAP_Y_PX, height: GAP_H_PX }}>
          <span
            data-part="fill"
            className="block h-full transition-[width] duration-150"
            style={{ width: `${fraction * 100}%`, ...frameStyle(fill, 4, 8) }}
          />
        </span>
        <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold leading-none text-white [text-shadow:1px_1px_0_#000]">
          {text}
        </span>
        {progress && <WaitBorder progress={progress} />}
      </div>
    </div>
  );
}

type StatusBarsProps = {
  health: number;
  // Vida máxima (be37: a armadura pode dar vida extra).
  maxHealth?: number;
  // Arma na mão (null quando não há).
  slot: SlotView | null;
  weaponWait?: WeaponWait;
  // Munição que o jogador leva do tipo que a arma na mão gasta (sem ela, null).
  reserve?: { kind: AmmoKind; amount: number } | null;
  // Munição que o jogador leva de cada tipo (os três contadores).
  stock?: Record<AmmoKind, number>;
};

// Os três contadores de munição que o jogador leva. O do tipo que a arma da mão gasta fica
// em destaque; os vazios ficam apagados.
function AmmoStock({ stock, active }: { stock: Record<AmmoKind, number>; active: AmmoKind | null }) {
  return (
    <div data-hud="ammo-stock" className="flex shrink-0 items-center gap-1">
      {AMMO_KINDS.map((kind) => (
        <span
          key={kind}
          title={`${AMMO_LABEL[kind]} que você leva`}
          data-reserve={kind}
          data-active={kind === active ? "true" : undefined}
          className={`flex items-center border-2 px-0.5 text-[11px] font-bold text-white [text-shadow:1px_1px_0_#000] ${kind === active ? "border-cave-gold bg-cave-ink" : "border-transparent"} ${stock[kind] === 0 ? "opacity-50" : ""}`}
        >
          <ItemIcon frame={`municao-${kind}`} className="h-5 w-5" />
          {stock[kind]}
        </span>
      ))}
    </div>
  );
}

// Faixa logo acima da barra de armas: vida com metade da largura; na outra metade, os três contadores de munição e a barra da arma (be23).
export function StatusBars({ health, maxHealth = MAX_HEALTH, slot, weaponWait, reserve = null, stock = emptyAmmo() }: StatusBarsProps) {
  // A vida pode ter casas decimais; a tela mostra arredondado para cima.
  const shownHealth = Math.ceil(Math.max(0, Math.min(maxHealth, health)));
  // Arma sem munição (soco e corpo a corpo): barra cheia, com "∞".
  const ready = slot?.status === "pronta" ? slot : null;
  const hasAmmo = ready?.ammo != null && ready.ammoCapacity != null;
  const ammo = hasAmmo ? (ready?.ammo ?? 0) : 1;
  const capacity = hasAmmo ? (ready?.ammoCapacity ?? 1) : 1;

  return (
    <div data-hud="status-bars" className="flex w-full max-w-xl flex-col gap-1" style={{ position: "relative" }}>
      {/* Avisos da arma em cima das barras. Ficam fora do fluxo (be26): aparecer
          ou sumir não muda a altura do rodapé, então a caverna não encolhe. */}
      {hasAmmo && ammo === 0 && (
        <p
          role="alert"
          className="pointer-events-none inset-x-0 mb-1 text-center text-sm font-semibold text-red-400 [text-shadow:1px_1px_0_#000]"
          style={{ position: "absolute", bottom: "100%" }}
        >
          {reserve?.amount === 0 ? "Sem munição: compre na loja da casa (F) ou pegue no armazém" : "Sem munição: aperte R"}
        </p>
      )}
      <div className="flex w-full gap-3">
        <div className="min-w-0 basis-1/2">
          <Bar label="Vida" icon="coracao" fill="vida" fraction={shownHealth / maxHealth} now={shownHealth} max={maxHealth} text={String(shownHealth)} dataAttr="health" />
        </div>
        <div className="flex min-w-0 basis-1/2 items-center gap-1">
          <AmmoStock stock={stock} active={reserve?.kind ?? null} />
          <Bar
            grow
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
    </div>
  );
}
