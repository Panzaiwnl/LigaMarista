import { z } from "zod";
import { resolveTime } from "../../domain/teams";
import { parseIntOrNull } from "../../domain/text";
import { TIME_IDS, type Aviso } from "../../domain/types";
import type { SheetSource } from "../source";
import { columnRange, readRows } from "../table";
import { findHeaderRow, validateRecords, type Candidate } from "../validation";

const SHEET = "BD Est.";
const n = z.number().int().min(0).max(200);
const lado = z.object({ finalizacoes: n, chutesAoGol: n, escanteios: n, faltas: n });

export const estatisticaBrutaSchema = z.object({
  linha: z.number().int().positive(),
  turno: z.number().int().min(1).max(9).nullable(),
  rodada: z.number().int().min(1).max(99).nullable(),
  mandante: z.enum(TIME_IDS),
  visitante: z.enum(TIME_IDS),
  estMandante: lado,
  estVisitante: lado,
});
export type EstatisticaBruta = z.infer<typeof estatisticaBrutaSchema>;

/**
 * Aba "BD Est.": estatísticas por jogo. Colunas E–H mandante, I–L visitante
 * (finalizações, chutes ao gol, escanteios, faltas).
 * Obs.: a rodada aqui às vezes diverge da aba Jogos; o vínculo é feito pelo par de times.
 */
export const bdEstSource: SheetSource<EstatisticaBruta[]> = {
  sheet: SHEET,
  columns: columnRange("A", "L"),
  parse(table) {
    const avisos: Aviso[] = [];
    const rows = readRows(table);
    const header = findHeaderRow(SHEET, rows, { C: "Mandante", D: "Visitante" });

    const candidates: Candidate[] = [];
    for (const row of rows.slice(header + 1)) {
      if (row.isBlankRow()) continue;
      const v = (c: string) => parseIntOrNull(row.text(c));
      candidates.push({
        line: row.line,
        value: {
          linha: row.line,
          turno: v("A"),
          rodada: v("B"),
          mandante: resolveTime(row.text("C")),
          visitante: resolveTime(row.text("D")),
          estMandante: { finalizacoes: v("E"), chutesAoGol: v("F"), escanteios: v("G"), faltas: v("H") },
          estVisitante: { finalizacoes: v("I"), chutesAoGol: v("J"), escanteios: v("K"), faltas: v("L") },
        },
      });
    }
    return { data: validateRecords(SHEET, estatisticaBrutaSchema, candidates, avisos), avisos };
  },
};
