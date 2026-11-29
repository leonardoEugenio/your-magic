import { useEffect, useState } from "react";
import type { WeaponWait } from "@/app/types/cave";

export type WaitProgress = {
  // Fração da espera que já passou quando a view chegou (0 a 1).
  startFraction: number;
  // Quanto falta, em ms: é a duração da animação que completa a volta.
  remainingMs: number;
};

// Espera da arma na mão (be23). A tela anima sozinha a partir do `remainingMs` da última view
// e, quando o tempo acaba, devolve null sem esperar outra view.
export function useWaitProgress(wait: WeaponWait | undefined): WaitProgress | null {
  const [finished, setFinished] = useState<WeaponWait | undefined>(undefined);

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setFinished(wait), wait.remainingMs);
    return () => clearTimeout(timer);
  }, [wait]);

  if (!wait || wait.remainingMs <= 0 || wait.totalMs <= 0 || finished === wait) return null;
  const startFraction = Math.min(1, Math.max(0, 1 - wait.remainingMs / wait.totalMs));
  return { startFraction, remainingMs: wait.remainingMs };
}
