import { z } from "zod";
import type { Cell, SheetTable } from "../table";

/**
 * Parser puro da resposta JSON do endpoint gviz (`tqx=out:json`).
 *
 * Usamos JSON em vez de CSV porque o JSON distingue célula vazia (`null`) de célula
 * descartada por tipo (`{"v":null}`), o que permite detectar placares como "2(5)"
 * perdidos em colunas numéricas. No CSV ambos viram "".
 */

const gvizCell = z
  .object({ v: z.unknown().optional(), f: z.string().nullish() })
  .nullable();

const gvizResponse = z.object({
  status: z.enum(["ok", "warning", "error"]),
  errors: z.array(z.object({ reason: z.string().optional(), message: z.string().optional() })).optional(),
  table: z
    .object({
      cols: z.array(z.object({ id: z.string(), type: z.string().optional() })),
      rows: z.array(z.object({ c: z.array(gvizCell).nullable() })),
    })
    .optional(),
});

export class GvizResponseError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "GvizResponseError";
  }
}

function toCell(raw: z.infer<typeof gvizCell>): Cell {
  if (raw == null) return { value: null, dropped: false };
  if (raw.f != null) return { value: raw.f, dropped: false };
  if (raw.v === null || raw.v === undefined) return { value: null, dropped: true };
  if (typeof raw.v === "number" || typeof raw.v === "boolean") return { value: String(raw.v), dropped: false };
  if (typeof raw.v === "string") return { value: raw.v, dropped: false };
  return { value: null, dropped: true };
}

export function parseGvizResponse(body: string): SheetTable {
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end < start) throw new GvizResponseError("resposta sem JSON (a planilha está pública?)");

  let json: unknown;
  try {
    json = JSON.parse(body.slice(start, end + 1));
  } catch {
    throw new GvizResponseError("JSON inválido na resposta");
  }

  const parsed = gvizResponse.safeParse(json);
  if (!parsed.success) throw new GvizResponseError("estrutura inesperada na resposta");
  const { status, errors, table } = parsed.data;
  if (status === "error" || !table) {
    // As mensagens de erro do gviz descrevem a consulta, não os dados.
    const reason = errors?.map((e) => e.reason ?? e.message).filter(Boolean).join("; ");
    throw new GvizResponseError(reason || "erro na consulta");
  }

  const columns = table.cols.map((c) => c.id);
  const rows = table.rows.map((r) => {
    const cells = r.c ?? [];
    return columns.map((_, i) => toCell(cells[i] ?? null));
  });
  return { columns, rows };
}
