import {
  jogosAnteriores, preverEstatisticas, preverResultado, quemPodeMarcar,
  type CandidatoGol, type PrevisaoMetrica, type PrevisaoResultado,
} from "../domain/prediction";
import { jogoRealizado } from "../domain/results";
import type { EstatisticaJogo, Jogo, Liga, TimeId, TipoCartao } from "../domain/types";

export interface EventoAtleta {
  registro: string;
  nome: string;
  quantidade: number;
}

export interface LadoSumula {
  gols: EventoAtleta[];
  assistencias: EventoAtleta[];
  cartoes: (EventoAtleta & { tipo: TipoCartao })[];
  mom: EventoAtleta[];
}

export interface PaginaJogo {
  jogo: Jogo;
  realizado: boolean;
  estatisticas: EstatisticaJogo | null;
  sumula: { mandante: LadoSumula; visitante: LadoSumula } | null;
  previsao: {
    resultado: PrevisaoResultado;
    metricas: PrevisaoMetrica[];
    amostraEstatisticas: { mandante: number; visitante: number };
    artilheiros: { mandante: CandidatoGol[]; visitante: CandidatoGol[] };
  } | null;
}

function montarSumula(liga: Liga, jogo: Jogo): PaginaJogo["sumula"] {
  const linhas = liga.sumulas.filter((s) => s.jogoId === jogo.id);
  if (linhas.length === 0) return null;
  const nomes = new Map(liga.atletas.map((a) => [a.registro, a.nome]));

  const lado = (time: TimeId | null): LadoSumula => {
    const doTime = linhas.filter((s) => s.time === time);
    const ev = (campo: "gols" | "assistencias" | "mom") =>
      doTime
        .filter((s) => s[campo] > 0)
        .map((s) => ({ registro: s.registro, nome: nomes.get(s.registro) ?? s.registro, quantidade: s[campo] }))
        .sort((a, b) => b.quantidade - a.quantidade);
    const cartoes = doTime.flatMap((s) =>
      (
        [
          ["CAM", s.amarelos],
          ["CAZ", s.azuis],
          ["CV", s.vermelhos],
        ] as const
      )
        .filter(([, q]) => q > 0)
        .map(([tipo, quantidade]) => ({ registro: s.registro, nome: nomes.get(s.registro) ?? s.registro, quantidade, tipo })),
    );
    return { gols: ev("gols"), assistencias: ev("assistencias"), cartoes, mom: ev("mom") };
  };

  return { mandante: lado(jogo.mandante), visitante: lado(jogo.visitante) };
}

/** Tudo o que a página de um jogo precisa; null se o id não existir. */
export function montarPaginaJogo(liga: Liga, id: string): PaginaJogo | null {
  const jogo = liga.jogos.find((j) => j.id === id);
  if (!jogo) return null;

  let previsao: PaginaJogo["previsao"] = null;
  if (jogo.mandante && jogo.visitante) {
    const anteriores = jogosAnteriores(liga.jogos, jogo);
    const resultado = preverResultado(anteriores, jogo.mandante, jogo.visitante);
    const { metricas, amostra } = preverEstatisticas(anteriores, liga.estatisticas, jogo.mandante, jogo.visitante);
    previsao = {
      resultado,
      metricas,
      amostraEstatisticas: amostra,
      artilheiros: {
        mandante: quemPodeMarcar(anteriores, liga.sumulas, liga.atletas, jogo.mandante, resultado.golsEsperados.mandante),
        visitante: quemPodeMarcar(anteriores, liga.sumulas, liga.atletas, jogo.visitante, resultado.golsEsperados.visitante),
      },
    };
  }

  return {
    jogo,
    realizado: jogoRealizado(jogo),
    estatisticas: liga.estatisticas.find((e) => e.jogoId === jogo.id) ?? null,
    sumula: montarSumula(liga, jogo),
    previsao,
  };
}

/** Só jogos com os dois times definidos têm página. */
export function jogoTemPagina(j: Pick<Jogo, "mandante" | "visitante">): boolean {
  return !!j.mandante && !!j.visitante;
}
