"use client";

import { useMemo, useState } from "react";
import { TIMES } from "@/lib/domain/teams";
import type { TimeId } from "@/lib/domain/types";
import { diaCurto } from "@/lib/view/format";
import type { FiltroFase, GrupoResultados } from "@/lib/view/resultados";
import { JogoPilula } from "../ui/JogoPilula";
import { Bandeira } from "../ui/Bandeira";

const FASES: { id: FiltroFase | "todas"; rotulo: string }[] = [
  { id: "todas", rotulo: "Todos" },
  { id: "turno-1", rotulo: "1º turno" },
  { id: "turno-2", rotulo: "2º turno" },
  { id: "mata-mata", rotulo: "Mata-mata" },
];

const chip = (ativo: boolean) =>
  `whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition-colors ${
    ativo ? "bg-roxo text-white" : "bg-white text-marinho hover:bg-white/70"
  }`;

/** Lista de resultados com filtros por time, fase e W.O. (tudo no navegador, sem recarregar). */
export function ResultadosFiltro({ grupos, comVideo }: { grupos: GrupoResultados[]; comVideo: string[] }) {
  const [time, setTime] = useState<TimeId | null>(null);
  const [fase, setFase] = useState<FiltroFase | "todas">("todas");
  const [ocultarWO, setOcultarWO] = useState(false);
  const videos = useMemo(() => new Set(comVideo), [comVideo]);

  const visiveis = useMemo(
    () =>
      grupos
        .filter((g) => fase === "todas" || g.filtro === fase)
        .map((g) => ({
          ...g,
          jogos: g.jogos.filter(
            (j) => (!time || j.mandante === time || j.visitante === time) && !(ocultarWO && j.wo),
          ),
        }))
        .filter((g) => g.jogos.length > 0),
    [grupos, fase, time, ocultarWO],
  );
  const total = visiveis.reduce((n, g) => n + g.jogos.length, 0);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div role="group" aria-label="Fase" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {FASES.map((f) => (
            <button key={f.id} type="button" aria-pressed={fase === f.id} onClick={() => setFase(f.id)} className={chip(fase === f.id)}>
              {f.rotulo}
            </button>
          ))}
        </div>

        <div role="group" aria-label="Time" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          <button type="button" aria-pressed={time === null} onClick={() => setTime(null)} className={chip(time === null)}>
            Todos os times
          </button>
          {TIMES.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={time === t.id}
              aria-label={t.nome}
              title={t.nome}
              onClick={() => setTime(time === t.id ? null : t.id)}
              className={`${chip(time === t.id)} px-3`}
            >
              <Bandeira time={t.id} className="text-lg" />
              <span className="ml-1.5">{t.id}</span>
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={ocultarWO} onChange={(e) => setOcultarWO(e.target.checked)} className="size-4 accent-roxo" />
          Ocultar W.O.
        </label>
      </div>

      <p className="text-sm font-semibold text-marinho/70" aria-live="polite">
        {total} {total === 1 ? "jogo" : "jogos"}
      </p>

      {visiveis.length === 0 ? (
        <p className="rounded-3xl bg-white p-6 text-center font-semibold">Nenhum jogo com esses filtros.</p>
      ) : (
        visiveis.map((g) => (
          <section key={g.chave} aria-labelledby={`g-${g.chave}`} className="chevron chevron-suave overflow-hidden rounded-3xl degrade-neon px-3 py-5 sm:px-6">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 px-2 text-white">
              <h2 id={`g-${g.chave}`} className="titulo text-2xl sm:text-3xl">{g.titulo}</h2>
              {g.periodo && <p className="text-sm font-semibold text-white/80">{g.periodo}</p>}
            </div>
            <ul className="space-y-2">
              {g.jogos.map((j) => (
                <JogoPilula
                  key={j.id}
                  jogo={j}
                  rotulo={j.dia ? diaCurto(j.dia).replace(/^[^,]+,\s*/, "") : null}
                  temVideo={videos.has(j.id)}
                />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
