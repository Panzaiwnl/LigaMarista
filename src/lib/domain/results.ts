import type { Jogo, Resultado, TimeId, WO } from "./types";

/** Pontos de quem perde por W.O. (regra observada na Classificação: −3). */
export const PONTOS_WO = -3;

export function woDe(woMandante: boolean, woVisitante: boolean): WO {
  if (woMandante && woVisitante) return "duplo";
  if (woMandante) return "mandante";
  if (woVisitante) return "visitante";
  return null;
}

/** Um jogo conta para a tabela se tem placar ou foi decidido por W.O. (inclusive duplo, sem placar). */
export function jogoRealizado(j: Pick<Jogo, "placar" | "wo">): boolean {
  return j.placar !== null || j.wo !== null;
}

export function participa(j: Pick<Jogo, "mandante" | "visitante">, time: TimeId): boolean {
  return j.mandante === time || j.visitante === time;
}

function perdeuPorWO(j: Jogo, time: TimeId): boolean {
  if (j.wo === "duplo") return true;
  return (j.wo === "mandante" && j.mandante === time) || (j.wo === "visitante" && j.visitante === time);
}

export function golsDoTime(j: Jogo, time: TimeId): { pro: number; contra: number } {
  if (!j.placar) return { pro: 0, contra: 0 };
  return j.mandante === time
    ? { pro: j.placar.mandante, contra: j.placar.visitante }
    : { pro: j.placar.visitante, contra: j.placar.mandante };
}

/** Resultado do ponto de vista do time; null se o jogo não foi realizado ou o time não participa. */
export function resultadoDoTime(j: Jogo, time: TimeId): Resultado | null {
  if (!participa(j, time) || !jogoRealizado(j)) return null;
  if (perdeuPorWO(j, time)) return "D";
  const { pro, contra } = golsDoTime(j, time);
  if (pro > contra) return "V";
  if (pro < contra) return "D";
  // Empate no mata-mata decidido nos pênaltis.
  if (j.penaltis) {
    const [p, c] = j.mandante === time ? [j.penaltis.mandante, j.penaltis.visitante] : [j.penaltis.visitante, j.penaltis.mandante];
    if (p !== c) return p > c ? "V" : "D";
  }
  return "E";
}

/** Pontos na fase de liga (sem considerar pênaltis). */
export function pontosDoTime(j: Jogo, time: TimeId): number | null {
  if (!participa(j, time) || !jogoRealizado(j)) return null;
  if (perdeuPorWO(j, time)) return PONTOS_WO;
  const { pro, contra } = golsDoTime(j, time);
  return pro > contra ? 3 : pro === contra ? 1 : 0;
}

/** Vencedor de um jogo de mata-mata (considerando pênaltis); null se indefinido. */
export function vencedor(j: Jogo): TimeId | null {
  if (!j.mandante || !j.visitante) return null;
  const r = resultadoDoTime(j, j.mandante);
  if (r === "V") return j.mandante;
  if (r === "D" && j.wo !== "duplo") return j.visitante;
  return null;
}
