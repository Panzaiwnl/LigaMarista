import { normalizeKey } from "./text";

const MESES: Record<string, number> = {
  JANEIRO: 1, FEVEREIRO: 2, MARCO: 3, ABRIL: 4, MAIO: 5, JUNHO: 6,
  JULHO: 7, AGOSTO: 8, SETEMBRO: 9, OUTUBRO: 10, NOVEMBRO: 11, DEZEMBRO: 12,
};

/** Brasília não tem horário de verão desde 2019. */
const FUSO = "-03:00";

const pad = (n: number) => String(n).padStart(2, "0");

/** "sábado, 7 de março de 2026" → "2026-03-07"; formato inválido → null. */
export function parseDataExtenso(texto: string | null | undefined): string | null {
  if (!texto) return null;
  const m = normalizeKey(texto).match(/(\d{1,2})\s+DE\s+([A-Z]+)\s+DE\s+(\d{4})/);
  if (!m) return null;
  const mes = MESES[m[2]];
  if (!mes) return null;
  return `${m[3]}-${pad(mes)}-${pad(Number(m[1]))}`;
}

/** "13:20" → "13:20"; aceita "9:05" e "13h20". */
export function parseHora(texto: string | null | undefined): string | null {
  if (!texto) return null;
  const m = texto.trim().match(/^(\d{1,2})[:hH](\d{2})/);
  if (!m) return null;
  return `${pad(Number(m[1]))}:${m[2]}`;
}

/** Junta dia e hora num ISO com fuso. Sem hora, usa meia-noite. */
export function toIsoBrasilia(dia: string | null, hora: string | null): string | null {
  if (!dia) return null;
  return `${dia}T${hora ?? "00:00"}:00${FUSO}`;
}

/** "17/10/2026" ou "17/10/26" → "2026-10-17"; inválido → null. */
export function parseDataBr(texto: string | null | undefined): string | null {
  const m = texto?.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
  if (!m) return null;
  const [d, mes, a] = [Number(m[1]), Number(m[2]), m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])];
  if (mes < 1 || mes > 12 || d < 1 || d > 31) return null;
  return `${a}-${pad(mes)}-${pad(d)}`;
}
