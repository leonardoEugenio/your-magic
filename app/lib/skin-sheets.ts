import type { SkinId } from "@/app/game/skins";
import { artOf, WEIGHTS, type SkinArt } from "@/app/lib/skin-art";
import { loadSheet, type Sheet, type Team } from "@/app/lib/sprites";
import type { ArmorLook } from "@/app/types/weapon";

// As folhas só entram na tela quando alguém na sala usa a skin: o JSON (quadros) e a imagem vêm de public/sprites.
const sheets = new Map<string, Sheet>();
export function skinSheet(file: string): Sheet {
  let entry = sheets.get(file);
  if (!entry) {
    entry = { url: `/sprites/personagens/skins/${file}.png`, width: 0, height: 0, frames: {}, animations: {}, image: null };
    sheets.set(file, entry);
  }
  return entry;
}

const fetching = new Map<Sheet, Promise<boolean>>();
// Baixa os quadros e a imagem de uma folha (uma vez só). Devolve true se está pronta.
export function loadSkinSheet(file: string): Promise<boolean> {
  const entry = skinSheet(file);
  let loading = fetching.get(entry);
  if (!loading) {
    loading = fetch(entry.url.replace(/\.png$/, ".json"))
      .then((response) => response.json() as Promise<{ frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }>; meta: { size: { w: number; h: number } } }>)
      .then((raw) => {
        for (const [name, { frame }] of Object.entries(raw.frames)) entry.frames[name] = { ...frame, ax: 0.5, ay: 1 };
        entry.width = raw.meta.size.w;
        entry.height = raw.meta.size.h;
        return loadSheet(entry);
      })
      .catch(() => false);
    fetching.set(entry, loading);
  }
  return loading;
}

// Pede todas as folhas da skin (corpo e armaduras) do time. Chamado quando o jogador entra na sala ou muda de skin.
export function preloadSkin(skin: SkinId | undefined, team: Team): Promise<boolean> {
  const art = artOf(skin);
  if (!art) return Promise.resolve(true);
  const files = [art.sheets[team], ...WEIGHTS.map((weight) => art.armorSheets[weight][team])];
  return Promise.all(files.map(loadSkinSheet)).then((results) => results.every(Boolean));
}

// A folha do corpo: a da armadura vestida, se houver.
export function skinBodySheet(art: SkinArt, team: Team, armor?: ArmorLook): Sheet {
  return skinSheet(armor ? art.armorSheets[armor][team] : art.sheets[team]);
}

