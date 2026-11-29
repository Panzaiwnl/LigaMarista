import { golsDoTime, jogoRealizado } from "./results";
import type { Atleta, EstatisticaJogo, EstatisticaLado, Jogo, LinhaSumula, TimeId } from "./types";

/**
 * Modelo de previsão simples e transparente (Poisson), usando SÓ jogos anteriores à partida.
 *
 * - Taxa esperada de um time = média entre o que ele produz e o que o adversário cede,
 *   puxada para a média da liga quando a amostra é pequena (encolhimento com PESO_LIGA jogos).
 * - W.O. não entra (o 5×0 é administrativo, não reflete o jogo).
 * - Chance de um atleta marcar = 1 − e^(−λ), com λ = gols/jogo do atleta ajustado à força do jogo.
 */

/** Quantos "jogos fictícios na média da liga" somamos a cada time (evita extremos com poucos jogos). */
export const PESO_LIGA = 3;
const MAX_GOLS = 15;

export type MetricaEstatistica = keyof EstatisticaLado;
export const METRICAS: MetricaEstatistica[] = ["chutesAoGol", "finalizacoes", "escanteios", "faltas"];

// ------------------------------------------------------------------ Poisson

export function poissonPmf(lambda: number, k: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  let p = Math.exp(-lambda);
  for (let i = 1; i <= k; i++) p *= lambda / i;
  return p;
}

/** P(X ≥ k) */
export function poissonAoMenos(lambda: number, k: number): number {
  let acumulado = 0;
  for (let i = 0; i < k; i++) acumulado += poissonPmf(lambda, i);
  return Math.max(0, Math.min(1, 1 - acumulado));
}

// ------------------------------------------------------------------ amostras

interface Amostra {
  jogos: number;
  pro: number;
  contra: number;
}

const media = (soma: number, n: number) => (n === 0 ? 0 : soma / n);

/** Encolhe a média do time em direção à média da liga. */
function encolher(somaTime: number, jogosTime: number, mediaLiga: number): number {
  return (somaTime + PESO_LIGA * mediaLiga) / (jogosTime + PESO_LIGA);
}

function amostraDeGols(jogos: readonly Jogo[], time: TimeId): Amostra {
  const a: Amostra = { jogos: 0, pro: 0, contra: 0 };
  for (const j of jogos) {
    if (j.wo || !j.placar || (j.mandante !== time && j.visitante !== time)) continue;
    const g = golsDoTime(j, time);
    a.jogos++;
    a.pro += g.pro;
    a.contra += g.contra;
  }
  return a;
}

// ------------------------------------------------------------------ resultado

export interface PrevisaoResultado {
  golsEsperados: { mandante: number; visitante: number };
  probabilidades: { mandante: number; empate: number; visitante: number };
  placares: { mandante: number; visitante: number; probabilidade: number }[];
  amostra: { mandante: number; visitante: number };
}

function prever(golsM: number, golsV: number) {
  const pm = Array.from({ length: MAX_GOLS + 1 }, (_, k) => poissonPmf(golsM, k));
  const pv = Array.from({ length: MAX_GOLS + 1 }, (_, k) => poissonPmf(golsV, k));
  let mandante = 0;
  let empate = 0;
  let visitante = 0;
  const placares: PrevisaoResultado["placares"] = [];
  for (let a = 0; a <= MAX_GOLS; a++) {
    for (let b = 0; b <= MAX_GOLS; b++) {
      const p = pm[a] * pv[b];
      if (a > b) mandante += p;
      else if (a === b) empate += p;
      else visitante += p;
      placares.push({ mandante: a, visitante: b, probabilidade: p });
    }
  }
  const total = mandante + empate + visitante;
  return {
    probabilidades: { mandante: mandante / total, empate: empate / total, visitante: visitante / total },
    placares: placares.sort((x, y) => y.probabilidade - x.probabilidade).slice(0, 5),
  };
}

export function preverResultado(anteriores: readonly Jogo[], mandante: TimeId, visitante: TimeId): PrevisaoResultado {
  const reais = anteriores.filter((j) => !j.wo && j.placar);
  const mediaLiga = media(
    reais.reduce((s, j) => s + j.placar!.mandante + j.placar!.visitante, 0),
    reais.length * 2,
  );
  const am = amostraDeGols(anteriores, mandante);
  const av = amostraDeGols(anteriores, visitante);
  const ataqueM = encolher(am.pro, am.jogos, mediaLiga);
  const defesaM = encolher(am.contra, am.jogos, mediaLiga);
  const ataqueV = encolher(av.pro, av.jogos, mediaLiga);
  const defesaV = encolher(av.contra, av.jogos, mediaLiga);

  const golsEsperados = { mandante: (ataqueM + defesaV) / 2, visitante: (ataqueV + defesaM) / 2 };
  return { golsEsperados, ...prever(golsEsperados.mandante, golsEsperados.visitante), amostra: { mandante: am.jogos, visitante: av.jogos } };
}

// ------------------------------------------------------------------ estatísticas (chutes, faltas…)

export interface FaixaProbabilidade {
  /** "ao menos N" */
  aoMenos: number;
  probabilidade: number;
}

export interface PrevisaoMetrica {
  metrica: MetricaEstatistica;
  mandante: { esperado: number; faixas: FaixaProbabilidade[] };
  visitante: { esperado: number; faixas: FaixaProbabilidade[] };
  /** Chance de o mandante ter mais que o visitante nessa métrica. */
  mandanteSupera: number;
}

