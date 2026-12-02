import { BOW_DRAW } from "@/app/game/draw";
import { STARTING_PUNCH } from "@/app/types/cave";
import type { AmmoKind } from "@/app/types/resources";
import type { ShopCategory, ShopItem, ShopItemId } from "@/app/types/shop";
import { STRUCTURES } from "@/app/types/structure";
import type { Weapon } from "@/app/types/weapon";

// Catálogo da loja (be14): o servidor decide preço e atributos; o cliente só manda o id.

// Cada item parte do soco e muda só o que a tabela do Catálogo manda.
function item(id: ShopItemId, category: ShopCategory, changes: Partial<Weapon>): ShopItem {
  return { id, category, weapon: { ...STARTING_PUNCH, ...changes } };
}

// Pacote de munição: o jogador paga materiais e recebe `amount` tiros do tipo no estoque dele.
function ammoPack(kind: AmmoKind, name: string, price: number, amount: number, description: string): ShopItem {
  return { id: `municao-${kind}`, category: "municao", pack: { kind, amount }, weapon: { ...STARTING_PUNCH, name, price, description } };
}

// Poção de vida (be40): o clique bebe, F cura o aliado colado. Serve uma vez (ASM-281).
const POTION_APPLY_MS = 800;
function healthPotion(id: ShopItemId, name: string, price: number, health: number): ShopItem {
  return item(id, "pocao", {
    name,
    description: `Cura ${health} de vida em ${POTION_APPLY_MS} ms. Clique: bebe e cura você. F perto de um aliado ferido (a até 1 célula): cura ele. Ganho de velocidade 0 e de dano 0. Serve uma vez.`,
    price,
    cooldown: POTION_APPLY_MS,
    potion: { health, applyMs: POTION_APPLY_MS, speedGain: 0, damageGain: 0 },
  });
}

