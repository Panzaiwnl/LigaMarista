import type { Metadata } from "next";
import { ResultadosFiltro } from "@/components/client/ResultadosFiltro";
import { Titulo } from "@/components/ui/Titulo";
import { montarResultados } from "@/lib/view/resultados";
import { getLiga } from "@/server/liga";
import { getMidiaPorJogo } from "@/server/midia";

export const metadata: Metadata = { title: "Resultados" };

export default async function ResultadosPage() {
  const [liga, midia] = await Promise.all([getLiga(), getMidiaPorJogo()]);
  const grupos = montarResultados(liga);

  return (
    <div className="space-y-6">
      <Titulo topo="Resul" base="tados" as="h1" tamanho="xl" />
      <p className="max-w-2xl font-semibold text-marinho/80">
        Todos os jogos já disputados, do mais recente para o mais antigo. Toque em um jogo para ver súmula, estatísticas e vídeo.
      </p>
      <ResultadosFiltro grupos={grupos} comVideo={Object.keys(midia.videos)} />
    </div>
  );
}
