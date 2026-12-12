import { arco, espada, machado } from "@/app/lib/tutorial/scenes-armas";
import { bandeira, objetivo } from "@/app/lib/tutorial/scenes-bandeira";
import { base, mineradora, torre } from "@/app/lib/tutorial/scenes-base";
import { loja, minerar } from "@/app/lib/tutorial/scenes-recursos";
import { explosivos, luneta, tiro } from "@/app/lib/tutorial/scenes-tiro";
import { lapide, vida, visao } from "@/app/lib/tutorial/scenes-vida";
import type { Scene } from "@/app/lib/tutorial/script";

// As páginas do manual, na ordem em que o jogador vive cada regra numa partida.
export type TutorialPage = { tab: string; title: string; scene: Scene };

export const TUTORIAL_PAGES: TutorialPage[] = [
  { tab: "Objetivo", title: "Capture a bandeira", scene: objetivo },
  { tab: "Minerar", title: "Junte materiais", scene: minerar },
  { tab: "Loja", title: "Compre na loja da casa", scene: loja },
  { tab: "Espada", title: "Espada e dash", scene: espada },
  { tab: "Machado", title: "Machado e giro", scene: machado },
  { tab: "Arco", title: "Arco e flecha", scene: arco },
  { tab: "Tiro", title: "Armas de fogo", scene: tiro },
  { tab: "Mira", title: "Mira e luneta", scene: luneta },
  { tab: "C4", title: "Explosivos e minas", scene: explosivos },
  { tab: "Vida", title: "Cura e armadura", scene: vida },
  { tab: "Base", title: "Monte a sua base", scene: base },
  { tab: "Torre", title: "Torre e telhado", scene: torre },
  { tab: "Mineradora", title: "Ligue a mineradora", scene: mineradora },
  { tab: "Bandeira", title: "Leve a bandeira para casa", scene: bandeira },
  { tab: "Lápide", title: "Morte, lápide e saque", scene: lapide },
  { tab: "Visão", title: "Sombra e mapa", scene: visao },
];
