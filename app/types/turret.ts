// Torretas (be39): os nove parâmetros de cada tipo ficam no catálogo
// (app/game/turret-catalog.ts), para que as próximas torretas mudem só números.

export const TURRET_TYPES = ["torreta"] as const;
export type TurretType = (typeof TURRET_TYPES)[number];

export type TurretStats = {
  // Os nove parâmetros da tabela da spec.
  // Alcance, em células a partir do centro dela.
  range: number;
  // Espera entre uma rajada e a próxima (ms), contada do último tiro.
  waitMs: number;
  // Vida que cada tiro tira de um inimigo.
  damage: number;
  // Tiros por rajada.
  burst: number;
  // Dispersão total, em graus (o desvio de cada tiro vai até metade dela para cada lado).
  spread: number;
  // Tempo entre os tiros da mesma rajada (ms).
  cadenceMs: number;
  // Chance (0 a 1) de a bala sair na direção do alvo; o resto passa ao lado.
  hitRate: number;
  // Tempo com o mesmo alvo antes do primeiro tiro (ms).
  acquireMs: number;
  // Velocidade de rotação do cano, em graus por segundo.
  rotationSpeed: number;
  // Preço de construção e munição (a torreta nasce com `startAmmo` e guarda até `maxAmmo`).
  cost: { matter: number; industrial: number };
  startAmmo: number;
  maxAmmo: number;
  // Recarga (tecla F, perto dela): até `amount` tiros por vez, tirados da munição média do armazém do time.
  reload: { amount: number };
};

// Estado de uma torreta no mapa (guardado na construção). Ângulo em graus:
// zero à direita, sentido horário.
export type TurretState = {
  kind: TurretType;
  ammo: number;
  angle: number;
  // O alvo atual e desde quando ela mira nele (a aquisição conta daqui).
  targetId?: string;
  acquiredAt?: number;
  // Última vez que a torreta andou (o giro do cano depende do tempo passado).
  lastStepAt?: number;
  // Tiros que ainda faltam na rajada em andamento e quando sai o próximo.
  burstLeft: number;
  nextShotAt: number;
  // Antes disso ela não começa outra rajada.
  nextBurstAt: number;
};

// O que a view leva de cada torreta: o ângulo do cano e, só para o próprio time, a munição.
export type VisibleTurret = { angle: number; ammo?: number };

// O convite de recarga da tela (tecla F): quantas balas entram agora (o que cabe e o que o armazém tem)
// e quanta munição média o armazém guarda; sem nenhuma, F não recarrega (`affordable` falso).
// `at`: célula do mapa da torreta (be44: o balão de ajuda fica em cima dela).
export type TurretReloadView = { amount: number; stock: number; affordable: boolean; at: { x: number; y: number } };
