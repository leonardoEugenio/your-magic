import { useEffect, useRef, useState } from "react";

// be47: números do dano que o espantalho de teste levou, em cima dele. Cada queda
// de vida vira um "-N" que sobe e some em DAMAGE_NUMBER_MS; vida subindo (ao voltar) não mostra nada.
export const DAMAGE_NUMBER_MS = 800;

type Hit = { id: number; amount: number };

const format = (amount: number) => `-${(Math.round(amount * 10) / 10).toLocaleString("pt-BR")}`;

export function DamageNumbers({ health }: { health: number }) {
  const [hits, setHits] = useState<Hit[]>([]);
  const previous = useRef(health);
  const nextId = useRef(0);
  // Um temporizador por número: um golpe novo não cancela o sumiço dos anteriores.
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const amount = previous.current - health;
    previous.current = health;
    if (amount <= 0) return;
    const id = nextId.current++;
    setHits((current) => [...current, { id, amount }]);
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      setHits((current) => current.filter((hit) => hit.id !== id));
    }, DAMAGE_NUMBER_MS);
    timers.current.add(timer);
  }, [health]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  return (
    <span className="pointer-events-none absolute bottom-full left-1/2 z-20 -translate-x-1/2">
      {hits.map((hit, index) => (
        <span
          key={hit.id}
          data-damage-number
          className="damage-number absolute bottom-0 whitespace-nowrap text-xs font-bold text-red-400"
          style={{ left: `${(index % 3) * 6 - 6}px` }}
        >
          {format(hit.amount)}
        </span>
      ))}
    </span>
  );
}
