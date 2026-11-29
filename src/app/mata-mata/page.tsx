import type { Metadata } from "next";
import Link from "next/link";
import { TimeNome } from "@/components/ui/TimeNome";
import { Titulo } from "@/components/ui/Titulo";
import type { TimeId } from "@/lib/domain/types";
import { montarChaves, porFase, type CardConfronto, type ChaveView } from "@/lib/view/chave";
import { diaCurto, hora, NOME_COPA, NOME_FASE } from "@/lib/view/format";
import { getLiga } from "@/server/liga";

export const metadata: Metadata = { title: "Mata-mata" };

function Linha({ time, gols, penaltis, venceu, perdeu, sigla }: {
  time: TimeId | null; gols: number | null; penaltis: number | null; venceu: boolean; perdeu: boolean; sigla: boolean;
}) {
  return (
    <div className={`flex items-center justify-between gap-2 px-3 py-1.5 ${perdeu ? "opacity-55" : ""}`}>
      <TimeNome time={time} sigla={sigla} className={`min-w-0 truncate text-sm ${venceu ? "font-extrabold" : "font-semibold"}`} />
      <span className="font-display text-base font-black italic tabular-nums">
        {gols ?? ""}
        {penaltis !== null && <span className="ml-0.5 text-xs text-magenta">({penaltis})</span>}
      </span>
    </div>
  );
}

function Card({ c, sigla = false }: { c: CardConfronto; sigla?: boolean }) {
  const quando = c.jogo?.dia ? [diaCurto(c.jogo.dia), c.jogo.data && hora({ data: c.jogo.data })].filter(Boolean).join(" · ") : null;
  const corpo = (
    <article
      aria-label={`${NOME_FASE[c.fase]}`}
      className={`overflow-hidden rounded-2xl bg-white shadow-sm shadow-marinho/10 ${c.fase === "final" ? "ring-2 ring-verde" : ""}`}
    >
      <Linha time={c.timeA} gols={c.golsA} penaltis={c.penaltisA} venceu={c.vencedor === c.timeA && !!c.timeA} perdeu={!!c.vencedor && c.vencedor !== c.timeA} sigla={sigla} />
      <div className="mx-3 h-px bg-cinza" />
      <Linha time={c.timeB} gols={c.golsB} penaltis={c.penaltisB} venceu={c.vencedor === c.timeB && !!c.timeB} perdeu={!!c.vencedor && c.vencedor !== c.timeB} sigla={sigla} />
      {(quando || c.jogo?.local) && (
        <p className="bg-cinza/50 px-3 py-1 text-[0.7rem] font-semibold text-marinho/70">
          {[quando, c.jogo?.local].filter(Boolean).join(" · ")}
        </p>
      )}
    </article>
  );
  if (!c.jogo) return corpo;
  return (
    <Link href={`/jogos/${c.jogo.id}`} className="block rounded-2xl transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
      {corpo}
    </Link>
  );
}

function Chave({ view }: { view: ChaveView }) {
  return (
    <section aria-labelledby={`copa-${view.copa}`} className="chevron chevron-suave overflow-hidden rounded-3xl degrade-neon p-4 sm:p-6">
      <h2 id={`copa-${view.copa}`} className="titulo mb-5 text-4xl text-white sm:text-5xl">
        Copa <span className={view.copa === "ouro" ? "text-verde" : "text-ciano"}>{view.copa}</span>
      </h2>

      {/* Celular: fases empilhadas */}
      <div className="space-y-5 lg:hidden">
        {porFase(view).map((g) => (
          <div key={g.fase}>
            <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-white">{NOME_FASE[g.fase]}</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {g.cards.map((c) => (
                <Card key={c.chave} c={c} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop: chaveamento lado a lado, final no centro */}
      <div
        className="hidden gap-3 lg:grid"
        style={{ gridTemplateColumns: `repeat(${view.colunas.length}, minmax(0, 1fr))` }}
      >
        {view.colunas.map((col) => (
          <div key={`${col.lado}-${col.fase}`} className="flex flex-col">
            <h3 className="mb-2 text-center text-xs font-bold uppercase tracking-wide text-white">{NOME_FASE[col.fase]}</h3>
            <div className="flex flex-1 flex-col justify-around gap-3">
              {col.cards.map((c) => (
                <Card key={c.chave} c={c} sigla={view.colunas.length > 5} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default async function MataMataPage() {
  const liga = await getLiga();
  const chaves = montarChaves(liga);

  return (
    <div className="space-y-8">
      <Titulo topo="Mata" base="Mata" as="h1" tamanho="xl" />
      {chaves.length === 0 ? (
        <p className="rounded-3xl bg-white p-6 font-semibold">O chaveamento ainda não foi publicado na planilha.</p>
      ) : (
        chaves.map((v) => <Chave key={v.copa} view={v} />)
      )}
      <p className="text-sm text-marinho/70">
        Entre parênteses, gols nos pênaltis. Quando a data aparece, o jogo já está marcado na planilha.{" "}
        {chaves.length > 1 && `A ${NOME_COPA.prata} reúne os eliminados da ${NOME_COPA.ouro}.`}
      </p>
    </div>
  );
}
