import "server-only";
import { LeagueService } from "@/lib/league/league-service";
import { GvizSheetClient, type Fetcher } from "@/lib/sheets/gviz/client";
import { PolicyEnforcingSheetClient } from "@/lib/sheets/privacy";
import { YoutubeRssSource } from "@/lib/media/youtube-rss";
import { MediaService } from "@/lib/media/media-service";
import { YoutubeOembed } from "@/lib/media/youtube-oembed";
import { SOCIAL } from "@/config/social";

/** Planilha pública do Marista League 2026 (pode ser trocada por variável de ambiente). */
const DEFAULT_SHEET_ID = "1Rq984xiApTZHJvNf6X0ziq3lIBoAVCyKzcBA-ADBJYc";
const TIMEOUT_MS = 15_000;

/**
 * Busca sem cache HTTP do Next: a resposta bruta do gviz nunca é persistida.
 * Só o agregado normalizado (sem dados pessoais) é cacheado, em `getLiga`.
 */
const fetcher: Fetcher = (url) => fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });

/** Composition root: único lugar que conhece as implementações concretas (DIP). */
export function createLeagueService(): LeagueService {
  const sheetId = process.env.SHEET_ID || DEFAULT_SHEET_ID;
  return new LeagueService(new PolicyEnforcingSheetClient(new GvizSheetClient(sheetId, fetcher)));
}

/** Mídia sem chaves de API: RSS do canal + aba opcional "Mídia" da planilha + oEmbed do YouTube. */
export function createMediaService(): MediaService {
  const sheetId = process.env.SHEET_ID || DEFAULT_SHEET_ID;
  return new MediaService(
    new PolicyEnforcingSheetClient(new GvizSheetClient(sheetId, fetcher)),
    new YoutubeRssSource(process.env.YOUTUBE_CHANNEL_ID || SOCIAL.youtube.channelId, fetcher),
    new YoutubeOembed(fetcher),
  );
}
