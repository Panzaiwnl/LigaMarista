import { describe, expect, it } from "vitest";
import { fixtureCsv, parseFixture } from "../__fixtures__";
import { SheetFormatError } from "../errors";
import { atletasSource } from "./atletas";
import { bdEstSource } from "./bd-est";
import { cartoesSource } from "./cartoes";
import { classificacaoSource, parsePlacarChave } from "./classificacao";
import { jogosSource } from "./jogos";
import { parseConfronto, sumulasSource } from "./sumulas";

describe("aba Jogos", () => {
  it("preenche turno/rodada para baixo e ignora linhas de calendário", async () => {
    const { data } = await parseFixture(jogosSource);
    expect(data).toHaveLength(10); // 11 linhas de dados − 1 "FOLGA GERAL"
    expect(data.map((j) => `${j.turno}/${j.rodada}`).slice(0, 6)).toEqual(["1/1", "1/1", "1/2", "1/2", "2/1", "2/1"]);
    expect(data.map((j) => j.inicioDeBloco).slice(0, 4)).toEqual([true, false, true, false]);
  });

  it("normaliza o jogo", async () => {
    const [primeiro] = (await parseFixture(jogosSource)).data;
    expect(primeiro).toMatchObject({
      linha: 2,
      local: "Campo A",
      dia: "2026-03-07",
      hora: "13:20",
      arbitro: "Árbitro Um",
      mesarios: ["Mesário Um", "Mesário Dois"],
      mandante: "BRA",
      visitante: "MEX",
      golsMandante: 1,
      golsVisitante: 2,
      woMandante: false,
      woVisitante: false,
      melhorMandante: "Apelido A",
    });
  });

  it("detecta W.O. pelo −3, inclusive duplo sem placar", async () => {
    const { data } = await parseFixture(jogosSource);
    const catJap = data.find((j) => j.mandante === "CAT" && j.visitante === "JAP" && j.turno === 1 && j.dia === "2026-03-07")!;
    expect([catJap.woMandante, catJap.woVisitante]).toEqual([false, true]);
    const duplo = data.find((j) => j.mandante === "JAP" && j.visitante === "CAT")!;
    expect(duplo).toMatchObject({ woMandante: true, woVisitante: true, golsMandante: null, golsVisitante: null });
  });

  it("mantém jogos 'a definir' (data e hora, sem times)", async () => {
    const { data } = await parseFixture(jogosSource);
    expect(data.at(-1)).toMatchObject({ mandante: null, visitante: null, dia: "2026-12-05", hora: "15:00" });
  });

  it("sinaliza placar descartado pelo gviz", async () => {
    const csv = fixtureCsv("Jogos").replace("BRASIL,1,x,2,MÉXICO", "BRASIL,{{dropped}},x,2,MÉXICO");
    const { data } = await parseFixture(jogosSource, csv);
    expect(data[0]).toMatchObject({ golsMandante: null, placarIlegivel: true });
  });

  it("recusa outra aba (o gviz devolve a primeira aba quando o nome não existe)", async () => {
    await expect(parseFixture(jogosSource, fixtureCsv("Atletas inscritos"))).rejects.toBeInstanceOf(SheetFormatError);
  });

  it("a mensagem de erro de formato não expõe conteúdo das células", async () => {
    const err: unknown = await parseFixture(jogosSource, fixtureCsv("Atletas inscritos")).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(SheetFormatError);
    expect((err as Error).message).not.toMatch(/exemplo\.com|000\.000/);
  });
});

