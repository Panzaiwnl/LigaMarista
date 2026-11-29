import { z } from "zod";
import { resolveTime, timeDoRegistro } from "../../domain/teams";
import { normalizeKey, parseIntOrNull, parseNomeAtleta } from "../../domain/text";
import { TIME_IDS, type Aviso, type TipoCartao } from "../../domain/types";
import type { SheetSource } from "../source";
import { readRows } from "../table";
import { findHeaderRow, validateRecords, type Candidate } from "../validation";

const SHEET = "Cartões";

export const suspensaoBrutaSchema = z.object({
  linha: z.number().int().positive(),
  registro: z.string().min(2),
  cartao: z.enum(["CAM", "CAZ", "CV"]).nullable(),
  atleta: z.string().min(1),
  time: z.enum(TIME_IDS).nullable(),
  turno: z.number().int().min(1).max(9).nullable(),
  rodada: z.number().int().min(1).max(99).nullable(),
  /** Texto livre "URUGUAI x INGLATERRA"; muitas vezes vazio. */
  jogoTexto: z.string().nullable(),
});
export type SuspensaoBruta = z.infer<typeof suspensaoBrutaSchema>;

function parseCartao(texto: string): TipoCartao | null {
  const k = normalizeKey(texto);
  if (k === "CAM" || k === "CA" || k === "AMARELO") return "CAM";
  if (k === "CAZ" || k === "AZUL") return "CAZ";
  if (k === "CV" || k === "VERMELHO") return "CV";
  return null;
}

/**
 * Aba "Cartões": lemos só a lista "JOGOS DAS SUSPENSÕES" (colunas S–Y).
 * Os rankings de cartões são recalculados a partir das Súmulas.
 * Colunas: S registro, T cartão, U atleta, V time, W turno, X rodada, Y jogo.
 */
export const cartoesSource: SheetSource<SuspensaoBruta[]> = {
  sheet: SHEET,
  columns: ["S", "T", "U", "V", "W", "X", "Y"],
  parse(table) {
    const avisos: Aviso[] = [];
    const rows = readRows(table);
    const header = findHeaderRow(SHEET, rows, { S: "Registro", T: "Cartão", U: "Atleta" });

    const candidates: Candidate[] = [];
    for (const row of rows.slice(header + 1)) {
      const registro = row.text("S").toUpperCase();
      if (!registro) continue;
      candidates.push({
        line: row.line,
        value: {
          linha: row.line,
          registro,
          cartao: parseCartao(row.text("T")),
          atleta: parseNomeAtleta(row.text("U")).nome,
          time: resolveTime(row.text("V")) ?? timeDoRegistro(registro),
          turno: parseIntOrNull(row.text("W")),
          rodada: parseIntOrNull(row.text("X")),
          jogoTexto: row.text("Y") || null,
        },
      });
    }
    return { data: validateRecords(SHEET, suspensaoBrutaSchema, candidates, avisos), avisos };
  },
};
