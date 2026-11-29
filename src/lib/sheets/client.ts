import type { SheetTable } from "./table";

export interface SheetQuery {
  /** Nome exato da aba. */
  sheet: string;
  /** Colunas explícitas (letras). Nunca "*": a política de privacidade exige seleção explícita. */
  columns: readonly string[];
}

/**
 * Abstração do acesso à planilha (DIP): o domínio não sabe se os dados vêm do gviz,
 * de um CSV de teste ou de outra fonte no futuro.
 */
export interface SheetClient {
  query(q: SheetQuery): Promise<SheetTable>;
}
