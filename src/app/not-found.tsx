import Link from "next/link";
import { Titulo } from "@/components/ui/Titulo";

export default function NaoEncontrado() {
  return (
    <section className="py-10 text-center">
      <Titulo topo="Bola" base="fora" as="h1" />
      <p className="mt-4 text-marinho/80">Essa página não existe.</p>
      <Link href="/" className="mt-6 inline-block rounded-full bg-roxo px-6 py-2.5 font-bold text-white hover:bg-magenta">
        Voltar ao início
      </Link>
    </section>
  );
}
