import type { ConfrontoChave, TimeId } from "../domain/types";

export type Zona = "quartas" | "oitavas" | "fora";

export const ZONAS: Record<Zona, { rotulo: string; cor: string }> = {
  quartas: { rotulo: "Direto às quartas da Copa Ouro", cor: "bg-verde" },
  oitavas: { rotulo: "Oitavas da Copa Ouro", cor: "bg-ceu" },
  fora: { rotulo: "Fora do mata-mata", cor: "bg-derrota" },
};

/**
 * Zona de cada time na tabela, deduzida do chaveamento da Copa Ouro (sem fixar o formato):
 * quem entra nas oitavas, quem entra direto nas quartas e quem não está no mata-mata.
 */
export function zonasPorTime(chaves: readonly ConfrontoChave[]): Map<TimeId, Zona> | null {
  const ouro = chaves.filter((c) => c.copa === "ouro");
  if (ouro.length === 0) return null;
  const nas = (fase: ConfrontoChave["fase"]) =>
    new Set(ouro.filter((c) => c.fase === fase).flatMap((c) => [c.timeA, c.timeB]).filter((t): t is TimeId => !!t));
  const oitavas = nas("oitavas");
  const quartas = nas("quartas");

  const zonas = new Map<TimeId, Zona>();
  for (const t of quartas) if (!oitavas.has(t)) zonas.set(t, "quartas");
  for (const t of oitavas) zonas.set(t, "oitavas");
  return zonas;
}
