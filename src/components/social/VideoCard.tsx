import Image from "next/image";
import Link from "next/link";
import type { VideoJogo } from "@/lib/media/videos";
import { diaCurto } from "@/lib/view/format";

/** "MARISTA LEAGUE 2026 - México x França (17/10/2026)" → "México x França" */
export function tituloCurto(titulo: string): string {
  return titulo.replace(/^.*?\s-\s/, "").replace(/\s*\(.*?\)\s*/g, " ").trim();
}

/** Miniatura do vídeo. Se o vídeo foi ligado a um jogo, abre a página do jogo; senão, o YouTube. */
export function VideoCard({ video, jogoId }: { video: VideoJogo; jogoId?: string }) {
  const conteudo = (
    <>
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-marinho">
        <Image src={video.miniatura} alt="" fill sizes="(min-width: 640px) 33vw, 100vw" className="object-cover transition group-hover:scale-105" />
        <span className="absolute bottom-2 left-2 rounded-full bg-magenta px-2.5 py-0.5 text-xs font-bold text-white">▶ Jogo completo</span>
      </div>
      <p className="mt-2 font-bold leading-snug">{tituloCurto(video.titulo)}</p>
      {video.dia && <p className="text-sm text-marinho/60">{diaCurto(video.dia)}</p>}
    </>
  );
  const classe = "group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-roxo";
  return jogoId ? (
    <Link href={`/jogos/${jogoId}`} className={classe}>
      {conteudo}
    </Link>
  ) : (
    <a href={video.url} target="_blank" rel="noopener noreferrer" className={classe}>
      {conteudo}
    </a>
  );
}
