import { jogoRealizado } from "../domain/results";
import type { Jogo, Liga } from "../domain/types";
import { diaCurto, NOME_COPA, NOME_FASE } from "./format";

export type FiltroFase = "turno-1" | "turno-2" | "mata-mata";

export interface GrupoResultados {
  chave: string;
  titulo: string;
  /** "sáb., 14/11 a dom., 15/11" */
  periodo: string | null;
  filtro: FiltroFase;
  jogos: Jogo[];
}

function chaveDoGrupo(j: Jogo): { chave: string; titulo: string; filtro: FiltroFase } {
  if (j.fase === "liga") {
    return { chave: `t${j.turno}-r${j.rodada}`, titulo: `${j.turno}º turno · Rodada ${j.rodada}`, filtro: j.turno === 1 ? "turno-1" : "turno-2" };
  }
  const copa = j.copa ? `${NOME_COPA[j.copa]} · ` : "";
  return { chave: `mm-${j.copa ?? "x"}-${j.fase}`, titulo: `${copa}${NOME_FASE[j.fase]}`, filtro: "mata-mata" };
}

function periodo(jogos: readonly Jogo[]): string | null {
  const dias = [...new Set(jogos.map((j) => j.dia).filter((d): d is string => !!d))].sort();
  if (dias.length === 0) return null;
  return dias.length === 1 ? diaCurto(dias[0]) : `${diaCurto(dias[0])} a ${diaCurto(dias.at(-1)!)}`;
}

/**
 * Jogos já disputados, agrupados por rodada (liga) ou fase (mata-mata), do mais recente
 * para o mais antigo. A ordem segue a planilha, que é cronológica — por isso rodadas
 * adiadas (ex.: a 2/9 depois da 2/13) aparecem quando de fato foram jogadas.
 */
export function montarResultados(liga: Pick<Liga, "jogos">): GrupoResultados[] {
  const grupos = new Map<string, GrupoResultados & { ultimaLinha: number }>();
  for (const j of liga.jogos) {
    if (!jogoRealizado(j) || !j.mandante || !j.visitante) continue;
    const { chave, titulo, filtro } = chaveDoGrupo(j);
    const g = grupos.get(chave) ?? { chave, titulo, filtro, periodo: null, jogos: [], ultimaLinha: 0 };
    g.jogos.push(j);
    g.ultimaLinha = Math.max(g.ultimaLinha, j.linha);
    grupos.set(chave, g);
  }
  return [...grupos.values()]
    .sort((a, b) => b.ultimaLinha - a.ultimaLinha)
    .map((g): GrupoResultados => ({ chave: g.chave, titulo: g.titulo, filtro: g.filtro, jogos: g.jogos, periodo: periodo(g.jogos) }));
}
