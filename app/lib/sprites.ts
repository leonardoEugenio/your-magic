import construcoesAzul from "@/public/sprites/construcoes/base-azul.json";
import construcoesVermelho from "@/public/sprites/construcoes/base-vermelho.json";
import mineradora from "@/public/sprites/construcoes/mineradora.json";
import casaAzul from "@/public/sprites/construcoes/casa-azul.json";
import casaVermelho from "@/public/sprites/construcoes/casa-vermelho.json";
import itens from "@/public/sprites/itens/itens.json";
import categorias from "@/public/sprites/itens/categorias.json";
import torreAzul from "@/public/sprites/construcoes/torre-azul.json";
import torreVermelho from "@/public/sprites/construcoes/torre-vermelho.json";
import torretaAzul from "@/public/sprites/construcoes/torreta-azul.json";
import torretaCano from "@/public/sprites/construcoes/torreta-cano.json";
import torretaVermelho from "@/public/sprites/construcoes/torreta-vermelho.json";
import aventureiroAzul from "@/public/sprites/personagens/aventureiro-azul.json";
import aventureiroVermelho from "@/public/sprites/personagens/aventureiro-vermelho.json";
import posesAzul from "@/public/sprites/personagens/poses-azul.json";
import armaduraLeveAzul from "@/public/sprites/personagens/armadura-leve-azul.json";
import armaduraLeveVermelho from "@/public/sprites/personagens/armadura-leve-vermelho.json";
import armaduraMediaAzul from "@/public/sprites/personagens/armadura-media-azul.json";
import armaduraMediaVermelho from "@/public/sprites/personagens/armadura-media-vermelho.json";
import armaduraPesadaAzul from "@/public/sprites/personagens/armadura-pesada-azul.json";
import armaduraPesadaVermelho from "@/public/sprites/personagens/armadura-pesada-vermelho.json";
import posesVermelho from "@/public/sprites/personagens/poses-vermelho.json";
import espantalho from "@/public/sprites/personagens/espantalho.json";
import tiles from "@/public/sprites/tiles/caverna.json";
import bolhasCura from "@/public/sprites/efeitos/bolhas-cura.json";
import areaExtracao from "@/public/sprites/efeitos/area-extracao.json";
import areaCura from "@/public/sprites/efeitos/area-cura.json";
import estacaoCura from "@/public/sprites/efeitos/estacao-cura.json";
import dashEspada from "@/public/sprites/efeitos/dash-espada.json";
import morte from "@/public/sprites/efeitos/morte.json";
import tiros from "@/public/sprites/efeitos/tiros.json";
import golpes from "@/public/sprites/efeitos/golpes.json";
import efeitoMachado from "@/public/sprites/efeitos/machado.json";
import sucata from "@/public/sprites/tiles/sucata.json";
import hudPlacar from "@/public/sprites/hud/placar.json";
import hudBalao from "@/public/sprites/hud/balao.json";
import hudRoda from "@/public/sprites/hud/roda.json";
import hudConstrucao from "@/public/sprites/hud/construcao.json";
import cenariosMenu from "@/public/sprites/cenarios/menu.json";
import hudLogo from "@/public/sprites/hud/logo.json";
import hudTopo from "@/public/sprites/hud/topo.json";
import hudChat from "@/public/sprites/hud/chat.json";
import type { ArmorLook } from "@/app/types/weapon";

// Arte pronta em PNG (spritesheets gerados pela skill pixel-art, em
// public/sprites). Os JSONs entram no pacote (os quadros são conhecidos na
// hora); só as imagens carregam depois. Enquanto não carregam, o jogo usa o
// desenho de reserva em código (tile-art.ts e structure-art.ts).

export type Team = "vermelho" | "azul";
export type Frame = { x: number; y: number; w: number; h: number; ax: number; ay: number };
type RawSheet = { frames: Record<string, { frame: { x: number; y: number; w: number; h: number }; anchor?: { x: number; y: number } }>; animations: Record<string, string[]>; meta: { size: { w: number; h: number } } };

export type Sheet = { url: string; width: number; height: number; frames: Record<string, Frame>; animations: Record<string, string[]>; image: HTMLImageElement | null };

function sheet(url: string, raw: RawSheet): Sheet {
  const frames: Record<string, Frame> = {};
  for (const [name, { frame, anchor }] of Object.entries(raw.frames)) frames[name] = { ...frame, ax: anchor?.x ?? 0, ay: anchor?.y ?? 0 };
  return { url, width: raw.meta.size.w, height: raw.meta.size.h, frames, animations: raw.animations, image: null };
}

