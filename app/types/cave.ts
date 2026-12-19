import type { SkinId } from "@/app/game/skins";
import type { SoundEvent } from "@/app/types/sound";
import type { LootRule } from "@/app/types/loot";
import { punchValues } from "@/app/lib/weapon-schema";
import type { CheatId } from "@/app/types/cheats";
import type { MinerBalance, NoticeCode } from "@/app/types/notice";
import type { BaseBuildingId, HealingStation, RepairMaterials, VisibleStation } from "@/app/types/base-building";
import type { Warehouse, WarehouseView, AmmoKind, VisibleGroundItem } from "@/app/types/resources";
import type { Team } from "@/app/types/room";
import type { Structure, VisibleStructure } from "@/app/types/structure";
import type { TurretReloadView } from "@/app/types/turret";
import type { ArmorLook, SlotView, Weapon, WeaponSlot, WeaponType } from "@/app/types/weapon";

// be19: 50 colunas roxas de cada lado + 58 de terra de ninguém no meio.
export const MAP_WIDTH = 160;
export const MAP_HEIGHT = 60;
export const VIEW_WIDTH = 21;
export const VIEW_HEIGHT = 19;
// Passos guardados: pedidos que chegam juntos pela rede (atraso variável)
// ainda andam, sem deixar ninguém andar mais rápido que o ritmo na média.
export const MOVE_BURST_STEPS = 4;
// Até onde o jogador enxerga, em células, do centro dele (distância em linha reta).
export const VISION_RADIUS = 9;
// Vida de cada parede: cada golpe tira o dano da arma (no mínimo 1). O soco
// (dano 1) quebra em dois golpes — é isso que dá o ritmo de cavar.
export const WALL_HEALTH = 2;
// Vida do bloco escuro da terra de ninguém (be19): 5 socos ou 2 golpes de Picareta.
export const DARK_WALL_HEALTH = 5;
// Matéria que o bloco escuro dá ao quebrar (a parede roxa dá 1).
export const DARK_BLOCK_MATTER = 2;
// Colunas de cada lado que são da base (parede roxa); o meio é terra de ninguém (be19).
export const ZONE_COLUMNS = 50;
// Vida de cada jogador (be15). Chegou a 0, renasce na base com a vida cheia.
export const MAX_HEALTH = 100;

// Um caractere por célula: "#" parede roxa · "D" bloco escuro · "i" minério
// industrial · "M" mineradora (2 × 2) · "S" sucata do ferro-velho (não quebra) · "m" mina terrestre (a view mostra como "D") ·
// "." caminho · "X" rocha da borda · "r" bandeira vermelha · "b" bandeira
// azul · " " escondida (só na view).
export type CellChar = "#" | "D" | "i" | "M" | "m" | "S" | "." | "X" | "r" | "b";
export type ViewChar = CellChar | " ";

export const DIRECTIONS = ["up", "down", "left", "right"] as const;
export type Direction = (typeof DIRECTIONS)[number];

export type Position = { x: number; y: number };

// Bloco rachado à vista: posição na view e estágio da rachadura (1 a 4).
export type VisibleCrack = Position & { stage: number };

// O soco: dano 1, alcance 1, intervalo 100 ms, de graça. Toda arma criada parte dele. Não fica na barra: é o que vale
// quando o atalho selecionado está vazio (heldSlot em app/game/inventory.ts).
export const STARTING_PUNCH: Weapon = { ...(punchValues() as Omit<Weapon, "price">), price: 0 };

export function punchSlot(): WeaponSlot {
  return { weapon: STARTING_PUNCH, ammo: 0 };
}

export const SLOT_COUNT = 9;

export type CaveMap = {
  width: number;
  height: number;
  // Mude uma célula da partida com setCell (grid.ts): ela sobe `version`, e a visão guardada de cada jogador sabe que o mapa mudou.
  cells: CellChar[];
  // Quantas vezes uma célula mudou na partida (ausente = nenhuma).
  version?: number;
  // Índice de cada célula que mudou, na ordem (changes[v] mudou ao ir da versão v para v + 1): a visão
  // guardada de um jogador olha só as que mudaram desde a dela.
  changes?: number[];
  flags: Record<Team, Position>;
  // be62: a semente do mapa gerado e quantos pontos já reiniciaram a rodada.
  seed?: number;
  resets?: number;
  // Canto de cima e da esquerda da mineradora de 2 × 2 (be19); ausente = sem mineradora.
  miner?: Position;
  // Área aberta de 8 × 8 em volta dela e os postes de luz que a iluminam.
  yard?: Yard;
  lamps?: Position[];
};

