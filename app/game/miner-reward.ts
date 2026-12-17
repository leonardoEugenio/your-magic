import type { Cave, MinerBattery } from "@/app/types/cave";
import type { MinerReward, MinerShare } from "@/app/types/notice";

// O prêmio do evento da mineradora (be51) e a divisão dele (be63). Lógica pura, sem React.

// A bateria custa 80 + 15 industrial; o prêmio devolve o dobro da matéria e o quádruplo do industrial.
export const REWARD = { industrial: 60, points: 160 };
// O inimigo que ficou no círculo leva a parte dele com 50% a menos.
export const ENEMY_PENALTY = 0.5;

// be63: o prêmio é dividido pelo tempo no círculo, arredondado para baixo, e o saldo vai a todos.
// O time da bateria divide o prêmio inteiro se está no círculo no fim (`held`). O inimigo só
// recebe se termina em vantagem de número nele (`enemyAhead`): a parte dele é paga por fora, com
// desconto, sobre o tempo de todos (ou só o dele, sem o time no fim). Quem saiu da sala fica fora da conta.
export function payReward(cave: Cave, battery: MinerBattery, held: boolean, enemyAhead: boolean) {
  const present = [...battery.time].flatMap(([id, time]) => {
    const player = cave.players.get(id);
    return player ? [{ player, time }] : [];
  });
  const sum = (list: typeof present) => list.reduce((total, share) => total + share.time, 0);
  const teamTime = sum(present.filter(({ player }) => player.team === battery.team));
  const allTime = sum(present);
  // Sobre quanto tempo cada lado divide.
  const enemyBase = held ? allTime : allTime - teamTime;
  const winners = present.filter(({ player }) => (player.team === battery.team ? held : enemyAhead));
  if (winners.length === 0) return;
  const paid = new Map<string, MinerReward>();
  const shares: MinerShare[] = winners.map(({ player, time }) => {
    const own = player.team === battery.team;
    const factor = own ? 1 : 1 - ENEMY_PENALTY;
    const base = own ? teamTime : enemyBase;
    const reward = {
      industrial: Math.floor((REWARD.industrial * time * factor) / base),
      points: Math.floor((REWARD.points * time * factor) / base),
    };
    player.industrial += reward.industrial;
    player.points += reward.points;
    paid.set(player.id, reward);
    return { username: player.username, team: player.team, ...reward };
  });
  for (const id of cave.players.keys()) {
    cave.notices.push({ code: "MINER_DONE", playerId: id, balance: { own: paid.get(id) ?? { industrial: 0, points: 0 }, shares } });
  }
}
