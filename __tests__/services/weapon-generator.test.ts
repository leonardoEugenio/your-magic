/**
 * @jest-environment node
 */
import { WEAPON_FIELDS } from "@/app/lib/weapon-schema";
import {
  createFakeGenerator,
  createGeminiGenerator,
  defaultWeaponGenerator,
  SYSTEM_INSTRUCTION,
} from "@/app/services/weapon-generator";

type JsonSchema = { properties: Record<string, { enum?: string[] }>; required: string[] };

function geminiReply(text: string, status = 200) {
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status });
}

function fakeFetch(reply: () => Response | Promise<Response>) {
  return jest.fn(async (url: string | URL | Request, init?: RequestInit) => {
    void url;
    void init;
    return reply();
  });
}

describe("gerador de armas: Gemini", () => {
  it("@spec:AC-057 a requisição leva o prompt, as regras do jogo e o esquema completo, pedindo JSON", async () => {
    const fetch = fakeFetch(() => geminiReply('{"name":"Arco de gelo","price":7}'));
    const generate = createGeminiGenerator({ apiKey: "chave-teste", model: "gemini-teste", fetch });

    await expect(generate("arco de gelo")).resolves.toEqual({ name: "Arco de gelo", price: 7 });

    const [url, init] = fetch.mock.calls[0];
    expect(String(url)).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-teste:generateContent",
    );
    expect((init?.headers as Record<string, string>)["x-goog-api-key"]).toBe("chave-teste");
    const body = JSON.parse(String(init?.body));
    expect(body.contents[0].parts[0].text).toContain("arco de gelo");
    expect(body.systemInstruction.parts[0].text).toBe(SYSTEM_INSTRUCTION);
    expect(body.generationConfig.responseMimeType).toBe("application/json");

    const schema = body.generationConfig.responseJsonSchema as JsonSchema;
    for (const name of Object.keys(WEAPON_FIELDS)) expect(schema.properties).toHaveProperty(name);
    expect(schema.properties).toHaveProperty("price");
    expect(schema.required).toEqual(expect.arrayContaining([...Object.keys(WEAPON_FIELDS), "price"]));
    expect(schema.properties.damage).toMatchObject({ minimum: 0, maximum: 100 });
  });

  it("@spec:AC-057 o esquema não tem os campos removidos e a trajetória só aceita reta, curva ou espiral", async () => {
    const fetch = fakeFetch(() => geminiReply("{}"));
    await createGeminiGenerator({ apiKey: "k", fetch })("qualquer");

    const schema = JSON.parse(String(fetch.mock.calls[0][1]?.body)).generationConfig.responseJsonSchema as JsonSchema;
    for (const removed of ["gravity", "gravity_effect", "launch_force", "screen_shake"]) {
      expect(schema.properties).not.toHaveProperty(removed);
    }
    expect(schema.properties.trajectory.enum).toEqual(["reta", "curva", "espiral"]);
    expect(String(fetch.mock.calls[0][0])).toContain("/models/gemini-3.8-flash:generateContent");
  });

  it("@spec:AC-082 o esquema enviado à IA tem ammo_capacity e ammo_cost", async () => {
    const fetch = fakeFetch(() => geminiReply("{}"));
    await createGeminiGenerator({ apiKey: "k", fetch })("arco");

    const schema = JSON.parse(String(fetch.mock.calls[0][1]?.body)).generationConfig.responseJsonSchema as JsonSchema;
    expect(schema.properties.ammo_capacity).toMatchObject({ minimum: 0, maximum: 50 });
    expect(schema.properties.ammo_cost).toMatchObject({ minimum: 0, maximum: 50 });
    expect(schema.required).toEqual(expect.arrayContaining(["ammo_capacity", "ammo_cost"]));
  });

  it("@spec:AC-058 sem GEMINI_API_KEY falha sem chamar o Gemini", async () => {
    const fetch = fakeFetch(() => geminiReply("{}"));
    const generate = defaultWeaponGenerator({ NODE_ENV: "test" });
    await expect(generate("espada")).rejects.toThrow("GEMINI_API_KEY");
    await expect(createGeminiGenerator({ apiKey: undefined, fetch })("espada")).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("@spec:AC-046 falha quando o Gemini responde erro HTTP", async () => {
    const generate = createGeminiGenerator({ apiKey: "k", fetch: fakeFetch(() => geminiReply("{}", 500)) });
    await expect(generate("espada")).rejects.toThrow("500");
  });

  it("@spec:AC-046 falha quando a resposta não é JSON", async () => {
    const generate = createGeminiGenerator({ apiKey: "k", fetch: fakeFetch(() => geminiReply("uma espada!")) });
    await expect(generate("espada")).rejects.toThrow();
    const empty = createGeminiGenerator({
      apiKey: "k",
      fetch: fakeFetch(() => new Response(JSON.stringify({ candidates: [] }))),
    });
    await expect(empty("espada")).rejects.toThrow();
  });

  it("@spec:AC-046 falha quando o Gemini demora mais que o tempo limite", async () => {
    const slow = jest.fn(
      (url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_, reject) => {
          void url;
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        }),
    );
    const generate = createGeminiGenerator({ apiKey: "k", timeoutMs: 20, fetch: slow });
    await expect(generate("espada")).rejects.toThrow();
  });
});

