import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Liga } from "@/lib/domain/types";
import { createLeagueService } from "./container";

export const TAG_PLANILHA = "planilha";

/**
 * Liga completa, cacheada no servidor. Os dados mudam no máximo uma vez por rodada:
 * revalida em segundo plano a cada 5 min; a rota /api/revalidar força na hora.
 */
export async function getLiga(): Promise<Liga> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86_400 });
  cacheTag(TAG_PLANILHA);
  return createLeagueService().carregar();
}
