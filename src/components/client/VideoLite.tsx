"use client";

import Image from "next/image";
import { useState } from "react";

/**
 * Player "leve": mostra só a miniatura e carrega o iframe do YouTube (modo sem cookies)
 * quando a pessoa clica. Mantém a página rápida no celular.
 */
export function VideoLite({ id, titulo, miniatura }: { id: string; titulo: string; miniatura: string }) {
  const [ativo, setAtivo] = useState(false);

  return (
    <div className="relative aspect-video overflow-hidden rounded-3xl bg-marinho shadow-sm">
      {ativo ? (
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={titulo}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setAtivo(true)}
          className="group absolute inset-0 h-full w-full focus-visible:outline-4 focus-visible:outline-offset-[-4px] focus-visible:outline-verde"
          aria-label={`Assistir: ${titulo}`}
        >
          <Image src={miniatura} alt="" fill loading="eager" sizes="(min-width: 1024px) 960px, 100vw" className="object-cover" />
          <span className="absolute inset-0 bg-marinho/30 transition group-hover:bg-marinho/10" />
          <span className="absolute left-1/2 top-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-magenta text-white shadow-lg transition group-hover:scale-110 sm:size-20">
            <svg viewBox="0 0 24 24" aria-hidden className="ml-1 size-8 fill-current">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
