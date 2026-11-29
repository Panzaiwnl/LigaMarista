import { getTime } from "@/lib/domain/teams";
import type { CandidatoGol, MetricaEstatistica, PrevisaoMetrica, PrevisaoResultado } from "@/lib/domain/prediction";
import type { EstatisticaLado, TimeId } from "@/lib/domain/types";
import { Bandeira } from "../ui/Bandeira";

export const NOME_METRICA: Record<MetricaEstatistica, string> = {
  chutesAoGol: "Chutes ao gol",
  finalizacoes: "Finalizações",
  escanteios: "Escanteios",
  faltas: "Faltas",
};

export function pct(p: number): string {
  if (p > 0 && p < 0.01) return "<1%";
  if (p < 1 && p > 0.99) return ">99%";
  return `${Math.round(p * 100)}%`;
}

const um = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

/** Barra tripla: vitória do mandante / empate / vitória do visitante. */
export function BarraResultado({ r, mandante, visitante, mataMata }: {
  r: PrevisaoResultado; mandante: TimeId; visitante: TimeId; mataMata: boolean;
}) {
  const partes = [
    { chave: "m", rotulo: getTime(mandante).nome, p: r.probabilidades.mandante, cor: "bg-roxo text-white" },
    { chave: "e", rotulo: mataMata ? "Pênaltis" : "Empate", p: r.probabilidades.empate, cor: "bg-empate text-white" },
    { chave: "v", rotulo: getTime(visitante).nome, p: r.probabilidades.visitante, cor: "bg-magenta text-white" },
  ];
  return (
    <div>
      <div className="flex h-11 overflow-hidden rounded-full text-sm font-black" role="img"
        aria-label={partes.map((x) => `${x.rotulo}: ${pct(x.p)}`).join(", ")}>
        {partes.map((x) => (
          <div key={x.chave} className={`flex items-center justify-center ${x.cor}`} style={{ width: `${Math.max(x.p * 100, 8)}%` }}>
            {pct(x.p)}
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs font-semibold text-marinho/70">
        {partes.map((x) => (
          <span key={x.chave}>{x.rotulo}</span>
        ))}
      </div>
    </div>
  );
}

export function PlacaresProvaveis({ r }: { r: PrevisaoResultado }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {r.placares.map((p) => (
        <li key={`${p.mandante}-${p.visitante}`} className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold shadow-sm">
          <span className="font-display font-black italic">{p.mandante} × {p.visitante}</span>
          <span className="ml-2 text-marinho/60">{pct(p.probabilidade)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Cartão de uma métrica: valor esperado de cada lado e chances de passar de N. */
export function CartaoMetrica({ m, mandante, visitante }: { m: PrevisaoMetrica; mandante: TimeId; visitante: TimeId }) {
  const lados = [
    { time: mandante, d: m.mandante, cor: "text-roxo" },
    { time: visitante, d: m.visitante, cor: "text-magenta" },
  ];
  return (
    <article className="rounded-3xl bg-white p-4 shadow-sm">
      <h4 className="titulo text-2xl text-marinho">{NOME_METRICA[m.metrica]}</h4>
      <div className="mt-3 grid grid-cols-2 gap-4">
        {lados.map((l) => (
          <div key={l.time}>
            <p className="text-xs font-bold uppercase text-marinho/60">
              <Bandeira time={l.time} /> {getTime(l.time).id} · esperado
            </p>
            <p className={`font-display text-3xl font-black italic tabular-nums ${l.cor}`}>{um(l.d.esperado)}</p>
            <ul className="mt-1 space-y-0.5 text-sm">
              {l.d.faixas.map((f) => (
                <li key={f.aoMenos} className="flex justify-between gap-2">
                  <span className="text-marinho/70">{f.aoMenos}+</span>
                  <span className="font-semibold tabular-nums">{pct(f.probabilidade)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-3 border-t border-cinza pt-2 text-xs text-marinho/70">
        Chance de {getTime(mandante).nome} ter mais {NOME_METRICA[m.metrica].toLowerCase()}:{" "}
        <strong className="text-marinho">{pct(m.mandanteSupera)}</strong>
      </p>
    </article>
  );
}

export function QuemPodeMarcar({ time, candidatos }: { time: TimeId; candidatos: CandidatoGol[] }) {
  const t = getTime(time);
  return (
    <div className="rounded-3xl bg-white p-4 shadow-sm">
      <h4 className="mb-3 font-bold">
        <Bandeira time={time} /> {t.nome}
      </h4>
      {candidatos.length === 0 ? (
        <p className="text-sm text-marinho/60">Sem gols registrados nas súmulas anteriores.</p>
      ) : (
        <ol className="space-y-2.5">
          {candidatos.map((c) => (
            <li key={c.registro}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate font-semibold">{c.nome}</span>
                <span className="font-display font-black italic tabular-nums text-roxo">{pct(c.probabilidade)}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-cinza">
                <div className="h-full rounded-full bg-gradient-to-r from-roxo to-magenta" style={{ width: `${c.probabilidade * 100}%` }} />
              </div>
              <p className="mt-0.5 text-xs text-marinho/60">
                {c.gols} {c.gols === 1 ? "gol" : "gols"} em {c.jogos} {c.jogos === 1 ? "jogo" : "jogos"}
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Estatística real do jogo em barras comparativas. */
export function BarrasReais({ m, v }: { m: EstatisticaLado; v: EstatisticaLado }) {
  return (
    <dl className="space-y-3">
      {(Object.keys(NOME_METRICA) as MetricaEstatistica[]).map((k) => {
        const total = m[k] + v[k] || 1;
        return (
          <div key={k}>
            <div className="flex justify-between text-sm font-semibold">
              <dd className="font-display font-black italic tabular-nums text-roxo">{m[k]}</dd>
              <dt>{NOME_METRICA[k]}</dt>
              <dd className="font-display font-black italic tabular-nums text-magenta">{v[k]}</dd>
            </div>
            <div className="mt-1 flex h-2 gap-1">
              <div className="flex flex-1 justify-end overflow-hidden rounded-full bg-cinza">
                <div className="rounded-full bg-roxo" style={{ width: `${(m[k] / total) * 100}%` }} />
              </div>
              <div className="flex-1 overflow-hidden rounded-full bg-cinza">
                <div className="h-full rounded-full bg-magenta" style={{ width: `${(v[k] / total) * 100}%` }} />
              </div>
            </div>
          </div>
        );
      })}
    </dl>
  );
}
