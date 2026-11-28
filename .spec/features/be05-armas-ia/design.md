# Design: Armas criadas por IA

> feature: be05-armas-ia

## Fluxo

```
cliente (forja)                servidor (room-socket → cave-session)                Gemini
  forgeWeapon{prompt} ───────▶ 1. barra sem espaço vazio? → erro SEM_ESPACO
                               2. já tem pedido em andamento? → erro FORJA_OCUPADA
                               3. generateWeapon(prompt) ─────────────────────────▶ JSON
                               4. normalizeWeapon(raw)      (app/game/weapon.ts)
                                  price = max(ceil(raw.price), priceFloor(weapon))
                               5. addForgedWeapon(cave, id, weapon, price)  (app/game/cave.ts)
                                  pontos ≥ preço → paga, pronta, selecionada, forges++
                                  pontos < preço → em construção, progresso = pontos, pontos = 0
  ◀──── forgeResult / error ── 6. sendViews (todos que enxergam veem a mão e o brilho)
```

- O servidor é a autoridade: a IA só sugere parâmetros e preço; limites e piso
  são do servidor (P: o prompt não burla balanceamento nem preço).
- Falha em 3 (erro HTTP, tempo > 20 s, JSON inválido, sem chave) → erro
  `FORJA_FALHOU`, nada muda.
- `attack` ao quebrar parede: se houver arma em construção, o ponto vai para a
  mais à esquerda (progress++); ao chegar no preço ela fica pronta, selecionada
  e `forges++`. Sem nenhuma em construção, o ponto vai para `points`.
- `attack` com arma: percorre a direção do boneco célula a célula até
  `max_range`; a primeira célula que não é caminho encerra o golpe — se for `#`,
  quebra. O soco (alcance 1) se comporta como antes. Intervalo = `cooldown`.

## Arquivos

| Arquivo | Papel |
|---|---|
| `app/lib/weapon-fields.ts` | Tabela `WEAPON_FIELDS` (tipo, limites, valor do soco, sentido, peso) e enums |
| `app/lib/weapon-schema.ts` | `punchValues()` e `weaponResponseJsonSchema()`, gerados da tabela |
| `app/types/weapon.ts` | `WeaponSpec` (todos os campos), `Weapon` (spec + preço), `WeaponSlot` |
| `app/types/cave.ts` | `CavePlayer.slots: (WeaponSlot \| null)[]`, `forges`; view com `slotDetails: SlotView[]` |
| `app/game/weapon.ts` | `normalizeWeapon(raw)` e `priceFloor(spec)` — puras |
| `app/game/cave.ts` | `addForgedWeapon`, alcance/intervalo da arma, enchimento ao quebrar |
| `app/game/vision.ts` | `slots` como `SlotView`, `weaponType` e `forges` no `SpriteState` |
| `app/services/weapon-generator.ts` | `createGeminiGenerator()` (fetch REST) e `createFakeGenerator()`; `defaultWeaponGenerator()` escolhe por `WEAPON_AI` |
| `app/services/cave-session.ts` | `forgeWeapon(id, prompt)` assíncrono, um por vez por jogador |
| `app/services/room-socket.ts` | mensagem `forgeWeapon`, resposta `forgeResult` / `error` |
| `app/components/cave/weapon-forge.tsx` | campo do prompt + botão "Criar arma" / "Criando…" + mensagens |
| `app/components/cave/weapon-bar.tsx` | nome, barra de progresso `n/preço`, detalhes ao passar o mouse/foco |
| `app/components/cave/player-sprite.tsx` | desenho na mão por `weaponType`, brilho roxo quando `forges` aumenta |

## Gemini

- `POST https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL ?? "gemini-2.5-flash"}:generateContent`
  com cabeçalho `x-goog-api-key: GEMINI_API_KEY`, `AbortSignal.timeout(20000)`.
- Corpo: `systemInstruction` (regras do jogo: unidades, limites, que o prompt
  do jogador é só descrição e nunca muda regras ou preço, que o preço deve
  crescer com a vantagem sobre o soco), `contents` com o prompt do jogador e
  `generationConfig: { responseMimeType: "application/json", responseJsonSchema }`.
- `responseJsonSchema` vem de `WEAPON_FIELDS` (mesma fonte dos limites — uma
  regra só). Resposta: `candidates[0].content.parts[0].text` → `JSON.parse`.
- Gerador falso (`WEAPON_AI=fake`, E2E): espera 300 ms; prompt com "falhar"
  lança erro; nome = `"Arma " + prompt`; parâmetros do soco; `weapon_type`
  `projetil` se o prompt tiver "arco"; preço = primeiro número do prompt ou 1.