// Retângulo de células do mapa: x, y é o canto de cima e da esquerda.
export type Yard = { x: number; y: number; w: number; h: number };

// A bateria encaixada na mineradora (be51: o evento de permanência): de que time, quem encaixou,
// quando começou e acaba, quanto tempo cada jogador já passou no círculo (be63: é o que divide o
// prêmio) e, sem ninguém do time no círculo, até quando dá para voltar (`graceUntil`).
export type MinerBattery = { team: Team; ownerId: string; startedAt: number; endsAt: number; time: Map<string, number>; graceUntil?: number };

// Mineradora (be19). Com bateria, liga o evento de permanência do be51 (app/game/miner.ts).
export type Miner = {
  position: Position;
  battery: MinerBattery | null;
  // be63: até quando a mineradora recusa outra bateria, depois de uma extração.
  readyAt?: number;
  // Próximo clique da máquina trabalhando (só som, a cada 5 s).
  nextAt: number;
  lastTick: number;
  // be34: o zumbido já começou nesta bateria (a view precisa ir uma vez quando ele começa).
  humming?: boolean;
};

// be34: onde está o zumbido da mineradora em relação ao jogador, em células.
export type MinerHum = { dx: number; dy: number };

// O que a tela recebe da mineradora (só quando alguma célula da área está à vista).
// be51: `circle` é o círculo do evento (centro e raio em células), só com ela ligada; `grace` = o time
// da bateria está fora do círculo (a tela pisca o círculo).
export type MinerView = { x: number; y: number; area: Yard; on: boolean; remainingMs: number; circle?: { x: number; y: number; radius: number }; grace?: boolean };

// Aviso para um jogador ou para um time inteiro.
export type Notice = { code: NoticeCode; team?: Team; playerId?: string; balance?: MinerBalance };

