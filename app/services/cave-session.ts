import { addForgedWeapon, freeSlot, hasPendingWeapon, type ForgeOutcome } from "@/app/game/forge";
import { reload, stepAutoReloads, stepProjectiles, type ReloadResult } from "@/app/game/projectile";
import { stepDashes } from "@/app/game/dash";
import { stepSpins } from "@/app/game/spin";
import { stepKnockbacks } from "@/app/game/knockback";
import { normalizeWeapon } from "@/app/game/weapon";
import type { ForgeErrorCode } from "@/app/lib/room-messages";
import { defaultWeaponGenerator, type WeaponGenerator } from "@/app/services/weapon-generator";
import { clearOldExplosions, detonate } from "@/app/game/charge";
import { buyItem, sellItem } from "@/app/game/shop";
import { setCheat, topUp } from "@/app/game/cheats";
import type { CheatId } from "@/app/types/cheats";
import { build, dismantle, type BuildResult, type DismantleResult } from "@/app/game/structures";
import type { BuildableType, TowerDirection } from "@/app/types/structure";
import { reloadTurret, stepTurrets, type TurretReloadResult } from "@/app/game/turret";
import { healAlly, stepPotions } from "@/app/game/potion";
import { attack, createCave, cycleSlot, look, move, removePlayer, selectSlot, spawnPlayer, switchTeam } from "@/app/game/cave";
import { respawnPlayer } from "@/app/game/health";
import { setAiming } from "@/app/game/scope";
import { setDrawing } from "@/app/game/draw";
import { dropFlag, grabFlag, MATCH_RESTART_MS, stepFlags } from "@/app/game/ctf";
import { dockBattery } from "@/app/game/battery-dock";
import { discardItem, dropHeldItem, stepGroundItems } from "@/app/game/ground-items";
import { lootItem, startLooting, stepGraves } from "@/app/game/grave";
import { transfer, type TransferResult } from "@/app/game/warehouse";
import type { ResourceId, TransferAmount, TransferDirection } from "@/app/types/resources";
import { moveItem, quickMove, type ItemRef } from "@/app/game/inventory";
import { generateMap } from "@/app/game/map";
import { buildView } from "@/app/game/vision";
import type { BuyResult, SellResult, ShopItemId } from "@/app/types/shop";
import type { Cave, Notice, PlayerView } from "@/app/types/cave";
import { stepMiner } from "@/app/game/miner";
import { drainSounds, soundsHeardBy } from "@/app/game/sound";
import type { HeardSound, SoundEvent } from "@/app/types/sound";
import type { Team } from "@/app/types/room";
import type { LootRule } from "@/app/types/loot";
import { reportPing } from "@/app/game/roster";
import { realPlayers, stepDummies } from "@/app/game/dummy";

export type CaveSessionOptions = {
  // Semente do mapa. Sem ela, usa MAP_SEED (ambiente) ou uma semente aleatória.
  seed?: number;
  // Relógio injetável para os testes (milissegundos).
  now?: () => number;
  // IA que cria as armas. Sem ela, usa o Gemini (ou a IA falsa com WEAPON_AI=fake).
  generateWeapon?: WeaponGenerator;
  // be42: bandeiras que um time captura para vencer (a sala escolhe; sem ela, a primeira vence).
  capturesToWin?: number;
  // be56: o que se perde ao morrer (a sala escolhe; sem ela, saque completo com materiais).
  lootRule?: LootRule;
};

// `detail`: o erro da API da IA, para o toast do jogador (sem a chave).
export type ForgeReply = ({ ok: true } & ForgeOutcome) | { ok: false; code: ForgeErrorCode; detail?: string };

const DETAIL_MAX_LENGTH = 300;

