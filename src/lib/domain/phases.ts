import type { TimeId } from "./types";

export interface JogoComRodada {
  turno: number | null;
  rodada: number | null;
  inicioDeBloco: boolean;
  mandante: TimeId | null;
  visitante: TimeId | null;
}

/**
 * Decide, na ordem da planilha, quais jogos são da fase de liga.
 *
 * Os jogos do mata-mata ficam na aba Jogos sem turno/rodada, então o "preencher para
 * baixo" os jogaria dentro da última rodada. Regra: dentro de uma rodada um time joga
 * no máximo uma vez. O primeiro jogo que quebra isso (ou que não tem times definidos)
 * inicia o mata-mata, que segue até aparecer um novo rótulo explícito de rodada.
 */
export function marcarFaseDeLiga<T extends JogoComRodada>(jogos: readonly T[]): boolean[] {
  const timesPorRodada = new Map<string, Set<TimeId>>();
  let emMataMata = false;

  return jogos.map((j) => {
    if (j.inicioDeBloco) emMataMata = false;
    if (emMataMata || j.turno === null || j.rodada === null || !j.mandante || !j.visitante) {
      emMataMata = true;
      return false;
    }
    const key = `${j.turno}-${j.rodada}`;
    const times = timesPorRodada.get(key) ?? new Set<TimeId>();
    if (times.has(j.mandante) || times.has(j.visitante)) {
      emMataMata = true;
      return false;
    }
    times.add(j.mandante).add(j.visitante);
    timesPorRodada.set(key, times);
    return true;
  });
}
