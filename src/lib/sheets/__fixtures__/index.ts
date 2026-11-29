import { readFileSync } from "node:fs";
import { join } from "node:path";
import { InMemorySheetClient } from "../memory-client";
import type { SheetSource } from "../source";
import { readRows } from "../table";

/**
 * CSVs de exemplo com o MESMO layout das abas reais, mas com dados fictícios.
 * O de atletas tem CPF/e-mail/telefone falsos em D–F para provar que nunca são lidos.
 */
const ARQUIVOS = {
  Jogos: "jogos.csv",
  Classificação: "classificacao.csv",
  Súmulas: "sumulas.csv",
  "Atletas inscritos": "atletas.csv",
  Cartões: "cartoes.csv",
  "BD Est.": "bd-est.csv",
} as const;

export type AbaFixture = keyof typeof ARQUIVOS;

export function fixtureCsv(aba: AbaFixture): string {
  return readFileSync(join(__dirname, ARQUIVOS[aba]), "utf8");
}

export function fixtureClient(overrides: Partial<Record<string, string>> = {}): InMemorySheetClient {
  const sheets: Record<string, string> = {};
  for (const aba of Object.keys(ARQUIVOS) as AbaFixture[]) sheets[aba] = fixtureCsv(aba);
  for (const [k, v] of Object.entries(overrides)) {
    if (v === undefined) delete sheets[k];
    else sheets[k] = v;
  }
  return new InMemorySheetClient(sheets);
}

/** Lê uma aba de fixture com as colunas declaradas pela fonte e faz o parse. */
export async function parseFixture<T>(source: SheetSource<T>, csv?: string) {
  const client = new InMemorySheetClient({ [source.sheet]: csv ?? fixtureCsv(source.sheet as AbaFixture) });
  const table = await client.query({ sheet: source.sheet, columns: source.columns });
  return source.parse(table);
}

export { readRows };
