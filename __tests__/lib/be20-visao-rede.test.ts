import { omitUnchangedSight, withLastSight } from "@/app/lib/room-messages";
import type { PlayerView } from "@/app/types/cave";

function baseView(sightRows?: string[]) {
  return { rows: ["a"], sightRows, origin: { x: 0, y: 0 }, players: [] } as unknown as PlayerView;
}

describe("be20 visão pela rede", () => {
  it("@spec:AC-232 omite sightRows quando a visão não mudou e manda de novo quando muda", () => {
    const last = ["ab", "cd"];
    expect(omitUnchangedSight(baseView(["ab", "cd"]), last).sightRows).toBeUndefined();
    expect(omitUnchangedSight(baseView(["ab", "ce"]), last).sightRows).toEqual(["ab", "ce"]);
    expect(omitUnchangedSight(baseView(["ab", "cd"]), undefined).sightRows).toEqual(["ab", "cd"]);
  });

  it("@spec:AC-233 a tela completa a view sem sightRows com a última recebida", () => {
    const last = ["ab", "cd"];
    expect(withLastSight(baseView(undefined), last).sightRows).toBe(last);
    expect(withLastSight(baseView(["xx"]), last).sightRows).toEqual(["xx"]);
  });
});
