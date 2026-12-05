"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { indicadores, periodoDe, PERIODOS, type ChavePeriodo } from "@/lib/relatorios";
import { formatMoney, todayStr } from "@/lib/helpers";

function Numero({ rotulo, valor, detalhe }: { rotulo: string; valor: string; detalhe?: string }) {
  return (
    <Card className="p-3.5 sm:p-5">
      <div className="text-[11.5px] font-medium text-text-muted sm:text-[12px]">{rotulo}</div>
      <div className="truncate text-[17px] font-bold text-text sm:text-[19px]">{valor}</div>
      {detalhe && <div className="mt-0.5 text-[11.5px] text-text-muted">{detalhe}</div>}
    </Card>
  );
}

/** Aba "Relatórios" do Financeiro: conversão, ticket médio, mais vendidos e clientes que voltam. */
export function Relatorios() {
  const { empresaAtiva } = useStore();
  const [chave, setChave] = useState<ChavePeriodo>("3m");
  const hoje = todayStr();
  const r = indicadores(empresaAtiva, periodoDe(chave, hoje), hoje);
  const $ = (v: number) => formatMoney(v, empresaAtiva.moeda);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Select value={chave} onValueChange={(v) => setChave(v as ChavePeriodo)}>
          <SelectTrigger className="w-52" aria-label="Período"><SelectValue /></SelectTrigger>
          <SelectContent>{PERIODOS.map((p) => <SelectItem key={p.valor} value={p.valor}>{p.rotulo}</SelectItem>)}</SelectContent>
        </Select>
        <span className="text-[12px] text-text-muted">Pela data de cada orçamento; rascunhos não contam.</span>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <Numero rotulo="Orçamentos enviados" valor={String(r.orcamentos)} detalhe={`${r.aprovados} aprovados · ${r.recusados} recusados · ${r.emAberto} em aberto`} />
        <Numero rotulo="Taxa de conversão" valor={r.conversao === null ? "—" : `${String(r.conversao).replace(".", ",")}%`} detalhe="aprovados ÷ enviados" />
        <Numero rotulo="Total aprovado" valor={$(r.aprovadoTotal)} detalhe={`${r.clientesAtendidos} cliente(s)`} />
        <Numero rotulo="Ticket médio" valor={r.ticketMedio === null ? "—" : $(r.ticketMedio)} detalhe="por orçamento aprovado" />
      </div>
      {r.outraMoeda > 0 && <p className="-mt-2 mb-4 text-[12px] text-text-muted">{r.outraMoeda} orçamento(s) em outra moeda ficaram fora dos totais.</p>}

      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        <Card>
          <div className="mb-2 text-[13.5px] font-semibold text-text">Mais vendidos</div>
          {r.maisVendidos.length === 0 ? (
            <p className="text-[12.5px] text-text-muted">Nenhum orçamento aprovado no período.</p>
          ) : (
            <ul className="divide-y divide-border">
              {r.maisVendidos.map((i, k) => (
                <li key={i.nome} className="flex items-center justify-between gap-3 py-2 text-[13px]">
                  <span className="min-w-0 truncate text-text"><span className="text-text-muted">{k + 1}.</span> {i.nome}</span>
                  <span className="shrink-0 text-right text-text">
                    {$(i.valor)} <span className="text-text-muted">· {String(i.quantidade).replace(".", ",")} un.</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <div className="mb-2 text-[13.5px] font-semibold text-text">Clientes que voltaram</div>
          {r.clientesRecorrentes.length === 0 ? (
            <p className="text-[12.5px] text-text-muted">Nenhum cliente do período tem mais de um orçamento aprovado.</p>
          ) : (
            <ul className="divide-y divide-border">
              {r.clientesRecorrentes.map((c) => (
                <li key={c.nome} className="flex items-center justify-between gap-3 py-2 text-[13px]">
                  <span className="min-w-0 truncate text-text">{c.nome}</span>
                  <span className="shrink-0 text-text-muted">{c.aprovados} aprovados</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
