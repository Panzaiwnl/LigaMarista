import { z } from "zod";
import { resolveTime } from "../../domain/teams";
import { cleanText, parseIntOrNull } from "../../domain/text";
import { TIME_IDS, type Aviso, type TimeId } from "../../domain/types";
import type { SheetSource } from "../source";
import { columnRange, readRows } from "../table";
import { findHeaderRow, validateRecords, type Candidate } from "../validation";

const SHEET = "Súmulas";
const contagem = z.number().int().min(0).max(50);

export const sumulaBrutaSchema = z.object({
  linha: z.number().int().positive(),
  turno: z.number().int().min(1).max(9).nullable(),
  rodada: z.number().int().min(1).max(99).nullable(),
  /** Times como escritos no confronto ("BRA x MEX"); a ordem nem sempre bate com a aba Jogos. */
  timeA: z.enum(TIME_IDS),
  timeB: z.enum(TIME_IDS),
  registro: z.string().min(2),
  atleta: z.string().min(1),
  gols: contagem,
  assistencias: contagem,
  amarelos: contagem,
  azuis: contagem,
  vermelhos: contagem,
  mom: contagem,
});
export type SumulaBruta = z.infer<typeof sumulaBrutaSchema>;

/** "BRA x MEX", " KOR X EUA", "HOL X CAR" → ["BRA","MEX"]. */
export function parseConfronto(texto: string): [TimeId, TimeId] | null {
  const partes = cleanText(texto).split(/\s+x\s+/i);
  if (partes.length !== 2) return null;
  const a = resolveTime(partes[0]);
  const b = resolveTime(partes[1]);
  return a && b ? [a, b] : null;
}

/** Aba "Súmulas": uma linha por atleta por jogo. Jogos do mata-mata vêm sem turno/rodada. */
export const sumulasSource: SheetSource<SumulaBruta[]> = {
  sheet: SHEET,
  columns: columnRange("A", "K"),
  parse(table) {
    const avisos: Aviso[] = [];
    const rows = readRows(table);
    const header = findHeaderRow(SHEET, rows, { C: "Confronto", D: "Registro", E: "Atleta" });

    const candidates: Candidate[] = [];
    for (const row of rows.slice(header + 1)) {
      if (row.isBlankRow()) continue;
      const confronto = parseConfronto(row.text("C"));
      const n = (c: string) => parseIntOrNull(row.text(c)) ?? 0;
      candidates.push({
        line: row.line,
        value: {
          linha: row.line,
          turno: parseIntOrNull(row.text("A")),
          rodada: parseIntOrNull(row.text("B")),
          timeA: confronto?.[0],
          timeB: confronto?.[1],
          registro: row.text("D").toUpperCase(),
          atleta: cleanText(row.text("E")),
          gols: n("F"),
          assistencias: n("G"),
          amarelos: n("H"),
          azuis: n("I"),
          vermelhos: n("J"),
          mom: n("K"),
        },
      });
    }
    return { data: validateRecords(SHEET, sumulaBrutaSchema, candidates, avisos), avisos };
  },
};
