import { normalizeKey, slugify } from "./text";
import type { Time, TimeId } from "./types";

interface DefinicaoTime {
  id: TimeId;
  /** Código ISO 3166-1 alfa-2, usado no arquivo da bandeira em /public/bandeiras. */
  iso: string;
  nome: string;
  bandeira: string;
  /** Grafias e códigos alternativos encontrados na planilha. */
  aliases: string[];
}

const DEFINICOES: DefinicaoTime[] = [
  { id: "ALG", iso: "dz", nome: "Argélia", bandeira: "🇩🇿", aliases: [] },
  { id: "ARG", iso: "ar", nome: "Argentina", bandeira: "🇦🇷", aliases: [] },
  { id: "BRA", iso: "br", nome: "Brasil", bandeira: "🇧🇷", aliases: [] },
  { id: "CAT", iso: "qa", nome: "Catar", bandeira: "🇶🇦", aliases: ["CAR", "QATAR"] },
  { id: "EUA", iso: "us", nome: "EUA", bandeira: "🇺🇸", aliases: ["ESTADOS UNIDOS", "USA"] },
  { id: "FRA", iso: "fr", nome: "França", bandeira: "🇫🇷", aliases: [] },
  { id: "GAN", iso: "gh", nome: "Gana", bandeira: "🇬🇭", aliases: [] },
  { id: "HOL", iso: "nl", nome: "Holanda", bandeira: "🇳🇱", aliases: ["PAISES BAIXOS"] },
  { id: "JAP", iso: "jp", nome: "Japão", bandeira: "🇯🇵", aliases: ["JPN"] },
  // No turno 1 o time aparece como "Inglaterra"/ING nas súmulas e nos cartões.
  { id: "KOR", iso: "kr", nome: "Coreia do Sul", bandeira: "🇰🇷", aliases: ["COR", "ING", "INGLATERRA", "COREIA"] },
  { id: "MEX", iso: "mx", nome: "México", bandeira: "🇲🇽", aliases: [] },
  { id: "POR", iso: "pt", nome: "Portugal", bandeira: "🇵🇹", aliases: [] },
  { id: "URU", iso: "uy", nome: "Uruguai", bandeira: "🇺🇾", aliases: [] },
  { id: "UZB", iso: "uz", nome: "Uzbequistão", bandeira: "🇺🇿", aliases: [] },
];

export const TIMES: Time[] = DEFINICOES.map(({ id, iso, nome, bandeira }) => ({
  id,
  iso,
  nome,
  bandeira,
  slug: slugify(nome),
}));

const POR_CHAVE = new Map<string, TimeId>();
for (const def of DEFINICOES) {
  for (const key of [def.id, def.nome, ...def.aliases]) POR_CHAVE.set(normalizeKey(key), def.id);
}
const POR_ID = new Map(TIMES.map((t) => [t.id, t]));
const POR_SLUG = new Map(TIMES.map((t) => [t.slug, t]));

/** Resolve qualquer grafia ("CORÉIA DO SUL", "Coréia do Sul", "ING", "car") para o id canônico. */
export function resolveTime(raw: string | null | undefined): TimeId | null {
  if (!raw) return null;
  return POR_CHAVE.get(normalizeKey(raw)) ?? null;
}

/** Time a partir do prefixo do registro ("KOR05" → KOR, "ING12" → KOR). */
export function timeDoRegistro(registro: string): TimeId | null {
  return resolveTime(registro.trim().slice(0, 3));
}

export function getTime(id: TimeId): Time {
  const t = POR_ID.get(id);
  if (!t) throw new Error(`Time desconhecido: ${id}`);
  return t;
}

export function getTimeBySlug(slug: string): Time | null {
  return POR_SLUG.get(slug) ?? null;
}

/** Par de times em texto livre: "Brasil x México", "BRA X MEX", "Catar 5x3 EUA". */
export function parseParDeTimes(texto: string): [TimeId, TimeId] | null {
  const m = texto.trim().match(/^(.+?)\s+(?:\d+\s*)?x(?:\s*\d+)?\s+(.+)$/i);
  if (!m) return null;
  const a = resolveTime(m[1]);
  const b = resolveTime(m[2]);
  return a && b ? [a, b] : null;
}
