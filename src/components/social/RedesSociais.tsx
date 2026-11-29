import { SOCIAL } from "@/config/social";

/** Atalhos para o Instagram e o canal do YouTube do campeonato. */
export function RedesSociais() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <a
        href={SOCIAL.instagram.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group chevron chevron-suave flex min-w-0 items-center justify-between gap-4 overflow-hidden rounded-3xl degrade-neon p-5 text-white shadow-sm transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-roxo"
      >
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-verde">Instagram</p>
          <p className="titulo mt-1 break-all text-xl sm:text-3xl">@{SOCIAL.instagram.usuario}</p>
          <p className="mt-2 text-sm text-white/85">Artes da rodada, resultados e bastidores.</p>
        </div>
        <span aria-hidden className="titulo text-4xl transition group-hover:translate-x-1">→</span>
      </a>
      <a
        href={SOCIAL.youtube.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group chevron chevron-escuro flex min-w-0 items-center justify-between gap-4 overflow-hidden rounded-3xl bg-marinho p-5 text-white shadow-sm transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-roxo"
      >
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-ciano">YouTube</p>
          <p className="titulo mt-1 break-all text-xl sm:text-3xl">{SOCIAL.youtube.handle}</p>
          <p className="mt-2 text-sm text-white/85">Os jogos completos do campeonato.</p>
        </div>
        <span aria-hidden className="titulo text-4xl transition group-hover:translate-x-1">→</span>
      </a>
    </div>
  );
}
