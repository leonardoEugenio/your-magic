import { playLocalSound } from "@/app/lib/sound-player";
import type { LocalSoundKey } from "@/app/types/sound";

// Sons dos avisos do jogo (mineradora, bateria, bandeira) e do acerto: arquivos aprovados, no
// centro. `alarm` é para o time que sofreu o alerta, `chime` confirma uma boa notícia, e a
// bandeira tem os dela: `flag-taken` (seu time pegou a inimiga) e `flag-scored` (marcou ponto).
export type NoticeSound = "alarm" | "chime" | "flag-taken" | "flag-scored";

const NOTICE_SOUNDS: Record<NoticeSound, LocalSoundKey> = {
  alarm: "aviso-alarme",
  chime: "aviso-bom",
  "flag-taken": "bandeira-pega",
  "flag-scored": "bandeira-captura",
};

export function playNoticeSound(sound: NoticeSound): void {
  playLocalSound(NOTICE_SOUNDS[sound]);
}

// Acertou alguém (be22; be29: o arquivo aprovado, no centro).
export function playHitSound(): void {
  playLocalSound("acerto-jogador");
}
