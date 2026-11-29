import { z } from "zod";
import { resolveTime } from "../../domain/teams";
import { parseIntOrNull, parseNomeAtleta, parseSimNao } from "../../domain/text";
import { TIME_IDS, type Aviso } from "../../domain/types";
import type { SheetSource } from "../source";
import { readRows } from "../table";
import { findHeaderRow, validateRecords, type Candidate } from "../validation";

const SHEET = "Atletas inscritos";

/**
 * PRIVACIDADE: as colunas D, E e F desta aba têm CPF, e-mail e telefone.
 * Esta lista é a única leitura feita da aba e é conferida por SHEET_POLICY e por teste.
 */
export const COLUNAS_ATLETAS = ["A", "B", "C", "G", "H", "I", "J", "K", "L", "M", "N"] as const;

export const atletaBrutoSchema = z.object({
  time: z.enum(TIME_IDS),
  registro: z.string().min(2),
  nome: z.string().min(1),
  marcadorP: z.boolean(),
  goleiro: z.boolean(),
  exAluno: z.boolean().nullable(),
  anoFormatura: z.number().int().min(1950).max(2100).nullable(),
  jogos: z.number().int().min(0).nullable(),
  gols: z.number().int().min(0).nullable(),
  assistencias: z.number().int().min(0).nullable(),
  status: z.string().nullable(),
  aptoMataMata: z.boolean().nullable(),
});
export type AtletaBruto = z.infer<typeof atletaBrutoSchema>;

/** Aba "Atletas inscritos" — elencos. Lê somente as colunas sem dados pessoais. */
export const atletasSource: SheetSource<AtletaBruto[]> = {
  sheet: SHEET,
  columns: COLUNAS_ATLETAS,
  parse(table) {
    const avisos: Aviso[] = [];
    const rows = readRows(table);
    const header = findHeaderRow(SHEET, rows, { A: "Time", B: "Registro", C: "Atleta" });

    const candidates: Candidate[] = [];
    for (const row of rows.slice(header + 1)) {
      if (row.isBlankRow()) continue;
      const nome = parseNomeAtleta(row.text("C"));
      const ano = parseIntOrNull(row.text("I"));
      candidates.push({
        line: row.line,
        value: {
          time: resolveTime(row.text("A")),
          registro: row.text("B").toUpperCase(),
          nome: nome.nome,
          marcadorP: nome.marcadorP,
          goleiro: parseSimNao(row.text("G")) === true || nome.marcadorGoleiro,
          exAluno: parseSimNao(row.text("H")),
          // "Não" na coluna de ano significa "não é ex-aluno".
          anoFormatura: ano !== null && ano >= 1950 ? ano : null,
          jogos: parseIntOrNull(row.text("J")),
          gols: parseIntOrNull(row.text("K")),
          assistencias: parseIntOrNull(row.text("L")),
          status: row.text("M") || null,
          aptoMataMata: parseSimNao(row.text("N")),
        },
      });
    }
    return { data: validateRecords(SHEET, atletaBrutoSchema, candidates, avisos), avisos };
  },
};
