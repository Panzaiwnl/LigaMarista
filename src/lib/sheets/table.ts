/**
 * Representação neutra de uma aba lida da planilha, independente do transporte
 * (gviz JSON em produção, CSV em memória nos testes).
 */

export interface Cell {
  /** Valor formatado como aparece na planilha, ou null se vazio. */
  value: string | null;
  /**
   * True quando o gviz devolveu `{v:null}` sem valor formatado — sinal de que a célula
   * tinha conteúdo de tipo diferente do da coluna (ex.: "2(5)" numa coluna numérica)
   * e foi descartada. Também pode ocorrer em células mescladas, então é só um indício.
   */
  dropped: boolean;
}

export interface SheetTable {
  /** Letras das colunas na ordem retornada (ex.: ["A","B","I"]). */
  columns: string[];
  rows: Cell[][];
}

export const EMPTY_CELL: Cell = Object.freeze({ value: null, dropped: false });

/** Acesso por letra de coluna, com textos já aparados. */
export class RowReader {
  constructor(
    private readonly row: Cell[],
    private readonly index: ReadonlyMap<string, number>,
    /** Número da linha na planilha (1-based). */
    readonly line: number,
  ) {}

  cell(col: string): Cell {
    const i = this.index.get(col);
    if (i === undefined) throw new Error(`Coluna ${col} não foi selecionada na consulta`);
    return this.row[i] ?? EMPTY_CELL;
  }

  /** Texto aparado; string vazia quando nulo. */
  text(col: string): string {
    return (this.cell(col).value ?? "").trim();
  }

  isEmpty(col: string): boolean {
    return this.text(col) === "";
  }

  isBlankRow(): boolean {
    return this.row.every((c) => !c.value || c.value.trim() === "");
  }
}

export function readRows(table: SheetTable): RowReader[] {
  const index = new Map(table.columns.map((c, i) => [c, i]));
  return table.rows.map((row, i) => new RowReader(row, index, i + 1));
}

/** Converte "A".."Z","AA".. em índice 0-based e vice-versa. */
export function columnIndex(letter: string): number {
  let n = 0;
  for (const ch of letter.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

export function columnLetter(index: number): string {
  let s = "";
  let n = index + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/** Intervalo inclusivo de colunas: columnRange("A","D") → ["A","B","C","D"]. */
export function columnRange(from: string, to: string): string[] {
  const out: string[] = [];
  for (let i = columnIndex(from); i <= columnIndex(to); i++) out.push(columnLetter(i));
  return out;
}
