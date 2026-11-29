import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { TAG_PLANILHA } from "@/server/liga";
import { TAG_MIDIA } from "@/server/midia";

/**
 * Força a releitura da planilha logo após uma rodada.
 *   curl -X POST https://<site>/api/revalidar -H "Authorization: Bearer $REVALIDATE_TOKEN"
 */
export async function POST(request: Request) {
  const token = process.env.REVALIDATE_TOKEN;
  if (!token) return Response.json({ ok: false, erro: "REVALIDATE_TOKEN não configurado" }, { status: 503 });

  const enviado = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const a = Buffer.from(enviado);
  const b = Buffer.from(token);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return Response.json({ ok: false, erro: "não autorizado" }, { status: 401 });
  }

  // expire: 0 → a próxima visita já espera os dados novos, sem servir o cache antigo.
  revalidateTag(TAG_PLANILHA, { expire: 0 });
  revalidateTag(TAG_MIDIA, { expire: 0 });
  return Response.json({ ok: true, revalidadoEm: new Date().toISOString() });
}
