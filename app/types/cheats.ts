// Cheats de teste (só em desenvolvimento): cada jogador liga os que quiser
// num menu no HUD. Os efeitos ficam no servidor (app/game/cheats.ts).

export const CHEAT_IDS = [
  "reveal",
  "infinitePoints",
  "infiniteIndustrial",
  "godMode",
  "autoRespawn",
  "oneHitKill",
  "instantBreak",
  "infiniteAmmo",
  "noCooldown",
  "turbo",
  "freeBuild",
] as const;

export type CheatId = (typeof CHEAT_IDS)[number];

export const CHEAT_INFO: Record<CheatId, { label: string; hint: string }> = {
  reveal: { label: "Ver tudo", hint: "Mapa inteiro, jogadores e construções, sem sombra nem telhado" },
  infinitePoints: { label: "Matéria infinita", hint: "Os pontos de matéria nunca acabam" },
  infiniteIndustrial: { label: "Matéria industrial infinita", hint: "O material industrial nunca acaba" },
  godMode: { label: "Vida infinita", hint: "Ninguém tira a sua vida" },
  autoRespawn: { label: "Renascer na hora", hint: "Ao morrer, volta para a base na hora, sem esperar os 20 s" },
  oneHitKill: { label: "Matar com um golpe", hint: "Qualquer golpe ou tiro derruba o inimigo" },
  instantBreak: { label: "Quebrar tudo de uma vez", hint: "Blocos e construções do inimigo caem em 1 golpe" },
  infiniteAmmo: { label: "Munição infinita", hint: "Tiros e C4 não acabam" },
  noCooldown: { label: "Sem espera entre golpes", hint: "Ataca na velocidade máxima, sem intervalo" },
  turbo: { label: "Velocidade dobrada", hint: "O boneco anda duas vezes mais rápido" },
  freeBuild: { label: "Construir sem limites", hint: "De graça, em qualquer lugar e a qualquer distância" },
};
