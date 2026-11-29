import type { Atleta, LinhaSumula, TimeId } from "./types";

export interface EstatisticaAtleta {
  registro: string;
  nome: string;
  time: TimeId | null;
  jogos: number;
  gols: number;
  assistencias: number;
  amarelos: number;
  azuis: number;
  vermelhos: number;
  mom: number;
}

export type CampoRanking = "gols" | "assistencias" | "mom" | "amarelos" | "azuis" | "vermelhos";

/** Soma as súmulas por registro. */
export function agregarAtletas(sumulas: readonly LinhaSumula[], atletas: readonly Atleta[]): EstatisticaAtleta[] {
  const porRegistro = new Map(atletas.map((a) => [a.registro, a]));
  const acc = new Map<string, EstatisticaAtleta>();
  for (const s of sumulas) {
    let e = acc.get(s.registro);
    if (!e) {
      const a = porRegistro.get(s.registro);
      e = {
        registro: s.registro,
        nome: a?.nome ?? s.registro,
        time: a?.time ?? s.time,
        jogos: 0, gols: 0, assistencias: 0, amarelos: 0, azuis: 0, vermelhos: 0, mom: 0,
      };
      acc.set(s.registro, e);
    }
    e.jogos++;
    e.gols += s.gols;
    e.assistencias += s.assistencias;
    e.amarelos += s.amarelos;
    e.azuis += s.azuis;
    e.vermelhos += s.vermelhos;
    e.mom += s.mom;
  }
  return [...acc.values()];
}

export interface LinhaRanking extends EstatisticaAtleta {
  posicao: number;
  total: number;
}

/** Ranking por um campo, com empates na mesma posição (1, 2, 2, 4). Ignora zerados. */
export function ranking(estatisticas: readonly EstatisticaAtleta[], campo: CampoRanking): LinhaRanking[] {
  const ordenado = estatisticas
    .filter((e) => e[campo] > 0)
    .sort((a, b) => b[campo] - a[campo] || a.jogos - b.jogos || a.nome.localeCompare(b.nome, "pt-BR"));
  let posicao = 0;
  return ordenado.map((e, i) => {
    if (i === 0 || ordenado[i - 1][campo] !== e[campo]) posicao = i + 1;
    return { ...e, posicao, total: e[campo] };
  });
}