describe("gerador de armas: erro da API para o toast", () => {
  it("@spec:AC-069 o erro carrega o status e a mensagem do Gemini, sem a chave", async () => {
    const body = {
      error: { code: 400, message: "API key not valid. Please pass a valid API key. (chave-secreta)", status: "INVALID_ARGUMENT" },
    };
    const generate = createGeminiGenerator({
      apiKey: "chave-secreta",
      fetch: fakeFetch(() => new Response(JSON.stringify(body), { status: 400 })),
    });

    const error = (await generate("espada").catch((caught: unknown) => caught)) as Error;

    expect(error.message).toBe("Gemini respondeu 400 INVALID_ARGUMENT: API key not valid. Please pass a valid API key. (***)");
    expect(error.message).not.toContain("chave-secreta");
  });

  it("@spec:AC-069 causas locais viram mensagens legíveis", async () => {
    const slow = jest.fn(
      (url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_, reject) => {
          void url;
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        }),
    );
    await expect(createGeminiGenerator({ apiKey: "k", timeoutMs: 20, fetch: slow })("x")).rejects.toThrow(
      "Gemini não respondeu em 0.02 s",
    );
    await expect(
      createGeminiGenerator({ apiKey: "k", fetch: fakeFetch(() => geminiReply("uma espada!")) })("x"),
    ).rejects.toThrow("Resposta do Gemini não é JSON");
    await expect(
      createGeminiGenerator({ apiKey: "k", fetch: fakeFetch(() => new Response("{}")) })("x"),
    ).rejects.toThrow("Resposta do Gemini sem conteúdo");
    await expect(
      createGeminiGenerator({ apiKey: "k", fetch: fakeFetch(() => new Response("Bad Gateway", { status: 502 })) })("x"),
    ).rejects.toThrow("Gemini respondeu 502: Bad Gateway");
    await expect(createGeminiGenerator({ apiKey: undefined })("x")).rejects.toThrow("GEMINI_API_KEY não configurada");
  });
});

describe("gerador de armas: área e munição nas instruções", () => {
  it("@spec:AC-087 as instruções explicam raio em células (5 por 5 = raio 2) e que a explosão quebra paredes", async () => {
    const fetch = fakeFetch(() => geminiReply("{}"));
    await createGeminiGenerator({ apiKey: "k", fetch })("picareta que quebra 5 por 5");

    const body = JSON.parse(String(fetch.mock.calls[0][1]?.body));
    expect(body.contents[0].parts[0].text).toContain("picareta que quebra 5 por 5");
    const rules = body.systemInstruction.parts[0].text as string;
    expect(rules).toContain('"5 por 5" = raio 2');
    expect(rules).toContain("impact_radius");
    expect(rules).toContain("explosion_enabled");
    expect(rules).toContain("ammo_capacity");
  });
});

describe("gerador de armas: IA falsa dos testes", () => {
  it("@spec:AC-046 a IA falsa é previsível e falha quando o prompt pede", async () => {
    const generate = createFakeGenerator(0);
    await expect(generate("arco 5")).resolves.toMatchObject({ name: "Arma arco 5", weapon_type: "projetil", price: 5 });
    await expect(generate("espada")).resolves.toMatchObject({ weapon_type: "corpo_a_corpo", price: 1 });
    await expect(generate("falhar agora")).rejects.toThrow();
    expect(defaultWeaponGenerator({ NODE_ENV: "test", WEAPON_AI: "fake" })).toBeInstanceOf(Function);
  });
});