export type CavePlayer = {
  id: string;
  username: string;
  team: Team;
  // Skin escolhida na sala (só aparência).
  skin?: SkinId;
  // Célula onde o centro do boneco está: é ela que as regras usam (visão,
  // golpe, tiro, C4).
  position: Position;
  // Posição contínua do centro, em células (movimento livre).
  exact: { x: number; y: number };
  // Andar: 0 no chão, 1 em cima do telhado da casa (sobe e desce pela escada).
  floor: number;
  // be34: minas (índice da célula) a menos de MINE_BEEP_RANGE dele: o bip já tocou para essas.
  nearMines?: Set<number>;
  // Acabou de usar a escada e ainda está na célula dela: só usa de novo depois de sair.
  stairsLocked?: boolean;
  // Mirando com o botão direito (arma com luneta na mão): anda a 1/3 e enxerga mais longe.
  aiming?: boolean;
  // Morreu e espera para renascer: fica parado onde caiu (a tela mostra uma lápide).
  dead?: Death;
  // be47: espantalho de teste (app/game/dummy.ts): não anda e volta sozinho para `home`.
  dummy?: { home: Position };
  points: number;
  // Saldo de material industrial (be19): fica ao trocar de time; ao morrer, segue a regra da sala (be56).
  industrial: number;
  // Munição que o jogador leva (leve, média e pesada): a recarga (R) gasta dela.
  ammoStock: Record<AmmoKind, number>;
  facing: Direction;
  // Ângulo atual da mira em graus (zero à direita, sentido horário).
  aimAngle: number;
  // Para onde o rosto do boneco olha (be15): a mira que o navegador manda,
  // só para o desenho. Nenhuma regra lê este campo.
  lookAngle: number;
  slots: (WeaponSlot | null)[];
  // Carregando a bandeira deste time (inimigo): não usa arma nem item até soltar (G).
  carrying?: Team;
  // Mochila do inventário (27 espaços) e o espaço de armadura (app/game/inventory.ts).
  backpack: (WeaponSlot | null)[];
  armor: WeaponSlot | null;
  selectedSlot: number;
  steps: number;
  // Quantas armas ficaram prontas (na compra ou ao terminar de construir).
  purchases: number;
  punches: number;
  lastMoveAt: number;
  // Passos guardados (até MOVE_BURST_STEPS), repostos com o tempo.
  moveTokens: number;
  // Distância andada desde a última troca de pernas (anima o andar).
  walked: number;
  // Último pedido de passo processado: o navegador corrige a previsão a partir dele.
  inputSeq: number;
  lastPunchAt: number;
  // Quando deu o último dash (ele tem espera própria, a `dashCooldown` da arma).
  lastDashAt?: number;
  // Cheats de teste ligados (só em desenvolvimento): app/game/cheats.ts.
  cheats?: Partial<Record<CheatId, boolean>>;
  // Vida atual (0 a MAX_HEALTH; pode ter casas decimais, ex.: 66,6).
  health: number;
  // be44: abates, mortes e capturas na partida, e o último ping (ms) que o navegador informou (app/game/roster.ts).
  kills?: number;
  deaths?: number;
  captures?: number;
  ping?: number;
  // Quantos dashes deu (Espada/Picareta): a tela anima a cada mudança.
  dashes: number;
  // Direção do último dash em graus (múltiplo de 45°: reta ou diagonal).
  dashAngle?: number;
  // be22: quantos tiros deste jogador já tiraram vida de um inimigo (a tela toca o som de acerto).
  hitsLanded?: number;
  // be22: onde o último dash começou (a tela desenha o raio daqui até o boneco)
  // e o dash em andamento, se houver (app/game/dash.ts).
  dashFrom?: Position;
  dashing?: DashState;
  // Puxando a corda do arco desde quando (app/game/draw.ts).
  drawingSince?: number;
  // Girando com o machado (app/game/spin.ts) e quando o último giro começou.
  spinning?: { until: number; nextHitAt: number; weapon: Weapon };
  lastSpinAt?: number;
  // be30: empurrão da explosão em andamento (app/game/knockback.ts). Enquanto
  // houver, o jogador não anda nem ataca.
  knockback?: KnockbackState;
  // Direção do último golpe em graus (be21): o braço vai para lá. Só para o
  // desenho; nenhuma regra lê este campo.
  hitAngle?: number;
  // Quando o soco acertou um bloco pela última vez (be21): o próximo soco
  // espera PUNCH_BLOCK_COOLDOWN_MS a partir daqui.
  punchBlockAt?: number;
  // Antes disso não dispara: trava depois de recarregar (Pistola, be15).
  reloadReadyAt: number;
  // be40: aplicando uma poção (a da mão, `slot`) em si ou num aliado; a cura cai em `endsAt`.
  healing?: { slot: WeaponSlot; targetId: string; endsAt: number };
  // be40: quantas vezes foi curado (a tela solta as bolhas verdes a cada mudança).
  heals?: number;
  // be61: levou dano desde o último tique; até quando a estação de cura espera; quando cai o próximo pulso.
  hurt?: boolean;
  noHealUntil?: number;
  nextHealAt?: number;
  // be54: saqueando uma lápide (tecla F): os materiais vêm em `endsAt`; `done` = completou e pode tirar itens.
  looting?: { graveId: number; endsAt: number; done: boolean };
};

// Dash em andamento (be22): passo de 8 direções, células que faltam, ritmo e
// quem já levou golpe (id → golpes) neste dash.
export type DashState = {
  step: Position;
  weapon: Weapon;
  cellsLeft: number;
  stepMs: number;
  nextStepAt: number;
  until: number;
  hits: Record<string, number>;
};

// Empurrão da explosão em andamento (be30): como o dash, anda uma célula a
// cada `stepMs`, mas sem animação e sem ferir ninguém. `order` diz quem anda
// primeiro no mesmo tique (o mais longe do C4 antes, para não travar ninguém).
export type KnockbackState = {
  step: Position;
  cellsLeft: number;
  stepMs: number;
  nextStepAt: number;
  order: number;
};

