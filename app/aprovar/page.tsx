import { Suspense } from "react";
import type { Metadata } from "next";
import { PaginaAprovacao } from "@/components/aprovacao/PaginaAprovacao";

// Página pública do link de aprovação (lib/aprovacao.ts). Fora do route group
// (app): o cliente não tem conta. O token vem em ?t= e a página é estática.
export const metadata: Metadata = {
  title: "Aprovar orçamento",
  robots: { index: false, follow: false },
};

export default function AprovarPage() {
  return (
    <Suspense fallback={null}>
      <PaginaAprovacao />
    </Suspense>
  );
}
