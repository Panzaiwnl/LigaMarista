"use client";

import { useId, useMemo, useState } from "react";
import { getTime } from "@/lib/domain/teams";
import { normalizeKey } from "@/lib/domain/text";
import type { AbaRanking } from "@/lib/view/rankings";
import { TimeNome } from "../ui/TimeNome";
import { Bandeira } from "../ui/Bandeira";

/** Rankings em abas, com busca por atleta ou time. */
export function RankingAbas({ abas }: { abas: AbaRanking[] }) {
  const [ativa, setAtiva] = useState(abas[0]?.id);
  const [busca, setBusca] = useState("");
  const idBusca = useId();
  const aba = abas.find((a) => a.id === ativa) ?? abas[0];

  const linhas = useMemo(() => {
    const q = normalizeKey(busca);
    if (!q || !aba) return aba?.linhas ?? [];
    return aba.linhas.filter((l) => {
      const time = l.time ? getTime(l.time).nome : "";
      return normalizeKey(`${l.nome} ${time} ${l.registro}`).includes(q);
    });
  }, [aba, busca]);

  if (!aba) return null;

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Rankings" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {abas.map((a) => (
          <button
            key={a.id}
            role="tab"
            aria-selected={a.id === aba.id}
            onClick={() => setAtiva(a.id)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition-colors ${
              a.id === aba.id ? "bg-roxo text-white" : "bg-white text-marinho hover:bg-white/70"
            }`}
          >
            {a.rotulo}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor={idBusca} className="sr-only">
          Buscar atleta ou time
        </label>
        <input
          id={idBusca}
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar atleta ou time…"
          className="w-full rounded-full border-2 border-transparent bg-white px-5 py-3 font-semibold placeholder:text-marinho/40 focus:border-roxo focus:outline-none"
        />
      </div>

      <section role="tabpanel" aria-label={aba.rotulo} className="chevron chevron-suave overflow-hidden rounded-3xl degrade-neon px-2 py-4 sm:px-5">
        {linhas.length === 0 ? (
          <p className="py-6 text-center font-semibold text-white">Nenhum atleta encontrado.</p>
        ) : (
          <table className="w-full border-separate border-spacing-y-1.5 text-sm sm:text-base">
            <caption className="sr-only">{aba.rotulo}</caption>
            <thead>
              <tr className="text-xs font-bold uppercase text-white">
                <th scope="col" className="w-10 px-1 text-center">#</th>
                <th scope="col" className="px-2 text-left">Atleta</th>
                <th scope="col" className="hidden px-2 text-left sm:table-cell">Time</th>
                <th scope="col" className="w-12 px-1 text-center"><abbr title="Jogos" className="no-underline">J</abbr></th>
                <th scope="col" className="w-16 px-2 text-center">{aba.unidade}</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={l.registro} className="font-semibold *:bg-white">
                  <td className="rounded-l-full py-2.5 pl-3 text-center font-display font-black italic text-roxo">{l.posicao}</td>
                  <th scope="row" className="px-2 text-left font-semibold">
                    <span className="flex items-center gap-2">
                      {/* No celular, a bandeira do time fica junto do nome */}
                      {l.time && <Bandeira time={l.time} className="sm:hidden" />}
                      <span className="line-clamp-2">{l.nome}</span>
                    </span>
                  </th>
                  <td className="hidden px-2 sm:table-cell">
                    <TimeNome time={l.time} />
                  </td>
                  <td className="px-1 text-center tabular-nums text-marinho/70">{l.jogos}</td>
                  <td className="rounded-r-full px-2 text-center font-display text-lg font-black italic tabular-nums text-magenta">
                    {l.total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <p className="text-sm text-marinho/70">
        {linhas.length} {linhas.length === 1 ? "atleta" : "atletas"} · empates dividem a mesma posição.
      </p>
    </div>
  );
}
