import { describe, expect, it, vi } from "vitest";
import { SheetPolicyError, SheetUnavailableError } from "./errors";
import { buildGvizUrl, GvizSheetClient } from "./gviz/client";
import { parseGvizResponse } from "./gviz/response";
import { InMemorySheetClient } from "./memory-client";
import { assertQueryAllowed, PolicyEnforcingSheetClient, SHEET_POLICY } from "./privacy";
import { COLUNAS_ATLETAS, atletasSource } from "./tabs/atletas";
import { jogosSource } from "./tabs/jogos";
import { classificacaoSource } from "./tabs/classificacao";
import { sumulasSource } from "./tabs/sumulas";
import { cartoesSource } from "./tabs/cartoes";
import { bdEstSource } from "./tabs/bd-est";
import { columnIndex, columnLetter, columnRange } from "./table";

const gviz = (table: object, status = "ok") =>
  `/*O_o*/\ngoogle.visualization.Query.setResponse(${JSON.stringify({ version: "0.6", status, table })});`;

describe("resposta gviz", () => {
  it("distingue célula vazia de célula descartada por tipo", () => {
    const t = parseGvizResponse(
      gviz({
        cols: [{ id: "J", type: "number" }, { id: "L", type: "number" }],
        rows: [
          { c: [{ v: 2, f: "2" }, null] },
          { c: [{ v: null }, { v: 3 }] },
        ],
      }),
    );
    expect(t.columns).toEqual(["J", "L"]);
    expect(t.rows[0]).toEqual([{ value: "2", dropped: false }, { value: null, dropped: false }]);
    expect(t.rows[1]).toEqual([{ value: null, dropped: true }, { value: "3", dropped: false }]);
  });

  it("prefere o valor formatado (ex.: decimal com vírgula, hora)", () => {
    const t = parseGvizResponse(gviz({ cols: [{ id: "C" }], rows: [{ c: [{ v: 10.3, f: "10,3" }] }] }));
    expect(t.rows[0][0].value).toBe("10,3");
  });

  it("falha com mensagem clara em erro ou HTML", () => {
    expect(() =>
      parseGvizResponse(`google.visualization.Query.setResponse({"status":"error","errors":[{"reason":"invalid_query"}]});`),
    ).toThrow(/invalid_query/);
    expect(() => parseGvizResponse("<html>login</html>")).toThrow(/sem JSON/);
  });
});

describe("cliente gviz", () => {
  it("monta a URL com select explícito e headers=0", () => {
    const url = new URL(buildGvizUrl("ID", { sheet: "Atletas inscritos", columns: ["A", "B", "C"] }));
    expect(url.pathname).toBe("/spreadsheets/d/ID/gviz/tq");
    expect(url.searchParams.get("sheet")).toBe("Atletas inscritos");
    expect(url.searchParams.get("tq")).toBe("select A,B,C");
    expect(url.searchParams.get("headers")).toBe("0");
    expect(url.searchParams.get("tqx")).toBe("out:json");
  });

  it("converte falhas de rede e HTTP em SheetUnavailableError", async () => {
    const offline = new GvizSheetClient("ID", () => Promise.reject(new Error("ENOTFOUND")));
    await expect(offline.query({ sheet: "Jogos", columns: ["A"] })).rejects.toBeInstanceOf(SheetUnavailableError);
    const http = new GvizSheetClient("ID", async () => ({ ok: false, status: 503, text: async () => "" }));
    await expect(http.query({ sheet: "Jogos", columns: ["A"] })).rejects.toThrow(/HTTP 503/);
  });
});

describe("política de privacidade", () => {
  it("bloqueia a aba Multa e abas desconhecidas", () => {
    expect(() => assertQueryAllowed({ sheet: "Multa", columns: ["A"] })).toThrow(SheetPolicyError);
    expect(() => assertQueryAllowed({ sheet: "Jogoss", columns: ["A"] })).toThrow(/não está na lista/);
  });

  it("exige colunas explícitas e válidas", () => {
    expect(() => assertQueryAllowed({ sheet: "Jogos", columns: [] })).toThrow(SheetPolicyError);
    expect(() => assertQueryAllowed({ sheet: "Jogos", columns: ["*"] })).toThrow(SheetPolicyError);
  });

  it("nunca permite as colunas de CPF, e-mail e telefone dos atletas", () => {
    for (const col of ["D", "E", "F"]) {
      expect(() => assertQueryAllowed({ sheet: "Atletas inscritos", columns: ["A", col] })).toThrow(/não são permitidas/);
    }
    expect(COLUNAS_ATLETAS).not.toContain("D");
    expect(COLUNAS_ATLETAS).not.toContain("E");
    expect(COLUNAS_ATLETAS).not.toContain("F");
  });

  it("todas as fontes declaram consultas permitidas", () => {
    for (const s of [jogosSource, classificacaoSource, sumulasSource, atletasSource, cartoesSource, bdEstSource]) {
      expect(() => assertQueryAllowed({ sheet: s.sheet, columns: s.columns }), s.sheet).not.toThrow();
    }
    expect(Object.keys(SHEET_POLICY.allowedColumns)).not.toContain("Multa");
  });

  it("o decorator aplica a política antes de chegar ao transporte", async () => {
    const inner = new InMemorySheetClient({ Multa: "a,b" });
    const spy = vi.spyOn(inner, "query");
    const client = new PolicyEnforcingSheetClient(inner);
    await expect(client.query({ sheet: "Multa", columns: ["A"] })).rejects.toThrow(SheetPolicyError);
    expect(spy).not.toHaveBeenCalled();
  });
});

describe("colunas", () => {
  it("converte letras e índices", () => {
    expect(columnIndex("A")).toBe(0);
    expect(columnIndex("AH")).toBe(33);
    expect(columnLetter(33)).toBe("AH");
    expect(columnRange("Y", "AB")).toEqual(["Y", "Z", "AA", "AB"]);
  });
});
