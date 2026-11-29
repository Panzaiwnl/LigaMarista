import type { SheetClient, SheetQuery } from "./client";
import { SheetPolicyError } from "./errors";
import type { SheetTable } from "./table";

/**
 * Política de privacidade da planilha (SRP: só decide o que pode ser lido).
 *
 * - Somente abas conhecidas podem ser consultadas. Isso importa porque o gviz devolve
 *   a PRIMEIRA aba quando o nome não existe; com a lista fechada, um erro de digitação
 *   não vira uma leitura de outra aba.
 * - Colunas sempre explícitas.
 * - Em "Atletas inscritos" só as colunas sem dados pessoais (D–F são CPF/e-mail/telefone).
 * - "Multa" é bloqueada.
 */
export const SHEET_POLICY = {
  blockedSheets: ["Multa"] as readonly string[],
  allowedColumns: {
    Jogos: "ABCDEFGHIJKLMNOPQRST".split(""),
    Classificação: null, // aba sem dados pessoais; qualquer coluna explícita
    Súmulas: "ABCDEFGHIJK".split(""),
    "Artilharia, Assistência e MoM": null,
    Cartões: null,
    "Atletas inscritos": ["A", "B", "C", "G", "H", "I", "J", "K", "L", "M", "N"],
    "BD Est.": "ABCDEFGHIJKL".split(""),
    Estatísticas: null,
    // Aba opcional criada pela organização: links de YouTube/Instagram
    Mídia: ["A", "B", "C"],
  } as Record<string, readonly string[] | null>,
};

export function assertQueryAllowed(q: SheetQuery): void {
  if (SHEET_POLICY.blockedSheets.includes(q.sheet)) {
    throw new SheetPolicyError(`A aba "${q.sheet}" é de uso interno e não pode ser lida.`);
  }
  if (!(q.sheet in SHEET_POLICY.allowedColumns)) {
    throw new SheetPolicyError(`A aba "${q.sheet}" não está na lista de abas permitidas.`);
  }
  if (q.columns.length === 0) {
    throw new SheetPolicyError(`Consulta à aba "${q.sheet}" sem colunas explícitas.`);
  }
  for (const col of q.columns) {
    if (!/^[A-Z]{1,2}$/.test(col)) {
      throw new SheetPolicyError(`Coluna inválida "${col}" na consulta à aba "${q.sheet}".`);
    }
  }
  const allowed = SHEET_POLICY.allowedColumns[q.sheet];
  if (allowed) {
    const proibidas = q.columns.filter((c) => !allowed.includes(c));
    if (proibidas.length) {
      throw new SheetPolicyError(
        `Colunas ${proibidas.join(", ")} da aba "${q.sheet}" não são permitidas.`,
      );
    }
  }
}

/**
 * Decorator que aplica a política a qualquer SheetClient (OCP: adiciona a regra sem
 * modificar os clientes; LSP: continua sendo um SheetClient).
 */
export class PolicyEnforcingSheetClient implements SheetClient {
  constructor(private readonly inner: SheetClient) {}

  // async: violações viram Promise rejeitada, como em qualquer SheetClient (LSP).
  async query(q: SheetQuery): Promise<SheetTable> {
    assertQueryAllowed(q);
    return this.inner.query(q);
  }
}
