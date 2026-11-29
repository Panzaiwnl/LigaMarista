import { getTime } from "@/lib/domain/teams";
import type { TimeId } from "@/lib/domain/types";

interface Props {
  time: TimeId | null;
  /** Mostra a sigla no celular e o nome a partir de `sm`. */
  compacto?: boolean;
  /** Sempre a sigla (para colunas estreitas), com o nome completo para leitores de tela. */
  sigla?: boolean;
  inverter?: boolean;
  className?: string;
}

/** Bandeira (emoji) + nome do time. `null` = confronto ainda a definir. */
export function TimeNome({ time, compacto = false, sigla = false, inverter = false, className = "" }: Props) {
  if (!time) {
    return <span className={`text-marinho/50 italic ${className}`}>A definir</span>;
  }
  const t = getTime(time);
  return (
    <span className={`inline-flex items-center gap-2 ${inverter ? "flex-row-reverse" : ""} ${className}`}>
      <span aria-hidden className="text-xl leading-none">
        {t.bandeira}
      </span>
      {sigla ? (
        <abbr title={t.nome} className="no-underline">
          {t.id}
        </abbr>
      ) : compacto ? (
        <>
          <span className="sm:hidden" title={t.nome}>
            {t.id}
          </span>
          <span className="hidden sm:inline">{t.nome}</span>
        </>
      ) : (
        <span>{t.nome}</span>
      )}
    </span>
  );
}
