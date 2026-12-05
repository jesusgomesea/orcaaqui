"use client";

import Link from "next/link";
import { toast } from "sonner";
import { MessageCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
import { aguardandoResposta, mensagemRetorno, type Aguardando } from "@/lib/followup";
import { linkWhatsApp } from "@/lib/gerador";
import { formatarNumeroOrcamento, formatDateBR, formatMoney, todayStr } from "@/lib/helpers";

function quando(a: Aguardando) {
  const enviado = a.diasSemResposta === 0 ? "hoje" : a.diasSemResposta === 1 ? "há 1 dia" : `há ${a.diasSemResposta} dias`;
  const ultimo = a.orcamento.ultimoContato && a.orcamento.ultimoContato > a.orcamento.data ? "último retorno" : "enviado";
  const vence = a.venceEm === 0 ? "vence hoje" : a.venceEm === 1 ? "vence amanhã" : `vence ${formatDateBR(a.validoAte)}`;
  return `${ultimo} ${enviado} · ${vence}`;
}

/**
 * Painel: orçamentos enviados esperando resposta. Os que passaram do prazo de
 * retorno (Empresa → Orçamento e agenda) ganham destaque e o botão abre o
 * WhatsApp do cliente com a mensagem pronta; o retorno fica anotado no orçamento.
 */
export function AguardandoResposta() {
  const { empresaAtiva, updateOrcamento } = useStore();
  const hoje = todayStr();
  const lista = aguardandoResposta(empresaAtiva, hoje);
  const pedem = lista.filter((a) => a.pedeRetorno).length;
  const visiveis = lista.slice(0, 8);

  const pedirRetorno = (a: Aguardando) => {
    const texto = mensagemRetorno(a, empresaAtiva);
    if (a.cliente?.telefone) {
      window.open(linkWhatsApp(a.cliente.telefone, texto), "_blank", "noopener,noreferrer");
    } else {
      navigator.clipboard?.writeText(texto).catch(() => {});
      toast("Cliente sem WhatsApp cadastrado: a mensagem foi copiada.");
    }
    updateOrcamento(a.orcamento.id, { ultimoContato: hoje });
  };

  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[15px] font-bold text-text">Aguardando resposta</h2>
        {pedem > 0 && <span className="text-[12.5px] font-medium text-warning">{pedem === 1 ? "1 pede retorno" : `${pedem} pedem retorno`}</span>}
      </div>
      {visiveis.length === 0 ? (
        <EmptyState message="Nenhum orçamento enviado aguardando resposta." />
      ) : (
        <ul className="-mx-1 divide-y divide-border">
          {visiveis.map((a) => (
            <li key={a.orcamento.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1 py-2.5">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-semibold text-text">
                  {formatarNumeroOrcamento(a.orcamento.numero)} · {a.cliente?.nome || "-"}
                </div>
                <div className={cn("text-[12px]", a.pedeRetorno ? "text-warning" : "text-text-muted")}>{quando(a)}</div>
              </div>
              <div className="shrink-0 text-[13px] font-semibold text-text">{formatMoney(a.total, a.orcamento.moeda || empresaAtiva.moeda)}</div>
              <Button size="sm" variant={a.pedeRetorno ? "default" : "secondary"} onClick={() => pedirRetorno(a)} title="Abre o WhatsApp do cliente com uma mensagem pronta">
                <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.8} /> Pedir retorno
              </Button>
            </li>
          ))}
        </ul>
      )}
      {lista.length > visiveis.length && (
        <Link href="/orcamentos" className="mt-2 inline-block text-[12.5px] text-primary-texto hover:underline">
          Ver todos os {lista.length} em Orçamentos
        </Link>
      )}
    </Card>
  );
}
