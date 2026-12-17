"use client";

import { useEffect, useRef } from "react";
import { HAND, weaponPose } from "@/app/lib/actor-pose";
import { heroSheet, loadSheet, SHEETS, type Team } from "@/app/lib/sprites";
import { weaponArt } from "@/app/lib/weapon-art";
import type { ArmorLook, WeaponType } from "@/app/types/weapon";

// O próprio boneco no inventário, de frente para a tela, respirando (os 2 quadros
// de "parado") e com a arma da mão do jeito que ele segura no jogo.

const SCALE = 5;
// Tela de 40 × 40 pixels da arte: o boneco (16 × 24) no meio e folga em volta para
// a arma inteira caber (a sniper, o machado e a espada passam bem do corpo).
const WIDTH = 40;
const HEIGHT = 40;
const FEET = { x: WIDTH / 2, y: HEIGHT - 8 };
const BREATH_MS = 500;

// Para onde a arma aponta no retrato: golpes em arco para o alto, o resto quase de lado.
const pose = (motion: string) => (motion === "swing" ? -60 : 15);

// `armor`: a armadura vestida muda o corpo, como no jogo (be37).
export function InventoryHero({ team, weapon, weaponType, armor }: { team: Team; weapon: string | null; weaponType: WeaponType | null; armor?: ArmorLook }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let frame = 0;
    let timer = 0;
    const draw = () => {
      const ctx = canvas.current?.getContext("2d");
      const body = heroSheet(team, armor);
      const bodyFrame = body.frames[`baixo-parado-${frame}`];
      if (!ctx || !body.image || !bodyFrame) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, WIDTH * SCALE, HEIGHT * SCALE);
      ctx.imageSmoothingEnabled = false;
      ctx.scale(SCALE, SCALE);
      // Sombra no chão e o corpo, com os pés no meio da base.
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.ellipse(FEET.x, FEET.y, 6, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(body.image, bodyFrame.x, bodyFrame.y, bodyFrame.w, bodyFrame.h, FEET.x - bodyFrame.w / 2, FEET.y - bodyFrame.h, bodyFrame.w, bodyFrame.h);
      drawWeapon(ctx, weapon, weaponType);
    };
    // Só o corpo do boneco e os itens (a arma na mão).
    void Promise.all([loadSheet(heroSheet(team, armor)), loadSheet(SHEETS.itens)]).then(draw);
    timer = window.setInterval(() => {
      frame = (frame + 1) % 2;
      draw();
    }, BREATH_MS);
    return () => window.clearInterval(timer);
  }, [team, weapon, weaponType, armor]);

  return (
    <canvas
      ref={canvas}
      width={WIDTH * SCALE}
      height={HEIGHT * SCALE}
      aria-label={weapon ? `Seu personagem com ${weapon} na mão` : "Seu personagem"}
      role="img"
      className="h-auto w-full max-w-[200px]"
      style={{ imageRendering: "pixelated" }}
    />
  );
}

// A arma na mão de quem olha para baixo (de frente), girada pela empunhadura.
function drawWeapon(ctx: CanvasRenderingContext2D, weapon: string | null, weaponType: WeaponType | null) {
  const art = weaponArt(weapon, weaponType);
  const items = SHEETS.itens;
  const frame = art && items.frames[art.frame];
  if (!art || !frame || !items.image) return;
  const { rotation, scale, flipY } = weaponPose(art, pose(art.motion), null);
  ctx.save();
  ctx.translate(FEET.x + HAND.down.x, FEET.y + HAND.down.y);
  ctx.rotate(rotation);
  ctx.scale(scale, flipY ? -scale : scale);
  ctx.drawImage(items.image, frame.x, frame.y, frame.w, frame.h, -art.grip.x, -art.grip.y, frame.w, frame.h);
  ctx.restore();
}
