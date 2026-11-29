import { describe, expect, it } from "vitest";
import { LeagueService } from "../league/league-service";
import { fixtureClient } from "../sheets/__fixtures__";
import type { Jogo } from "../domain/types";
import { montarChaves, porFase } from "./chave";
import { zonasPorTime } from "./classificacao";
import { rotuloDoJogo } from "./format";
import { montarHome, tituloDoGrupo } from "./home";

const liga = () => new LeagueService(fixtureClient(), undefined, () => new Date("2026-11-20T12:00:00-03:00")).carregar();

describe("home", () => {
  it("mostra a próxima rodada com contagem e os últimos resultados", async () => {
    const home = montarHome(await liga());
    expect(home.proxima).toMatchObject({ titulo: "Copa Prata · Semifinal", locais: ["Campo C"], inicio: "2026-11-28T13:00:00-03:00" });
    expect(home.ultimos?.titulo).toBe("Copa Ouro · Semifinal");
  });

  it("junta fases da mesma copa no título", () => {
    const j = (fase: Jogo["fase"], copa: Jogo["copa"]) => ({ fase, copa, turno: null, rodada: null, mandante: "BRA" }) as Jogo;
    expect(tituloDoGrupo([j("oitavas", "ouro"), j("quartas", "ouro")])).toBe("Copa Ouro · Oitavas e Quartas");
    expect(rotuloDoJogo({ fase: "liga", copa: null, turno: 2, rodada: 9 })).toBe("2º turno · Rodada 9");
  });
});

describe("chaveamento", () => {
  it("organiza colunas com a final no centro e completa fases futuras", async () => {
    const [ouro, prata] = montarChaves(await liga());
    expect(ouro.colunas.map((c) => `${c.lado}:${c.fase}:${c.cards.length}`)).toEqual([
      "esquerda:semi:1", "centro:final:1", "direita:semi:1",
    ]);
    const semi = ouro.colunas[0].cards[0];
    expect(semi).toMatchObject({ timeA: "BRA", timeB: "MEX", penaltisA: 4, penaltisB: 3, vencedor: "BRA" });
    expect(semi.jogo?.local).toBe("Campo C");
    // Prata só tem a semi da esquerda: direita e final viram "a definir"
    expect(prata.colunas.map((c) => c.cards.map((k) => k.timeA ?? "?").join())).toEqual(["MEX", "?", "?"]);
    expect(porFase(prata).map((g) => g.fase)).toEqual(["semi", "final"]);
  });
});

describe("zonas da tabela", () => {
  it("deduz quem vai às oitavas e quem entra direto nas quartas", () => {
    const zonas = zonasPorTime([
      { copa: "ouro", fase: "oitavas", timeA: "HOL", timeB: "POR" },
      { copa: "ouro", fase: "quartas", timeA: "FRA", timeB: "POR" },
      { copa: "prata", fase: "quartas", timeA: "BRA", timeB: "UZB" },
    ] as unknown as Parameters<typeof zonasPorTime>[0]);
    expect(Object.fromEntries(zonas!)).toEqual({ FRA: "quartas", HOL: "oitavas", POR: "oitavas" });
    expect(zonasPorTime([])).toBeNull();
  });
});

describe("rankings e suspensões", () => {
  it("monta abas enxutas a partir das súmulas", async () => {
    const { montarAbas } = await import("./rankings");
    const [gols, vermelhos] = montarAbas(await liga(), ["gols", "vermelhos"]);
    expect(gols).toMatchObject({ rotulo: "Artilharia", unidade: "Gols" });
    expect(gols.linhas[0]).toEqual({ posicao: 1, registro: "MEX01", nome: "Atleta México Um", time: "MEX", jogos: 4, total: 6 });
    expect(vermelhos.linhas.map((l) => l.registro)).toEqual(["BRA01"]);
  });

  it("lista suspensões a cumprir primeiro, com o jogo identificado", async () => {
    const { montarSuspensoes } = await import("./rankings");
    const lista = montarSuspensoes(await liga());
    expect(lista.map((s) => [s.atleta, s.situacao, s.jogo])).toEqual([
      ["Atleta Inglaterra", "indefinida", null],
      ["Atleta México Dois", "cumprida", "México x Japão"],
    ]);
  });
});

describe("resultados", () => {
  it("agrupa jogos disputados por rodada e fase, do mais recente ao mais antigo", async () => {
    const { montarResultados } = await import("./resultados");
    const grupos = montarResultados(await liga());
    expect(grupos.map((g) => [g.titulo, g.filtro, g.jogos.length])).toEqual([
      ["Copa Ouro · Semifinal", "mata-mata", 2],
      ["2º turno · Rodada 1", "turno-2", 2],
      ["1º turno · Rodada 2", "turno-1", 2],
      ["1º turno · Rodada 1", "turno-1", 2],
    ]);
    // jogos futuros e "a definir" ficam de fora; W.O. duplo sem placar entra (conta na tabela)
    expect(grupos.flatMap((g) => g.jogos).every((j) => j.mandante && j.visitante)).toBe(true);
    expect(grupos[1].jogos.some((j) => j.wo === "duplo")).toBe(true);
    expect(grupos[3].periodo).toMatch(/07\/03/);
  });
});
