import type { DeathView } from "@/app/types/cave";

// Texto da tela de morte: como o jogador morreu, com o nome de quem o matou.
// Armas conhecidas têm frase própria; as criadas pela IA usam a frase geral.

const BY_WEAPON: Record<string, (killer: string) => string> = {
  soco: (killer) => `${killer} te derrubou a socos`,
  espada: (killer) => `${killer} te cortou com a Espada`,
  picareta: (killer) => `${killer} te acertou com a Picareta`,
  arco: (killer) => `${killer} te acertou com uma flecha do Arco`,
  pistola: (killer) => `${killer} atirou em você com a Pistola`,
  machado: (killer) => `${killer} te acertou com o Machado`,
  shotgun: (killer) => `${killer} te derrubou com a Shotgun`,
  sniper: (killer) => `${killer} te acertou de longe com a Sniper`,
};

export function deathReason(death: DeathView): string {
  if (death.how === "mine") return "Você pisou numa mina terrestre";
  if (death.how === "c4") return death.killer ? `${death.killer} te explodiu com uma C4` : "Você se explodiu com a própria C4";
  // be39: a torreta é uma arma sem dono na mão; o dono aparece se ainda está na partida.
  if (death.weapon === "Torreta") return death.killer ? `Uma torreta de ${death.killer} atirou em você` : "Uma torreta atirou em você";
  const killer = death.killer ?? "Alguém";
  const phrase = BY_WEAPON[death.weapon.toLowerCase()];
  return phrase ? phrase(killer) : `${killer} te matou com ${death.weapon}`;
}
