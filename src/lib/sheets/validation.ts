import type { z } from "zod";
import { normalizeKey } from "../domain/text";
import type { Aviso } from "../domain/types";
import { SheetFormatError } from "./errors";
import type { RowReader } from "./table";

/**
 * Procura a linha de cabeçalho nas primeiras linhas. `expected` mapeia coluna → texto
 * esperado (comparação sem acento/caixa). Lança SheetFormatError se não achar — é a
 * primeira defesa contra o gviz ter devolvido outra aba.
 */
export function findHeaderRow(
  sheet: string,
  rows: RowReader[],
  expected: Record<string, string>,
  maxScan = 10,
): number {
  const wanted = Object.entries(expected).map(([col, text]) => [col, normalizeKey(text)] as const);
  for (let i = 0; i < Math.min(rows.length, maxScan); i++) {
    if (wanted.every(([col, text]) => normalizeKey(rows[i].text(col)) === text)) return i;
  }
  const desc = Object.entries(expected).map(([c, t]) => `${c}="${t}"`).join(", ");
  // Não incluímos o que foi encontrado: poderia ser dado pessoal de outra aba.
  throw new SheetFormatError(sheet, `cabeçalho esperado (${desc}) não encontrado`);
}

export interface Candidate {
  line: number;
  value: unknown;
}

/**
 * Valida cada registro com zod. Registros inválidos viram aviso; se a proporção de
 * inválidos passar do limite, considera que o layout mudou.
 */
export function validateRecords<T>(
  sheet: string,
  schema: z.ZodType<T>,
  candidates: Candidate[],
  avisos: Aviso[],
  maxInvalidRatio = 0.2,
): T[] {
  const out: T[] = [];
  let invalid = 0;
  for (const c of candidates) {
    const r = schema.safeParse(c.value);
    if (r.success) {
      out.push(r.data);
    } else {
      invalid++;
      const campos = [...new Set(r.error.issues.map((i) => i.path.join(".") || "registro"))].join(", ");
      avisos.push({ aba: sheet, mensagem: `Linha ${c.line} ignorada: campo(s) inválido(s) ${campos}.` });
    }
  }
  if (candidates.length > 0 && invalid / candidates.length > maxInvalidRatio) {
    throw new SheetFormatError(sheet, `${invalid} de ${candidates.length} linhas inválidas`);
  }
  return out;
}
