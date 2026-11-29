"use client";

import { Titulo } from "@/components/ui/Titulo";

/** Planilha fora do ar ou com formato novo: mensagem amigável e botão para tentar de novo. */
export default function ErroPagina({ retry }: { error: unknown; retry: () => void }) {
  return (
    <section className="chevron overflow-hidden rounded-3xl bg-white/60 p-8 text-center">
      <Titulo topo="Falta" base="técnica" as="h1" tamanho="md" />
      <p className="mx-auto mt-4 max-w-md text-marinho/80">
        Não conseguimos ler a planilha do campeonato agora. Ela pode estar fora do ar ou ter mudado de formato. Tente de
        novo em instantes.
      </p>
      <button
        onClick={retry}
        className="mt-6 rounded-full bg-roxo px-6 py-2.5 font-bold text-white hover:bg-magenta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-roxo"
      >
        Tentar de novo
      </button>
    </section>
  );
}
