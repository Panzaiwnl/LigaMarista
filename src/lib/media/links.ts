/**
 * Reconhece links de mídia colados na planilha. Só aceita YouTube e Instagram, e só
 * devolve o identificador já validado: o site nunca renderiza uma URL arbitrária.
 */

export type LinkMidia =
  | { tipo: "youtube"; id: string }
  | { tipo: "instagram"; id: string; formato: "p" | "reel" };

const ID_YOUTUBE = /^[A-Za-z0-9_-]{11}$/;
const ID_INSTAGRAM = /^[A-Za-z0-9_-]{5,40}$/;

export function parseLinkMidia(texto: string): LinkMidia | null {
  let url: URL;
  try {
    url = new URL(texto.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.replace(/^(www\.|m\.)/, "");
  const partes = url.pathname.split("/").filter(Boolean);

  if (host === "youtube.com") {
    const id =
      partes[0] === "watch" ? url.searchParams.get("v")
      : ["shorts", "live", "embed"].includes(partes[0]) ? partes[1]
      : null;
    return id && ID_YOUTUBE.test(id) ? { tipo: "youtube", id } : null;
  }
  if (host === "youtu.be") {
    return partes[0] && ID_YOUTUBE.test(partes[0]) ? { tipo: "youtube", id: partes[0] } : null;
  }
  if (host === "instagram.com") {
    // /p/CODE, /reel/CODE ou /usuario/p/CODE
    const i = partes.findIndex((p) => p === "p" || p === "reel" || p === "reels");
    const id = i >= 0 ? partes[i + 1] : undefined;
    if (!id || !ID_INSTAGRAM.test(id)) return null;
    return { tipo: "instagram", id, formato: partes[i] === "p" ? "p" : "reel" };
  }
  return null;
}

export const urlYoutube = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const miniaturaYoutube = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const urlInstagram = (id: string, formato: "p" | "reel") => `https://www.instagram.com/${formato}/${id}/`;
