"use client";

import { HighlightBox, KeyedText } from "@/app/components/cave/highlight";
import { useDryFireVisible } from "@/app/hooks/use-dry-fire-hint";
import type { CSSProperties } from "react";
import sheet from "@/public/sprites/hud/status.json";
import { WaitBorder } from "@/app/components/cave/wait-border";
import { useWaitProgress } from "@/app/hooks/use-wait-progress";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { MAX_HEALTH, type WeaponWait } from "@/app/types/cave";
import { SlotIcon } from "@/app/components/cave/weapon-bar";
import { AMMO_LABEL, type AmmoKind } from "@/app/types/resources";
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
  // Ícone antes da barra (a de munição não tem: antes dela vem a munição da arma da mão).
  icon?: FrameName;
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
      {icon && <span aria-hidden="true" className="shrink-0" style={{ width: BAR_PX, height: BAR_PX, ...frameStyle(icon) }} />}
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
  // Número da última tentativa de atirar sem munição (0 = nenhuma): o aviso aparece por 5 segundos a cada tentativa.
  dryFireId?: number;
};

// O que vem antes da barra de munição (be44): a munição que a arma da mão gasta, com quanto
// o jogador leva dela; quando a arma não gasta munição (soco, corpo a corpo), o ícone da arma.
function HandAmmo({ slot, reserve }: { slot: SlotView | null; reserve: { kind: AmmoKind; amount: number } | null }) {
  if (reserve) {
    return (
      <span
        title={`${AMMO_LABEL[reserve.kind]} que você leva`}
        data-reserve={reserve.kind}
        className="flex shrink-0 items-center text-[11px] font-bold text-white [text-shadow:1px_1px_0_#000]"
      >
        <ItemIcon frame={`municao-${reserve.kind}`} className="h-5 w-5" />
        {reserve.amount}
      </span>
    );
  }
  // Mão vazia é o soco: o mesmo punho da barra de armas.
  const weapon = slot?.name ?? "soco";
  return (
    <span data-hand-weapon={weapon} title={weapon} className="flex h-8 w-8 shrink-0 items-center justify-center">
      <SlotIcon slot={slot} weapon={weapon} />
    </span>
  );
}

// Faixa logo acima da barra de armas, da largura da fileira de itens (be44). A vida ocupa
// dois terços; no terço que sobra ficam a munição da arma da mão e a barra da arma (be23).
export function StatusBars({ health, maxHealth = MAX_HEALTH, slot, weaponWait, reserve = null, dryFireId = 0 }: StatusBarsProps) {
  const dryFireVisible = useDryFireVisible(dryFireId);
  // A vida pode ter casas decimais; a tela mostra arredondado para cima.
  const shownHealth = Math.ceil(Math.max(0, Math.min(maxHealth, health)));
  // Arma sem munição (soco e corpo a corpo): barra cheia, com "∞".
  const ready = slot?.status === "pronta" ? slot : null;
  const hasAmmo = ready?.ammo != null && ready.ammoCapacity != null;
  const ammo = hasAmmo ? (ready?.ammo ?? 0) : 1;
  const capacity = hasAmmo ? (ready?.ammoCapacity ?? 1) : 1;

  return (
    <div data-hud="status-bars" className="flex w-full flex-col gap-1" style={{ position: "relative" }}>
      {/* Avisos da arma em cima das barras. Ficam fora do fluxo (be26): aparecer
          ou sumir não muda a altura do rodapé, então a caverna não encolhe. */}
      {hasAmmo && ammo === 0 && dryFireVisible && (
        <p role="alert" className="pointer-events-none inset-x-0 mb-2 flex justify-center text-center" style={{ position: "absolute", bottom: "100%" }}>
          <HighlightBox tone="danger">
            <KeyedText text={reserve?.amount === 0 ? "Sem munição: compre na loja da casa (F) ou pegue no armazém" : "Sem munição: aperte R"} />
          </HighlightBox>
        </p>
      )}
      <div className="flex w-full gap-3">
        <div className="min-w-0 basis-2/3">
          <Bar label="Vida" icon="coracao" fill="vida" fraction={shownHealth / maxHealth} now={shownHealth} max={maxHealth} text={String(shownHealth)} dataAttr="health" />
        </div>
        <div className="flex min-w-0 basis-1/3 items-center gap-1">
          <HandAmmo slot={slot} reserve={reserve} />
          <Bar
            grow
            label="Munição"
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