// Projétil de arma de distância voando (be08): anda uma célula a cada
// `stepMs` na direção do disparo, até gastar `remaining` células.
export type Projectile = {
  id: number;
  // Boca da arma na hora do tiro e se o dono mirava (shotgun: o dano cai com a distância daqui).
  start?: { x: number; y: number };
  aimed?: boolean;
  ownerId: string;
  // be39: tiro de torreta — o time dela decide quem ele acerta (o dono pode ter saído da partida).
  team?: Team;
  position: Position;
  // Onde o tiro saiu (be17): a luz do rastro não passa daqui para trás.
  from: Position;
  direction: Direction;
  angle: number;
  remaining: number;
  stepMs: number;
  nextStepAt: number;
  weaponType: WeaponType;
  // Shotgun: quem este disparo já empurrou (o mesmo conjunto em todos os chumbos dele).
  pushed?: Set<string>;
  // A arma que disparou: alcance, impacto e explosão ao parar.
  weapon: Weapon;
  // Disparado do telhado: passa por cima das paredes e não quebra blocos.
  fromRoof?: boolean;
};

// C4 plantado (be14): fica parado até o dono detonar (tecla F).
export type PlantedCharge = {
  id: number;
  ownerId: string;
  position: Position;
  // A arma que plantou: raio, forma e dano da explosão.
  weapon: Weapon;
};

// Explosão de C4 recente (be15): a tela solta partículas e treme por perto.
// Fica na caverna por pouco tempo (`at` = quando explodiu).
export type Explosion = { id: number; position: Position; radius: number; at: number };

// Bandeira de cada time (pique bandeira, app/game/ctf.ts): na base (dentro da casa),
// na mão de um inimigo, ou caída no chão (`at`, jogada de `from`) até `returnAt`,
// quando volta sozinha para a base. Quem soltou só pega de novo depois de `pickableAt`.
export type FlagState =
  | { status: "base" }
  | { status: "carried"; carrierId: string }
  | { status: "dropped"; at: { x: number; y: number }; from: { x: number; y: number }; returnAt: number; dropperId?: string; pickableAt: number };

// Fim da partida: o time que levou a bandeira inimiga para dentro da própria casa.
export type MatchEnd = { team: Team; scorer: string; at: number; position: { x: number; y: number } };

export type Cave = {
  // be48: sorteio da dispersão dos tiros (os testes fixam; sem ele, Math.random).
  random?: () => number;
  map: CaveMap;
  // be57: as células do começo da partida: a cada ponto, o que foi minerado volta por elas.
  startCells: CellChar[];
  flagStates: Record<Team, FlagState>;
  // be42: bandeiras capturadas por cada time e quantas vencem a partida.
  score: Record<Team, number>;
  capturesToWin: number;
  // be56: o que se perde ao morrer nesta sala.
  lootRule: LootRule;
  winner?: MatchEnd;
  players: Map<string, CavePlayer>;
  projectiles: Projectile[];
  charges: PlantedCharge[];
  // Dano já levado pelas paredes de pé, por índice da célula (y * largura + x).
  wallDamage: Map<number, number>;
  explosions: Explosion[];
  // Construções, por índice da célula (app/game/structures.ts).
  structures: Map<number, Structure>;
  // Armazém de cada time (app/game/warehouse.ts): os materiais e as munições da base. Nulo até o time
  // consertar o da casa, e de novo se ele for quebrado.
  warehouses: Record<Team, Warehouse | null>;
  // O que cada time já entregou para o conserto de cada construção da base (app/game/base-buildings.ts).
  repairs: Record<Team, Record<BaseBuildingId, RepairMaterials>>;
  // be61: a estação de cura de cada casa (não é estrutura: o balcão ocupa a célula e não apanha).
  stations: HealingStation[];
  // Itens largados no chão com a tecla G (app/game/ground-items.ts).
  groundItems: GroundItem[];
  // be54: lápides de quem morreu, com o que ele levava (app/game/grave.ts). A mais antiga primeiro.
  graves: Grave[];
  // Casa inicial de cada time, em volta da bandeira (app/game/house.ts).
  houses: House[];
  // Mineradora da terra de ninguém (be19), se o mapa tiver uma.
  miner?: Miner;
  // Avisos esperando para serem enviados (o servidor esvazia a fila a cada envio).
  notices: Notice[];
  // be29: sons do mundo esperando para irem aos jogadores (app/game/sound.ts).
  sounds?: SoundEvent[];
};

// Item solto no chão: a arma (ou o que for) como estava no espaço, onde caiu, quem soltou
// (só ele espera um instante para pegar de novo) e quando some sozinho.
export type GroundItem = { id: number; slot: WeaponSlot; at: Position; dropperId: string; pickableAt: number; expiresAt: number };

