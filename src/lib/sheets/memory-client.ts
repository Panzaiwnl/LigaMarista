import Papa from "papaparse";
import type { SheetClient, SheetQuery } from "./client";
import { SheetUnavailableError } from "./errors";
import { columnIndex, type Cell, type SheetTable } from "./table";

/** Marcador usado nos CSVs de teste para simular uma célula descartada pelo gviz. */
export const DROPPED_MARKER = "{{dropped}}";

/** Converte o CSV de uma aba inteira (coluna A em diante) em grade de células. */
export function csvToGrid(csv: string): Cell[][] {
  const { data } = Papa.parse<string[]>(csv.trim(), { skipEmptyLines: false });
  return data.map((row) =>
    row.map((v): Cell =>
      v === DROPPED_MARKER ? { value: null, dropped: true } : { value: v === "" ? null : v, dropped: false },
    ),
  );
}

/**
 * SheetClient em memória para testes (LSP: substitui o GvizSheetClient sem mudar nada
 * em quem o consome). Recebe a aba inteira e aplica o `select` como o gviz faria.
 */
export class InMemorySheetClient implements SheetClient {
  private readonly grids: Map<string, Cell[][]>;
  readonly queries: SheetQuery[] = [];

  constructor(sheets: Record<string, string>) {
    this.grids = new Map(Object.entries(sheets).map(([name, csv]) => [name, csvToGrid(csv)]));
  }

  async query(q: SheetQuery): Promise<SheetTable> {
    this.queries.push(q);
    const grid = this.grids.get(q.sheet);
    if (!grid) throw new SheetUnavailableError(q.sheet, "aba inexistente no fixture");
    const idx = q.columns.map(columnIndex);
    return {
      columns: [...q.columns],
      rows: grid.map((row) => idx.map((i) => row[i] ?? { value: null, dropped: false })),
    };
  }
}