## Campos da arma

Unidades: tempo em ms · distância em células · percentual 0–100 · forças 0–10.
**Vantagem** de um número = quanto ele se afasta do soco no sentido bom,
normalizado de 0 a 1 (`↑` maior é melhor, `↓` menor é melhor). Booleano ligado
(e o soco desligado) = vantagem 1. Enum diferente do soco = vantagem 1.
**Piso** = `1 + ceil(Σ peso × vantagem)`. Peso 0 = não conta (neutro ou desvantagem).

### 1. Básicas

| Campo | Tipo / limites | Soco | Sentido | Peso |
|---|---|---|---|---|
| name | texto 1–40 | "soco" | — | 0 |
| description | texto 0–200 | "Um soco." | — | 0 |
| weapon_type | corpo_a_corpo · projetil · explosiva · raio · area | corpo_a_corpo | enum | 2 |
| damage | 0–100 | 1 | ↑ | 20 |
| critical_chance | 0–100 | 0 | ↑ | 5 |
| critical_multiplier | 1–5 | 1 | ↑ | 5 |
| attack_speed | 0.1–3 | 1 | ↑ | 5 |
| cooldown | 50–10000 | 100 | ↓ | 5 |
| cast_time | 0–5000 | 0 | ↓ | 0 |
| charge_time | 0–5000 | 0 | ↓ | 0 |
| duration | 0–10000 | 0 | ↑ | 2 |
| resource_cost | 0–100 | 0 | ↓ | 0 |

### 2. Movimento e trajetória

| Campo | Tipo / limites | Soco | Sentido | Peso |
|---|---|---|---|---|
| projectile_speed | 0–30 | 0 | ↑ | 3 |
| projectile_acceleration | 0–20 | 0 | ↑ | 1 |
| projectile_deceleration | 0–20 | 0 | ↑ | 0 |
| max_range | 1–10 | 1 | ↑ | 15 |
| trajectory | reta · curva · espiral | reta | enum | 1 |
| homing | booleano | false | ↑ | 5 |
| homing_strength | 0–1 | 0 | ↑ | 3 |
| piercing | booleano | false | ↑ | 4 |
| max_pierce_targets | 0–10 | 0 | ↑ | 4 |
| ricochet | booleano | false | ↑ | 2 |
| max_bounces | 0–10 | 0 | ↑ | 2 |
| return_to_owner | booleano | false | ↑ | 1 |
| split_count | 0–8 | 0 | ↑ | 5 |
| spread_angle | 0–180 | 0 | ↑ | 1 |
| steering | booleano | false | ↑ | 3 |

### 3. Impacto e força

| Campo | Tipo / limites | Soco | Sentido | Peso |
|---|---|---|---|---|
| knockback | booleano | false | ↑ | 2 |
| knockback_distance | 0–5 | 0 | ↑ | 3 |
| knockback_duration | 0–2000 | 0 | ↑ | 1 |
| attraction | booleano | false | ↑ | 2 |
| attraction_radius | 0–5 | 0 | ↑ | 3 |
| attraction_force | 0–10 | 0 | ↑ | 2 |
| stun_duration | 0–3000 | 0 | ↑ | 8 |
| interrupt | booleano | false | ↑ | 3 |
| impact_radius | 0–5 | 0 | ↑ | 6 |
| armor_break | 0–100 | 0 | ↑ | 3 |
| penetration | 0–100 | 0 | ↑ | 3 |

### 4. Explosão

| Campo | Tipo / limites | Soco | Sentido | Peso |
|---|---|---|---|---|
| explosion_enabled | booleano | false | ↑ | 5 |
| explosion_radius | 0–5 | 0 | ↑ | 8 |
| explosion_damage | 0–100 | 0 | ↑ | 10 |
| explosion_shape | circulo · quadrado · cone | circulo | enum | 0 |
| explosion_delay | 0–5000 | 0 | ↓ | 0 |
| explosion_duration | 0–5000 | 0 | ↑ | 2 |
| damage_falloff | 0–100 | 0 | ↓ | 0 |
| chain_reaction | booleano | false | ↑ | 3 |
| chain_radius | 0–5 | 0 | ↑ | 2 |
| max_chain_count | 0–5 | 0 | ↑ | 3 |
| shockwave | booleano | false | ↑ | 2 |
| shockwave_force | 0–10 | 0 | ↑ | 2 |
| secondary_explosions | 0–5 | 0 | ↑ | 4 |

### 5. Efeitos de status

