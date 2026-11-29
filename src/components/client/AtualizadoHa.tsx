"use client";

import { useAgora } from "./useAgora";

function relativo(ms: number): string {
  const min = Math.floor(ms / 60_000);
  if (min < 1) return "agora mesmo";
  if (min === 1) return "há 1 minuto";
  if (min < 60) return `há ${min} minutos`;
  const h = Math.floor(min / 60);
  return h === 1 ? "há 1 hora" : `há ${h} horas`;
}

/** "Atualizado há X minutos", a partir do momento em que a planilha foi lida no servidor. */
export function AtualizadoHa({ em }: { em: string }) {
  const agora = useAgora(30_000);
  const quando = new Date(em);
  return (
    <time dateTime={em} title={quando.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}>
      Atualizado {agora === null ? "recentemente" : relativo(Math.max(0, agora - quando.getTime()))}
    </time>
  );
}
