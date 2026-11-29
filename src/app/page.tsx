import Link from "next/link";
import { Contagem } from "@/components/client/Contagem";
import { JogoPilula } from "@/components/ui/JogoPilula";
import { Sequencia } from "@/components/ui/Sequencia";
import { TimeNome } from "@/components/ui/TimeNome";
import { Titulo } from "@/components/ui/Titulo";
import type { DiaDeJogos } from "@/lib/view/home";
import { montarHome } from "@/lib/view/home";
import { diaPorExtenso, inicial } from "@/lib/view/format";
import { getLiga } from "@/server/liga";
import { getMidia, getMidiaPorJogo } from "@/server/midia";
import { RedesSociais } from "@/components/social/RedesSociais";
import { SOCIAL } from "@/config/social";
import { VideoCard } from "@/components/social/VideoCard";
import { InstagramPost } from "@/components/client/InstagramPost";

function ListaPorDia({ dias, comVideo }: { dias: DiaDeJogos[]; comVideo: ReadonlySet<string> }) {
  return (
    <div className="space-y-5">
      {dias.map((d) => (
        <div key={d.dia}>
          <h3 className="mb-2 px-2 text-sm font-bold uppercase tracking-wide text-white">
            {diaPorExtenso(d.dia)}
          </h3>
          <ul className="space-y-2">
            {d.jogos.map((j) => (
              <JogoPilula key={j.id} jogo={j} temVideo={comVideo.has(j.id)} detalhe={j.local && d.jogos.some((o) => o.local !== j.local) ? j.local : null} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export default async function Home() {
  const [liga, midia, porJogo] = await Promise.all([getLiga(), getMidia(), getMidiaPorJogo()]);
  const videos = midia.videos;
  const videosPorJogo = porJogo.videos;
  const { proxima, ultimos } = montarHome(liga);
  const comVideo = new Set(Object.keys(videosPorJogo));
  const jogoDoVideo = new Map(Object.entries(videosPorJogo).map(([jogoId, v]) => [v.id, jogoId]));
  const recentes = videos.slice(0, 3);
  const top = liga.classificacao.slice(0, 4);

  return (
    <div className="space-y-10">
      {/* Próxima rodada */}
      <section aria-labelledby="proxima" className="overflow-hidden rounded-3xl bg-white shadow-sm">
        <div className="chevron bg-cinza/70 px-5 py-7 sm:px-8 sm:py-10">
          <p className="mb-3 inline-block rounded-full bg-marinho px-3 py-1 text-xs font-bold uppercase tracking-wider text-verde">
            {proxima?.titulo ?? "Temporada 2026"}
          </p>
          <div id="proxima">
            <Titulo topo="Próxima" base="Rodada" as="h1" tamanho="xl" />
          </div>
          {proxima ? (
            <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="font-semibold">
                <p className="text-lg">{inicial(proxima.dias.map((d) => diaPorExtenso(d.dia)).join(" e "))}</p>
                {proxima.locais.length > 0 && <p className="text-marinho/70">📍 {proxima.locais.join(" · ")}</p>}
              </div>
              {proxima.inicio && <Contagem alvo={proxima.inicio} />}
            </div>
          ) : (
            <p className="mt-6 text-lg font-semibold">Nenhum jogo marcado por enquanto. Fique de olho no Instagram!</p>
          )}
        </div>
        {proxima && (
          <div className="degrade-neon px-3 py-5 sm:px-6">
            <ListaPorDia dias={proxima.dias} comVideo={comVideo} />
          </div>
        )}
      </section>

      {/* Últimos resultados */}
      {ultimos && (
        <section aria-labelledby="ultimos" className="chevron chevron-escuro overflow-hidden rounded-3xl bg-marinho px-3 py-7 sm:px-6">
          <div id="ultimos" className="mb-5 px-2">
            <Titulo topo="Últimos" base="Resultados" claro tamanho="md" />
            <p className="mt-2 text-sm font-semibold text-white/70">{ultimos.titulo}</p>
          </div>
          <ListaPorDia dias={ultimos.dias} comVideo={comVideo} />
        </section>
      )}

      {/* Vídeos do canal */}
      {recentes.length > 0 && (
        <section aria-labelledby="videos" className="space-y-5">
          <div id="videos" className="flex flex-wrap items-end justify-between gap-4">
            <Titulo topo="Jogos" base="Completos" tamanho="md" />
            <a href={SOCIAL.youtube.url} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-full bg-marinho px-4 py-2 text-sm font-bold text-white hover:bg-roxo">
              Ver canal →
            </a>
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            {recentes.map((v) => (
              <VideoCard key={v.id} video={v} jogoId={jogoDoVideo.get(v.id)} />
            ))}
          </div>
        </section>
      )}

      {/* Instagram (posts colados na aba "Mídia" da planilha) */}
      {midia.posts.length > 0 && (
        <section aria-labelledby="instagram" className="space-y-5">
          <div id="instagram" className="flex flex-wrap items-end justify-between gap-4">
            <Titulo topo="No" base="Instagram" tamanho="md" />
            <a href={SOCIAL.instagram.url} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-full bg-marinho px-4 py-2 text-sm font-bold text-white hover:bg-roxo">
              Seguir →
            </a>
          </div>
          <div className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {midia.posts.slice(0, 3).map((p) => (
              <InstagramPost key={p.id} url={p.url} />
            ))}
          </div>
        </section>
      )}

      {/* Redes sociais */}
      <section aria-label="Redes sociais">
        <RedesSociais />
      </section>

      {/* Atalhos */}
      <section aria-label="Atalhos" className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/classificacao"
          className="group rounded-3xl bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-roxo"
        >
          <div className="flex items-center justify-between">
            <Titulo topo="Tabela" base="Completa" tamanho="md" as="h2" />
            <span aria-hidden className="titulo text-4xl text-roxo transition group-hover:translate-x-1">→</span>
          </div>
          <ol className="mt-4 space-y-1.5">
            {top.map((l) => (
              <li key={l.time} className="flex items-center gap-3 text-sm font-semibold">
                <span className="w-5 font-display font-black italic text-roxo">{l.posicao}</span>
                <TimeNome time={l.time} className="flex-1" />
                <Sequencia resultados={l.ultimos} />
                <span className="w-8 text-right font-black tabular-nums">{l.pontos}</span>
              </li>
            ))}
          </ol>
        </Link>
        <Link
          href="/mata-mata"
          className="group chevron chevron-suave flex flex-col justify-between overflow-hidden rounded-3xl degrade-ciano p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-roxo"
        >
          <div className="flex items-center justify-between">
            <h2 className="titulo text-4xl text-marinho sm:text-5xl">
              <span className="block">Mata</span>
              <span className="block text-roxo">Mata</span>
            </h2>
            <span aria-hidden className="titulo text-4xl text-marinho transition group-hover:translate-x-1">→</span>
          </div>
          <p className="mt-6 font-semibold text-marinho">Chaveamento das Copas Ouro e Prata, com placares e pênaltis.</p>
        </Link>
      </section>
    </div>
  );
}
