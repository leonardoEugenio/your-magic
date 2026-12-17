// Perfil de audição: como o volume de um som cai com a distância (em células).
export const FALLOFFS = ["linear", "suave"] as const;
export type Falloff = (typeof FALLOFFS)[number];

export type SoundProfile = {
  range: number; // de `range` células em diante não se ouve
  fullVolumeRange: number; // até aqui o volume é o base
  volume: number; // volume base, de 0 a 1
  falloff: Falloff;
  pan?: number; // 0 a 1: quanto o som vai para o lado da fonte (sem o campo, DEFAULT_PAN); 0 = sempre no centro
};

// Não vai 100% para um ouvido só: soa estranho no fone.
export const DEFAULT_PAN = 0.8;

// be29: sons do mundo — o servidor registra na posição e manda a quem está ao alcance.
export const WORLD_SOUNDS = [
  "tiro",
  "flecha-voo",
  "flecha-acerta",
  "bomba",
  "bloco-quebra",
  "dash",
  "clique-mineradora",
  // be34: construção, porta, partida da mineradora e bip da mina (este, só para quem chegou perto).
  "construcao-colocada",
  "porta-abre",
  "porta-fecha",
  "mineradora-liga",
  "bip-mina",
  // be35: moeda na compra (só para quem comprou) e a espada cortando o ar.
  "moeda-compra",
  "espada-corta-ar",
  // be39: tiro único da torreta e a recarga dela (tecla F).
  "tiro-metralhadora",
  "recarga-torreta",
  // be43: bolhas na água enquanto a poção é aplicada e uma bolha só quando a cura acontece.
  "cura-bolhas",
  "cura-bolha-fim",
  // be41: passo de quem anda, ouvido até 5 células (dá para ouvir o inimigo no escuro).
  "passo",
  // be43: "plin" metálico quando a munição da arma acaba (só para quem ficou sem).
  "sem-municao",
] as const;
export type WorldSoundKey = (typeof WORLD_SOUNDS)[number];
// be29: sons do próprio jogador — o navegador toca a partir da view (contador de acertos e vida).
// be44: a roda de construção fecha (`roda-fecha`) e escolhe uma peça (`roda-escolhe`).
// Renascer, cliques e painéis do menu, avisos, bandeira e começo e fim da partida: sons de interface, no centro.
export const LOCAL_SOUNDS = [
  "acerto-jogador", "dano-recebido", "troca-item", "roda-fecha", "roda-escolhe",
  "renascer", "menu-clique", "menu-abre", "menu-fecha", "aviso-bom", "aviso-alarme", "bandeira-pega", "bandeira-captura", "partida-comeca", "vitoria", "derrota",
] as const;
export type LocalSoundKey = (typeof LOCAL_SOUNDS)[number];
// be34: sons contínuos — o navegador toca em loop enquanto a view traz a fonte (zumbido da mineradora ligada).
export const LOOP_SOUNDS = ["mineradora-ligada"] as const;
export type LoopSoundKey = (typeof LOOP_SOUNDS)[number];
// Sons do mundo que a própria tela percebe e toca na posição de quem fez (o servidor não manda nada
// novo): o que cada boneco acabou de fazer (app/lib/actor-sounds.ts) e o som do servidor trocado
// pela arma de quem atirou ou golpeou (app/lib/heard-sounds.ts).
export const SEEN_SOUNDS = ["machado-golpe", "machado-giro", "picareta-pedra", "morte", "c4-planta", "tiro-shotgun", "tiro-sniper", "arco-puxa"] as const;
export type SeenSoundKey = (typeof SEEN_SOUNDS)[number];
export type SoundKey = WorldSoundKey | LocalSoundKey | LoopSoundKey | SeenSoundKey;

// Parâmetros de cada som carregado (app/lib/sound-catalog.ts).
export type SoundSpec = {
  files: string[]; // variações aprovadas, arquivos de public/sounds (se alternam a cada toque)
  rmsDb: number; // volume médio medido dos arquivos, em dB (base do balanceamento)
  pitch: number; // altura: velocidade de reprodução (1 = original)
  pitchVariance: number; // a cada toque a altura varia até ± essa fração (0,05 = ±5%)
  profile: SoundProfile; // volume, alcance, queda e lado
};

// Som do mundo registrado na caverna (some depois de ir para os jogadores).
// be34: com `listenerId`, só esse jogador recebe (bip da mina, aviso pessoal).
export type SoundEvent = { id: number; key: WorldSoundKey; position: { x: number; y: number }; listenerId?: string };
// O que um jogador recebe: o som e onde ele está em relação ao jogador, em células.
export type HeardSound = { id: number; key: WorldSoundKey; dx: number; dy: number };
// Um som pronto para tocar: qual e onde, em células a partir do jogador.
export type PlacedSound = { key: SoundKey; dx: number; dy: number; id?: number };
