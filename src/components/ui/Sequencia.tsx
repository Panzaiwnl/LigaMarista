import type { Resultado } from "@/lib/domain/types";

const COR: Record<Resultado, string> = { V: "bg-vitoria", E: "bg-empate", D: "bg-derrota" };
const NOME: Record<Resultado, string> = { V: "vitória", E: "empate", D: "derrota" };

/** Bolinhas dos últimos jogos (verde/cinza/vermelha), do mais antigo ao mais recente. */
export function Sequencia({ resultados }: { resultados: readonly Resultado[] }) {
  const descricao = resultados.length
    ? `Últimos jogos: ${resultados.map((r) => NOME[r]).join(", ")}`
    : "Sem jogos";
  return (
    <span role="img" aria-label={descricao} className="inline-flex gap-1">
      {resultados.map((r, i) => (
        <span key={i} className={`size-3 rounded-full ${COR[r]}`} />
      ))}
    </span>
  );
}
