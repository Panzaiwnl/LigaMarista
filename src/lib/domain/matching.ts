import type { Jogo, TimeId } from "./types";

/**
 * Vínculo guloso de "grupos" (súmulas de um confronto, estatísticas de um jogo) a jogos.
 * Cada jogo é usado no máximo uma vez; os pares de menor custo são atribuídos primeiro.
 * `custo` devolve null quando o par é incompatível.
 */
export function vincularPorCusto<G>(
  grupos: readonly G[],
  jogos: readonly Jogo[],
  custo: (grupo: G, jogo: Jogo) => number | null,
): Map<G, Jogo> {
  const pares: { g: number; j: number; c: number }[] = [];
  grupos.forEach((grupo, g) =>
    jogos.forEach((jogo, j) => {
      const c = custo(grupo, jogo);
      if (c !== null) pares.push({ g, j, c });
    }),
  );
  pares.sort((a, b) => a.c - b.c || a.j - b.j || a.g - b.g);

  const usadosG = new Set<number>();
  const usadosJ = new Set<number>();
  const out = new Map<G, Jogo>();
  for (const p of pares) {
    if (usadosG.has(p.g) || usadosJ.has(p.j)) continue;
    usadosG.add(p.g);
    usadosJ.add(p.j);
    out.set(grupos[p.g], jogos[p.j]);
  }
  return out;
}

export function mesmoPar(j: Jogo, a: TimeId, b: TimeId): boolean {
  return (j.mandante === a && j.visitante === b) || (j.mandante === b && j.visitante === a);
}

/** Pesos do custo de vínculo — explícitos para facilitar ajuste. */
export const PESOS = {
  /** Súmula/estatística com turno informado apontando para jogo de outra fase/turno. */
  turnoDiferente: 6,
  rodadaDiferente: 2,
  mandoInvertido: 1,
  /** Multiplicador da diferença entre gols da súmula e o placar oficial. */
  porGolDeDiferenca: 2,
  limiteGols: 20,
} as const;

export interface Referencia {
  turno: number | null;
  rodada: number | null;
  timeA: TimeId;
  timeB: TimeId;
}

/** Custo comum: mesmo par obrigatório, penaliza turno/rodada/mando divergentes. */
export function custoPorReferencia(ref: Referencia, jogo: Jogo): number | null {
  if (!mesmoPar(jogo, ref.timeA, ref.timeB)) return null;
  let c = 0;
  if (ref.turno === null) {
    // Sem turno = mata-mata.
    if (jogo.fase === "liga") c += PESOS.turnoDiferente;
  } else {
    if (jogo.fase !== "liga" || jogo.turno !== ref.turno) c += PESOS.turnoDiferente;
    if (jogo.rodada !== ref.rodada) c += PESOS.rodadaDiferente;
  }
  if (jogo.mandante !== ref.timeA) c += PESOS.mandoInvertido;
  return c;
}

/** Diferença entre os gols somados na súmula e o placar do jogo (W.O. costuma divergir). */
export function custoPorGols(golsPorTime: Partial<Record<TimeId, number>>, jogo: Jogo): number {
  if (!jogo.placar || !jogo.mandante || !jogo.visitante) return 0;
  const diff =
    Math.abs((golsPorTime[jogo.mandante] ?? 0) - jogo.placar.mandante) +
    Math.abs((golsPorTime[jogo.visitante] ?? 0) - jogo.placar.visitante);
  return Math.min(diff * PESOS.porGolDeDiferenca, PESOS.limiteGols);
}
