import { agregarAtletas, ranking, type CampoRanking } from "../domain/rankings";
import { getTime } from "../domain/teams";
import type { Liga, Suspensao, TimeId, TipoCartao } from "../domain/types";

/** Linha enxuta enviada ao navegador (só o que a tela usa). */
export interface LinhaRankingView {
  posicao: number;
  registro: string;
  nome: string;
  time: TimeId | null;
  jogos: number;
  total: number;
}

export interface AbaRanking {
  id: CampoRanking;
  rotulo: string;
  /** Rótulo da coluna de total, ex.: "Gols". */
  unidade: string;
  linhas: LinhaRankingView[];
}

const ABAS: Record<CampoRanking, { rotulo: string; unidade: string }> = {
  gols: { rotulo: "Artilharia", unidade: "Gols" },
  assistencias: { rotulo: "Assistências", unidade: "Assist." },
  mom: { rotulo: "Man of the Match", unidade: "MoM" },
  amarelos: { rotulo: "Amarelos", unidade: "CAM" },
  azuis: { rotulo: "Azuis", unidade: "CAZ" },
  vermelhos: { rotulo: "Vermelhos", unidade: "CV" },
};

/** Monta as abas pedidas a partir das súmulas. */
export function montarAbas(liga: Pick<Liga, "sumulas" | "atletas">, campos: readonly CampoRanking[]): AbaRanking[] {
  const estatisticas = agregarAtletas(liga.sumulas, liga.atletas);
  return campos.map((id) => ({
    id,
    ...ABAS[id],
    linhas: ranking(estatisticas, id).map(({ posicao, registro, nome, time, jogos, total }) => ({
      posicao, registro, nome, time, jogos, total,
    })),
  }));
}

export interface SuspensaoView {
  chave: string;
  atleta: string;
  time: TimeId | null;
  cartao: TipoCartao | null;
  /** "1º turno · Rodada 4" */
  quando: string;
  /** "Uruguai x Coreia do Sul", quando o jogo foi identificado. */
  jogo: string | null;
  situacao: Suspensao["situacao"];
}

/** Suspensões: primeiro as que ainda serão cumpridas, depois o histórico (mais recentes primeiro). */
export function montarSuspensoes(liga: Pick<Liga, "suspensoes" | "jogos">): SuspensaoView[] {
  const jogos = new Map(liga.jogos.map((j) => [j.id, j]));
  const peso = { "a-cumprir": 0, indefinida: 1, cumprida: 2 } as const;
  return liga.suspensoes
    .map((s, i) => {
      const j = s.jogoId ? jogos.get(s.jogoId) : undefined;
      return {
        ordem: (s.turno ?? 0) * 100 + (s.rodada ?? 0),
        view: {
          chave: `${s.registro}-${s.turno}-${s.rodada}-${i}`,
          atleta: s.atleta,
          time: s.time,
          cartao: s.cartao,
          quando: s.turno && s.rodada ? `${s.turno}º turno · Rodada ${s.rodada}` : "A definir",
          jogo: j?.mandante && j.visitante ? `${getTime(j.mandante).nome} x ${getTime(j.visitante).nome}` : null,
          situacao: s.situacao,
        } satisfies SuspensaoView,
      };
    })
    .sort((a, b) => peso[a.view.situacao] - peso[b.view.situacao] || b.ordem - a.ordem)
    .map((x) => x.view);
}