export const SHOP_ITEMS: readonly ShopItem[] = [
  item("picareta", "ferramenta", {
    name: "Picareta",
    description: "Quebra a parede da frente num golpe, com o dobro da força do soco; é a única que quebra o minério industrial. Tira 15 de quem ela bate (muros e portões demoram).",
    price: 6,
    // be21: o dobro do soco (a parede roxa cai num golpe), no mesmo intervalo dele em bloco.
    damage: 2,
    structureDamage: 6,
    max_range: 1,
    // be21: 500 → 300 ms; o soco em bloco espera 600 ms.
    cooldown: 300,
    playerDamage: 15,
    // be21: um bloco por golpe, como o soco (antes 2×2).
    digArea: { width: 1, depth: 1 },
    matterCap: 1,
  }),
  item("binoculo", "ferramenta", {
    name: "Binóculo",
    description: "Botão direito: a tela se afasta ainda mais que na luneta da sniper, para ver de longe tudo o que está à vista (a sombra continua: o escuro não aparece). Mirando, anda a 1/3 da velocidade. Não ataca.",
    price: 6,
    cooldown: 300,
    scope: { cells: 9, laser: "nenhum" },
  }),
  item("espada", "arma", {
    name: "Espada",
    description: "Clique esquerdo: golpe de 28 de vida em quem estiver a até 1,5 bloco. Clique direito: dash de 3 células (espera de 3 s) que tira 33 de vida de quem estiver numa faixa de 3 pelo caminho todo, atravessa até 3 inimigos, empurrando cada um 3 células.",
    price: 8,
    // be48: toda arma da loja (menos o Arco) custa também 5 de material industrial.
    industrialPrice: 5,
    damage: 1,
    // Golpe normal: um bloco e meio (o dash tem o alcance dele).
    max_range: 1.5,
    impact_radius: 0,
    cooldown: 400,
    // be46: golpe 28 e dash 33.
    playerDamage: 28,
    dashPlayerDamage: 33,
    // be22: dash com duração que fere o caminho todo.
    // 3 células na mesma velocidade de antes (5 em 180 ms): 108 ms; espera de 3 s entre dashes.
    dash: 3,
    dashMs: 108,
    dashCooldown: 3000,
    dashWidth: 3,
    dashKnockback: 3,
    dashPierce: 3,
    dashEffect: "raio",
  }),
  item("machado", "arma", {
    name: "Machado",
    description: "Clique esquerdo: golpe de 45 de vida a até 1,5 bloco, com metade da velocidade da espada. Clique direito: gira por 3 s, tirando 10 de vida a cada 0,2 s de quem estiver a até 2 blocos, e anda 1,5 vez mais rápido girando (espera de 8 s entre giros). Não quebra blocos.",
    price: 12,
    // be48: toda arma da loja (menos o Arco) custa também 5 de material industrial.
    industrialPrice: 5,
    damage: 1,
    max_range: 1.5,
    impact_radius: 0,
    // Metade da velocidade da espada (400 ms); be46: golpe de 45.
    cooldown: 800,
    playerDamage: 45,
    // be46: giro de 3 s, 10 a cada 200 ms, até 2 blocos.
    spin: { ms: 3000, everyMs: 200, range: 2, cooldown: 8000, damage: 10 },
  }),
  item("arco", "arma", {
    name: "Arco",
    description: "Segure o clique para puxar a corda e solte para atirar (35 de dano). Clique rápido: metade do alcance. Meio puxado: alcance normal e 25% mais rápida. Puxada no máximo (a mão treme): 50% mais longe e 50% mais rápida. A flecha volta sozinha em 600 ms por 1 de matéria.",
    price: 10,
    weapon_type: "projetil",
    damage: 1,
    max_range: 7,
    // be22: mais lenta e mais larga, para dar para ver e acertar.
    projectile_speed: 8,
    projectileWidth: 0.5,
    // be22: atirava rápido demais; 600 ms entre flechas, e ela volta junto.
    cooldown: 600,
    playerDamage: 35,
    ammo_capacity: 1,
    ammo_cost: 1,
    reloadMs: 600,
    autoReload: true,
    // Clique rápido, meio puxado e no máximo (app/game/draw.ts).
    draw: BOW_DRAW,
  }),
  item("pistola", "arma", {
    name: "Pistola",
    description: "6 balas de 25 de dano, uma a cada 450 ms (segure o mouse); recarga (R) de 600 ms, gastando munição leve. Sem mirar (botão direito) ou andando, a bala espalha até 6° para cada lado; mirando parado, sai reta.",
    price: 14,
    // be48: toda arma da loja (menos o Arco) custa também 5 de material industrial.
    industrialPrice: 5,
    weapon_type: "projetil",
    damage: 2,
    max_range: 8,
    // be22: 30 → 14 células/s, com largura de bala.
    projectile_speed: 14,
    projectileWidth: 0.35,
    // be22: 150 → 450 ms entre balas (atirava rápido demais).
    cooldown: 450,
    ammo_capacity: 6,
    ammo_cost: 2,
    ammoType: "leve",
    playerDamage: 25,
    reloadMs: 600,
    // Botão direito: a tela se afasta 2 blocos (sem laser: mira-se pelo mouse).
    scope: { cells: 2, laser: "nenhum" },
    // be48: sem mirar ou andando, a bala sai até 6° para cada lado.
    inaccuracy: 6,
  }),
  item("shotgun", "arma", {
    name: "Shotgun",
    description: "Cano duplo: 5 chumbos em leque até 4 células (metade da pistola). Quanto mais perto, mais dano: colado, todos juntos tiram metade da vida; mirando (botão direito, a tela se aproxima 2 blocos), até 70%. 2 tiros por carga (recarga com munição média).",
    price: 16,
    // be48: toda arma da loja (menos o Arco) custa também 5 de material industrial.
    industrialPrice: 5,
    weapon_type: "projetil",
    damage: 2,
    max_range: 4,
    projectile_speed: 14,
    projectileWidth: 0.3,
    cooldown: 900,
    ammo_capacity: 2,
    ammo_cost: 2,
    ammoType: "media",
    playerDamage: 10,
    reloadMs: 1200,
    pellets: { count: 5, spread: 24, near: 50, aimedNear: 70, far: 10 },
    scope: { cells: -2, laser: "nenhum" },
  }),
  item("sniper", "arma", {
    name: "Sniper",
    description: "Rifle de caçador com luneta: bala com o dobro da velocidade e do alcance da pistola (16 células), 50 de dano. Botão direito mira: a tela se afasta até onde o tiro chega e um laser amarelo (só você vê) mostra onde ele vai; mirando, anda a 1/3 da velocidade. Sem mirar ou andando, a bala espalha até 10° para cada lado; mirando parado, sai reta. Recarrega com munição pesada.",
    price: 22,
    // be48: toda arma da loja (menos o Arco) custa também 5 de material industrial.
    industrialPrice: 5,
    weapon_type: "projetil",
    damage: 2,
    // O dobro da pistola: alcance 8 → 16 e velocidade 14 → 28 células/s.
    max_range: 16,
    projectile_speed: 28,
    projectileWidth: 0.3,
    cooldown: 1200,
    ammo_capacity: 4,
    ammo_cost: 3,
    ammoType: "pesada",
    playerDamage: 50,
    reloadMs: 1500,
    // A luneta afasta a tela devagar: o dobro do tempo da pistola e do binóculo.
    scope: { cells: 7, laser: "longo", zoomMs: 600 },
    // be48: sem mirar ou andando, a bala sai até 10° para cada lado.
    inaccuracy: 10,
  }),
  ammoPack("leve", "Munição leve", 4, 12, "12 balas leves, para a pistola. Recarregar (R) gasta uma por tiro que falta."),
  ammoPack("media", "Munição média", 5, 10, "10 balas médias, para as armas de munição média (a shotgun, a torreta do armazém e as que vierem). Recarregar (R) gasta uma por tiro que falta."),
  ammoPack("pesada", "Munição pesada", 8, 8, "8 balas pesadas, para a sniper. Recarregar (R) gasta uma por tiro que falta."),
  // Armazém: não ocupa espaço; ao "comprar", a loja fecha e o jogador o coloca na área da base.
  {
    id: "armazem",
    category: "mundo",
    build: "armazem",
    weapon: { ...STARTING_PUNCH, name: "Armazém", price: STRUCTURES.armazem.cost, description: "Guarda os materiais e as munições da base, e a construção gasta os dele. Um por time: coloque-o em qualquer lugar da base (menos na frente da porta). Se um inimigo o quebrar, o time perde tudo o que havia nele; se você o desmontar, perde metade." },
  },
  healthPotion("pocao-vida-pequena", "Poção de Vida Pequena", 10, 25),
  healthPotion("pocao-vida-media", "Poção de Vida Média", 20, 50),
  healthPotion("pocao-vida-grande", "Poção de Vida Grande", 30, 100),
  item("bateria", "mundo", {
    name: "Bateria",
    description: "Encaixada na mineradora, liga ela por 5 minutos (1 minério industrial a cada 5 s). Não dá para tirar de volta.",
    price: 50,
    industrialPrice: 10,
    battery: true,
    ammo_capacity: 1,
    cooldown: 500,
  }),
  item("c4", "explosivo", {
    name: "C4",
    description: "Planta com Espaço, detona com F: perto mata, empilhado explode mais, empurra quem sobra; 2 C4 derrubam um muro ou a porta, 3 a parede da casa.",
    // be32: 20 de matéria + 5 de material industrial, na loja e na recarga.
    price: 20,
    industrialPrice: 5,
    weapon_type: "explosiva",
    damage: 2,
    structureDamage: 100,
    cooldown: 300,
    explosion_enabled: true,
    explosion_radius: 2,
    explosion_damage: 2,
    explosion_shape: "circulo",
    ammo_capacity: 3,
    ammo_cost: 20,
    ammoIndustrialCost: 5,
    plantable: true,
  }),
];
