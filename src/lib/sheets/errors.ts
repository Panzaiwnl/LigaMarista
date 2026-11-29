/**
 * Erros da camada de planilha. As mensagens NUNCA incluem o conteúdo das células,
 * para não vazar dados pessoais caso uma aba errada seja lida por engano.
 */

/** A planilha está fora do ar, sem permissão ou respondeu algo inesperado. */
export class SheetUnavailableError extends Error {
  constructor(
    readonly sheet: string,
    reason: string,
  ) {
    super(`Não foi possível ler a aba "${sheet}": ${reason}`);
    this.name = "SheetUnavailableError";
  }
}

/** A aba mudou de layout (cabeçalho esperado não encontrado, etc.). */
export class SheetFormatError extends Error {
  constructor(
    readonly sheet: string,
    detail: string,
  ) {
    super(`A aba "${sheet}" mudou de formato: ${detail}`);
    this.name = "SheetFormatError";
  }
}

/** Consulta bloqueada pela política de privacidade. */
export class SheetPolicyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SheetPolicyError";
  }
}
