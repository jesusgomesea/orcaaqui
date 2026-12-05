"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { linksPendentes } from "@/lib/aprovacao";
import { formatarNumeroOrcamento } from "@/lib/helpers";

/** Intervalo mínimo entre duas consultas (abrir/voltar para a aba). */
const INTERVALO_MS = 30_000;

/**
 * Traz para o app as aprovações feitas pelo link público: ao abrir e ao voltar
 * para a aba, pergunta ao servidor pelos links ainda pendentes da empresa
 * ativa e aplica (aprovado + agendamento). Sem nada pendente, não faz chamada.
 */
export function SincronizarAprovacoes() {
  const { empresaAtiva, aplicarAprovacoesDoLink } = useStore();
  const router = useRouter();
  const pendentes = linksPendentes(empresaAtiva);
  const chave = pendentes.map((p) => p.token).join(",");
  const ultima = useRef(0);
  const ref = useRef({ pendentes, empresaAtiva, aplicarAprovacoesDoLink, router });
  useEffect(() => {
    ref.current = { pendentes, empresaAtiva, aplicarAprovacoesDoLink, router };
  });

  useEffect(() => {
    if (!chave) return;
    let ativo = true;
    const consultar = async (forcar = false) => {
      if (document.visibilityState === "hidden") return;
      if (!forcar && Date.now() - ultima.current < INTERVALO_MS) return;
      ultima.current = Date.now();
      try {
        const r = await fetch("/api/aprovacao/situacao", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tokens: chave.split(",") }),
        });
        if (!r.ok || !ativo) return;
        const { aprovados } = (await r.json()) as { aprovados: { token: string; orcamentoId: string; aprovadoEm: string; aprovadoPor?: string }[] };
        const atual = ref.current;
        const novos = aprovados.filter((a) => atual.pendentes.some((p) => p.token === a.token && p.orcamentoId === a.orcamentoId));
        if (!novos.length) return;
        atual.aplicarAprovacoesDoLink(novos);
        for (const a of novos) {
          const o = atual.empresaAtiva.orcamentos.find((x) => x.id === a.orcamentoId);
          const numero = o ? formatarNumeroOrcamento(o.numero) : "Um orçamento";
          toast.success(`${a.aprovadoPor ?? "O cliente"} aprovou o ${numero} pelo link. Já está na Agenda.`, {
            duration: 10_000,
            action: { label: "Abrir agenda", onClick: () => atual.router.push("/agenda") },
          });
        }
      } catch {
        // Sem rede: tenta de novo na próxima volta para a aba.
      }
    };
    void consultar(true);
    const aoVoltar = () => void consultar();
    document.addEventListener("visibilitychange", aoVoltar);
    window.addEventListener("focus", aoVoltar);
    return () => {
      ativo = false;
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener("focus", aoVoltar);
    };
  }, [chave]);

  return null;
}
