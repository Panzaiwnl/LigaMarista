import { parseParDeTimes } from "../domain/teams";
import type { Jogo, TimeId } from "../domain/types";

export interface Video {
  id: string;
  titulo: string;
  /** ISO de publicação no YouTube; vazio quando o vídeo veio só da planilha. */
  publicadoEm: string;
  url: string;
  miniatura: string;
}

/** Algo que pode ser ligado a um jogo: times e data (do título ou da planilha). */
export interface ReferenciaJogo {
  timeA: TimeId | null;
  timeB: TimeId | null;
  dia: string | null;
}

export type VideoJogo = Video & ReferenciaJogo;

/** Fonte de vídeos (DIP): hoje o RSS do YouTube; amanhã, outra fonte, sem mudar quem consome. */
export interface VideoSource {
  listar(): Promise<Video[]>;
}

/**
 * "MARISTA LEAGUE 2026 - Uzbequistão x Argentina (18/10/2026)"
 * "MARISTA LEAGUE 2026 - Catar 5x3 EUA (12/09/2026)"  (placar no meio)
 */
export function lerTituloVideo(titulo: string): ReferenciaJogo {
  const data = titulo.match(/\((\d{1,2})\/(\d{1,2})\/(\d{4})\)/);
  const dia = data ? `${data[3]}-${data[2].padStart(2, "0")}-${data[1].padStart(2, "0")}` : null;
  const par = parseParDeTimes(titulo.replace(/^.*?\s-\s/, "").replace(/\(.*?\)/g, ""));
  return { timeA: par?.[0] ?? null, timeB: par?.[1] ?? null, dia };
}

export function enriquecer(videos: readonly Video[]): VideoJogo[] {
  return videos.map((v) => ({ ...v, ...lerTituloVideo(v.titulo) }));
}

const diasEntre = (a: string, b: string) => Math.abs(Date.parse(`${a}T12:00:00Z`) - Date.parse(`${b}T12:00:00Z`)) / 86_400_000;

/** Tolerância para erro de digitação na data (ex.: jogo de sábado anunciado como domingo). */
const TOLERANCIA_DIAS = 2;

/** Jogo de uma referência: mesmo par de times (qualquer ordem) e data próxima; sem data, o mais recente já disputado. */
function acharJogo(ref: ReferenciaJogo & { publicadoEm?: string }, jogos: readonly Jogo[], excluir: ReadonlySet<string>): Jogo | undefined {
  if (!ref.timeA || !ref.timeB) return undefined;
  const candidatos = jogos.filter(
    (j) =>
      !excluir.has(j.id) &&
      j.dia &&
      ((j.mandante === ref.timeA && j.visitante === ref.timeB) || (j.mandante === ref.timeB && j.visitante === ref.timeA)),
  );
  if (ref.dia) {
    return candidatos
      .filter((j) => diasEntre(j.dia!, ref.dia!) <= TOLERANCIA_DIAS)
      .sort((a, b) => diasEntre(a.dia!, ref.dia!) - diasEntre(b.dia!, ref.dia!))[0];
  }
  const limite = ref.publicadoEm?.slice(0, 10) || "9999-12-31";
  return candidatos.filter((j) => j.dia! <= limite).sort((a, b) => b.dia!.localeCompare(a.dia!))[0];
}

/** Um vídeo por jogo (o primeiro da lista vence). */
export function vincularVideos<T extends ReferenciaJogo & { publicadoEm?: string }>(
  itens: readonly T[],
  jogos: readonly Jogo[],
): Map<string, T> {
  const out = new Map<string, T>();
  for (const item of itens) {
    const jogo = acharJogo(item, jogos, new Set(out.keys()));
    if (jogo) out.set(jogo.id, item);
  }
  return out;
}

/** Vários itens por jogo (ex.: arte do resultado e reels do mesmo jogo). */
export function agruparPorJogo<T extends ReferenciaJogo>(itens: readonly T[], jogos: readonly Jogo[]): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const item of itens) {
    const jogo = acharJogo(item, jogos, new Set());
    if (jogo) out.set(jogo.id, [...(out.get(jogo.id) ?? []), item]);
  }
  return out;
}
