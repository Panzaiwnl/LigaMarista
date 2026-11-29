import type { Metadata } from "next";
import { Sequencia } from "@/components/ui/Sequencia";
import { TimeNome } from "@/components/ui/TimeNome";
import { Titulo } from "@/components/ui/Titulo";
import { ZONAS, zonasPorTime, type Zona } from "@/lib/view/classificacao";
import { getLiga } from "@/server/liga";

export const metadata: Metadata = { title: "Classificação" };

const COLUNAS = [
  { chave: "pontos", rotulo: "PTS", titulo: "Pontos", sempre: true },
  { chave: "jogos", rotulo: "J", titulo: "Jogos", sempre: true },
  { chave: "vitorias", rotulo: "V", titulo: "Vitórias", sempre: false },
  { chave: "empates", rotulo: "E", titulo: "Empates", sempre: false },
  { chave: "derrotas", rotulo: "D", titulo: "Derrotas", sempre: false },
  { chave: "golsPro", rotulo: "GP", titulo: "Gols pró", sempre: false },
  { chave: "golsContra", rotulo: "GC", titulo: "Gols contra", sempre: false },
  { chave: "saldo", rotulo: "SG", titulo: "Saldo de gols", sempre: true },
] as const;

export default async function ClassificacaoPage() {
  const liga = await getLiga();
  const zonas = zonasPorTime(liga.chaves);
  const zonasUsadas = new Set<Zona>(liga.classificacao.map((l) => zonas?.get(l.time) ?? "fora"));

  return (
    <div className="space-y-6">
      <Titulo topo="Classifi" base="cação" as="h1" tamanho="xl" />

      <section className="chevron chevron-suave overflow-hidden rounded-3xl degrade-neon px-2 py-4 sm:px-5 sm:py-6">
        <table className="w-full border-separate border-spacing-y-1.5 text-sm sm:text-base">
          <caption className="sr-only">Classificação da fase de liga</caption>
          <thead>
            <tr className="text-xs font-bold uppercase text-white">
              <th scope="col" className="w-8 px-1 text-center">
                <abbr title="Posição">#</abbr>
              </th>
              <th scope="col" className="px-2 text-left">
                Time
              </th>
              {COLUNAS.map((c) => (
                <th key={c.chave} scope="col" className={`px-1 text-center ${c.sempre ? "" : "hidden md:table-cell"}`}>
                  <abbr title={c.titulo} className="no-underline">
                    {c.rotulo}
                  </abbr>
                </th>
              ))}
              <th scope="col" className="hidden px-2 text-center sm:table-cell">
                Últimos 5
              </th>
            </tr>
          </thead>
          <tbody>
            {liga.classificacao.map((l) => {
              const zona = zonas ? (zonas.get(l.time) ?? "fora") : null;
              return (
                <tr key={l.time} className="font-semibold *:bg-white">
                  <td className="relative rounded-l-full py-2.5 pl-3 pr-1 text-center font-display font-black italic text-roxo">
                    {zona && (
                      <span
                        aria-label={ZONAS[zona].rotulo}
                        className={`absolute inset-y-2 left-1 w-1 rounded-full ${ZONAS[zona].cor}`}
                      />
                    )}
                    {l.posicao}
                  </td>
                  <th scope="row" className="px-2 text-left font-semibold">
                    <TimeNome time={l.time} compacto />
                  </th>
                  {COLUNAS.map((c) => (
                    <td
                      key={c.chave}
                      className={`px-1 text-center tabular-nums ${c.chave === "pontos" ? "font-display font-black italic text-roxo" : ""} ${
                        c.sempre ? "" : "hidden md:table-cell"
                      }`}
                    >
                      {c.chave === "saldo" && l.saldo > 0 ? `+${l.saldo}` : l[c.chave]}
                    </td>
                  ))}
                  <td className="hidden rounded-r-full px-3 text-center sm:table-cell">
                    <Sequencia resultados={l.ultimos} />
                  </td>
                  {/* No celular o fim da pílula fica na coluna SG */}
                  <td aria-hidden className="w-2 rounded-r-full sm:hidden" />
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <div className="flex flex-col gap-3 text-sm sm:flex-row sm:flex-wrap sm:gap-6">
        {zonas &&
          (Object.keys(ZONAS) as Zona[])
            .filter((z) => zonasUsadas.has(z))
            .map((z) => (
              <span key={z} className="inline-flex items-center gap-2">
                <span className={`h-3 w-1 rounded-full ${ZONAS[z].cor}`} /> {ZONAS[z].rotulo}
              </span>
            ))}
        <span className="inline-flex items-center gap-2">
          <Sequencia resultados={["V", "E", "D"]} /> Vitória, empate e derrota
        </span>
        <span className="text-marinho/70">W.O. vale −3 pontos para quem não comparece.</span>
      </div>
    </div>
  );
}
