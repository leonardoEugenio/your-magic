// Avisos do servidor para os jogadores (mineradora, bateria e chão cheio). O servidor só
// manda o código; o texto e o som ficam na tela (app/lib/notice-info.ts).

export const NOTICE_CODES = [
  "MINER_ON_ENEMY",
  "MINER_ON_OWN",
  // be51: o evento da mineradora — quem assumiu o controle, a missão cumprida (para quem ganhou) e a perdida (o time).
  "MINER_HOLDER",
  "MINER_DONE",
  "MINER_LOST",
  "BATTERY_FAR",
  "BATTERY_BUSY",
  "BATTERY_NO_MINER",
  "GROUND_FULL",
  "CELL_FULL",
  // Pique bandeira: roubaram a sua, o seu time pegou a inimiga, a sua voltou para casa.
  "FLAG_STOLEN",
  "FLAG_TAKEN",
  "FLAG_RETURNED",
  // be42: o seu time capturou uma bandeira (ponto) ou o inimigo capturou a sua, sem acabar a partida.
  "FLAG_SCORED",
  "FLAG_CAPTURED",
  // be40: clicou com a poção na mão e a vida já está cheia (nada é gasto).
  "HEALTH_FULL",
  // be61: apertou F para consertar sem nada do que falta.
  "NO_REPAIR_MATERIAL",
] as const;

export type NoticeCode = (typeof NOTICE_CODES)[number];
