"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Check, MessageCircle, Trash2, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { custoEquipe, escalaPaga, mensagemParaEquipe, saidaDaEscala } from "@/lib/equipe";
import { linkWhatsApp } from "@/lib/gerador";
import { formatMoney, todayStr, uuid } from "@/lib/helpers";
import type { Agendamento, EscalaEquipe, Orcamento } from "@/lib/tipos";

const botaoIcone =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-2 hover:text-danger cursor-pointer";

/** Equipe escalada no trabalho (detalhe da Agenda). Pagar cria uma saída ligada ao orçamento. */
export function EquipeTrabalho({ agendamento: a, orcamento: o }: { agendamento: Agendamento; orcamento: Orcamento | undefined }) {
  const { empresaAtiva, updateAgendamento, addSaida, removeSaida } = useStore();
  const membros = empresaAtiva.equipe;
  const escala = a.equipe ?? [];
  const moeda = empresaAtiva.moeda;
  const $ = (v: number) => formatMoney(v, moeda);
  const [membroId, setMembroId] = useState("");
  const custo = custoEquipe(a, empresaAtiva.saidas);

  const gravar = (alterar: (l: EscalaEquipe[]) => EscalaEquipe[]) => updateAgendamento(a.id, (x) => ({ ...x, equipe: alterar(x.equipe ?? []) }));
  const membro = (id: string) => membros.find((m) => m.id === id);

  const escalar = (id: string) => {
    const m = membro(id);
    if (!m) return;
    gravar((l) => [...l, { id: uuid(), membroId: m.id, funcao: m.funcao, valor: m.valorPadrao ?? 0 }]);
    setMembroId("");
  };

  const pagar = (e: EscalaEquipe) => {
    if (!o) { toast.error("O orçamento deste trabalho foi removido."); return; }
    if (!(e.valor > 0)) { toast.error("Informe o valor antes de marcar como pago."); return; }
    const { id: _id, ...saida } = saidaDaEscala(e, membro(e.membroId), o.id, todayStr());
    const nova = addSaida(saida);
    gravar((l) => l.map((x) => (x.id === e.id ? { ...x, saidaId: nova.id } : x)));
    toast.success(`Pagamento de ${$(e.valor)} registrado nas saídas do trabalho.`);
  };

  const desfazer = (e: EscalaEquipe) => {
    if (!e.saidaId || !confirm("Desfazer o pagamento? A saída registrada será excluída.")) return;
    removeSaida(e.saidaId);
    gravar((l) => l.map((x) => (x.id === e.id ? { ...x, saidaId: undefined } : x)));
  };

  const enviar = (e: EscalaEquipe) => {
    const m = membro(e.membroId);
    if (!m?.telefone) { toast.error("Cadastre o WhatsApp dessa pessoa em Empresa → Equipe e freelancers."); return; }
    window.open(linkWhatsApp(m.telefone, mensagemParaEquipe(e, m, a, o, moeda, empresaAtiva.nome)), "_blank", "noopener,noreferrer");
  };

  return (
    <section className="mb-4 rounded-2xl border border-border p-3.5 text-[13px]">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-semibold text-text">
          <Users className="h-4 w-4 text-text-muted" strokeWidth={1.8} /> Equipe
        </span>
        {escala.length > 0 && (
          <span className="text-[12px] text-text-muted">
            {$(custo.total)}{custo.aPagar > 0 ? <> · <b className="text-text">{$(custo.aPagar)} a pagar</b></> : " · tudo pago"}
          </span>
        )}
      </div>

      {membros.length === 0 ? (
        <p className="text-[12.5px] text-text-muted">
          Cadastre sua equipe e seus freelancers em{" "}
          <Link href="/empresa" className="text-primary-texto hover:underline">Empresa → Equipe e freelancers</Link> para escalar aqui.
        </p>
      ) : (
        <>
          <ul className="divide-y divide-border">
            {escala.map((e) => {
              const m = membro(e.membroId);
              const paga = escalaPaga(e, empresaAtiva.saidas);
              return (
                <li key={e.id} className="flex flex-wrap items-center gap-2 py-2">
                  <div className="min-w-[8rem] flex-1">
                    <div className="font-semibold text-text">{m?.nome ?? "(removido da equipe)"}</div>
                    <Input
                      className="mt-1"
                      aria-label="Função neste trabalho"
                      placeholder="Função"
                      value={e.funcao}
                      onChange={(ev) => gravar((l) => l.map((x) => (x.id === e.id ? { ...x, funcao: ev.target.value } : x)))}
                    />
                  </div>
                  <Input
                    className="w-24 sm:w-28"
                    type="number"
                    min="0"
                    step="0.01"
                    aria-label="Valor"
                    disabled={paga}
                    value={e.valor || ""}
                    placeholder="0"
                    onChange={(ev) => gravar((l) => l.map((x) => (x.id === e.id ? { ...x, valor: Math.max(0, Number(ev.target.value) || 0) } : x)))}
                  />
                  {paga ? (
                    <button type="button" onClick={() => desfazer(e)} title="Desfazer o pagamento" className="cursor-pointer">
                      <Badge tone="green">Pago</Badge>
                    </button>
                  ) : (
                    <Button size="sm" variant="secondary" onClick={() => pagar(e)}>
                      <Check className="h-3.5 w-3.5" strokeWidth={2} /> Paguei
                    </Button>
                  )}
                  <Button size="sm" variant="secondary" onClick={() => enviar(e)} title="Envia data, local, função, valor e cronograma pelo WhatsApp">
                    <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.8} /> Enviar
                  </Button>
                  <button
                    type="button"
                    className={botaoIcone}
                    aria-label={`Tirar ${m?.nome ?? "pessoa"} do trabalho`}
                    onClick={() => confirm(paga ? "Tirar do trabalho? O pagamento continua nas saídas." : "Tirar do trabalho?") && gravar((l) => l.filter((x) => x.id !== e.id))}
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-2 flex gap-2">
            <Select value={membroId} onValueChange={escalar}>
              <SelectTrigger className="w-full sm:w-72" aria-label="Escalar alguém"><SelectValue placeholder="+ Escalar alguém da equipe" /></SelectTrigger>
              <SelectContent>
                {membros.map((m) => <SelectItem key={m.id} value={m.id}>{m.nome || "Sem nome"}{m.funcao ? ` · ${m.funcao}` : ""}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </>
      )}
    </section>
  );
}