// A caverna atual e o ciclo de vida dos jogadores nela:
// entra ao escolher time, renasce ao trocar, sai ao desconectar,
// e o mapa é refeito quando o último jogador com time sai.
export type CaveSession = {
  enter(playerId: string, username: string, team: Team): void;
  leave(playerId: string): void;
  move(playerId: string, dx: number, dy: number, seq: number): boolean;
  // Com o botão direito, vale o golpe especial da arma (o dash da Espada).
  attack(playerId: string, angle?: number, special?: boolean): boolean;
  // Vira o rosto para a mira (be15, só aparência). Devolve true se mudou.
  look(playerId: string, angle: number): boolean;
  // Mira com luneta (botão direito). Devolve true se mudou.
  scope(playerId: string, on: boolean): boolean;
  // Inventário: troca dois espaços ou manda um item para o outro lado. Devolve true se mudou.
  moveItem(playerId: string, from: ItemRef, to: ItemRef): boolean;
  quickMove(playerId: string, from: ItemRef): boolean;
  // be45: vende o item de um espaço (perto da loja da própria casa) ou o joga fora (cai no chão, como o G).
  sellItem(playerId: string, from: ItemRef): SellResult;
  discardItem(playerId: string, from: ItemRef): boolean;
  // Arco: começa ou para de puxar a corda. Devolve true se mudou.
  draw(playerId: string, on: boolean): boolean;
  reload(playerId: string): ReloadResult;
  // Avança os projéteis, termina recargas automáticas e apaga explosões terminadas.
  // Devolve true se algo mudou.
  step(): boolean;
  selectSlot(playerId: string, slot: number): boolean;
  cycleSlot(playerId: string, delta: 1 | -1): boolean;
  forgeWeapon(playerId: string, prompt: string): Promise<ForgeReply>;
  // Loja: o servidor decide preço e atributos pelo catálogo.
  buyItem(playerId: string, itemId: ShopItemId): BuyResult;
  // A partida acabou e a tela de resultado já passou: a sala volta para o lobby.
  finished(): boolean;
  // Tecla G: solta a bandeira, se estiver com ela, ou o item da mão. Devolve true se largou algo.
  drop(playerId: string): boolean;
  // Armazém: passa um recurso do jogador para o armazém (ou de volta), se estiver perto dele.
  transfer(playerId: string, resource: ResourceId, amount: TransferAmount, direction: TransferDirection): TransferResult;
  // Tecla F: explode os C4 do jogador. Devolve true se havia C4 para explodir.
  detonate(playerId: string): boolean;
  // Tecla F perto da torreta do próprio time (be39): recarrega. "far" = não há torreta por perto (aí F detona o C4).
  reloadTurret(playerId: string): TurretReloadResult;
  // be44, tecla F: pega a bandeira inimiga ao alcance ou, sem ela, encaixa a bateria na mineradora; be54: sem
  // nada disso, começa a saquear a lápide ao alcance. Devolve true se fez algo.
  interact(playerId: string): boolean;
  // be54: tira um item da lápide saqueada para um espaço vazio do próprio inventário. Devolve true se tirou.
  lootItem(playerId: string, graveId: number, from: ItemRef, to: ItemRef): boolean;
  // be40: tecla F com poção na mão e aliado ferido colado: começa a curar ele. Devolve true se começou.
  healAlly(playerId: string): boolean;
  // Está na lápide? Morto não anda, não ataca nem compra.
  isDead(playerId: string): boolean;
  // Renasce se o tempo da lápide acabou. Devolve true se renasceu.
  respawn(playerId: string): boolean;
  // be44: guarda o último ping medido pelo navegador do jogador, que vai para a tabela de jogadores
  reportPing(playerId: string, ms: number): void;
  // Cheats de teste: setCheat devolve true se mudou (em produção nunca muda);
  // cheatTick repõe os saldos infinitos antes de cada ação do jogador.
  setCheat(playerId: string, id: CheatId, on: boolean): boolean;
  cheatTick(playerId: string): void;
  build(playerId: string, item: BuildableType, x: number, y: number, direction?: TowerDirection): BuildResult;
  dismantle(playerId: string, x: number, y: number): DismantleResult;
  viewFor(playerId: string): PlayerView | undefined;
  playerIds(): string[];
  teamOf(playerId: string): Team | undefined;
  // Avisos que esperam para ser enviados (a fila fica vazia depois).
  drainNotices(): Notice[];
  // be29: sons do mundo registrados desde o último envio (a fila esvazia) e o que cada jogador ouve deles.
  drainSounds(): SoundEvent[];
  soundsFor(playerId: string, events: SoundEvent[]): HeardSound[];
};

function seedFromEnvironment(): number | undefined {
  const seed = Number(process.env.MAP_SEED);
  return process.env.MAP_SEED && Number.isFinite(seed) ? seed : undefined;
}

