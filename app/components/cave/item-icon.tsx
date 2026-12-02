import type { CSSProperties } from "react";
import { SHEETS, type Sheet } from "@/app/lib/sprites";
import { weaponArt } from "@/app/lib/weapon-art";
import type { WeaponType } from "@/app/types/weapon";

// Ícone de um item do spritesheet itens.png (pixel nítido), do tamanho da
// caixa em que for colocado. Usa posição e tamanho em porcentagem, então vale
// para qualquer tamanho; arte nova entra só trocando o PNG.

// `sheet`: outra folha (a bandeira de um time, por exemplo); sem ela, a de itens.
// `style`: tamanho e posição em CSS, quando a classe não basta (o placar mede em pixels da arte).
// `crop`: só um pedaço do quadro, em pixels da arte (o balão de ajuda fatia o pergaminho em 9 partes, be44).
type Crop = { x: number; y: number; w: number; h: number };
type Props = { frame: string; className?: string; sheet?: Sheet; style?: CSSProperties; crop?: Crop };

export function ItemIcon({ frame, className = "", sheet = SHEETS.itens, style, crop }: Props) {
  const whole = sheet.frames[frame];
  if (!whole) return null;
  const found = crop ? { x: whole.x + crop.x, y: whole.y + crop.y, w: crop.w, h: crop.h } : whole;
  // Sheet de uma linha só: sem folga na vertical, a posição é 0.
  const slackX = sheet.width - found.w;
  const slackY = sheet.height - found.h;
  return (
    <span
      aria-hidden="true"
      data-item-icon={frame}
      className={`block ${className}`}
      style={{
        backgroundImage: `url(${sheet.url})`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${(sheet.width / found.w) * 100}% ${(sheet.height / found.h) * 100}%`,
        backgroundPosition: `${slackX ? (found.x / slackX) * 100 : 0}% ${slackY ? (found.y / slackY) * 100 : 0}%`,
        imageRendering: "pixelated",
        ...style,
      }}
    />
  );
}

// Ícone da arma pelo nome e tipo (o mesmo desenho que o boneco segura). O
// soco, sem desenho de arma, usa o punho da arte da espada vazia: nada.
export function WeaponIcon({ name, type, className }: { name: string | null; type: WeaponType | null; className?: string }) {
  const art = weaponArt(name, type);
  return art ? <ItemIcon frame={art.icon ?? art.frame} className={className} /> : null;
}
