import { describe, expect, it } from "vitest";
import { fixtureClient } from "../sheets/__fixtures__";
import { SheetFormatError } from "../sheets/errors";
import { PolicyEnforcingSheetClient } from "../sheets/privacy";
import { calcularClassificacao, posicoesPorRodada } from "../domain/standings";
import { agregarAtletas, ranking } from "../domain/rankings";
import { mediasDoTime } from "../domain/team-stats";
import { proximaRodada, ultimosResultados } from "../domain/schedule";
import { vencedor } from "../domain/results";
import { LeagueService } from "./league-service";

const AGORA = new Date("2026-11-20T12:00:00-03:00");
const carregar = (overrides = {}) =>
  new LeagueService(new PolicyEnforcingSheetClient(fixtureClient(overrides)), undefined, () => AGORA).carregar();

describe("montagem da liga", () => {
  it("separa liga e mata-mata e liga o chaveamento aos jogos", async () => {
    const liga = await carregar();
    expect(liga.jogos.filter((j) => j.fase === "liga")).toHaveLength(6);
    const semi = liga.jogos.find((j) => j.mandante === "BRA" && j.fase === "semi")!;
    expect(semi).toMatchObject({ copa: "ouro", turno: null, rodada: null, placar: { mandante: 2, visitante: 2 }, penaltis: { mandante: 4, visitante: 3 } });
    expect(vencedor(semi)).toBe("BRA");
    expect(liga.jogos.find((j) => j.mandante === "MEX" && j.visitante === "JAP" && j.copa === "prata")?.fase).toBe("semi");
    expect(liga.jogos.at(-1)).toMatchObject({ fase: "mata-mata", mandante: null });
    expect(liga.chaves.find((c) => c.fase === "final")?.jogoId).toBeNull();
  });

  it("calcula a mesma classificação da planilha, com W.O. valendo −3", async () => {
    const liga = await carregar();
    const calc = calcularClassificacao(liga.jogos, ["BRA", "MEX", "CAT", "JAP"]);
    expect(calc.map((l) => [l.time, l.pontos, l.jogos, l.golsPro, l.golsContra])).toEqual([
      ["MEX", 7, 3, 4, 1], ["BRA", 2, 3, 4, 5], ["CAT", 1, 3, 8, 3], ["JAP", -6, 3, 0, 7],
    ]);
    expect(liga.avisos.filter((a) => a.mensagem.includes("difere do cálculo"))).toEqual([]);
  });

  it("monta a sequência recente na ordem dos jogos", async () => {
    const { classificacao } = await carregar();
    const ultimos = Object.fromEntries(classificacao.map((l) => [l.time, l.ultimos.join("")]));
    expect(ultimos).toEqual({ MEX: "VVE", BRA: "DEE", CAT: "VED", JAP: "DDD" });
  });

  it("avisa quando a tabela da planilha diverge dos jogos", async () => {
    const { fixtureCsv } = await import("../sheets/__fixtures__");
    const csv = fixtureCsv("Classificação").replace(",1,MÉXICO,7,", ",1,MÉXICO,9,");
    const liga = await carregar({ Classificação: csv });
    expect(liga.avisos.some((a) => a.mensagem.startsWith("México") && a.mensagem.includes("difere"))).toBe(true);
  });

  it("vincula súmulas mesmo com mando invertido, turno errado e mata-mata sem rodada", async () => {
    const liga = await carregar();
    const jogoDe = (registro: string) => liga.sumulas.filter((s) => s.registro === registro).map((s) => s.jogoId);
    expect(jogoDe("CAT01")).toEqual(["t1-r2-bra-cat"]); // súmula "CAT x BRA"
    expect(jogoDe("BRA01")).toEqual(["t1-r1-bra-mex", "t1-r2-bra-cat", "t2-r1-mex-bra", expect.stringMatching(/^mm-2026-11-14/)]);
    expect(liga.sumulas.every((s) => s.jogoId)).toBe(true);
  });

  it("inclui atletas que só aparecem nas súmulas", async () => {
    const { atletas } = await carregar();
    expect(atletas.find((a) => a.registro === "JAP01")).toMatchObject({ inscrito: false, time: "JAP", nome: "Atleta Japão Um" });
    expect(atletas.find((a) => a.registro === "BRA01")).toMatchObject({ inscrito: true, exAluno: true, anoFormatura: 2015 });
  });

  it("calcula rankings a partir das súmulas, com empates", async () => {
    const liga = await carregar();
    const artilharia = ranking(agregarAtletas(liga.sumulas, liga.atletas), "gols");
    expect(artilharia.map((r) => [r.posicao, r.registro, r.total])).toEqual([
      [1, "MEX01", 6], [2, "BRA01", 5], [3, "CAT01", 3], [4, "BRA02", 1],
    ]);
    const assist = ranking(agregarAtletas(liga.sumulas, liga.atletas), "assistencias");
    expect(assist).toEqual([expect.objectContaining({ registro: "MEX02", nome: "Atleta México Dois", posicao: 1 })]);
    const vermelhos = ranking(agregarAtletas(liga.sumulas, liga.atletas), "vermelhos");
    expect(vermelhos.map((r) => r.registro)).toEqual(["BRA01"]);
  });

  it("vincula estatísticas e calcula médias só com jogos que têm dados", async () => {
    const liga = await carregar();
    expect(liga.estatisticas).toHaveLength(2);
    const bra = mediasDoTime("BRA", liga.estatisticas, liga.jogos);
    expect(bra.jogosComEstatistica).toBe(2);
    // BRA: 7 finalizações x MEX e 8 x CAT (linha "Catar x Brasil" invertida)
    expect(bra.feitas.finalizacoes).toBe(7.5);
    expect(bra.eficiencia).toBeCloseTo((1 + 3) / 15);
  });

  it("classifica suspensões como cumpridas ou indefinidas", async () => {
    const { suspensoes } = await carregar();
    expect(suspensoes.map((s) => [s.registro, s.situacao])).toEqual([["MEX02", "cumprida"], ["ING07", "indefinida"]]);
  });

  it("calcula posição por rodada na ordem disputada", async () => {
    const liga = await carregar();
    const pos = posicoesPorRodada(liga.jogos, ["BRA", "MEX", "CAT", "JAP"]);
    expect(pos.map((p) => p.rotulo)).toEqual(["1º T · R1", "1º T · R2", "2º T · R1"]);
    expect(pos[0].posicoes).toMatchObject({ CAT: 1, MEX: 2 });
  });

  it("acha a próxima rodada e os últimos resultados", async () => {
    const liga = await carregar();
    expect(proximaRodada(liga.jogos, AGORA).map((j) => j.dia)).toEqual(["2026-11-28"]);
    expect(ultimosResultados(liga.jogos).map((j) => j.mandante)).toEqual(["BRA", "CAT"]);
  });

  it("nunca expõe dados pessoais no agregado", async () => {
    const liga = await carregar();
    expect(JSON.stringify(liga)).not.toMatch(/exemplo\.com|000\.000|00000-0000/);
  });
});

describe("resiliência", () => {
  it("abas secundárias com problema viram aviso", async () => {
    const liga = await carregar({ "BD Est.": "nada,aqui\n1,2", Cartões: undefined });
    expect(liga.estatisticas).toEqual([]);
    expect(liga.suspensoes).toEqual([]);
    expect(liga.avisos.map((a) => a.aba)).toEqual(expect.arrayContaining(["BD Est.", "Cartões"]));
  });

  it("sem a aba Jogos legível, o erro sobe", async () => {
    await expect(carregar({ Jogos: "a,b,c\n1,2,3" })).rejects.toBeInstanceOf(SheetFormatError);
  });
});
