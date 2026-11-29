import { z } from "zod";
import { parseDataExtenso, parseHora } from "../../domain/dates";
import { resolveTime } from "../../domain/teams";
import { cleanText, parseIntOrNull } from "../../domain/text";
import { TIME_IDS, type Aviso } from "../../domain/types";
import type { SheetSource } from "../source";
import { columnRange, readRows } from "../table";
import { findHeaderRow, validateRecords, type Candidate } from "../validation";

const SHEET = "Jogos";

const timeId = z.enum(TIME_IDS);
const gols = z.number().int().min(0).max(99).nullable();

export const jogoBrutoSchema = z.object({
  linha: z.number().int().positive(),
  /** Turno/rodada já preenchidos para baixo (células mescladas). */
  turno: z.number().int().min(1).max(9).nullable(),
  rodada: z.number().int().min(1).max(99).nullable(),
  /** True quando a própria linha traz o rótulo de rodada (início de bloco). */
  inicioDeBloco: z.boolean(),
  local: z.string().nullable(),
  dia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  hora: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
  arbitro: z.string().nullable(),
  mesarios: z.array(z.string()),
  mandante: timeId.nullable(),
  visitante: timeId.nullable(),
  golsMandante: gols,
  golsVisitante: gols,
  /** Alguma célula de placar foi descartada pelo gviz (provável texto como "2(5)"). */
  placarIlegivel: z.boolean(),
  /** Colunas auxiliares N/O com −3: única marcação de W.O. disponível na planilha. */
  woMandante: z.boolean(),
  woVisitante: z.boolean(),
  melhorMandante: z.string().nullable(),
  melhorVisitante: z.string().nullable(),
});
export type JogoBruto = z.infer<typeof jogoBrutoSchema>;

const orNull = (s: string) => (cleanText(s) === "" ? null : cleanText(s));

/**
 * Aba "Jogos": uma linha por partida, com linhas de calendário (FOLGA, feriados) no meio.
 * Colunas N/O só são lidas para detectar W.O.; resultado e pontos são calculados dos gols.
 */
export const jogosSource: SheetSource<JogoBruto[]> = {
  sheet: SHEET,
  columns: [...columnRange("A", "O"), "S", "T"],
  parse(table) {
    const avisos: Aviso[] = [];
    const rows = readRows(table);
    const header = findHeaderRow(SHEET, rows, { C: "LOCAL", D: "DATA", I: "CONFRONTO" });

    const candidates: Candidate[] = [];
    let turno: number | null = parseIntOrNull(rows[header].text("A"));
    let rodada: number | null = null;

    for (const row of rows.slice(header + 1)) {
      const rotuloTurno = parseIntOrNull(row.text("A"));
      const rotuloRodada = parseIntOrNull(row.text("B"));
      if (rotuloTurno !== null) turno = rotuloTurno;
      if (rotuloRodada !== null) rodada = rotuloRodada;

      const textoMandante = row.text("I");
      const textoVisitante = row.text("M");
      const mandante = resolveTime(textoMandante);
      const visitante = resolveTime(textoVisitante);
      const hora = parseHora(row.text("E"));

      // Linhas de calendário ("FOLGA GERAL", "PÁSCOA", dia vazio) não são jogos.
      const ehJogoComTimes = mandante !== null || visitante !== null;
      const ehJogoADefinir = !textoMandante && !textoVisitante && hora !== null;
      if (!ehJogoComTimes && !ehJogoADefinir) continue;

      if ((textoMandante && !mandante) || (textoVisitante && !visitante)) {
        avisos.push({ aba: SHEET, mensagem: `Linha ${row.line}: time não reconhecido no confronto.` });
        continue;
      }

      const celJ = row.cell("J");
      const celL = row.cell("L");
      candidates.push({
        line: row.line,
        value: {
          linha: row.line,
          turno,
          rodada,
          inicioDeBloco: rotuloRodada !== null,
          local: orNull(row.text("C")),
          dia: parseDataExtenso(row.text("D")),
          hora,
          arbitro: orNull(row.text("F")),
          mesarios: [row.text("G"), row.text("H")].map(cleanText).filter(Boolean),
          mandante,
          visitante,
          golsMandante: parseIntOrNull(celJ.value),
          golsVisitante: parseIntOrNull(celL.value),
          placarIlegivel: (celJ.dropped && !celJ.value) || (celL.dropped && !celL.value),
          woMandante: row.text("N") === "-3",
          woVisitante: row.text("O") === "-3",
          melhorMandante: orNull(row.text("S")),
          melhorVisitante: orNull(row.text("T")),
        } satisfies JogoBruto,
      });
    }

    return { data: validateRecords(SHEET, jogoBrutoSchema, candidates, avisos), avisos };
  },
};
