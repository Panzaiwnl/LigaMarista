import type { Aviso } from "../domain/types";
import type { SheetClient } from "./client";
import type { SheetTable } from "./table";

export interface ParseResult<T> {
  data: T;
  avisos: Aviso[];
}

/**
 * Contrato de uma aba (OCP: para ler uma aba nova, cria-se um novo SheetSource,
 * sem alterar os existentes). Cada fonte declara exatamente as colunas que usa
 * e sabe validar e converter só a sua aba (SRP).
 */
export interface SheetSource<T> {
  readonly sheet: string;
  readonly columns: readonly string[];
  parse(table: SheetTable): ParseResult<T>;
}

export async function loadSource<T>(client: SheetClient, source: SheetSource<T>): Promise<ParseResult<T>> {
  const table = await client.query({ sheet: source.sheet, columns: source.columns });
  return source.parse(table);
}