export const SHEETS = {
  tiles: sheet("/sprites/tiles/caverna.png", tiles as RawSheet),
  sucata: sheet("/sprites/tiles/sucata.png", sucata as RawSheet),
  mineradora: sheet("/sprites/construcoes/mineradora.png", mineradora as RawSheet),
  itens: sheet("/sprites/itens/itens.png", itens as RawSheet),
  // Emblemas das categorias da loja (menu da esquerda).
  categorias: sheet("/sprites/itens/categorias.png", categorias as RawSheet),
  // be40: bolhas verdes de cura, por cima do boneco (8 quadros, âncora nos pés).
  bolhasCura: sheet("/sprites/efeitos/bolhas-cura.png", bolhasCura as RawSheet),
  // be51: o círculo azul do evento da mineradora (144 × 144, anel de raio 64 px, 4 quadros a 8 fps).
  areaExtracao: sheet("/sprites/efeitos/area-extracao.png", areaExtracao as RawSheet),
  // be61: a estação de cura: o balcão (quebrado e pronto em 4 quadros, 24 × 24, âncora no meio) e a área
  // verde que cobre o cômodo (4 quadros, 80 × 80, âncora no canto).
  estacaoCura: sheet("/sprites/efeitos/estacao-cura.png", estacaoCura as RawSheet),
  areaCura: sheet("/sprites/efeitos/area-cura.png", areaCura as RawSheet),
  // Rastros do machado: o redemoinho do giro (8 quadros, um a cada 45°), o corte do golpe (4) e a poeira da pancada (4).
  // Dash da Espada (clique direito): o risco de lâmina, o corte da chegada e as faíscas.
  dashEspada: sheet("/sprites/efeitos/dash-espada.png", dashEspada as RawSheet),
  // Nuvem de fumaça da morte do boneco (5 quadros, uma vez só).
  morte: sheet("/sprites/efeitos/morte.png", morte as RawSheet),
  // Clarão na boca do cano de cada arma de fogo (2 quadros: o estouro e o resto apagando).
  tiros: sheet("/sprites/efeitos/tiros.png", tiros as RawSheet),
  // Golpes de perto: os cortes do combo da espada (lua, varrida e estocada), o punho do soco e o estalo dele.
  golpes: sheet("/sprites/efeitos/golpes.png", golpes as RawSheet),
  efeitoMachado: sheet("/sprites/efeitos/machado.png", efeitoMachado as RawSheet),
  casaVermelho: sheet("/sprites/construcoes/casa-vermelho.png", casaVermelho as RawSheet),
  casaAzul: sheet("/sprites/construcoes/casa-azul.png", casaAzul as RawSheet),
  torreVermelho: sheet("/sprites/construcoes/torre-vermelho.png", torreVermelho as RawSheet),
  torreAzul: sheet("/sprites/construcoes/torre-azul.png", torreAzul as RawSheet),
  // be39: a base da torreta de cada time e o cano, que a tela gira.
  torretaVermelho: sheet("/sprites/construcoes/torreta-vermelho.png", torretaVermelho as RawSheet),
  torretaAzul: sheet("/sprites/construcoes/torreta-azul.png", torretaAzul as RawSheet),
  torretaCano: sheet("/sprites/construcoes/torreta-cano.png", torretaCano as RawSheet),
  vermelho: sheet("/sprites/construcoes/base-vermelho.png", construcoesVermelho as RawSheet),
  azul: sheet("/sprites/construcoes/base-azul.png", construcoesAzul as RawSheet),
  aventureiroVermelho: sheet("/sprites/personagens/aventureiro-vermelho.png", aventureiroVermelho as RawSheet),
  aventureiroAzul: sheet("/sprites/personagens/aventureiro-azul.png", aventureiroAzul as RawSheet),
  posesVermelho: sheet("/sprites/personagens/poses-vermelho.png", posesVermelho as RawSheet),
  posesAzul: sheet("/sprites/personagens/poses-azul.png", posesAzul as RawSheet),
  // be37: o aventureiro vestindo a armadura de pedra de cada peso, por time.
  armaduraLeveVermelho: sheet("/sprites/personagens/armadura-leve-vermelho.png", armaduraLeveVermelho as RawSheet),
  armaduraLeveAzul: sheet("/sprites/personagens/armadura-leve-azul.png", armaduraLeveAzul as RawSheet),
  armaduraMediaVermelho: sheet("/sprites/personagens/armadura-media-vermelho.png", armaduraMediaVermelho as RawSheet),
  armaduraMediaAzul: sheet("/sprites/personagens/armadura-media-azul.png", armaduraMediaAzul as RawSheet),
  armaduraPesadaVermelho: sheet("/sprites/personagens/armadura-pesada-vermelho.png", armaduraPesadaVermelho as RawSheet),
  armaduraPesadaAzul: sheet("/sprites/personagens/armadura-pesada-azul.png", armaduraPesadaAzul as RawSheet),
  // be47: o espantalho de teste ao lado da casa (parado e balançando ao levar golpe).
  espantalho: sheet("/sprites/personagens/espantalho.png", espantalho as RawSheet),
  // be44: placar das bandeiras, balão de ajuda, roda de construção e ícones do topo.
  hudPlacar: sheet("/sprites/hud/placar.png", hudPlacar as RawSheet),
  hudBalao: sheet("/sprites/hud/balao.png", hudBalao as RawSheet),
  hudRoda: sheet("/sprites/hud/roda.png", hudRoda as RawSheet),
  hudConstrucao: sheet("/sprites/hud/construcao.png", hudConstrucao as RawSheet),
  // Cenários do menu: a casa por dentro (parede, piso, mesa, quadro, porta, tocha) e por fora (fachada, poste).
  cenariosMenu: sheet("/sprites/cenarios/menu.png", cenariosMenu as RawSheet),
  // Logo do jogo em pixel art (menu principal): as palavras "your" e "magic".
  hudLogo: sheet("/sprites/hud/logo.png", hudLogo as RawSheet),
  hudTopo: sheet("/sprites/hud/topo.png", hudTopo as RawSheet),
  // be60: a moldura e os ícones do chat.
  hudChat: sheet("/sprites/hud/chat.png", hudChat as RawSheet),
};

