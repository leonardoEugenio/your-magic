// A forja por IA está desligada por enquanto (be14): a loja a substitui. O código
// continua no projeto e liga com NEXT_PUBLIC_WEAPON_FORGE=on (o servidor dos E2E liga), mas
// só fora da produção: no site publicado ela fica desligada mesmo que a variável esteja
// ligada na Vercel (foi o que acontecia: a barra de criar arma aparecia no jogo hospedado).
export function isForgeEnabled(value: string | undefined, production: boolean = process.env.NODE_ENV === "production"): boolean {
  return value === "on" && !production;
}