export function createCaveSession(options: CaveSessionOptions = {}): CaveSession {
  const fixedSeed = options.seed ?? seedFromEnvironment();
  const now = options.now ?? Date.now;
  const newMap = () => generateMap(fixedSeed ?? Math.floor(Math.random() * 2 ** 32));
  let cave: Cave = createCave(newMap(), options.capturesToWin, options.lootRule);
  // Número da partida: muda a cada mapa novo (a tela esquece o mapa antigo quando ele muda).
  let round = 1;
  let over = false;
  const generateWeapon = options.generateWeapon ?? defaultWeaponGenerator();
  // Jogadores com um pedido à IA em andamento (um por vez).
  const forging = new Set<string>();

  return {
    enter(playerId, username, team) {
      const player = cave.players.get(playerId);
      if (!player) spawnPlayer(cave, playerId, username, team);
      else if (player.team !== team) switchTeam(cave, playerId, team);
    },

    leave(playerId) {
      if (!cave.players.has(playerId)) return;
      removePlayer(cave, playerId);
      // be47: os espantalhos não seguram a partida: sem jogador de verdade, ela recomeça.
      if (realPlayers(cave).length === 0) {
        cave = createCave(newMap(), options.capturesToWin, options.lootRule);
        round += 1;
      }
    },

    // Devolve true se algo visível mudou (o boneco andou ou, ao menos, virou).
    move(playerId, dx, dy, seq) {
      return move(cave, playerId, dx, dy, now(), seq) !== "unknown-player";
    },

    look(playerId, angle) {
      return look(cave, playerId, angle);
    },

    moveItem(playerId, from, to) {
      const player = cave.players.get(playerId);
      return player !== undefined && moveItem(player, from, to);
    },

    quickMove(playerId, from) {
      const player = cave.players.get(playerId);
      return player !== undefined && quickMove(player, from);
    },

    sellItem(playerId, from) {
      const player = cave.players.get(playerId);
      return player ? sellItem(cave, player, from) : "empty";
    },

    discardItem(playerId, from) {
      const player = cave.players.get(playerId);
      return player !== undefined && discardItem(cave, player, from, now());
    },

    draw(playerId, on) {
      const player = cave.players.get(playerId);
      return player !== undefined && setDrawing(player, on, now());
    },

    scope(playerId, on) {
      const player = cave.players.get(playerId);
      return player !== undefined && setAiming(player, on);
    },

    // Devolve true se o golpe saiu (no ar, rachando ou quebrando parede,
    // disparando ou plantando o C4): o braço anima para quem vê.
    attack(playerId, angle, special) {
      const result = attack(cave, playerId, now(), angle, special);
      // be17: plantar o C4 também muda o que os outros veem (o C4 aparece).
      // "ground-full" e "cell-full" (be31) deixam um aviso que precisa ser enviado.
      return ["broke", "cracked", "swung", "shot", "planted", "ground-full", "cell-full", "healing", "health-full"].includes(result);
    },

    reload(playerId) {
      return reload(cave, playerId, now());
    },

    step() {
      // Fim da partida: depois da tela de vitória e derrota (MATCH_RESTART_MS), acabou
      // (a sala volta para o lobby, e o anfitrião começa outra quando quiser).
      if (cave.winner && now() - cave.winner.at >= MATCH_RESTART_MS) {
        over = true;
        return false;
      }
      const flagged = stepFlags(cave, now());
      const moved = stepProjectiles(cave, now());
      const dashed = stepDashes(cave, now());
      const spun = stepSpins(cave, now());
      const pushed = stepKnockbacks(cave, now());
      const cleared = clearOldExplosions(cave, now());
      const reloaded = stepAutoReloads(cave, now());
      const mined = stepMiner(cave, now());
      const turrets = stepTurrets(cave, now());
      const grounded = stepGroundItems(cave, now());
      const healed = stepPotions(cave, now());
      const revived = stepDummies(cave, now());
      const graves = stepGraves(cave, now());
      return flagged || moved || dashed || spun || pushed || cleared || reloaded || mined || turrets || grounded || healed || revived || graves;
    },

    // Devolve true se a seleção mudou.
    selectSlot(playerId, slot) {
      return selectSlot(cave, playerId, slot);
    },

    cycleSlot(playerId, delta) {
      return cycleSlot(cave, playerId, delta);
    },

    // Pede a arma à IA e a põe na barra. Sem espaço livre a IA nem é chamada.
    // Se a IA falhar, nada muda (nem pontos nem barra).
    async forgeWeapon(playerId, prompt) {
      const player = cave.players.get(playerId);
      if (!player) return { ok: false, code: "FORJA_FALHOU" };
      if (hasPendingWeapon(player)) return { ok: false, code: "CONSTRUCAO_EM_ANDAMENTO" };
      if (freeSlot(player) === -1) return { ok: false, code: "SEM_ESPACO" };
      if (forging.has(playerId)) return { ok: false, code: "FORJA_OCUPADA" };

      forging.add(playerId);
      try {
        const weapon = normalizeWeapon(await generateWeapon(prompt));
        // A caverna pode ter sido refeita enquanto a IA pensava.
        if (!cave.players.has(playerId)) return { ok: false, code: "FORJA_FALHOU" };
        const outcome = addForgedWeapon(cave, playerId, weapon);
        if (outcome) return { ok: true, ...outcome };
        return { ok: false, code: hasPendingWeapon(player) ? "CONSTRUCAO_EM_ANDAMENTO" : "SEM_ESPACO" };
      } catch (error) {
        const detail = (error instanceof Error ? error.message : String(error)).slice(0, DETAIL_MAX_LENGTH);
        console.warn("Falha ao gerar arma:", detail);
        return { ok: false, code: "FORJA_FALHOU", detail };
      } finally {
        forging.delete(playerId);
      }
    },

    build(playerId, item, x, y, direction) {
      return build(cave, playerId, item, x, y, direction);
    },

    setCheat(playerId, id, on) {
      const player = cave.players.get(playerId);
      return player !== undefined && setCheat(player, id, on);
    },

    cheatTick(playerId) {
      topUp(cave.players.get(playerId));
    },

    healAlly(playerId) {
      const player = cave.players.get(playerId);
      return player !== undefined && healAlly(cave, player, now()) === "started";
    },

    dismantle(playerId, x, y) {
      return dismantle(cave, playerId, x, y);
    },

    buyItem(playerId, itemId) {
      return buyItem(cave, playerId, itemId);
    },

    isDead(playerId) {
      return cave.players.get(playerId)?.dead !== undefined;
    },

    reportPing(playerId, ms) {
      const player = cave.players.get(playerId);
      if (player) reportPing(player, ms);
    },

    respawn(playerId) {
      const player = cave.players.get(playerId);
      return player !== undefined && respawnPlayer(cave, player, now());
    },

    finished() {
      return over;
    },

    drop(playerId) {
      const player = cave.players.get(playerId);
      return player !== undefined && (dropFlag(cave, player, now()) || dropHeldItem(cave, player, now()));
    },

    transfer(playerId, resource, amount, direction) {
      return transfer(cave, playerId, resource, amount, direction);
    },

    detonate(playerId) {
      if (!cave.charges.some((charge) => charge.ownerId === playerId)) return false;
      detonate(cave, playerId, now());
      return true;
    },

    reloadTurret(playerId) {
      return reloadTurret(cave, playerId);
    },

    interact(playerId) {
      const player = cave.players.get(playerId);
      if (!player) return false;
      const at = now();
      return grabFlag(cave, player, at) || dockBattery(cave, player, at) || startLooting(cave, player, at);
    },

    lootItem(playerId, graveId, from, to) {
      const player = cave.players.get(playerId);
      return player !== undefined && lootItem(cave, player, graveId, from, to);
    },

    viewFor(playerId) {
      return cave.players.has(playerId) ? { ...buildView(cave, playerId, now()), round } : undefined;
    },

    teamOf(playerId) {
      return cave.players.get(playerId)?.team;
    },

    drainSounds() {
      return drainSounds(cave);
    },

    soundsFor(playerId, events) {
      const player = cave.players.get(playerId);
      return player ? soundsHeardBy(events, player.exact, playerId) : [];
    },

    drainNotices() {
      return cave.notices.splice(0);
    },

    playerIds() {
      return realPlayers(cave).map((player) => player.id);
    },
  };
}
