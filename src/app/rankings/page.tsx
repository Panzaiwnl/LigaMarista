import type { Metadata } from "next";
import { RankingAbas } from "@/components/client/RankingAbas";
import { Titulo } from "@/components/ui/Titulo";
import { montarAbas } from "@/lib/view/rankings";
import { getLiga } from "@/server/liga";

export const metadata: Metadata = { title: "Rankings" };

export default async function RankingsPage() {
  const liga = await getLiga();
  const abas = montarAbas(liga, ["gols", "assistencias", "mom"]);

  return (
    <div className="space-y-6">
      <Titulo topo="Os" base="Craques" as="h1" tamanho="xl" />
      <p className="max-w-2xl font-semibold text-marinho/80">
        Artilharia, assistências e Man of the Match de toda a temporada, somados das súmulas de cada jogo.
      </p>
      <RankingAbas abas={abas} />
    </div>
  );
}