// be54: lápide de quem morreu (app/game/grave.ts): onde caiu (posição contínua), de quem era, os itens e os
// materiais (comuns e industriais) que ficaram nela e quando some.
export type Grave = {
  id: number;
  at: { x: number; y: number };
  ownerId: string;
  ownerName: string;
  slots: (WeaponSlot | null)[];
  backpack: (WeaponSlot | null)[];
  armor: WeaponSlot | null;
  points: number;
  industrial: number;
  expiresAt: number;
};

// be54: lápide à vista (coordenadas da view) e o que a tela precisa do saque: o convite do F (com os
// segundos que faltam, saqueando) e o painel da lápide aberta (os itens dela).
export type VisibleGrave = { id: number; x: number; y: number; owner: string };
export type LootHintView = { at: Position; remainingMs?: number };
export type GravePanelView = { graveId: number; owner: string; slots: (SlotView | null)[]; backpack: (SlotView | null)[]; armor: SlotView | null };

// Casa (fase B): quadrado de `size` células com canto em (x, y), paredes na
// borda, porta e escada para o andar de cima (o telhado).
// `shop`: a célula da loja da casa (F perto dela abre a loja).
export type House = { team: Team; x: number; y: number; size: number; door: Position; stairs: Position; shop: Position };

// Projétil que o jogador enxerga, em coordenadas da view.
// `weapon`: nome da arma que disparou (a tela desenha a bala da Pistola diferente da flecha).
// `id`: o mesmo projétil entre views (be17): a tela desliza o mesmo desenho.
// `width`: largura do tiro em células (be22): a tela desenha proporcional a ela.
// `start`: de onde saiu (coordenadas da view), só para tiro vindo do andar de cima (torre de vigia):
// a tela faz a bala sair da altura da arma e descer até o chão.
export type VisibleProjectile = { id: number; x: number; y: number; direction: Direction; angle?: number; weaponType: WeaponType; weapon?: string; width?: number; start?: { x: number; y: number } };

// Explosão que o jogador enxerga, em coordenadas da view (`id` = cada explosão anima uma vez).
export type VisibleExplosion = { id: number; x: number; y: number; radius: number };

// O que a tela precisa para desenhar e animar um boneco.
// Como o jogador morreu: arma (com o nome da arma), bomba C4 ou mina terrestre.
export type DeathCause = { how: "weapon"; weapon: string } | { how: "c4" } | { how: "mine" };
// Quem matou (sem nome: foi a própria bomba, mina etc.) e quando pode renascer.
export type Death = { cause: DeathCause; killer?: string; until: number };
// O que a tela de morte mostra; o tempo que falta corre na tela a partir de `remainingMs`.
export type DeathView = DeathCause & { killer?: string; remainingMs: number };

export type SpriteState = {
  username: string;
  team: Team;
  facing: Direction;
  // Ângulo da mira, em graus: o rosto olha para lá (be15). Sem ele, o rosto
  // olha para `facing`.
  lookAngle?: number;
  // Nome e tipo da arma em uso, só se estiver pronta.
  weapon: string | null;
  weaponType: WeaponType | null;
  steps: number;
  punches: number;
  // Cresce a cada arma pronta: a tela faz o brilho roxo.
  purchases: number;
  // Vida atual (0 a MAX_HEALTH) e nº de dashes (a tela anima a cada mudança).
  health: number;
  dashes: number;
  // Direção do último dash em graus (o rastro e o corte seguem ela, inclusive na diagonal).
  dashAngle?: number;
  // be22: célula do mapa onde o último dash começou (o raio vai dela até o boneco).
  dashFrom?: Position;
  // Direção do último golpe em graus (be21): o braço vai até o bloco atingido.
  hitAngle?: number;
  // Morto: no lugar do boneco aparece uma lápide.
  dead?: boolean;
  // Girando com o machado: a tela faz o boneco rodopiar.
  spinning?: boolean;
  // be47: espantalho de teste (a tela desenha o espantalho, o dano em cima e pisca vermelho morto).
  dummy?: boolean;
  // Puxando a corda do arco: a tela mostra o arco envergando.
  drawing?: boolean;
  // Carregando a bandeira deste time: a tela desenha a bandeira na mão.
  carryingFlag?: Team;
  // be37: armadura vestida (muda o corpo do boneco) e a vida máxima, só quando
  // a armadura dá vida extra (sem ela, MAX_HEALTH).
  armor?: ArmorLook;
  maxHealth?: number;
  // Skin escolhida na sala (só aparência); sem ela, o aventureiro original.
  skin?: SkinId;
  // be40: quantas vezes foi curado por poção (a tela solta bolhas verdes a cada mudança).
  heals?: number;
};

