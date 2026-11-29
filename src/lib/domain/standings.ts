import { golsDoTime, jogoRealizado, pontosDoTime, resultadoDoTime } from "./results";
import { getTime } from "./teams";
import type { Jogo, LinhaClassificacao, Resultado, TimeId } from "./types";

const ULTIMOS_N = 5;

/**
 * Calcula a classificação a partir dos jogos de liga (na ordem cronológica da planilha).
 * Critérios: pontos, vitórias, saldo, gols pró, nome.
 */
export function calcularClassificacao(jogosLiga: readonly Jogo[], times: readonly TimeId[]): LinhaClassificacao[] {
  const linhas = new Map<TimeId, Omit<LinhaClassificacao, "posicao">>();
  const sequencia = new Map<TimeId, Resultado[]>();
  for (const t of times) {
    linhas.set(t, { time: t, pontos: 0, jogos: 0, vitorias: 0, empates: 0, derrotas: 0, golsPro: 0, golsContra: 0, saldo: 0, ultimos: [] });
    sequencia.set(t, []);
  }

  for (const j of jogosLiga) {
    if (j.fase !== "liga" || !jogoRealizado(j)) continue;
    for (const time of [j.mandante, j.visitante]) {
      if (!time) continue;
      const l = linhas.get(time);
      const r = resultadoDoTime(j, time);
      if (!l || !r) continue;
      const { pro, contra } = golsDoTime(j, time);
      l.jogos++;
      l.pontos += pontosDoTime(j, time) ?? 0;
      l.golsPro += pro;
      l.golsContra += contra;
      if (r === "V") l.vitorias++;
      else if (r === "E") l.empates++;
      else l.derrotas++;
      sequencia.get(time)!.push(r);
    }
  }

  return [...linhas.values()]
    .map((l) => ({ ...l, saldo: l.golsPro - l.golsContra, ultimos: sequencia.get(l.time)!.slice(-ULTIMOS_N) }))
    .sort(
      (a, b) =>
        b.pontos - a.pontos ||
        b.vitorias - a.vitorias ||
        b.saldo - a.saldo ||
        b.golsPro - a.golsPro ||
        getTime(a.time).nome.localeCompare(getTime(b.time).nome, "pt-BR"),
    )
    .map((l, i) => ({ ...l, posicao: i + 1 }));
}

export interface PosicaoNaRodada {
  /** Rótulo curto, ex.: "1º T · R5". */
  rotulo: string;
  turno: number;
  rodada: number;
  posicoes: Partial<Record<TimeId, number>>;
}

/**
 * Posição de cada time ao fim de cada rodada, na ordem em que as rodadas aconteceram
 * (a planilha tem rodadas adiadas, ex.: a 2/9 depois da 2/13).
 */
export function posicoesPorRodada(jogosLiga: readonly Jogo[], times: readonly TimeId[]): PosicaoNaRodada[] {
  const rodadas: { turno: number; rodada: number }[] = [];
  const vistas = new Set<string>();
  for (const j of jogosLiga) {
    if (j.fase !== "liga" || j.turno === null || j.rodada === null || !jogoRealizado(j)) continue;
    const k = `${j.turno}-${j.rodada}`;
    if (!vistas.has(k)) {
      vistas.add(k);
      rodadas.push({ turno: j.turno, rodada: j.rodada });
    }
  }

  const acumuladas = new Set<string>();
  return rodadas.map(({ turno, rodada }) => {
    acumuladas.add(`${turno}-${rodada}`);
    const ate = jogosLiga.filter((j) => acumuladas.has(`${j.turno}-${j.rodada}`));
    const tabela = calcularClassificacao(ate, times);
    return {
      rotulo: `${turno}º T · R${rodada}`,
      turno,
      rodada,
      posicoes: Object.fromEntries(tabela.map((l) => [l.time, l.posicao])),
    };
  });
}

/** Sequência completa de resultados de um time na liga, em ordem. */
export function campanha(jogos: readonly Jogo[], time: TimeId): { jogo: Jogo; resultado: Resultado }[] {
  return jogos.flatMap((jogo) => {
    const resultado = resultadoDoTime(jogo, time);
    return resultado ? [{ jogo, resultado }] : [];
  });
}
