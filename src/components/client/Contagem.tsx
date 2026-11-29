"use client";

import { useAgora } from "./useAgora";

const UNIDADES = [
  { rotulo: "dias", ms: 86_400_000 },
  { rotulo: "horas", ms: 3_600_000 },
  { rotulo: "min", ms: 60_000 },
  { rotulo: "seg", ms: 1_000 },
] as const;

/** Quebra milissegundos em dias/horas/min/seg. */
function decompor(ms: number) {
  return UNIDADES.map((u, i) => {
    const anterior = i === 0 ? Infinity : UNIDADES[i - 1].ms;
    return { ...u, v: Math.floor((ms % anterior) / u.ms) };
  });
}

/** Contagem regressiva até `alvo` (ISO). */
export function Contagem({ alvo }: { alvo: string }) {
  const agora = useAgora(1_000);
  const restante = agora === null ? null : Date.parse(alvo) - agora;

  if (restante !== null && restante <= 0) {
    return <p className="titulo text-3xl text-magenta">Bola rolando!</p>;
  }

  const partes = decompor(restante ?? 0);

  return (
    <div role="timer" aria-live="off" className="flex gap-2">
      {partes.map((p) => (
        <div key={p.rotulo} className="w-16 rounded-2xl bg-marinho px-2 py-2 text-center text-white sm:w-20">
          <span className="block font-display text-3xl font-black italic tabular-nums text-verde sm:text-4xl">
            {restante === null ? "--" : String(p.v).padStart(2, "0")}
          </span>
          <span className="text-[0.65rem] font-semibold uppercase tracking-wider text-white/70">{p.rotulo}</span>
        </div>
      ))}
    </div>
  );
}