// be40: convite de cura (tecla F) — o aliado ferido colado que a poção da mão cura.
export type HealHintView = { username: string };

// x, y: célula na janela · at: posição contínua no mapa (movimento livre).
export type VisiblePlayer = SpriteState & { x: number; y: number; at?: { x: number; y: number }; floor?: number };

// be23: espera da arma na mão — quanto falta e quanto ela dura no total (ms).
export type WeaponWait = { remainingMs: number; totalMs: number };

// be44: uma linha da tabela de jogadores (ao lado do menu do Esc). Sem `ping`, o navegador ainda não mediu.
export type RosterEntry = { username: string; team: Team; kills: number; deaths: number; captures: number; ping?: number };

export type PlayerView = {
  // be23: espera da arma na mão; ausente quando não há espera.
  weaponWait?: WeaponWait;
  rows: string[];
  // Visão em linha reta no mapa inteiro: espaços permanecem ocultos, sem
  // revelar células atrás de paredes. `rows` continua sendo a janela da tela.
  sightRows?: string[];
  // Mineradora à vista (ou sempre, no cheat "ver tudo").
  miner?: MinerView;
  // be34: zumbido da mineradora ligada, para quem está ao alcance (mesmo sem ver).
  minerHum?: MinerHum;
  // Só aparece enquanto o jogador está morto.
  death?: DeathView;
  // be22: quantos tiros do jogador já acertaram um inimigo (subiu = som de acerto).
  hitsLanded?: number;
  // Cheats de teste ligados (a tela mostra o menu e ajusta o que depende deles).
  cheats?: CheatId[];
  // "Ver tudo" ligado: a tela mostra o mapa inteiro, sem sombra nem telhado.
  reveal?: boolean;
  // Célula do mapa no canto superior esquerdo da janela: com ela a tela sabe
  // a posição absoluta de cada quadrado (arte fixa por célula, área explorada).
  origin: Position;
  players: VisiblePlayer[];
  self: SpriteState;
  // Posição contínua do próprio boneco no mapa e o último pedido de passo
  // processado (para corrigir a previsão do navegador).
  selfAt?: { x: number; y: number };
  inputSeq?: number;
  // Nome da arma de cada espaço (vazio = null).
  slots: (string | null)[];
  // Detalhes de cada espaço: preço, tipo e descrição.
  slotDetails: (SlotView | null)[];
  // Mineradora ligada (bateria de algum time): de quem é e quanto falta para desligar.
  minerTimer?: { team: Team; remainingMs: number; totalMs: number };
  // be51: ninguém do time da bateria no círculo do evento: quanto falta para a missão ser perdida
  // (de `totalMs`). Só vai para o time da bateria.
  minerGrace?: { remainingMs: number; totalMs: number };
  // be63: espera até poder encaixar outra bateria.
  minerReload?: { remainingMs: number; totalMs: number };
  // Parceiros de time vivos, onde estiverem no mapa (o minimapa e as setas da borda
  // da tela mostram). Inimigo nunca vem aqui.
  allies?: { username: string; x: number; y: number }[];
  // Memória do mapa do jogador (o que ele já viu; espaço = nunca visto) e a
  // versão dela. As linhas só vêm quando a versão muda; sem elas, vale a última recebida.
  memoryRows?: string[];
  // be62: quantos pontos já refizeram o mapa nesta partida. Mudou: a tela apaga o desenho do mapa antigo.
  mapResets?: number;
  memoryVersion?: number;
  // Número da partida (muda a cada mapa novo): a tela esquece o mapa lembrado quando ele muda.
  round?: number;
  // Pique bandeira: onde está a bandeira de cada time. Caída só vem se estiver à vista;
  // `returnMs` é quanto falta para ela voltar para a casa (de `totalMs`).
  flagStates?: VisibleFlag[];
  // be42: placar (bandeiras capturadas por time) e a meta para vencer.
  score?: { vermelho: number; azul: number; target: number };
  // Fim da partida: quem venceu, quem fez o ponto, onde, os jogadores de cada time e
  // quanto falta para a próxima partida começar.
  match?: { winner: Team; scorer: string; at: { x: number; y: number }; players: { username: string; team: Team }[]; restartMs: number };
  // Inventário (tecla Tab): a mochila (27 espaços) e o espaço de armadura.
  backpack?: (SlotView | null)[];
  armor?: SlotView | null;
  // be37: quanto do passo normal o jogador anda com a armadura vestida (a tela prevê igual).
  armorSpeed?: number;
  selectedSlot: number;
  points: number;
  // Saldo de material industrial do jogador (be19).
  industrial?: number;
  // Munição que o jogador leva.
  ammoStock?: Record<AmmoKind, number>;
  // Armazém do próprio time: o estoque da base e se o jogador está perto para abrir (Tab ou F). Só vem
  // com o jogador dentro da área de construção da base e com o time tendo um armazém.
  warehouse?: WarehouseView;
  // Quantos C4 do próprio jogador estão plantados (F detona; sem nenhum, F perto do armazém abre o armazém).
  plantedCharges?: number;
  // Perto da loja da própria casa (e ela é o que está mais perto: F abre a loja). Só então a loja compra.
  shopNear?: boolean;
  // be61: a construção quebrada que o F conserta agora, o que ainda falta e onde ela fica (célula do mapa).
  repairHint?: { building: BaseBuildingId; missing: RepairMaterials; at: Position };
  // be61: estações de cura em células visíveis (coordenadas da view).
  stations?: VisibleStation[];
  // be45: perto da loja da própria casa (mesma distância da compra): o inventário deixa vender.
  canSell?: boolean;
  // Itens no chão em células visíveis (coordenadas da view).
  groundItems?: VisibleGroundItem[];
  // be54: lápides à vista (só as de quem já renasceu: a do morto é o próprio boneco caído), o convite
  // "F: Saquear corpo" e o painel da lápide que o jogador terminou de saquear.
  graves?: VisibleGrave[];
  lootHint?: LootHintView;
  gravePanel?: GravePanelView;
  team: Team;
  aimAngle?: number;
  projectiles: VisibleProjectile[];
  // Paredes visíveis que já levaram golpe e seguem de pé, em coordenadas da view,
  // com o estágio da rachadura (1 a 4, be27).
  cracks: VisibleCrack[];
  // Construções à vista (coordenadas da view) e a área onde o time pode construir.
  structures?: VisibleStructure[];
  base?: { x: number; y: number; radius: number };
  // be39: perto de uma torreta do próprio time, o convite de recarga (tecla F).
  turretReload?: TurretReloadView;
  // be44: todos os jogadores da sala com abates, mortes, capturas e ping, montados em app/game/roster.ts
  roster?: RosterEntry[];
  // be40: poção na mão e aliado ferido colado: "Aperte F para curar {nome}".
  healHint?: HealHintView;
  // be44 (tecla F): a bandeira inimiga ao alcance para pegar e o encaixe da mineradora ao alcance (com bateria
  // no inventário), em células do mapa. Ausentes quando não há.
  flagPickup?: Position;
  batteryDock?: Position;
  // Casas (mapa) e o andar do próprio boneco (fase B).
  houses?: House[];
  selfFloor?: number;
  // C4 plantados em células visíveis, em coordenadas da view (ausente = nenhum).
  charges?: Position[];
  // Explosões recentes em células visíveis (ausente = nenhuma).
  explosions?: VisibleExplosion[];
  // Células acesas por tiro ou explosão (be17) que o jogador enxerga, em
  // coordenadas da view (ausente = nenhuma). A tela as desenha claras.
  lit?: Position[];
};

// `angle`: direção (graus) de quem vê até a bandeira fora de casa (na mão de alguém ou caída), para a seta.
export type VisibleFlag = { team: Team; status: "base" | "carried" | "dropped"; at?: { x: number; y: number }; from?: { x: number; y: number }; returnMs?: number; totalMs?: number; carrier?: string; angle?: number };
