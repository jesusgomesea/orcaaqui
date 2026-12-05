"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, Copy, MessageCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { criarSnapshot, mensagemLink, urlDoLink } from "@/lib/aprovacao";
import { linkWhatsApp } from "@/lib/gerador";
import { formatarNumeroOrcamento } from "@/lib/helpers";
import type { Orcamento } from "@/lib/tipos";

type Situacao = { tipo: "gerando" } | { tipo: "pronto"; url: string; aprovadoEm?: string } | { tipo: "erro"; mensagem: string };

/**
 * Gera (ou atualiza) o link público de aprovação do orçamento e oferece
 * copiar ou mandar pelo WhatsApp. Cada abertura reenvia a foto do orçamento,
 * então o link mostra a versão de agora (enquanto não for aprovado).
 */
export function LinkAprovacao({ orcamentoId, onClose }: { orcamentoId: string | null; onClose: () => void }) {
  return (
    <Dialog open={!!orcamentoId} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg">{orcamentoId && <Conteudo orcamentoId={orcamentoId} />}</DialogContent>
    </Dialog>
  );
}

function Conteudo({ orcamentoId }: { orcamentoId: string }) {
  const { empresaAtiva, updateOrcamento } = useStore();
  const [situacao, setSituacao] = useState<Situacao>({ tipo: "gerando" });
  const o = empresaAtiva.orcamentos.find((x) => x.id === orcamentoId);
  const cliente = o ? empresaAtiva.clientes.find((c) => c.id === o.clienteId) : undefined;
  const numero = o ? formatarNumeroOrcamento(o.numero) : "";

  // Uma geração por abertura do diálogo: os dados do momento do clique.
  const [inicial] = useState(() => ({ o, cliente, empresa: empresaAtiva }));
  useEffect(() => {
    const { o: orc, cliente: cli, empresa } = inicial;
    if (!orc) return;
    let ativo = true;
    (async () => {
      try {
        const snapshot = criarSnapshot(orc, cli, empresa, formatarNumeroOrcamento(orc.numero));
        const r = await fetch("/api/aprovacao/link", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ snapshot, token: orc.aprovacaoLink?.token }),
        });
        const corpo = (await r.json().catch(() => ({}))) as { token?: string; aprovadoEm?: string; erro?: string };
        if (!ativo) return;
        if (!r.ok || !corpo.token) { setSituacao({ tipo: "erro", mensagem: corpo.erro ?? "Não foi possível gerar o link." }); return; }
        const patch: Partial<Orcamento> = {};
        if (orc.aprovacaoLink?.token !== corpo.token) patch.aprovacaoLink = { token: corpo.token };
        if (orc.status === "rascunho") patch.status = "enviado";
        if (Object.keys(patch).length) updateOrcamento(orc.id, patch);
        setSituacao({ tipo: "pronto", url: urlDoLink(window.location.origin, corpo.token), aprovadoEm: corpo.aprovadoEm });
      } catch {
        if (ativo) setSituacao({ tipo: "erro", mensagem: "Sem conexão. Tente de novo." });
      }
    })();
    return () => { ativo = false; };
  }, [inicial, updateOrcamento]);

  const copiar = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado.");
    } catch {
      toast.error("Não deu para copiar sozinho: selecione o link e copie.");
    }
  };

  return (
    <>
      <DialogTitle>Link de aprovação {numero}</DialogTitle>
      <p className="-mt-1 mb-3 text-[13px] text-text-muted">
        O cliente abre o link, vê o orçamento e clica em <b className="text-text">Aprovar</b>. Quando ele aprovar, o orçamento fica aprovado e entra na Agenda sozinho (ao abrir o app).
      </p>
      {situacao.tipo === "gerando" && <p className="text-[13px] text-text-muted">Gerando o link…</p>}
      {situacao.tipo === "erro" && <p className="text-[13px] text-danger">{situacao.mensagem}</p>}
      {situacao.tipo === "pronto" && (
        <div className="space-y-3">
          {situacao.aprovadoEm && (
            <p className="flex items-center gap-1.5 text-[13px] text-text">
              <Check className="h-4 w-4 text-primary-texto" strokeWidth={2} /> Já aprovado pelo cliente.
            </p>
          )}
          <Input readOnly value={situacao.url} onFocus={(e) => e.target.select()} aria-label="Link de aprovação" />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              disabled={!cliente?.telefone}
              title={cliente?.telefone ? undefined : "O cliente não tem WhatsApp cadastrado"}
              onClick={() =>
                window.open(
                  linkWhatsApp(cliente?.telefone ?? "", mensagemLink(cliente?.nome ?? "", numero, situacao.url, empresaAtiva.nome)),
                  "_blank",
                  "noopener,noreferrer"
                )
              }
            >
              <MessageCircle className="h-4 w-4" strokeWidth={1.8} /> Enviar pelo WhatsApp
            </Button>
            <Button type="button" variant="secondary" onClick={() => copiar(situacao.url)}>
              <Copy className="h-4 w-4" strokeWidth={1.8} /> Copiar link
            </Button>
          </div>
          <p className="text-[11.5px] text-text-muted">
            Mudou o orçamento? Abra este link de novo por aqui: o cliente passa a ver a versão atualizada (até ele aprovar).
          </p>
        </div>
      )}
    </>
  );
}
