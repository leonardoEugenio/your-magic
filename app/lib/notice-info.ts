import type { NoticeSound } from "@/app/lib/alarm-sound";
import type { MinerBalance, NoticeCode } from "@/app/types/notice";
import { BATTERY_MS, ENEMY_PENALTY, REWARD } from "@/app/game/miner";

// Texto de cada aviso do servidor (mineradora, bateria e pique bandeira). Nenhum diz
// onde fica a mineradora: o time inimigo só fica sabendo que ela ligou.
// `tone`: alerta (vermelho), boa notícia (dourado) ou só informação (roxo) · `icon`: o
// desenho do aviso (um quadro da folha de itens, ou a bandeira do próprio time ou do inimigo).
export type NoticeTone = "alarm" | "good" | "info";
export type NoticeIcon = { item: string } | { flag: "mine" | "enemy" };

export const NOTICE_INFO: Record<NoticeCode, { title: string; message: string; sound: NoticeSound | null; tone: NoticeTone; icon: NoticeIcon }> = {
  MINER_ON_ENEMY: { title: "Alerta!", message: `O time inimigo ligou a mineradora. Derrube eles do círculo azul antes de ${BATTERY_MS / 1000} segundos! Terminem com mais gente no círculo que eles e levem parte do prêmio, com ${ENEMY_PENALTY * 100}% a menos.`, sound: "alarm", tone: "alarm", icon: { item: "bateria" } },
  MINER_ON_OWN: { title: "Evento da mineradora", message: `Fique ${BATTERY_MS / 1000} segundos no círculo azul. O prêmio de ${REWARD.industrial} de industrial e ${REWARD.points} materiais é dividido pelo tempo de cada um no círculo.`, sound: "chime", tone: "good", icon: { item: "bateria" } },
  MINER_DONE: { title: "Saldo da extração", message: "O prêmio foi dividido pelo tempo no círculo.", sound: "chime", tone: "good", icon: { item: "industrial" } },
  MINER_LOST: { title: "Missão perdida", message: "Ninguém ficou no círculo. Compre uma bateria nova para tentar de novo.", sound: "alarm", tone: "alarm", icon: { item: "bateria" } },
  BATTERY_FAR: { title: "Bateria", message: "Chegue mais perto do encaixe da mineradora.", sound: null, tone: "info", icon: { item: "bateria" } },
  BATTERY_BUSY: { title: "Bateria", message: "A mineradora já está ligada.", sound: null, tone: "info", icon: { item: "bateria" } },
  BATTERY_RELOADING: { title: "Bateria", message: "A mineradora ainda está recarregando. Espere a contagem acabar.", sound: null, tone: "info", icon: { item: "bateria" } },
  BATTERY_NO_MINER: { title: "Bateria", message: "Não há mineradora neste mapa.", sound: null, tone: "info", icon: { item: "bateria" } },
  GROUND_FULL: { title: "Chão cheio", message: "Limite de 20 itens no chão. Exploda um C4 para plantar outro.", sound: null, tone: "info", icon: { item: "c4" } },
  CELL_FULL: { title: "C4", message: "Só cabem 2 C4 no mesmo lugar.", sound: null, tone: "info", icon: { item: "c4" } },
  FLAG_STOLEN: { title: "Bandeira roubada!", message: "O time inimigo pegou a sua bandeira. Derrube quem está com ela!", sound: "alarm", tone: "alarm", icon: { flag: "mine" } },
  FLAG_TAKEN: { title: "Bandeira inimiga!", message: "Seu time pegou a bandeira inimiga. Leve ela para dentro da sua casa!", sound: "flag-taken", tone: "good", icon: { flag: "enemy" } },
  HEALTH_FULL: { title: "Poção de vida", message: "Sua vida já está cheia.", sound: null, tone: "info", icon: { item: "pocao-vida-media" } },
  NO_REPAIR_MATERIAL: { title: "Conserto", message: "Você não tem o material que falta para o conserto", sound: null, tone: "info", icon: { item: "industrial" } },
  FLAG_SCORED: { title: "Ponto!", message: "Seu time capturou a bandeira inimiga. Todos voltaram para as bases e o mapa voltou à sombra, com minério e mineradora em outros lugares.", sound: "flag-scored", tone: "good", icon: { flag: "enemy" } },
  FLAG_CAPTURED: { title: "Bandeira capturada", message: "O time inimigo marcou um ponto. Todos voltaram para as bases e o mapa voltou à sombra, com minério e mineradora em outros lugares.", sound: "alarm", tone: "alarm", icon: { flag: "mine" } },
  FLAG_RETURNED: { title: "Bandeira de volta", message: "A sua bandeira voltou para a casa.", sound: "chime", tone: "good", icon: { flag: "mine" } },
};

// be63: o texto do aviso; no saldo da extração, com o que este jogador ganhou.
export function noticeMessage(code: NoticeCode, balance?: MinerBalance): string {
  const { message } = NOTICE_INFO[code];
  return balance ? `Você ganhou ${balance.own.industrial} de industrial e ${balance.own.points} materiais. ${message}` : message;
}
