"use client";

import { useEffect, useState } from "react";

/** Hora atual no cliente, atualizada a cada `intervaloMs`. `null` até montar (evita divergência de hidratação). */
export function useAgora(intervaloMs: number): number | null {
  const [agora, setAgora] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setAgora(Date.now());
    tick();
    const id = setInterval(tick, intervaloMs);
    return () => clearInterval(id);
  }, [intervaloMs]);
  return agora;
}
