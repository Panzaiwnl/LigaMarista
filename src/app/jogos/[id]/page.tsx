import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  BarraResultado, BarrasReais, CartaoMetrica, PlacaresProvaveis, QuemPodeMarcar,
} from "@/components/jogo/Probabilidades";
import { Titulo } from "@/components/ui/Titulo";
import { Bandeira } from "@/components/ui/Bandeira";
import { vencedor } from "@/lib/domain/results";
import { getTime } from "@/lib/domain/teams";
import type { TimeId } from "@/lib/domain/types";
import { diaPorExtenso, hora, inicial, rotuloDoJogo } from "@/lib/view/format";
import { jogoTemPagina, montarPaginaJogo, type LadoSumula } from "@/lib/view/jogo";
import { getLiga } from "@/server/liga";
import { getMidiaPorJogo } from "@/server/midia";
import { VideoLite } from "@/components/client/VideoLite";
import { InstagramPost } from "@/components/client/InstagramPost";
import { SOCIAL } from "@/config/social";

export async function generateStaticParams() {
  const liga = await getLiga();
  return liga.jogos.filter(jogoTemPagina).map((j) => ({ id: j.id }));
}

export async function generateMetadata({ params }: PageProps<"/jogos/[id]">): Promise<Metadata> {
  const { id } = await params;
  const jogo = (await getLiga()).jogos.find((j) => j.id === id);
  if (!jogo?.mandante || !jogo.visitante) return { title: "Jogo" };
  return { title: `${getTime(jogo.mandante).nome} x ${getTime(jogo.visitante).nome}` };
}

const NOME_CARTAO = { CAM: "🟨", CAZ: "🟦", CV: "🟥" } as const;

function Escudo({ time, venceu, perdeu }: { time: TimeId; venceu: boolean; perdeu: boolean }) {
  const t = getTime(time);
  return (
    <div className={`flex flex-col items-center gap-1 text-center ${perdeu ? "opacity-60" : ""}`}>
      <Bandeira time={time} className="text-5xl sm:text-6xl" />
      <span className={`text-sm font-bold sm:text-lg ${venceu ? "text-verde" : "text-white"}`}>{t.nome}</span>
    </div>
  );
}

