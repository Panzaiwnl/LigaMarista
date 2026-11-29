/** Utilidades puras de texto. Sem dependências de I/O. */

/** Remove acentos, espaços duplicados e coloca em caixa alta — chave de comparação. */
export function normalizeKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

/** Converte para slug de URL: "Coreia do Sul" → "coreia-do-sul". */
export function slugify(value: string): string {
  return normalizeKey(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** "Sim"/"SIM"/"sim" → true, "Não"/"NÃO"/"nao" → false, outro → null. */
export function parseSimNao(value: string | null | undefined): boolean | null {
  if (value == null) return null;
  const key = normalizeKey(value);
  if (key === "SIM" || key === "S") return true;
  if (key === "NAO" || key === "N") return false;
  return null;
}

/** Inteiro tolerante: "3", " 3 ", "3,0" → 3; vazio/inválido → null. */
export function parseIntOrNull(value: string | null | undefined): number | null {
  if (value == null) return null;
  const trimmed = value.trim();
  if (trimmed === "") return null;
  const n = Number(trimmed.replace(",", "."));
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

/** Decimal com vírgula ou ponto: "10,3" → 10.3. */
export function parseDecimalOrNull(value: string | null | undefined): number | null {
  if (value == null) return null;
  let trimmed = value.trim();
  if (trimmed === "") return null;
  // Formato pt-BR ("1.234,5"): remove separador de milhar e troca a vírgula.
  if (trimmed.includes(",")) trimmed = trimmed.replace(/\./g, "").replace(",", ".");
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

/** Limpa espaços extras sem mudar a caixa. */
export function cleanText(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

export interface NomeAtleta {
  /** Nome sem marcadores, pronto para exibição. */
  nome: string;
  /** Tinha o marcador "(P)" (significado ainda a confirmar com a organização). */
  marcadorP: boolean;
  /** Tinha o marcador "(GK)" / "GK" no fim. */
  marcadorGoleiro: boolean;
}

/** "Julio Cesar (P) (GK) " → { nome: "Julio Cesar", marcadorP: true, marcadorGoleiro: true } */
export function parseNomeAtleta(raw: string): NomeAtleta {
  let nome = cleanText(raw);
  const marcadorP = /\(P\)/i.test(nome);
  const marcadorGoleiro = /\(GK\)|\sGK$/i.test(nome);
  nome = nome
    .replace(/\(P\)/gi, "")
    .replace(/\(GK\)/gi, "")
    .replace(/\sGK$/i, "");
  return { nome: cleanText(nome), marcadorP, marcadorGoleiro };
}
