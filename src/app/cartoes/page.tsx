import type { Metadata } from "next";
import { RankingAbas } from "@/components/client/RankingAbas";
import { TimeNome } from "@/components/ui/TimeNome";
import { Titulo } from "@/components/ui/Titulo";
import type { TipoCartao } from "@/lib/domain/types";
import { montarAbas, montarSuspensoes, type SuspensaoView } from "@/lib/view/rankings";
import { getLiga } from "@/server/liga";

export const metadata: Metadata = { title: "Cartões e suspensões" };

const CARTAO: Record<TipoCartao, { nome: string; cor: string }> = {
  CAM: { nome: "Amarelo", cor: "bg-yellow-400" },
  CAZ: { nome: "Azul", cor: "bg-ceu" },
  CV: { nome: "Vermelho", cor: "bg-derrota" },
};

const SITUACAO: Record<SuspensaoView["situacao"], { rotulo: string; classe: string }> = {
  "a-cumprir": { rotulo: "A cumprir", classe: "bg-magenta text-white" },
  indefinida: { rotulo: "Jogo não identificado", classe: "bg-cinza text-marinho" },
  cumprida: { rotulo: "Cumprida", classe: "bg-vitoria/15 text-vitoria" },
};

function Cartao({ tipo }: { tipo: TipoCartao | null }) {
  if (!tipo) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
      <span aria-hidden className={`inline-block h-4 w-3 rounded-sm ${CARTAO[tipo].cor}`} />
      {CARTAO[tipo].nome}
    </span>
  );
}

function ListaSuspensoes({ itens }: { itens: SuspensaoView[] }) {
  return (
    <ul className="space-y-2">
      {itens.map((s) => (
        <li key={s.chave} className="flex flex-col gap-1 rounded-3xl bg-white px-4 py-3 sm:flex-row sm:items-center sm:gap-4 sm:rounded-full">
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{s.atleta}</p>
            <p className="flex flex-wrap items-center gap-x-3 text-sm text-marinho/70">
              <TimeNome time={s.time} />
              <Cartao tipo={s.cartao} />
            </p>
          </div>
          <div className="text-sm sm:text-right">
            <p className="font-semibold">{s.quando}</p>
            {s.jogo && <p className="text-marinho/70">{s.jogo}</p>}
          </div>
          <span className={`self-start rounded-full px-3 py-1 text-xs font-bold sm:self-center ${SITUACAO[s.situacao].classe}`}>
            {SITUACAO[s.situacao].rotulo}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default async function CartoesPage() {
  const liga = await getLiga();
  const abas = montarAbas(liga, ["amarelos", "azuis", "vermelhos"]);
  const suspensoes = montarSuspensoes(liga);
  const pendentes = suspensoes.filter((s) => s.situacao === "a-cumprir");
  const historico = suspensoes.filter((s) => s.situacao !== "a-cumprir");

  return (
    <div className="space-y-12">
      <section aria-labelledby="suspensos" className="space-y-5">
        <div id="suspensos">
          <Titulo topo="Suspen" base="sos" as="h1" tamanho="xl" />
        </div>
        {pendentes.length ? (
          <ListaSuspensoes itens={pendentes} />
        ) : (
          <p className="rounded-3xl bg-white p-5 font-semibold">
            Ninguém com suspensão a cumprir no momento, segundo a planilha.
          </p>
        )}
        {historico.length > 0 && (
          <details className="group">
            <summary className="cursor-pointer list-none rounded-full bg-marinho px-5 py-3 font-bold text-white marker:hidden">
              <span className="text-verde">▸</span> Histórico de suspensões ({historico.length})
            </summary>
            <div className="mt-3">
              <ListaSuspensoes itens={historico} />
            </div>
          </details>
        )}
      </section>

      <section aria-labelledby="cartoes" className="space-y-5">
        <div id="cartoes">
          <Titulo topo="Ranking de" base="Cartões" tamanho="lg" />
        </div>
        <RankingAbas abas={abas} />
      </section>
    </div>
  );
}
