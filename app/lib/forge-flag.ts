// A forja por IA está desligada por enquanto (be14): a loja a substitui. O código
// continua no projeto e liga com NEXT_PUBLIC_WEAPON_FORGE=on (o servidor dos E2E liga).
export function isForgeEnabled(value: string | undefined): boolean {
  return value === "on";
}
