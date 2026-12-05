"use client";

import { toast } from "sonner";
import { Check } from "lucide-react";
import { useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { cobrancasEmAberto, pagamentoDaCobranca, type CobrancaEmAberto } from "@/lib/parcelas";
import { formatarNumeroOrcamento, formatDateBR, formatMoney, todayStr } from "@/lib/helpers";

/** Aba "A receber" do Financeiro: parcelas e mensalidades atrasadas e dos próximos 30 dias. */
export function AReceber() {
  const { empresaAtiva, updateOrcamento } = useStore();
  const hoje = todayStr();
  const lista = cobrancasEmAberto(empresaAtiva, hoje, 30);
  const nomeCliente = (id: string) => empresaAtiva.clientes.find((c) => c.id === id)?.nome || "Sem cliente";
  const atrasadas = lista.filter((c) => c.situacao === "atrasada");
  const naMoeda = (c: CobrancaEmAberto) => (c.orcamento.moeda || empresaAtiva.moeda) === empresaAtiva.moeda;
  const soma = (l: CobrancaEmAberto[]) => l.filter(naMoeda).reduce((s, c) => s + Math.round(c.valor * 100), 0) / 100;
  const $ = (v: number, moeda = empresaAtiva.moeda) => formatMoney(v, moeda);

  const receber = (c: CobrancaEmAberto) => {
    updateOrcamento(c.orcamento.id, { pagamentos: [...(c.orcamento.pagamentos ?? []), pagamentoDaCobranca(c, hoje, "Pix")] });
    toast.success(`${c.descricao} de ${nomeCliente(c.orcamento.clienteId)}: recebido.`);
  };

  return (
    <div>
      <p className="mb-3 text-[12.5px] text-text-muted">
        Parcelas e cobranças recorrentes criadas no detalhe da Agenda (&quot;Plano de pagamento&quot;): atrasadas e as que vencem nos próximos 30 dias.
        {lista.length > 0 && (
          <>
            {" "}Total: <b className="text-text">{$(soma(lista))}</b>
            {atrasadas.length > 0 && <>, das quais <b className="text-danger">{$(soma(atrasadas))}</b> atrasadas</>}.
          </>
        )}
      </p>
      <Card className="p-0 md:p-2">
        {lista.length === 0 ? (
          <EmptyState message="Nada a receber nos próximos 30 dias." />
        ) : (
          <ul className="divide-y divide-border">
            {lista.map((c) => (
              <li key={`${c.orcamento.id}-${c.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-3">
                <div className="w-[84px] shrink-0 text-[13px] font-semibold text-text">{formatDateBR(c.vencimento)}</div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13.5px] font-semibold text-text">{nomeCliente(c.orcamento.clienteId)}</div>
                  <div className="truncate text-[12px] text-text-muted">{c.descricao} · {formatarNumeroOrcamento(c.orcamento.numero)}</div>
                </div>
                <span className="text-[13px] font-semibold text-text">{$(c.valor, c.orcamento.moeda || empresaAtiva.moeda)}</span>
                <Badge tone={c.situacao === "atrasada" ? "red" : c.situacao === "vence_hoje" ? "amber" : "gray"}>
                  {c.situacao === "atrasada" ? "Atrasada" : c.situacao === "vence_hoje" ? "Vence hoje" : "A vencer"}
                </Badge>
                <Button size="sm" variant="secondary" onClick={() => receber(c)}>
                  <Check className="h-3.5 w-3.5" strokeWidth={2} /> Recebi
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
