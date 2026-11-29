import { describe, expect, it } from "vitest";
import { LeagueService } from "../league/league-service";
import { fixtureClient } from "../sheets/__fixtures__";
import { montarPaginaJogo } from "../view/jogo";
import {
  jogosAnteriores, poissonAoMenos, poissonPmf, preverEstatisticas, preverResultado, quemPodeMarcar,
} from "./prediction";
import type { Jogo } from "./types";

const liga = () => new LeagueService(fixtureClient(), undefined, () => new Date("2026-11-20T12:00:00-03:00")).carregar();

describe("Poisson", () => {
  it("tem massa total 1 e cauda coerente", () => {
    const soma = Array.from({ length: 40 }, (_, k) => poissonPmf(2.5, k)).reduce((a, b) => a + b, 0);
    expect(soma).toBeCloseTo(1, 10);
    expect(poissonAoMenos(2.5, 0)).toBe(1);
    expect(poissonAoMenos(2.5, 1)).toBeCloseTo(1 - Math.exp(-2.5), 10);
    expect(poissonAoMenos(2.5, 3)).toBeLessThan(poissonAoMenos(2.5, 2));
    expect(poissonPmf(0, 0)).toBe(1);
  });
});

describe("previsão de resultado", () => {
  const jogo = (m: string, v: string, gm: number, gv: number, extra: Partial<Jogo> = {}): Jogo =>
    ({
      id: `${m}-${v}-${gm}${gv}`, linha: 1, fase: "liga", copa: null, turno: 1, rodada: 1, data: null, dia: null,
      local: null, arbitro: null, mesarios: [], mandante: m, visitante: v,
      placar: { mandante: gm, visitante: gv }, penaltis: null, wo: null,
      melhorMandante: null, melhorVisitante: null, ...extra,
    }) as Jogo;

  it("probabilidades somam 1 e o time mais forte é favorito", () => {
    const anteriores = [jogo("FRA", "JAP", 6, 0), jogo("FRA", "GAN", 5, 1), jogo("JAP", "GAN", 0, 3), jogo("GAN", "JAP", 2, 1)];
    const r = preverResultado(anteriores, "FRA", "JAP");
    const { mandante, empate, visitante } = r.probabilidades;
    expect(mandante + empate + visitante).toBeCloseTo(1, 10);
    expect(mandante).toBeGreaterThan(visitante);
    expect(r.golsEsperados.mandante).toBeGreaterThan(r.golsEsperados.visitante);
    expect(r.placares).toHaveLength(5);
    expect(r.amostra).toEqual({ mandante: 2, visitante: 3 });
  });

  it("ignora W.O. e encolhe para a média da liga sem histórico", () => {
    const anteriores = [jogo("FRA", "JAP", 5, 0, { wo: "visitante" }), jogo("GAN", "BRA", 2, 2)];
    const r = preverResultado(anteriores, "FRA", "JAP");
    // sem jogos reais de FRA/JAP, ambos ficam na média da liga (2 gols por time)
    expect(r.golsEsperados).toEqual({ mandante: 2, visitante: 2 });
    expect(r.amostra).toEqual({ mandante: 0, visitante: 0 });
  });
});

describe("previsões na liga de exemplo", () => {
  it("usa só jogos anteriores à partida", async () => {
    const l = await liga();
    const semi = l.jogos.find((j) => j.fase === "semi" && j.mandante === "BRA")!;
    const anteriores = jogosAnteriores(l.jogos, semi);
    expect(anteriores.every((j) => j.linha < semi.linha)).toBe(true);
    expect(anteriores.some((j) => j.id === semi.id)).toBe(false);
  });

  it("estatísticas esperadas ficam entre a média do time e o que o adversário cede", async () => {
    const l = await liga();
    const semi = l.jogos.find((j) => j.fase === "semi" && j.mandante === "BRA")!;
    const { metricas, amostra } = preverEstatisticas(jogosAnteriores(l.jogos, semi), l.estatisticas, "BRA", "MEX");
    expect(amostra).toEqual({ mandante: 2, visitante: 1 });
    const chutes = metricas.find((m) => m.metrica === "chutesAoGol")!;
    expect(chutes.mandante.esperado).toBeGreaterThan(0);
    expect(chutes.mandanteSupera).toBeGreaterThanOrEqual(0);
    expect(chutes.mandanteSupera).toBeLessThanOrEqual(1);
    for (const f of chutes.mandante.faixas) expect(f.aoMenos).toBeGreaterThanOrEqual(1);
  });

  it("lista quem pode marcar a partir das súmulas anteriores", async () => {
    const l = await liga();
    const semi = l.jogos.find((j) => j.fase === "semi" && j.mandante === "BRA")!;
    const cands = quemPodeMarcar(jogosAnteriores(l.jogos, semi), l.sumulas, l.atletas, "BRA", 2);
    expect(cands.map((c) => c.registro)).toEqual(["BRA01", "BRA02"]);
    // BRA01: 3 gols em 3 jogos antes da semi (o gol da semi não conta)
    expect(cands[0]).toMatchObject({ gols: 3, jogos: 3, nome: "Atleta Brasil Um" });
    for (const c of cands) {
      expect(c.probabilidade).toBeGreaterThan(0);
      expect(c.probabilidade).toBeLessThan(1);
    }
  });

  it("monta a página com súmula, estatísticas reais e previsão", async () => {
    const l = await liga();
    const pagina = montarPaginaJogo(l, "t1-r1-bra-mex")!;
    expect(pagina.realizado).toBe(true);
    expect(pagina.estatisticas?.mandante.finalizacoes).toBe(7);
    expect(pagina.sumula?.visitante.gols).toEqual([{ registro: "MEX01", nome: "Atleta México Um", quantidade: 2 }]);
    expect(pagina.sumula?.visitante.cartoes).toEqual([{ registro: "MEX02", nome: "Atleta México Dois", quantidade: 1, tipo: "CAM" }]);
    expect(pagina.previsao?.resultado.amostra).toEqual({ mandante: 0, visitante: 0 }); // primeiro jogo da temporada
    expect(montarPaginaJogo(l, "nao-existe")).toBeNull();
  });
});