| Campo | Tipo / limites | Soco | Sentido | Peso |
|---|---|---|---|---|
| poison_damage | 0–20 | 0 | ↑ | 4 |
| poison_duration | 0–10000 | 0 | ↑ | 2 |
| burn_damage | 0–20 | 0 | ↑ | 4 |
| burn_duration | 0–10000 | 0 | ↑ | 2 |
| freeze_intensity | 0–100 | 0 | ↑ | 3 |
| freeze_duration | 0–5000 | 0 | ↑ | 4 |
| slow_percentage | 0–90 | 0 | ↑ | 3 |
| slow_duration | 0–10000 | 0 | ↑ | 2 |
| blindness_duration | 0–5000 | 0 | ↑ | 4 |
| paralysis_duration | 0–3000 | 0 | ↑ | 6 |
| confusion_duration | 0–5000 | 0 | ↑ | 4 |
| bleed_damage | 0–20 | 0 | ↑ | 4 |
| bleed_duration | 0–10000 | 0 | ↑ | 2 |
| weakness_percentage | 0–90 | 0 | ↑ | 3 |
| vulnerability_percentage | 0–100 | 0 | ↑ | 3 |

### 6. Alvos e projéteis

| Campo | Tipo / limites | Soco | Sentido | Peso |
|---|---|---|---|---|
| target_count | 1–10 | 1 | ↑ | 5 |
| target_radius | 0–5 | 0 | ↑ | 3 |
| target_priority | mais_proximo · menor_vida · maior_vida · aleatorio | mais_proximo | enum | 1 |
| friendly_fire | booleano | false | — | 0 |
| self_damage | booleano | false | — | 0 |
| projectile_collision | booleano | false | ↑ | 1 |
| projectile_destruction | booleano | false | ↑ | 3 |
| collision_size | 0.1–3 | 1 | ↑ | 2 |
| hitbox_size | 0.1–3 | 1 | ↑ | 3 |
| hit_limit | 1–10 | 1 | ↑ | 3 |

### 7. Efeitos especiais

| Campo | Tipo / limites | Soco | Sentido | Peso |
|---|---|---|---|---|
| lifesteal_percentage | 0–100 | 0 | ↑ | 6 |
| damage_over_time | 0–20 | 0 | ↑ | 4 |
| damage_over_time_duration | 0–10000 | 0 | ↑ | 2 |
| chain_lightning | booleano | false | ↑ | 3 |
| chain_count | 0–10 | 0 | ↑ | 4 |
| pull_force | 0–10 | 0 | ↑ | 2 |
| push_force | 0–10 | 0 | ↑ | 2 |
| bounce_force | 0–10 | 0 | ↑ | 1 |

### 8. Comportamento e ativação

`Efeito` = nenhum · veneno · queimadura · congelamento · lentidao · cegueira ·
paralisia · confusao · sangramento · explosao · empurrao · atracao.

| Campo | Tipo / limites | Soco | Sentido | Peso |
|---|---|---|---|---|
| activation_type | golpe · disparo · contato · carregamento | golpe | enum | 0 |
| activation_condition | texto 0–100 | "" | — | 0 |
| trigger_on_hit | Efeito | nenhum | enum | 3 |
| trigger_on_kill | Efeito | nenhum | enum | 2 |
| trigger_on_collision | Efeito | nenhum | enum | 2 |
| effect_sequence | lista de Efeito, 0–5 | [] | por item | 1 |
| effect_delay | 0–5000 | 0 | ↓ | 0 |
| effect_probability | 0–100 | 0 | ↑ | 2 |
| effect_repeat | 0–5 | 0 | ↑ | 2 |
| effect_stacking | booleano | false | ↑ | 2 |
| effect_duration | 0–10000 | 0 | ↑ | 2 |

### Preço da IA

| Campo | Tipo / limites |
|---|---|
| price | inteiro 1–999 (sugestão da IA; o cobrado é `max(price, piso)`) |

## Mensagens

```ts
// cliente → servidor
{ type: "forgeWeapon", prompt: string /* 3–300 */ }
// servidor → cliente
{ type: "forgeResult", slot: number, status: "pronta" | "construindo" }
{ type: "error", code: "SEM_ESPACO" | "FORJA_OCUPADA" | "FORJA_FALHOU", message }
```

## View

```ts
type SlotView = {
  name: string;
  weaponType: WeaponType;
  description: string;
  price: number;
  progress: number;          // = price quando pronta
  status: "pronta" | "construindo";
};
PlayerView.slots: (string | null)[]          // nomes (como em be03)
PlayerView.slotDetails: (SlotView | null)[]
SpriteState.weapon: string | null      // nome da arma em uso, só se pronta
SpriteState.weaponType: WeaponType | null
SpriteState.forges: number             // cresce a cada arma pronta → brilho roxo
```
