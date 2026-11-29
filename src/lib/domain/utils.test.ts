import { describe, expect, it } from "vitest";
import { parseDataExtenso, parseHora, toIsoBrasilia } from "./dates";
import { resolveTime, timeDoRegistro } from "./teams";
import { normalizeKey, parseDecimalOrNull, parseIntOrNull, parseNomeAtleta, parseSimNao, slugify } from "./text";

describe("texto", () => {
  it("normaliza acentos, caixa e espaços", () => {
    expect(normalizeKey("  Coréia   do Sul ")).toBe("COREIA DO SUL");
    expect(slugify("Coreia do Sul")).toBe("coreia-do-sul");
    expect(slugify("Uzbequistão")).toBe("uzbequistao");
  });

  it("lê Sim/Não em qualquer caixa", () => {
    expect(["Sim", "SIM", "sim"].map(parseSimNao)).toEqual([true, true, true]);
    expect(["Não", "NÃO", "não", "nao"].map(parseSimNao)).toEqual([false, false, false, false]);
    expect(parseSimNao("")).toBeNull();
  });

  it("lê números", () => {
    expect(parseIntOrNull(" 3 ")).toBe(3);
    expect(parseIntOrNull("")).toBeNull();
    expect(parseIntOrNull("abc")).toBeNull();
    expect(parseDecimalOrNull("10,3")).toBe(10.3);
    expect(parseDecimalOrNull("1.234,5")).toBe(1234.5);
    expect(parseDecimalOrNull("2.5")).toBe(2.5);
  });

  it("remove marcadores (P) e (GK) do nome", () => {
    expect(parseNomeAtleta("Julio Cesar (P) (GK) ")).toEqual({ nome: "Julio Cesar", marcadorP: true, marcadorGoleiro: true });
    expect(parseNomeAtleta("Pedro Leonel GK")).toEqual({ nome: "Pedro Leonel", marcadorP: false, marcadorGoleiro: true });
    expect(parseNomeAtleta("Lucas  Fernandes ")).toEqual({ nome: "Lucas Fernandes", marcadorP: false, marcadorGoleiro: false });
  });
});

describe("datas", () => {
  it("lê data por extenso", () => {
    expect(parseDataExtenso("sábado, 7 de março de 2026")).toBe("2026-03-07");
    expect(parseDataExtenso("sábado, 05 de dezembro de 2026")).toBe("2026-12-05");
    expect(parseDataExtenso("FOLGA")).toBeNull();
  });

  it("lê hora e monta ISO de Brasília", () => {
    expect(parseHora("9:05")).toBe("09:05");
    expect(parseHora("13h20")).toBe("13:20");
    expect(toIsoBrasilia("2026-03-07", "13:20")).toBe("2026-03-07T13:20:00-03:00");
    expect(toIsoBrasilia(null, "13:20")).toBeNull();
  });
});

describe("times", () => {
  it("resolve grafias e códigos alternativos", () => {
    expect(resolveTime("CORÉIA DO SUL")).toBe("KOR");
    expect(resolveTime("Coréia do Sul")).toBe("KOR");
    expect(resolveTime("Inglaterra")).toBe("KOR");
    expect(resolveTime("car")).toBe("CAT");
    expect(resolveTime("UZBEQUISTÃO")).toBe("UZB");
    expect(resolveTime("FOLGA GERAL")).toBeNull();
  });

  it("deduz o time pelo prefixo do registro", () => {
    expect(timeDoRegistro("ING12")).toBe("KOR");
    expect(timeDoRegistro("ALG05")).toBe("ALG");
  });
});
