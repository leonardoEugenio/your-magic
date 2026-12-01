import { socketUrl } from "@/app/lib/reconnecting-socket";

describe("endereço do servidor do jogo", () => {
  it("@spec:AC-347 usa o servidor configurado e, sem configuração, o próprio endereço da página em /ws", () => {
    const vercel = { protocol: "https:", host: "your-magic.vercel.app" };
    expect(socketUrl(vercel, "wss://jogo.exemplo.com/ws")).toBe("wss://jogo.exemplo.com/ws");
    expect(socketUrl(vercel, "  wss://jogo.exemplo.com/ws ")).toBe("wss://jogo.exemplo.com/ws");
    expect(socketUrl(vercel, undefined)).toBe("wss://your-magic.vercel.app/ws");
    expect(socketUrl(vercel, "")).toBe("wss://your-magic.vercel.app/ws");
    expect(socketUrl({ protocol: "http:", host: "localhost:3000" }, undefined)).toBe("ws://localhost:3000/ws");
  });
});
