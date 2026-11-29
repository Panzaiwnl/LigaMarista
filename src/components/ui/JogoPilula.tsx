import Link from "next/link";
import { vencedor } from "@/lib/domain/results";
import type { Jogo } from "@/lib/domain/types";
import { hora } from "@/lib/view/format";
import { TimeNome } from "./TimeNome";

interface Props {
  jogo: Jogo;
  /** Texto à esquerda (ex.: horário); por padrão, a hora do jogo. */
  rotulo?: string | null;
  detalhe?: string | null;
  /** O jogo tem vídeo no canal do YouTube. */
  temVideo?: boolean;
}

/** Linha em "pílula" branca: mandante, placar (ou ×) e visitante. */
export function JogoPilula({ jogo, rotulo, detalhe, temVideo = false }: Props) {
  const temPlacar = jogo.placar !== null;
  const venceu = temPlacar ? vencedor(jogo) : null;
  const esquerda = rotulo === undefined ? hora(jogo) : rotulo;

  const conteudo = (
    <>
      <div className="grid grid-cols-[3rem_1fr_auto_1fr] items-center gap-2 text-sm font-semibold sm:text-base">
        <span className="font-display text-xs font-black italic text-roxo tabular-nums sm:text-sm">
          {esquerda ?? "—"}
        </span>
        <TimeNome
          time={jogo.mandante}
          compacto
          inverter
          className={`justify-self-end text-right ${venceu && venceu !== jogo.mandante ? "opacity-60" : ""}`}
        />
        <span className="min-w-14 text-center font-display text-lg font-black italic tabular-nums">
          {temPlacar ? (
            <>
              {jogo.placar!.mandante}
              {jogo.penaltis && <sup className="text-[0.6em] text-magenta">({jogo.penaltis.mandante})</sup>}
              <span className="mx-1 text-magenta">×</span>
              {jogo.penaltis && <sup className="text-[0.6em] text-magenta">({jogo.penaltis.visitante})</sup>}
              {jogo.placar!.visitante}
            </>
          ) : (
            <span className="text-magenta">×</span>
          )}
        </span>
        <TimeNome
          time={jogo.visitante}
          compacto
          className={`${venceu && venceu !== jogo.visitante ? "opacity-60" : ""}`}
        />
      </div>
      {(detalhe || jogo.wo || temVideo) && (
        <p className="mt-0.5 text-center text-xs text-marinho/60">
          {[
            jogo.wo && <span key="wo" className="font-semibold text-derrota">W.O.</span>,
            temVideo && <span key="video" className="font-semibold text-magenta">▶ Vídeo do jogo</span>,
            detalhe && <span key="detalhe">{detalhe}</span>,
          ]
            .filter(Boolean)
            .flatMap((el, i) => (i === 0 ? [el] : [" · ", el]))}
        </p>
      )}
    </>
  );
  const classe = "block rounded-full bg-white px-4 py-2.5 shadow-sm shadow-marinho/10";
  if (!jogo.mandante || !jogo.visitante) return <li className={classe}>{conteudo}</li>;
  return (
    <li>
      <Link
        href={`/jogos/${jogo.id}`}
        className={`${classe} transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}
      >
        {conteudo}
      </Link>
    </li>
  );
}
