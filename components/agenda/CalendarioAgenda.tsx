"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ocorrencias, porData, semanasDoMes, type OcorrenciaDia } from "@/lib/calendario";
import { formatDateBR, todayStr } from "@/lib/helpers";
import type { ItemAgenda } from "@/lib/agenda";

const DIAS_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function mudarMes(mes: string, delta: number): string {
  const total = Number(mes.slice(0, 4)) * 12 + Number(mes.slice(5, 7)) - 1 + delta;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

function rotulo(o: OcorrenciaDia) {
  return `${o.inicio ? `${o.inicio} ` : ""}${o.item.clienteNome}${o.totalDias > 1 ? ` (${o.dia}/${o.totalDias})` : ""}`;
}

/**
 * Mês em grade na Agenda. No desktop cada dia lista os trabalhos; no celular
 * mostra pontinhos e a lista do dia tocado aparece embaixo.
 */
export function CalendarioAgenda({ itens, onAbrir }: { itens: ItemAgenda[]; onAbrir: (agendamentoId: string) => void }) {
  const hoje = todayStr();
  const [mes, setMes] = useState(hoje.slice(0, 7));
  const [selecionado, setSelecionado] = useState(hoje);
  const mapa = useMemo(() => porData(ocorrencias(itens)), [itens]);
  const semanas = semanasDoMes(mes);
  const doDia = mapa.get(selecionado) ?? [];

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => setMes(mudarMes(mes, -1))} aria-label="Mês anterior">
          <ChevronLeft className="h-4 w-4" strokeWidth={1.8} />
        </Button>
        <div className="min-w-[150px] text-center text-[14px] font-semibold capitalize text-text">{new Date(`${mes}-01T00:00:00`).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</div>
        <Button variant="secondary" size="sm" onClick={() => setMes(mudarMes(mes, 1))} aria-label="Próximo mês">
          <ChevronRight className="h-4 w-4" strokeWidth={1.8} />
        </Button>
        {mes !== hoje.slice(0, 7) && (
          <Button variant="ghost" size="sm" onClick={() => { setMes(hoje.slice(0, 7)); setSelecionado(hoje); }}>Hoje</Button>
        )}
      </div>

      <Card className="p-1.5 sm:p-2.5">
        <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-text-muted">
          {DIAS_SEMANA.map((d) => <div key={d} className="py-1">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl bg-border">
          {semanas.flat().map((data) => {
            const lista = mapa.get(data) ?? [];
            const foraDoMes = data.slice(0, 7) !== mes;
            return (
              <button
                key={data}
                type="button"
                onClick={() => setSelecionado(data)}
                aria-label={`${formatDateBR(data)}: ${lista.length} trabalho(s)`}
                className={cn(
                  "flex min-h-14 flex-col items-stretch gap-0.5 bg-surface p-1 text-left align-top cursor-pointer sm:min-h-24 sm:p-1.5",
                  foraDoMes && "opacity-45",
                  selecionado === data && "ring-2 ring-inset ring-primary"
                )}
              >
                <span
                  className={cn(
                    "self-start rounded-full px-1.5 text-[11.5px] font-semibold",
                    data === hoje ? "bg-primary text-sobre-primary" : "text-text"
                  )}
                >
                  {Number(data.slice(8))}
                </span>
                {/* Celular: pontinhos. */}
                {lista.length > 0 && (
                  <span className="flex flex-wrap gap-0.5 px-1 sm:hidden">
                    {lista.slice(0, 4).map((o) => <span key={`${o.item.agendamento.id}-${o.dia}`} className="h-1.5 w-1.5 rounded-full bg-primary" />)}
                  </span>
                )}
                {/* Desktop: nomes. */}
                <span className="hidden flex-col gap-0.5 sm:flex">
                  {lista.slice(0, 3).map((o) => (
                    <span key={`${o.item.agendamento.id}-${o.dia}`} className={cn("truncate rounded-md bg-primary-tint px-1 text-[11px] text-primary-texto", o.item.situacao === "concluido" && "opacity-60")}>
                      {rotulo(o)}
                    </span>
                  ))}
                  {lista.length > 3 && <span className="px-1 text-[11px] text-text-muted">+{lista.length - 3}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      <Card className="mt-3 p-0">
        <div className="border-b border-border px-4 py-2.5 text-[13px] font-semibold text-text">{formatDateBR(selecionado)}</div>
        {doDia.length === 0 ? (
          <p className="px-4 py-3 text-[12.5px] text-text-muted">Nenhum trabalho neste dia.</p>
        ) : (
          <ul className="divide-y divide-border">
            {doDia.map((o) => (
              <li key={`${o.item.agendamento.id}-${o.dia}`}>
                <button type="button" onClick={() => onAbrir(o.item.agendamento.id)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-surface-2 cursor-pointer">
                  <span className="w-12 shrink-0 text-[12.5px] font-semibold text-text">{o.inicio || "—"}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold text-text">{o.item.clienteNome}</span>
                    <span className="block truncate text-[12px] text-text-muted">
                      {[o.totalDias > 1 ? `Dia ${o.dia} de ${o.totalDias}` : "", o.item.orcamento?.servicoContrato?.servico, o.item.local].filter(Boolean).join(" · ") || "—"}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
