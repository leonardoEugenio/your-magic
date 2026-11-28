import { isForgeEnabled } from "@/app/lib/forge-flag";

describe("forja por IA desligada por padrão", () => {
  it("@spec:AC-140 sem a chave NEXT_PUBLIC_WEAPON_FORGE a forja não aparece; só com 'on'", () => {
    expect(isForgeEnabled(undefined)).toBe(false);
    expect(isForgeEnabled("")).toBe(false);
    expect(isForgeEnabled("off")).toBe(false);
    expect(isForgeEnabled("on")).toBe(true);
  });
});
