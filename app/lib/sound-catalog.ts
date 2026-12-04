import type { SoundKey, SoundSpec } from "@/app/types/sound";

// be29: os sons do jogo e os parâmetros de cada um — um lugar só para ajustar.
// Os sons novos (sufixo -eN) passam por kit/limpar.mjs da skill gerar-audio: sem chiado, sem sobra no começo
// e no fim, mono e pico em -1 dB; o rmsDb é o que o limpar.mjs mede. Exceção, a pedido do usuário: morte,
// picareta, renascer, sem munição, shotgun, sniper e vitória ficaram com o arquivo inteiro (sem o corte).
// Arquivos: variações aprovadas, em MP3 mono de 96 kbps em public/sounds/ (skill gerar-audio). O MP3 tem
// um quinto do tamanho do WAV e o navegador o abre com o mesmo início e a mesma duração (sem atraso no golpe).
//
// Balanceamento (ASM-193): `rmsDb` é o volume médio medido dos arquivos; o volume do perfil leva cada som ao
// alvo do tipo. A explosão é a referência (volume 1); o resto fica abaixo dela:
//   tiro e dano −24 dB · acerto −25 · flecha, dash e bloco −27 (o bloco repete muito) · clique da mineradora −30.
// be34 (ASM-230): partida da mineradora −25 · construção −27 · portas −28 · e os discretos, abaixo do clique:
//   zumbido da mineradora −31 · bip da mina −32 · troca de item −33.
// be35 (ASM-234): moeda da compra −25 · espada cortando o ar −27.
// Volume efetivo = rmsDb + 20·log10(volume). Alcance em células (a visão é 9).
export const SOUND_CATALOG: Record<SoundKey, SoundSpec> = {
  bomba: {
    files: ["bomba-v4"],
    rmsDb: -22.8,
    pitch: 1,
    pitchVariance: 0.04,
    profile: { range: 20, fullVolumeRange: 4, volume: 1, falloff: "suave" },
  },
  tiro: {
    files: ["tiro-pistola-v1", "tiro-pistola-v2"],
    rmsDb: -18.1,
    pitch: 1,
    pitchVariance: 0.05,
    profile: { range: 14, fullVolumeRange: 2, volume: 0.5, falloff: "suave" },
  },
  "flecha-voo": {
    files: ["flecha-voo-v3"],
    rmsDb: -18.7,
    pitch: 1,
    pitchVariance: 0.05,
    profile: { range: 8, fullVolumeRange: 2, volume: 0.39, falloff: "suave" },
  },
  "flecha-acerta": {
    files: ["flecha-acerta-v4"],
    rmsDb: -17.9,
    pitch: 1,
    pitchVariance: 0.06,
    profile: { range: 8, fullVolumeRange: 2, volume: 0.35, falloff: "suave" },
  },
  dash: {
    files: ["dash-v3", "dash-v5"],
    rmsDb: -17.3,
    pitch: 1,
    pitchVariance: 0.05,
    profile: { range: 6, fullVolumeRange: 2, volume: 0.33, falloff: "suave" },
  },
  "bloco-quebra": {
    files: ["bloco-quebra-v1", "bloco-quebra-v3", "bloco-quebra-v5"],
    rmsDb: -24.1,
    pitch: 1,
    pitchVariance: 0.08,
    profile: { range: 10, fullVolumeRange: 2, volume: 0.72, falloff: "suave" },
  },
  "clique-mineradora": {
    files: ["clique-mineradora-v4"],
    rmsDb: -24.7,
    pitch: 1,
    pitchVariance: 0.03,
    profile: { range: 7, fullVolumeRange: 2, volume: 0.54, falloff: "linear" },
  },
  // be34: sons do mundo das construções, da porta e da mineradora.
  "construcao-colocada": {
    files: ["construcao-colocada-v4"],
    rmsDb: -18.8,
    pitch: 1,
    pitchVariance: 0.05,
    profile: { range: 8, fullVolumeRange: 2, volume: 0.39, falloff: "suave" },
  },
  "porta-abre": {
    files: ["porta-abre-v3"],
    rmsDb: -17.5,
    pitch: 1,
    pitchVariance: 0.04,
    profile: { range: 8, fullVolumeRange: 2, volume: 0.3, falloff: "suave" },
  },
  "porta-fecha": {
    files: ["porta-fecha-v5"],
    rmsDb: -18.1,
    pitch: 1,
    pitchVariance: 0.04,
    profile: { range: 8, fullVolumeRange: 2, volume: 0.32, falloff: "suave" },
  },
  // Partida com alarme: todos até 50 células ouvem que a mineradora foi ligada.
  "mineradora-liga": {
    files: ["mineradora-liga-v1"],
    rmsDb: -19.8,
    pitch: 1,
    pitchVariance: 0,
    profile: { range: 50, fullVolumeRange: 2, volume: 0.55, falloff: "suave" },
  },
  // Bip da mina: só quem chegou a ~10 células recebe (som pessoal); discreto, cheio até 10.
  "bip-mina": {
    files: ["bip-mina-sintetizado-v5"],
    rmsDb: -16.1,
    pitch: 1,
    pitchVariance: 0,
    profile: { range: 12, fullVolumeRange: 10, volume: 0.16, falloff: "linear" },
  },
  // Zumbido em loop enquanto a mineradora minera (v1 e v2 se alternam), mais baixo que a partida.
  "mineradora-ligada": {
    files: ["mineradora-ligada-v1", "mineradora-ligada-v2"],
    rmsDb: -17.2,
    pitch: 1,
    pitchVariance: 0,
    profile: { range: 50, fullVolumeRange: 2, volume: 0.2, falloff: "suave" },
  },
  // be35: ka-ching da compra, só para quem comprou (vai com listenerId, a distância é zero), no centro.
  "moeda-compra": {
    files: ["moeda-compra-v1"],
    rmsDb: -19.6,
    pitch: 1,
    pitchVariance: 0,
    profile: { range: 1, fullVolumeRange: 1, volume: 0.54, falloff: "linear", pan: 0 },
  },
  // be35: golpe normal da Espada cortando o ar.
  "espada-corta-ar": {
    files: ["espada-corta-ar-b-v5"],
    rmsDb: -16.7,
    pitch: 1,
    pitchVariance: 0.06,
    profile: { range: 6, fullVolumeRange: 2, volume: 0.3, falloff: "suave" },
  },
  // Sons do próprio jogador: tocam no centro (pan 0) e o alcance não conta (o navegador toca direto).
  "acerto-jogador": {
    files: ["acerto-jogador-v1", "acerto-jogador-v3", "acerto-jogador-v5"],
    rmsDb: -21.3,
    pitch: 1,
    pitchVariance: 0.04,
    profile: { range: 1, fullVolumeRange: 1, volume: 0.65, falloff: "linear", pan: 0 },
  },
  "dano-recebido": {
    files: ["dano-recebido-v3", "dano-recebido-v5"],
    rmsDb: -12,
    pitch: 1,
    pitchVariance: 0.03,
    profile: { range: 1, fullVolumeRange: 1, volume: 0.25, falloff: "linear", pan: 0 },
  },
  // be34: clique bem baixinho da troca do item da mão.
  "troca-item": {
    files: ["troca-item-v5"],
    rmsDb: -16.2,
    pitch: 1,
    pitchVariance: 0.03,
    profile: { range: 1, fullVolumeRange: 1, volume: 0.14, falloff: "linear", pan: 0 },
  },
  // be44: roda de construção, discretos como a troca de item (≈ −31 dB), no centro (escolhidos pelo usuário).
  "roda-fecha": {
    files: ["espada-corta-ar-v2"],
    rmsDb: -17.3,
    pitch: 1,
    pitchVariance: 0.03,
    profile: { range: 1, fullVolumeRange: 1, volume: 0.2, falloff: "linear", pan: 0 },
  },
  "roda-escolhe": {
    files: ["clique-mineradora-v1"],
    rmsDb: -19.5,
    pitch: 1,
    pitchVariance: 0.03,
    profile: { range: 1, fullVolumeRange: 1, volume: 0.27, falloff: "linear", pan: 0 },
  },
  // be39: tiro único da torreta e a recarga dela, com áudio próprio.
  "tiro-metralhadora": {
    files: ["tiro-metralhadora-e1"],
    rmsDb: -17.5,
    pitch: 1,
    pitchVariance: 0.05,
    profile: { range: 14, fullVolumeRange: 2, volume: 0.42, falloff: "suave" },
  },
  "recarga-torreta": {
    files: ["recarga-torreta-e5"],
    rmsDb: -25.3,
    pitch: 1,
    pitchVariance: 0.03,
    profile: { range: 6, fullVolumeRange: 1.5, volume: 0.82, falloff: "suave" },
  },
  // be43: bolhas na água (corte de 800 ms do arquivo do usuário) enquanto a poção é aplicada, e uma bolha
  // de 200 ms quando a cura acontece (a cópia do jogo tem +6 dB). As duas a −27 dB, como a construção.
  "cura-bolhas": {
    files: ["cura-bolhas-c1"],
    rmsDb: -26.1,
    pitch: 1,
    pitchVariance: 0.04,
    profile: { range: 6, fullVolumeRange: 1.5, volume: 0.9, falloff: "suave" },
  },
  "cura-bolha-fim": {
    files: ["cura-bolha-fim-c1"],
    rmsDb: -24.2,
    pitch: 1,
    pitchVariance: 0.05,
    profile: { range: 6, fullVolumeRange: 1.5, volume: 0.72, falloff: "suave" },
  },
  // be41: passo na terra da caverna (v5 aprovada, cortada no 1º impacto), a cada célula (ASM-293). Ouvido a até 5 células, paredes não abafam: é como se
  // percebe o inimigo no escuro (ASM-292). O som que mais se repete: be43 baixou de −31 para −46 dB, a pedido do usuário
  // (o único fora dos 15 dB de diferença do catálogo).
  passo: {
    files: ["passos-terra-v5"],
    rmsDb: -21.8,
    pitch: 1,
    pitchVariance: 0.08,
    profile: { range: 5.5, fullVolumeRange: 1, volume: 0.062, falloff: "suave" },
  },
  // be43: clique seco do gatilho ao tentar atirar sem munição. Pessoal, no centro, −25 dB como a moeda.
  "sem-municao": {
    files: ["sem-municao-e4"],
    rmsDb: -22.6,
    pitch: 1,
    pitchVariance: 0,
    profile: { range: 1, fullVolumeRange: 1, volume: 0.76, falloff: "linear", pan: 0 },
  },
  // Repaginada: sons próprios de cada arma e golpe (gerados pela ElevenLabs, skill gerar-audio).
  // Alvos: shotgun e sniper −22 dB (mais fortes que a pistola) · golpes do machado −26/−27 · picareta −28 ·
  // morte −26 · C4 plantado −28 · corda do arco −31.
  "machado-golpe": {
    files: ["machado-golpe-e2"],
    rmsDb: -15.0,
    pitch: 1,
    pitchVariance: 0.05,
    profile: { range: 7, fullVolumeRange: 2, volume: 0.28, falloff: "suave" },
  },
  "machado-giro": {
    files: ["machado-giro-e1"],
    rmsDb: -17.5,
    pitch: 1,
    pitchVariance: 0.04,
    profile: { range: 7, fullVolumeRange: 2, volume: 0.33, falloff: "suave" },
  },
  "picareta-pedra": {
    files: ["picareta-pedra-e4"],
    rmsDb: -20.0,
    pitch: 1,
    pitchVariance: 0.07,
    profile: { range: 8, fullVolumeRange: 2, volume: 0.4, falloff: "suave" },
  },
  "morte": {
    files: ["morte-e2"],
    rmsDb: -19.8,
    pitch: 1,
    pitchVariance: 0.04,
    profile: { range: 9, fullVolumeRange: 2, volume: 0.49, falloff: "suave" },
  },
  "c4-planta": {
    files: ["c4-planta-e2"],
    rmsDb: -18.5,
    pitch: 1,
    pitchVariance: 0.03,
    profile: { range: 6, fullVolumeRange: 1.5, volume: 0.33, falloff: "suave" },
  },
  "tiro-shotgun": {
    files: ["tiro-shotgun-e5"],
    rmsDb: -20.1,
    pitch: 1,
    pitchVariance: 0.04,
    profile: { range: 16, fullVolumeRange: 3, volume: 0.8, falloff: "suave" },
  },
  "tiro-sniper": {
    files: ["tiro-sniper-e2"],
    rmsDb: -16.1,
    pitch: 1,
    pitchVariance: 0.03,
    profile: { range: 20, fullVolumeRange: 3, volume: 0.51, falloff: "suave" },
  },
  "arco-puxa": {
    files: ["arco-puxa-e5"],
    rmsDb: -28.8,
    pitch: 1,
    pitchVariance: 0.04,
    profile: { range: 4, fullVolumeRange: 1, volume: 0.78, falloff: "suave" },
  },
  // Sons de interface, no centro: renascer −28 · menu −32/−33 · avisos −27 (bom) e −24 (alarme) ·
  // bandeira −25/−24 · começo da partida −24 · vitória −22 e derrota −23.
  "renascer": {
    files: ["renascer-e2"],
    rmsDb: -21.9,
    pitch: 1,
    pitchVariance: 0,
    profile: { range: 1, fullVolumeRange: 1, volume: 0.5, falloff: "linear", pan: 0 },
  },
  "menu-clique": {
    files: ["menu-clique-e4"],
    rmsDb: -12.6,
    pitch: 1,
    pitchVariance: 0,
    profile: { range: 1, fullVolumeRange: 1, volume: 0.1, falloff: "linear", pan: 0 },
  },
  "menu-abre": {
    files: ["menu-abre-e3"],
    rmsDb: -18.4,
    pitch: 1,
    pitchVariance: 0,
    profile: { range: 1, fullVolumeRange: 1, volume: 0.21, falloff: "linear", pan: 0 },
  },
  "menu-fecha": {
    files: ["menu-fecha-e1"],
    rmsDb: -17.6,
    pitch: 1,
    pitchVariance: 0,
    profile: { range: 1, fullVolumeRange: 1, volume: 0.19, falloff: "linear", pan: 0 },
  },
  "aviso-bom": {
    files: ["aviso-bom-e2"],
    rmsDb: -15.6,
    pitch: 1,
    pitchVariance: 0,
    profile: { range: 1, fullVolumeRange: 1, volume: 0.27, falloff: "linear", pan: 0 },
  },
  "aviso-alarme": {
    files: ["aviso-alarme-e4"],
    rmsDb: -11.1,
    pitch: 1,
    pitchVariance: 0,
    profile: { range: 1, fullVolumeRange: 1, volume: 0.23, falloff: "linear", pan: 0 },
  },
  "bandeira-pega": {
    files: ["bandeira-pega-e4"],
    rmsDb: -13.3,
    pitch: 1,
    pitchVariance: 0,
    profile: { range: 1, fullVolumeRange: 1, volume: 0.26, falloff: "linear", pan: 0 },
  },
  "bandeira-captura": {
    files: ["bandeira-captura-e5"],
    rmsDb: -15.6,
    pitch: 1,
    pitchVariance: 0,
    profile: { range: 1, fullVolumeRange: 1, volume: 0.38, falloff: "linear", pan: 0 },
  },
  "partida-comeca": {
    files: ["partida-comeca-e4"],
    rmsDb: -7.8,
    pitch: 1,
    pitchVariance: 0,
    profile: { range: 1, fullVolumeRange: 1, volume: 0.15, falloff: "linear", pan: 0 },
  },
  "vitoria": {
    files: ["vitoria-e3"],
    rmsDb: -18.3,
    pitch: 1,
    pitchVariance: 0,
    profile: { range: 1, fullVolumeRange: 1, volume: 0.65, falloff: "linear", pan: 0 },
  },
  "derrota": {
    files: ["derrota-e2"],
    rmsDb: -12.1,
    pitch: 1,
    pitchVariance: 0,
    profile: { range: 1, fullVolumeRange: 1, volume: 0.29, falloff: "linear", pan: 0 },
  },
};

// Volume geral do jogo (multiplica todos os sons).
export const MASTER_VOLUME = 0.8;

export function soundUrl(file: string): string {
  return `/sounds/${file}.mp3`;
}

// Volume efetivo do som (dB) depois do volume do catálogo: base do equilíbrio entre os sons.
export function effectiveDb(spec: SoundSpec): number {
  return spec.rmsDb + 20 * Math.log10(spec.profile.volume);
}