function ListaSumula({ titulo, lado, alinhar }: { titulo: string; lado: LadoSumula; alinhar: "left" | "right" }) {
  const itens = [
    ...lado.gols.map((g) => `⚽ ${g.nome}${g.quantidade > 1 ? ` (${g.quantidade})` : ""}`),
    ...lado.assistencias.map((a) => `🅰️ ${a.nome}${a.quantidade > 1 ? ` (${a.quantidade})` : ""}`),
    ...lado.cartoes.map((c) => `${NOME_CARTAO[c.tipo]} ${c.nome}${c.quantidade > 1 ? ` (${c.quantidade})` : ""}`),
    ...lado.mom.map((m) => `⭐ ${m.nome}`),
  ];
  return (
    <div className={alinhar === "right" ? "sm:text-right" : ""}>
      <h4 className="mb-2 font-bold">{titulo}</h4>
      {itens.length ? (
        <ul className="space-y-1 text-sm">
          {itens.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-marinho/60">Sem gols, cartões ou destaques.</p>
      )}
    </div>
  );
}

export default async function JogoPage({ params }: PageProps<"/jogos/[id]">) {
  const { id } = await params;
  const [liga, midiaPorJogo] = await Promise.all([getLiga(), getMidiaPorJogo()]);
  const pagina = montarPaginaJogo(liga, id);
  const video = midiaPorJogo.videos[id] ?? null;
  const posts = midiaPorJogo.posts[id] ?? [];
  if (!pagina || !pagina.jogo.mandante || !pagina.jogo.visitante) notFound();

  const { jogo, realizado, estatisticas, sumula, previsao } = pagina;
  const mandante = jogo.mandante!;
  const visitante = jogo.visitante!;
  const ganhou = realizado ? vencedor(jogo) : null;
  const h = hora(jogo);

  return (
    <div className="space-y-10">
      {/* Placar */}
      <section className="chevron chevron-escuro overflow-hidden rounded-3xl bg-marinho px-4 py-6 text-white sm:px-8">
        <p className="mb-5 text-center text-xs font-bold uppercase tracking-wider text-ciano">{rotuloDoJogo(jogo)}</p>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <Escudo time={mandante} venceu={ganhou === mandante} perdeu={!!ganhou && ganhou !== mandante} />
          <div className="text-center">
            {jogo.placar ? (
              <p className="titulo text-5xl sm:text-7xl">
                {jogo.placar.mandante}
                <span className="mx-2 text-magenta">×</span>
                {jogo.placar.visitante}
              </p>
            ) : (
              <p className="titulo text-4xl text-magenta sm:text-6xl">×</p>
            )}
            {jogo.penaltis && (
              <p className="mt-1 text-sm font-semibold text-white/80">
                Pênaltis {jogo.penaltis.mandante} × {jogo.penaltis.visitante}
              </p>
            )}
            {jogo.wo && <p className="mt-1 text-sm font-bold text-derrota">W.O.</p>}
          </div>
          <Escudo time={visitante} venceu={ganhou === visitante} perdeu={!!ganhou && ganhou !== visitante} />
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-white/80">
          {jogo.dia && <span>📅 {inicial(diaPorExtenso(jogo.dia))}{h ? ` · ${h}` : ""}</span>}
          {jogo.local && <span>📍 {jogo.local}</span>}
          {jogo.arbitro && <span>🧑‍⚖️ {jogo.arbitro}</span>}
          {jogo.mesarios.length > 0 && <span>📋 {jogo.mesarios.join(", ")}</span>}
        </div>
      </section>

      {/* Vídeo do jogo */}
      {video ? (
        <section aria-labelledby="assista" className="space-y-4">
          <div id="assista">
            <Titulo topo="Assista" base="ao jogo" tamanho="md" />
          </div>
          <VideoLite id={video.id} titulo={video.titulo} miniatura={video.miniatura} />
          <a href={video.url} target="_blank" rel="noopener noreferrer" className="inline-block text-sm font-semibold text-roxo hover:underline">
            Abrir no YouTube →
          </a>
        </section>
      ) : (
        realizado &&
        !jogo.wo && (
          <p className="rounded-full bg-white px-5 py-3 text-sm font-semibold">
            🎥 Procure os jogos completos no canal{" "}
            <a href={SOCIAL.youtube.url} target="_blank" rel="noopener noreferrer" className="text-roxo hover:underline">
              {SOCIAL.youtube.handle}
            </a>
            .
          </p>
        )
      )}

      {/* Posts do Instagram sobre o jogo */}
      {posts.length > 0 && (
        <section aria-labelledby="no-instagram" className="space-y-4">
          <div id="no-instagram">
            <Titulo topo="No" base="Instagram" tamanho="md" />
          </div>
          <div className="grid items-start gap-5 sm:grid-cols-2">
            {posts.map((p) => (
              <InstagramPost key={p.id} url={p.url} />
            ))}
          </div>
        </section>
      )}

      {/* Dados reais do jogo */}
      {realizado && (estatisticas || sumula || jogo.melhorMandante || jogo.melhorVisitante) && (
        <section aria-labelledby="no-jogo" className="space-y-5">
          <div id="no-jogo">
            <Titulo topo="Como foi" base="o jogo" tamanho="md" />
          </div>
          <div className={`grid gap-4 ${estatisticas && sumula ? "md:grid-cols-2" : ""}`}>
            {estatisticas && (
              <div className="rounded-3xl bg-white p-5 shadow-sm">
                <BarrasReais m={estatisticas.mandante} v={estatisticas.visitante} />
              </div>
            )}
            {sumula && (
              <div className="grid gap-4 rounded-3xl bg-white p-5 shadow-sm sm:grid-cols-2">
                <ListaSumula titulo={getTime(mandante).nome} lado={sumula.mandante} alinhar="left" />
                <ListaSumula titulo={getTime(visitante).nome} lado={sumula.visitante} alinhar="right" />
              </div>
            )}
          </div>
          {(jogo.melhorMandante || jogo.melhorVisitante) && (
            <p className="text-sm font-semibold">
              Melhores em campo: {[jogo.melhorMandante, jogo.melhorVisitante].filter(Boolean).join(" e ")}
            </p>
          )}
        </section>
      )}

      {/* Previsão */}
      {previsao && (
        <section aria-labelledby="previsao" className="space-y-6">
          <div id="previsao">
            <Titulo topo={realizado ? "Previsão" : "Quem leva"} base={realizado ? "antes do jogo" : "essa?"} tamanho="md" />
            <p className="mt-2 max-w-2xl text-sm text-marinho/70">
              Estimativa estatística feita só com os jogos anteriores a esta partida (sem W.O.):{" "}
              {previsao.resultado.amostra.mandante} jogos de {getTime(mandante).nome} e{" "}
              {previsao.resultado.amostra.visitante} de {getTime(visitante).nome}. É um cálculo, não um palpite oficial.
            </p>
          </div>

          <div className="space-y-4 rounded-3xl bg-white/60 p-5">
            <BarraResultado r={previsao.resultado} mandante={mandante} visitante={visitante} mataMata={jogo.fase !== "liga"} />
            <p className="text-sm font-semibold">
              Gols esperados: {getTime(mandante).nome}{" "}
              <span className="text-roxo">{previsao.resultado.golsEsperados.mandante.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</span>{" "}
              × <span className="text-magenta">{previsao.resultado.golsEsperados.visitante.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</span>{" "}
              {getTime(visitante).nome}
            </p>
            <div>
              <p className="mb-2 text-xs font-bold uppercase text-marinho/60">Placares mais prováveis</p>
              <PlacaresProvaveis r={previsao.resultado} />
            </div>
          </div>

          <div>
            <h3 className="titulo mb-3 text-3xl text-roxo">Quem pode marcar</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <QuemPodeMarcar time={mandante} candidatos={previsao.artilheiros.mandante} />
              <QuemPodeMarcar time={visitante} candidatos={previsao.artilheiros.visitante} />
            </div>
            <p className="mt-2 text-xs text-marinho/60">Chance de marcar ao menos um gol, pela média do atleta ajustada à força do adversário.</p>
          </div>

          <div>
            <h3 className="titulo mb-3 text-3xl text-magenta">Chutes, faltas e cia.</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {previsao.metricas.map((m) => (
                <CartaoMetrica key={m.metrica} m={m} mandante={mandante} visitante={visitante} />
              ))}
            </div>
            <p className="mt-2 text-xs text-marinho/60">
              Média do que cada time produz combinada com o que o adversário costuma ceder (BD Est.:{" "}
              {previsao.amostraEstatisticas.mandante} e {previsao.amostraEstatisticas.visitante} jogos com estatística).
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
