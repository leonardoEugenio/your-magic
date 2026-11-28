import { AIM_SEND_INTERVAL_MS, createAimThrottle } from "@/app/lib/aim-throttle";

// Relógio controlado pelo teste.
function testClock() {
  let time = 0;
  const timers: { at: number; callback: () => void; id: number }[] = [];
  let nextId = 1;
  return {
    now: () => time,
    setTimeout: (callback: () => void, ms: number) => {
      const id = nextId++;
      timers.push({ at: time + ms, callback, id });
      return id;
    },
    clearTimeout: (id: unknown) => {
      const index = timers.findIndex((timer) => timer.id === id);
      if (index >= 0) timers.splice(index, 1);
    },
    advance(ms: number) {
      const end = time + ms;
      for (;;) {
        timers.sort((a, b) => a.at - b.at);
        const due = timers[0];
        if (!due || due.at > end) break;
        timers.shift();
        time = due.at;
        due.callback();
      }
      time = end;
    },
  };
}

describe("mira limitada no navegador (be15)", () => {
  it("@spec:AC-165 mexer o mouse 100 vezes em 1 s manda no máximo 20 miras, e a última chega", () => {
    const clock = testClock();
    const sent: { angle: number; at: number }[] = [];
    const throttle = createAimThrottle((angle) => sent.push({ angle, at: clock.now() }), clock);

    // 100 movimentos em 1 s, um a cada 10 ms, girando de -170 a 160 graus.
    let last = 0;
    for (let i = 0; i < 100; i++) {
      last = -170 + i * 3.3;
      throttle.aim(last);
      clock.advance(10);
    }
    clock.advance(AIM_SEND_INTERVAL_MS);

    expect(sent.filter((message) => message.at < 1000).length).toBeLessThanOrEqual(20);
    // A última mira sempre chega, mesmo depois que o mouse parou.
    expect(sent.at(-1)?.angle).toBeCloseTo(last);
  });

  it("@spec:AC-165 dentro de qualquer janela de 1 s não passa de 20 envios", () => {
    const clock = testClock();
    const times: number[] = [];
    const throttle = createAimThrottle(() => times.push(clock.now()), clock);
    for (let i = 0; i < 300; i++) {
      throttle.aim(i % 2 === 0 ? 10 : 50);
      clock.advance(7);
    }
    for (const start of times) {
      expect(times.filter((t) => t >= start && t < start + 1000).length).toBeLessThanOrEqual(20);
    }
  });

  it("@spec:AC-165 mira repetida ou quase igual não é enviada de novo", () => {
    const clock = testClock();
    const sent: number[] = [];
    const throttle = createAimThrottle((angle) => sent.push(angle), clock);
    throttle.aim(45);
    clock.advance(100);
    throttle.aim(45.3);
    clock.advance(100);
    expect(sent).toEqual([45]);

    // O ataque já levou a mira: não precisa mandar de novo.
    throttle.sentWith(90);
    clock.advance(100);
    throttle.aim(90);
    clock.advance(100);
    expect(sent).toEqual([45]);
  });
});
