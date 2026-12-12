import { useCallback, useEffect, useRef, useState } from "react";

// Números que saltam em cima do boneco e somem em DAMAGE_NUMBER_MS: o dano (be47, começou no espantalho de
// teste) em vermelho, "-N"; a cura (be61) em verde, "+N".
export const DAMAGE_NUMBER_MS = 800;

type Entry = { id: number; text: string };

const format = (amount: number) => (Math.round(amount * 10) / 10).toLocaleString("pt-BR");

// Os números no ar e como soltar um novo.
function useRisingNumbers(): [Entry[], (text: string) => void] {
  const [entries, setEntries] = useState<Entry[]>([]);
  const nextId = useRef(0);
  // Um temporizador por número: um número novo não cancela o sumiço dos anteriores.
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const add = useCallback((text: string) => {
    const id = nextId.current++;
    setEntries((current) => [...current, { id, text }]);
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      setEntries((current) => current.filter((entry) => entry.id !== id));
    }, DAMAGE_NUMBER_MS);
    timers.current.add(timer);
  }, []);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  return [entries, add];
}

function RisingNumbers({ entries, kind }: { entries: Entry[]; kind: "damage" | "heal" }) {
  return (
    <span className="pointer-events-none absolute bottom-full left-1/2 z-20 -translate-x-1/2">
      {entries.map((entry, index) => (
        <span
          key={entry.id}
          {...{ [`data-${kind}-number`]: true }}
          className={`damage-number absolute bottom-0 whitespace-nowrap text-xs font-bold ${kind === "heal" ? "text-green-400" : "text-red-400"}`}
          style={{ left: `${(index % 3) * 6 - 6}px` }}
        >
          {entry.text}
        </span>
      ))}
    </span>
  );
}

// Cada queda de vida vira um "-N"; vida subindo não mostra nada.
export function DamageNumbers({ health }: { health: number }) {
  const [entries, add] = useRisingNumbers();
  const previous = useRef(health);

  useEffect(() => {
    const amount = previous.current - health;
    previous.current = health;
    if (amount > 0) add(`-${format(amount)}`);
  }, [health, add]);

  return <RisingNumbers entries={entries} kind="damage" />;
}

// be61: "+N" quando o boneco é curado (`heals` muda) e a vida sobe. Vida voltando sem cura (renascer) não conta.
export function HealNumbers({ health, heals = 0 }: { health: number; heals?: number }) {
  const [entries, add] = useRisingNumbers();
  const previous = useRef({ health, heals });

  useEffect(() => {
    const before = previous.current;
    previous.current = { health, heals };
    const amount = health - before.health;
    if (heals !== before.heals && amount > 0) add(`+${format(amount)}`);
  }, [health, heals, add]);

  return <RisingNumbers entries={entries} kind="heal" />;
}