describe("aba Classificação", () => {
  it("lê a tabela B–K", async () => {
    const { data } = await parseFixture(classificacaoSource);
    expect(data.tabela.map((l) => [l.posicao, l.time, l.pontos])).toEqual([
      [1, "MEX", 7], [2, "BRA", 2], [3, "CAT", 1], [4, "JAP", -6],
    ]);
    expect(data.tabela[3]).toMatchObject({ jogos: 3, derrotas: 3, golsContra: 7, saldo: -7 });
  });

  it("lê o chaveamento: fases, lados, pênaltis e cabeçalho perdido", async () => {
    const { data } = await parseFixture(classificacaoSource);
    const resumo = data.chaves.map((c) => `${c.copa} ${c.fase} ${c.lado} ${c.timeA}-${c.timeB}`);
    expect(resumo).toEqual([
      "ouro semi esquerda BRA-MEX",
      // cabeçalho da semi direita foi descartado: fase inferida por simetria
      "ouro semi direita CAT-JAP",
      "ouro final centro BRA-CAT",
      "prata semi esquerda MEX-JAP",
    ]);
    expect(data.chaves[0]).toMatchObject({ golsA: 2, penaltisA: 4, golsB: 2, penaltisB: 3 });
    expect(data.chaves[1]).toMatchObject({ golsA: 1, golsB: 0, penaltisA: null });
  });

  it("para a coluna ao achar texto que não é time ('Pote A')", async () => {
    const { data } = await parseFixture(classificacaoSource);
    expect(data.chaves.filter((c) => c.copa === "ouro" && c.lado === "esquerda")).toHaveLength(1);
  });

  it("interpreta placares com pênaltis", () => {
    expect(parsePlacarChave("2(5)")).toEqual({ gols: 2, penaltis: 5 });
    expect(parsePlacarChave(" 3 ")).toEqual({ gols: 3, penaltis: null });
    expect(parsePlacarChave("")).toEqual({ gols: null, penaltis: null });
  });
});

describe("aba Súmulas", () => {
  it("normaliza confrontos com grafias variadas", () => {
    expect(parseConfronto(" KOR X EUA")).toEqual(["KOR", "EUA"]);
    expect(parseConfronto("HOL X CAR")).toEqual(["HOL", "CAT"]);
    expect(parseConfronto("FRA x ING")).toEqual(["FRA", "KOR"]);
    expect(parseConfronto("BRASIL")).toBeNull();
  });

  it("lê as linhas e transforma vazio em zero", async () => {
    const { data, avisos } = await parseFixture(sumulasSource);
    expect(data).toHaveLength(12);
    expect(data[1]).toMatchObject({ turno: 1, rodada: 1, timeA: "BRA", timeB: "MEX", registro: "MEX01", gols: 2, mom: 1, amarelos: 0 });
    expect(data.at(-1)).toMatchObject({ turno: null, rodada: null });
    // Confronto "XXX x BRA" vira aviso, sem derrubar a aba.
    expect(avisos).toHaveLength(1);
  });
});

describe("aba Atletas inscritos", () => {
  it("lê elencos com booleanos normalizados e sem marcadores no nome", async () => {
    const { data } = await parseFixture(atletasSource);
    expect(data).toHaveLength(5);
    expect(data[0]).toMatchObject({ time: "BRA", registro: "BRA01", nome: "Atleta Brasil Um", exAluno: true, anoFormatura: 2015, goleiro: false });
    expect(data[1]).toMatchObject({ nome: "Goleiro Brasil", goleiro: true, exAluno: false, anoFormatura: null });
    expect(data[3]).toMatchObject({ nome: "Atleta México Dois", marcadorP: true, goleiro: true });
    expect(data[2]).toMatchObject({ exAluno: true, anoFormatura: null });
  });

  it("não lê nenhum dado pessoal", async () => {
    const { data } = await parseFixture(atletasSource);
    expect(JSON.stringify(data)).not.toMatch(/exemplo\.com|000\.000|00000-0000/);
  });
});

describe("aba Cartões", () => {
  it("lê a lista de suspensões", async () => {
    const { data } = await parseFixture(cartoesSource);
    expect(data).toEqual([
      { linha: 3, registro: "MEX02", cartao: "CAM", atleta: "Atleta México Dois", time: "MEX", turno: 1, rodada: 2, jogoTexto: "MÉXICO x JAPÃO" },
      { linha: 4, registro: "ING07", cartao: "CV", atleta: "Atleta Inglaterra", time: "KOR", turno: 2, rodada: 5, jogoTexto: null },
    ]);
  });
});

describe("aba BD Est.", () => {
  it("lê estatísticas de mandante e visitante", async () => {
    const { data } = await parseFixture(bdEstSource);
    expect(data[0]).toMatchObject({
      mandante: "BRA",
      visitante: "MEX",
      estMandante: { finalizacoes: 7, chutesAoGol: 1, escanteios: 3, faltas: 7 },
      estVisitante: { finalizacoes: 26, chutesAoGol: 12, escanteios: 5, faltas: 7 },
    });
  });
});
