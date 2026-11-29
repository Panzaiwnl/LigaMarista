import type { SheetClient, SheetQuery } from "../client";
import { SheetUnavailableError } from "../errors";
import type { SheetTable } from "../table";
import { GvizResponseError, parseGvizResponse } from "./response";

/** Função de busca injetável (DIP): o adaptador do Next decide política de cache/timeout. */
export type Fetcher = (url: string) => Promise<Pick<Response, "ok" | "status" | "text">>;

export function buildGvizUrl(spreadsheetId: string, q: SheetQuery): string {
  const params = new URLSearchParams({
    tqx: "out:json",
    sheet: q.sheet,
    // headers=0: todas as linhas são dados; cada parser valida o próprio cabeçalho.
    headers: "0",
    tq: `select ${q.columns.join(",")}`,
  });
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}/gviz/tq?${params}`;
}

/** Cliente gviz. Só transporte: não conhece abas, nem regras de privacidade, nem domínio. */
export class GvizSheetClient implements SheetClient {
  constructor(
    private readonly spreadsheetId: string,
    private readonly fetcher: Fetcher,
  ) {}

  async query(q: SheetQuery): Promise<SheetTable> {
    let res: Awaited<ReturnType<Fetcher>>;
    try {
      res = await this.fetcher(buildGvizUrl(this.spreadsheetId, q));
    } catch (e) {
      throw new SheetUnavailableError(q.sheet, e instanceof Error ? e.message : "falha de rede");
    }
    if (!res.ok) throw new SheetUnavailableError(q.sheet, `HTTP ${res.status}`);

    try {
      return parseGvizResponse(await res.text());
    } catch (e) {
      if (e instanceof GvizResponseError) throw new SheetUnavailableError(q.sheet, e.message);
      throw e;
    }
  }
}
