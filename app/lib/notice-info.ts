import type { NoticeCode } from "@/app/types/notice";

// Texto de cada aviso do servidor (mineradora e bateria). Nenhum diz onde fica
// a mineradora: o time inimigo só fica sabendo que ela ligou.
export const NOTICE_INFO: Record<NoticeCode, { title: string; message: string; sound: "alarm" | "chime" | null }> = {
  MINER_ON_ENEMY: { title: "Alerta!", message: "O time inimigo ligou a mineradora.", sound: "alarm" },
  MINER_ON_OWN: { title: "Mineradora ligada", message: "Seu time ligou a mineradora por 5 minutos.", sound: "chime" },
  MINER_OFF_OWN: { title: "Mineradora desligada", message: "A bateria acabou.", sound: null },
  BATTERY_FAR: { title: "Bateria", message: "Chegue mais perto do encaixe da mineradora.", sound: null },
  BATTERY_BUSY: { title: "Bateria", message: "A mineradora já está ligada.", sound: null },
  BATTERY_NO_MINER: { title: "Bateria", message: "Não há mineradora neste mapa.", sound: null },
  GROUND_FULL: { title: "Chão cheio", message: "Limite de 20 itens no chão. Exploda um C4 para plantar outro.", sound: null },
  CELL_FULL: { title: "C4", message: "Só cabem 2 C4 no mesmo lugar.", sound: null },
};
