import { getTime } from "@/lib/domain/teams";
import type { TimeId } from "@/lib/domain/types";

/**
 * Bandeira do time como imagem SVG local (public/bandeiras, do projeto flag-icons, MIT).
 * Emojis de bandeira não aparecem no Windows (viram "BR", "AR"...), por isso a imagem.
 * O tamanho acompanha a fonte: 1em de altura, proporção 4:3.
 */
export function Bandeira({ time, className = "" }: { time: TimeId; className?: string }) {
  const t = getTime(time);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- SVG minúsculo e estático; o otimizador não ajuda
    <img
      src={`/bandeiras/${t.iso}.svg`}
      alt=""
      aria-hidden
      width={4}
      height={3}
      loading="lazy"
      decoding="async"
      className={`inline-block h-[0.85em] w-auto shrink-0 rounded-[0.12em] align-[-0.08em] shadow-[0_0_0_1px_rgb(0_0_0/0.08)] ${className}`}
    />
  );
}
