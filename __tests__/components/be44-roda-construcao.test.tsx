import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { BuildWheel } from "@/app/components/cave/build-wheel";
import { TAP_MS, useBuildMode } from "@/app/hooks/use-build-mode";
import { playLocalSound } from "@/app/lib/sound-player";
import { SOUND_CATALOG } from "@/app/lib/sound-catalog";
import { LOCAL_SOUNDS } from "@/app/types/sound";
import { MENU_BUILD_TYPES, STRUCTURES } from "@/app/types/structure";
import fs from "fs";
import path from "path";

jest.mock("@/app/lib/sound-player", () => ({ playLocalSound: jest.fn() }));
const played = playLocalSound as jest.Mock;

// be44: roda de construção com C.

// Página mínima: o hook, a roda quando aberta e o estado do modo à mostra.
function Harness({ slots = [{}, null] }: { slots?: unknown[] }) {
  const building = useBuildMode(true, slots);
  return (
    <>
      <output data-testid="mode">{`${building.active ? "on" : "off"}:${building.item}`}</output>
      {building.wheelOpen && <BuildWheel team="vermelho" item={building.item} warehouse={{ points: 5, industrial: 0 }} onPick={building.pick} onLeave={() => building.closeWheel(true)} onDismiss={() => building.closeWheel(false)} />}
    </>
  );
}

const mode = () => screen.getByTestId("mode").textContent;
const wheel = () => screen.queryByRole("menu", { name: "Roda de construção" });
const down = (key: string) => act(() => void fireEvent.keyDown(window, { key }));
const up = (key: string) => act(() => void fireEvent.keyUp(window, { key }));
const wait = (ms: number) => act(() => void jest.advanceTimersByTime(ms));

beforeEach(() => {
  jest.useFakeTimers();
  played.mockClear();
});
afterEach(() => jest.useRealTimers());

describe("be44 — roda de construção", () => {
  it("@spec:AC-441 C abre a roda em pixel art com as peças em círculo (número, nome e preço), o X com C no meio e a ajuda", () => {
    render(<Harness />);
    down("c");
    const menu = wheel()!;
    expect(menu.querySelector('[data-item-icon="roda"]')).not.toBeNull();
    // Uma casa por peça do menu de construção, com o número e o nome.
    const pieces = within(menu).getAllByRole("button", { name: /^\d\. / });
    expect(pieces.map((piece) => piece.getAttribute("aria-label"))).toEqual(MENU_BUILD_TYPES.map((type, index) => `${index + 1}. ${STRUCTURES[type].name}`));
    expect(within(menu).getByRole("button", { name: /^1\. / }).querySelector('[data-item-icon="slot-ativo"]')).not.toBeNull();
    const center = within(menu).getByRole("button", { name: "Sair do modo construção" });
    expect(center.querySelector('[data-item-icon="centro"]')).not.toBeNull();
    expect(center).toHaveTextContent("C");
    expect(screen.getByText(/Esquerdo: construir · Direito: remover · C: sair ou trocar/)).toBeInTheDocument();
    // Preço que o armazém não paga em vermelho (a torreta pede industrial).
    const torreta = within(menu).getByRole("button", { name: /^4\. / });
    expect(torreta.querySelector(".text-red-400")).not.toBeNull();
  });

  it("@spec:AC-442 clicar numa peça ou apertar o número liga o modo com ela, fecha a roda e toca o clique", () => {
    render(<Harness />);
    down("c");
    up("c");
    expect(wheel()).not.toBeNull();
    fireEvent.click(within(wheel()!).getByRole("button", { name: /^2\. / }));
    expect(wheel()).toBeNull();
    expect(mode()).toBe("on:portao");
    expect(played).toHaveBeenLastCalledWith("roda-escolhe");

    wait(400);
    down("c");
    wait(400);
    up("c");
    down("3");
    expect(wheel()).toBeNull();
    expect(mode()).toBe("on:torre");
    expect(played).toHaveBeenLastCalledWith("roda-escolhe");
  });

  it("@spec:AC-443 com o modo ligado, segurar C abre a roda; o toque rápido e o X saem do modo; fechar sem escolher toca a espada", () => {
    render(<Harness />);
    down("c");
    down("1");
    expect(mode()).toBe("on:muro");

    // Segurou: a roda fica aberta para trocar.
    down("c");
    wait(TAP_MS + 50);
    up("c");
    expect(wheel()).not.toBeNull();
    expect(mode()).toBe("on:muro");
    // C de novo fecha sem escolher (o modo continua).
    down("c");
    expect(wheel()).toBeNull();
    expect(mode()).toBe("on:muro");
    expect(played).toHaveBeenLastCalledWith("roda-fecha");
    up("c");

    // Toque rápido: sai do modo.
    wait(400);
    played.mockClear();
    down("c");
    wait(100);
    up("c");
    expect(wheel()).toBeNull();
    expect(mode()).toBe("off:muro");
    expect(played).toHaveBeenCalledWith("roda-fecha");

    // O X do centro sai do modo.
    down("c");
    down("2");
    down("c");
    wait(TAP_MS + 50);
    up("c");
    played.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Sair do modo construção" }));
    expect(wheel()).toBeNull();
    expect(mode()).toBe("off:portao");
    expect(played).toHaveBeenCalledWith("roda-fecha");
  });

  it("@spec:AC-444 com a roda fechada, o número de um espaço com item sai do modo e deixa a tecla seguir; o de um espaço vazio não", () => {
    const reached: string[] = [];
    const listener = (event: KeyboardEvent) => reached.push(event.key);
    window.addEventListener("keydown", listener);
    render(<Harness slots={[null, { name: "Pistola" }]} />);
    down("c");
    down("1");
    reached.length = 0;

    down("1");
    expect(mode()).toBe("on:muro");
    expect(reached).toEqual([]);

    down("2");
    expect(mode()).toBe("off:muro");
    expect(reached).toEqual(["2"]);
    window.removeEventListener("keydown", listener);
  });

  it("@spec:AC-445 roda-fecha toca espada-corta-ar-v2 e roda-escolhe toca clique-mineradora-v1, no centro, com os arquivos em public/sounds", () => {
    expect(LOCAL_SOUNDS).toEqual(expect.arrayContaining(["roda-fecha", "roda-escolhe"]));
    expect(SOUND_CATALOG["roda-fecha"].files).toEqual(["espada-corta-ar-v2"]);
    expect(SOUND_CATALOG["roda-escolhe"].files).toEqual(["clique-mineradora-v1"]);
    const approved = Object.values(JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../.claude/skills/gerar-audio/biblioteca/aprovados.json"), "utf8")) as Record<string, string | string[]>).flat();
    for (const key of ["roda-fecha", "roda-escolhe"] as const) {
      expect(SOUND_CATALOG[key].profile.pan).toBe(0);
      for (const file of SOUND_CATALOG[key].files) {
        expect(fs.existsSync(path.resolve(__dirname, `../../public/sounds/${file}.wav`))).toBe(true);
        expect(approved).toContain(file);
      }
    }
  });
});
