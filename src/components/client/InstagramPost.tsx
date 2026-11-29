"use client";

import Script from "next/script";
import { useEffect } from "react";

declare global {
  interface Window {
    instgrm?: { Embeds: { process(): void } };
  }
}

const processar = () => window.instgrm?.Embeds.process();

/**
 * Post do Instagram pelo embed oficial (sem chave de API). O script é carregado uma vez,
 * tarde, e transforma todos os <blockquote class="instagram-media"> da página.
 * Sem JavaScript, fica um link para o post.
 */
export function InstagramPost({ url }: { url: string }) {
  useEffect(() => {
    processar();
  }, [url]);

  return (
    <>
      <blockquote
        className="instagram-media"
        data-instgrm-permalink={url}
        data-instgrm-version="14"
        style={{ margin: 0, width: "100%", minWidth: 0, maxWidth: "100%", background: "#fff", border: 0, borderRadius: 24 }}
      >
        <a href={url} target="_blank" rel="noopener noreferrer" className="block p-6 text-center font-bold text-roxo">
          Ver post no Instagram →
        </a>
      </blockquote>
      <Script id="instagram-embed" src="https://www.instagram.com/embed.js" strategy="lazyOnload" onLoad={processar} />
    </>
  );
}
