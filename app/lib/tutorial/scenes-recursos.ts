import { shopWeapon } from "@/app/lib/tutorial/numbers";
import { hit, hold, walk, type Scene } from "@/app/lib/tutorial/script";
import { HOMES, type World } from "@/app/lib/tutorial/world";

const rocks = (w: World) => {
  w.place("eu", "vermelho", -1, 0);
  for (let y = -2; y <= 2; y++) w.block(1, y, "#");
};

export const minerar: Scene = {
  setup: rocks,
  steps: [
    { who: "eu", say: "W A S D anda. Todo mundo começa sem nada.", acts: [...walk("eu", 0, 1, 300, 500), ...walk("eu", 0, -1, 1200, 500)] },
    { who: "eu", say: "Encoste na pedra e bata com Espaço ou clique até ela quebrar.", acts: [...walk("eu", 1, 0, 0, 300), ...hold("eu", 600, 4, 500)] },
    { who: "eu", say: "Cada bloco quebrado vira 1 material, o dinheiro do jogo.", setup: (w) => void w.place("eu", "vermelho", 0, 0), acts: hold("eu", 400, 4, 500) },
    { who: "eu", say: "O minério azul só quebra com a picareta e dá material industrial.", setup: (w) => { w.place("eu", "vermelho", 0, 0); w.block(1, 0, "i"); w.give("eu", "picareta"); }, acts: hold("eu", 600, 6, 400) },
  ],
};

// A loja fica no canto de cima da casa vermelha, a 2 células para a esquerda e para cima da bandeira.
export const loja: Scene = {
  center: HOMES.vermelho,
  setup: (w) => void w.place("eu", "vermelho", -1, -1),
  steps: [
    { who: "eu", say: "A loja fica dentro da sua casa. Chegue perto dela.", acts: walk("eu", -1, -1, 400, 200) },
    { who: "eu", hints: true, lift: 3, say: "Aperte F para abrir a loja." },
    { who: "eu", say: `Comece pela picareta (${shopWeapon("picareta").price} materiais): ela minera muito mais rápido.`, setup: (w) => w.give("eu", "picareta"), acts: hit("eu", 800, 180) },
    { who: "eu", say: "Depois vêm espada, machado e arco. As de fogo pedem também material industrial.", setup: (w) => w.give("eu", "shotgun") },
    { who: "eu", say: "Troque de item com 1 a 9 ou a rodinha. Tab abre a mochila.", setup: (w) => w.give("eu", "espada"), acts: hit("eu", 800) },
  ],
};
