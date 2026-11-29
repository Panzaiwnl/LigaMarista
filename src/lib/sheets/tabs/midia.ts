import { parseDataBr } from "../../domain/dates";
import { parseParDeTimes } from "../../domain/teams";
import type { Aviso, TimeId } from "../../domain/types";
import { parseLinkMidia, type LinkMidia } from "../../media/links";
import type { SheetSource } from "../source";
import { readRows } from "../table";
import { findHeaderRow } from "../validation";

const SHEET = "Mídia";

export type MidiaBruta = LinkMidia & {
  linha: number;
  timeA: TimeId | null;
  timeB: TimeId | null;
  dia: string | null;
};

/**
 * Aba OPCIONAL "Mídia", preenchida pela organização:
 *   A = Link (YouTube ou Instagram) · B = Confronto (opcional) · C = Data do jogo (opcional, dd/mm/aaaa)
 * Links que não são de YouTube/Instagram são ignorados com aviso.
 */
export const midiaSource: SheetSource<MidiaBruta[]> = {
  sheet: SHEET,
  columns: ["A", "B", "C"],
  parse(table) {
    const avisos: Aviso[] = [];
    const rows = readRows(table);
    const header = findHeaderRow(SHEET, rows, { A: "Link" });
    const data: MidiaBruta[] = [];

    for (const row of rows.slice(header + 1)) {
      const texto = row.text("A");
      if (!texto) continue;
      const link = parseLinkMidia(texto);
      if (!link) {
        avisos.push({ aba: SHEET, mensagem: `Linha ${row.line}: link não reconhecido (use YouTube ou Instagram).` });
        continue;
      }
      const confronto = parseParDeTimes(row.text("B"));
      data.push({
        ...link,
        linha: row.line,
        timeA: confronto?.[0] ?? null,
        timeB: confronto?.[1] ?? null,
        dia: parseDataBr(row.text("C")),
      });
    }
    return { data, avisos };
  },
};