export type SheetName = keyof typeof SHEETS;

// Construções e bandeira de cada time; o aventureiro de cada time.
export const buildingSheet = (team: Team): Sheet => SHEETS[team];
// Telhado da casa de cada time (um quadro grande, uma versão para cada lado da porta).
// Torre de Vigia de cada time (a torre alta e os pés da escada).
export const towerSheet = (team: Team): Sheet => (team === "vermelho" ? SHEETS.torreVermelho : SHEETS.torreAzul);
// Base da torreta de cada time (be39); o cano é um só (SHEETS.torretaCano).
export const turretSheet = (team: Team): Sheet => (team === "vermelho" ? SHEETS.torretaVermelho : SHEETS.torretaAzul);
export const houseSheet = (team: Team): Sheet => (team === "vermelho" ? SHEETS.casaVermelho : SHEETS.casaAzul);
// Poses de vitória e derrota (telas do fim da partida).
export const posesSheet = (team: Team): Sheet => (team === "vermelho" ? SHEETS.posesVermelho : SHEETS.posesAzul);
// O corpo do boneco: o aventureiro, ou ele vestindo a armadura de pedra (be37).
const ARMOR_SHEETS: Record<ArmorLook, Record<Team, Sheet>> = {
  leve: { vermelho: SHEETS.armaduraLeveVermelho, azul: SHEETS.armaduraLeveAzul },
  media: { vermelho: SHEETS.armaduraMediaVermelho, azul: SHEETS.armaduraMediaAzul },
  pesada: { vermelho: SHEETS.armaduraPesadaVermelho, azul: SHEETS.armaduraPesadaAzul },
};
export const heroSheet = (team: Team, armor?: ArmorLook): Sheet => {
  if (armor) return ARMOR_SHEETS[armor][team];
  return team === "vermelho" ? SHEETS.aventureiroVermelho : SHEETS.aventureiroAzul;
};

const loadingSheet = new Map<Sheet, Promise<boolean>>();

// Carrega a imagem de UMA folha (uma vez só). Devolve true se carregou. As telas do menu esperam
// só as folhas que mostram; a caverna espera todas (loadSprites).
export function loadSheet(entry: Sheet): Promise<boolean> {
  let loading = loadingSheet.get(entry);
  if (!loading) {
    loading = new Promise<boolean>((resolve) => {
      const image = new Image();
      image.onload = () => {
        entry.image = image;
        resolve(true);
      };
      image.onerror = () => resolve(false);
      image.src = entry.url;
    });
    loadingSheet.set(entry, loading);
  }
  return loading;
}

// Carrega todas as folhas. Devolve true se todas carregaram.
export function loadSprites(): Promise<boolean> {
  return Promise.all(Object.values(SHEETS).map(loadSheet)).then((results) => results.every(Boolean));
}

// As imagens já carregaram? Sem elas, quem desenha usa o desenho de reserva.
export const spritesReady = () => Object.values(SHEETS).every((entry) => entry.image !== null);

// Desenha um quadro num canvas 2D (1 pixel da arte = 1 pixel do canvas).
export function drawFrame(ctx: CanvasRenderingContext2D, source: Sheet, name: string, left: number, top: number): boolean {
  const frame = source.frames[name];
  if (!frame || !source.image) return false;
  ctx.drawImage(source.image, frame.x, frame.y, frame.w, frame.h, left, top, frame.w, frame.h);
  return true;
}