/** Limiares legíveis ao redor do esperado: ex. λ=5,3 → 3+, 5+, 7+. */
function faixas(lambda: number): FaixaProbabilidade[] {
  const centro = Math.max(1, Math.round(lambda));
  const passo = lambda >= 8 ? 3 : 2;
  return [centro - passo, centro, centro + passo]
    .filter((k, i, arr) => k >= 1 && arr.indexOf(k) === i)
    .map((aoMenos) => ({ aoMenos, probabilidade: poissonAoMenos(lambda, aoMenos) }));
}

function chanceDeSuperar(lm: number, lv: number): number {
  const limite = Math.ceil(Math.max(lm, lv) * 3 + 10);
  let p = 0;
  for (let a = 1; a <= limite; a++) {
    const pa = poissonPmf(lm, a);
    for (let b = 0; b < a; b++) p += pa * poissonPmf(lv, b);
  }
  return p;
}

export function preverEstatisticas(
  anteriores: readonly Jogo[],
  estatisticas: readonly EstatisticaJogo[],
  mandante: TimeId,
  visitante: TimeId,
): { metricas: PrevisaoMetrica[]; amostra: { mandante: number; visitante: number } } {
  const ids = new Map(anteriores.map((j) => [j.id, j]));
  const doPeriodo = estatisticas.filter((e) => ids.has(e.jogoId));

  const somaLiga: Record<MetricaEstatistica, number> = { chutesAoGol: 0, finalizacoes: 0, escanteios: 0, faltas: 0 };
  const porTime = new Map<TimeId, { n: number; feito: EstatisticaLado; cedido: EstatisticaLado }>();
  const zero = (): EstatisticaLado => ({ chutesAoGol: 0, finalizacoes: 0, escanteios: 0, faltas: 0 });

  for (const e of doPeriodo) {
    const j = ids.get(e.jogoId)!;
    for (const [time, meu, dele] of [
      [j.mandante, e.mandante, e.visitante],
      [j.visitante, e.visitante, e.mandante],
    ] as const) {
      if (!time) continue;
      const acc = porTime.get(time) ?? { n: 0, feito: zero(), cedido: zero() };
      acc.n++;
      for (const m of METRICAS) {
        acc.feito[m] += meu[m];
        acc.cedido[m] += dele[m];
        somaLiga[m] += meu[m];
      }
      porTime.set(time, acc);
    }
  }

  const nLados = doPeriodo.length * 2;
  const m = porTime.get(mandante) ?? { n: 0, feito: zero(), cedido: zero() };
  const v = porTime.get(visitante) ?? { n: 0, feito: zero(), cedido: zero() };

  const metricas = METRICAS.map((metrica): PrevisaoMetrica => {
    const mediaLiga = media(somaLiga[metrica], nLados);
    const lm = (encolher(m.feito[metrica], m.n, mediaLiga) + encolher(v.cedido[metrica], v.n, mediaLiga)) / 2;
    const lv = (encolher(v.feito[metrica], v.n, mediaLiga) + encolher(m.cedido[metrica], m.n, mediaLiga)) / 2;
    return {
      metrica,
      mandante: { esperado: lm, faixas: faixas(lm) },
      visitante: { esperado: lv, faixas: faixas(lv) },
      mandanteSupera: chanceDeSuperar(lm, lv),
    };
  });

  return { metricas, amostra: { mandante: m.n, visitante: v.n } };
}

// ------------------------------------------------------------------ quem pode marcar

export interface CandidatoGol {
  registro: string;
  nome: string;
  jogos: number;
  gols: number;
  probabilidade: number;
}

/**
 * Chance de cada atleta marcar. Usa as súmulas dos jogos anteriores (sem W.O.):
 * taxa = gols / (jogos + 1) — o +1 é um ajuste conservador para amostras pequenas —
 * escalada pela razão entre os gols esperados do time neste jogo e a média dele.
 */
export function quemPodeMarcar(
  anteriores: readonly Jogo[],
  sumulas: readonly LinhaSumula[],
  atletas: readonly Atleta[],
  time: TimeId,
  golsEsperadosTime: number,
  limite = 5,
): CandidatoGol[] {
  const validos = new Map(anteriores.filter((j) => !j.wo && jogoRealizado(j)).map((j) => [j.id, j]));
  const nomes = new Map(atletas.map((a) => [a.registro, a]));
  const acc = new Map<string, { jogos: number; gols: number }>();

  for (const s of sumulas) {
    if (s.time !== time || !s.jogoId || !validos.has(s.jogoId)) continue;
    const a = acc.get(s.registro) ?? { jogos: 0, gols: 0 };
    a.jogos++;
    a.gols += s.gols;
    acc.set(s.registro, a);
  }

  const am = amostraDeGols([...validos.values()], time);
  const mediaTime = media(am.pro, am.jogos);
  const fator = mediaTime > 0 ? golsEsperadosTime / mediaTime : 1;

  return [...acc]
    .filter(([, a]) => a.gols > 0)
    .map(([registro, a]) => {
      const lambda = (a.gols / (a.jogos + 1)) * fator;
      return {
        registro,
        nome: nomes.get(registro)?.nome ?? registro,
        jogos: a.jogos,
        gols: a.gols,
        probabilidade: 1 - Math.exp(-lambda),
      };
    })
    .sort((x, y) => y.probabilidade - x.probabilidade || y.gols - x.gols)
    .slice(0, limite);
}

/** Jogos anteriores à partida (a planilha está em ordem cronológica). */
export function jogosAnteriores(jogos: readonly Jogo[], jogo: Jogo): Jogo[] {
  return jogos.filter((j) => j.linha < jogo.linha && jogoRealizado(j));
}
