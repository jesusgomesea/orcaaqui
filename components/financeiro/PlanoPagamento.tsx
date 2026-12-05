"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CalendarRange, Check, QrCode, Repeat } from "lucide-react";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label } from "@/components/ui/input";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { addDaysStr, formatDateBR, formatMoney, todayStr } from "@/lib/helpers";
import {
  cobrancasDoOrcamento,
  FREQUENCIAS,
  gerarParcelas,
  pagamentoDaCobranca,
  situacaoCobranca,
  type Cobranca,
  type SituacaoCobranca,
} from "@/lib/parcelas";
import type { FrequenciaRecorrencia, Orcamento } from "@/lib/tipos";

const SITUACAO: Record<SituacaoCobranca, { rotulo: string; tom: "green" | "red" | "amber" | "gray" }> = {
  paga: { rotulo: "Paga", tom: "green" },
  atrasada: { rotulo: "Atrasada", tom: "red" },
  vence_hoje: { rotulo: "Vence hoje", tom: "amber" },
  a_vencer: { rotulo: "A vencer", tom: "gray" },
};

/**
 * Plano de pagamento do trabalho (detalhe da Agenda): parcelas com vencimento
 * ou cobrança recorrente. "Recebi" registra o pagamento em `Orcamento.pagamentos`
 * ligado à cobrança — o mesmo lugar dos outros pagamentos.
 */
export function PlanoPagamento({
  orcamento: o,
  restante,
  total,
  moeda,
  onCobrarPix,
}: {
  orcamento: Orcamento;
  restante: number;
  total: number;
  moeda: Orcamento["moeda"];
  onCobrarPix?: (rotulo: string, valor: number) => void;
}) {
  const { updateOrcamento } = useStore();
  const hoje = todayStr();
  const $ = (v: number) => formatMoney(v, moeda);
  const [modo, setModo] = useState<"parcelas" | "recorrente" | null>(null);
  const [qtd, setQtd] = useState(3);
  const [valorParcelar, setValorParcelar] = useState<number | null>(null);
  const [primeiro, setPrimeiro] = useState(addDaysStr(hoje, 30));
  const [frequencia, setFrequencia] = useState<FrequenciaRecorrencia>("mensal");
  const [fim, setFim] = useState("");
  const [valorPeriodo, setValorPeriodo] = useState<number | null>(null);

  const temPlano = !!(o.parcelas?.length || o.recorrencia);
  // Recorrência: até 60 dias à frente, e só os 6 últimos períodos já pagos.
  const todas = cobrancasDoOrcamento(o, addDaysStr(hoje, 60));
  const pagas = todas.filter((c) => c.pagamento);
  const visiveis = o.recorrencia ? [...pagas.slice(-6), ...todas.filter((c) => !c.pagamento)] : todas;
  const ocultas = todas.length - visiveis.length;

  const receber = (c: Cobranca) => {
    updateOrcamento(o.id, { pagamentos: [...(o.pagamentos ?? []), pagamentoDaCobranca(c, hoje, "Pix")] });
    toast.success(`${c.descricao}: ${$(c.valor)} recebido.`);
  };

  const criarParcelas = () => {
    const valor = valorParcelar ?? restante;
    if (!(valor > 0)) { toast.error("Informe o valor a parcelar."); return; }
    if (!primeiro) { toast.error("Informe o primeiro vencimento."); return; }
    updateOrcamento(o.id, { parcelas: gerarParcelas(valor, qtd, primeiro, frequencia), recorrencia: undefined });
    setModo(null);
    toast.success(`${qtd} parcela(s) criada(s).`);
  };

  const criarRecorrencia = () => {
    if (!primeiro) { toast.error("Informe o primeiro vencimento."); return; }
    if (fim && fim < primeiro) { toast.error("O fim precisa ser depois do início."); return; }
    const valor = valorPeriodo ?? total;
    updateOrcamento(o.id, {
      recorrencia: { frequencia, inicio: primeiro, ...(fim ? { fim } : {}), ...(valor !== total ? { valor } : {}) },
      parcelas: undefined,
    });
    setModo(null);
    toast.success("Cobrança recorrente criada.");
  };

  return (
    <section className="mb-4 rounded-2xl border border-border p-3.5 text-[13px]">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-semibold text-text">
          {o.recorrencia ? <Repeat className="h-4 w-4 text-text-muted" strokeWidth={1.8} /> : <CalendarRange className="h-4 w-4 text-text-muted" strokeWidth={1.8} />}
          {o.recorrencia ? `Cobrança ${FREQUENCIAS.find((f) => f.valor === o.recorrencia!.frequencia)?.rotulo.toLowerCase()}` : "Plano de pagamento"}
        </span>
        {temPlano && (
          <button
            type="button"
            className="text-[12px] text-text-muted hover:text-danger cursor-pointer"
            onClick={() => confirm("Remover o plano? Os pagamentos já registrados continuam.") && updateOrcamento(o.id, { parcelas: undefined, recorrencia: undefined })}
          >
            Remover plano
          </button>
        )}
      </div>

      {!temPlano && modo === null && (
        <>
          <p className="mb-2 text-[12.5px] text-text-muted">Divida o restante em parcelas com vencimento, ou cobre todo mês/semana (aulas, manutenção, mensalidade).</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => { setModo("parcelas"); setFrequencia("mensal"); }}>
              <CalendarRange className="h-3.5 w-3.5" strokeWidth={1.8} /> Parcelar
            </Button>
            <Button size="sm" variant="secondary" onClick={() => { setModo("recorrente"); setFrequencia("mensal"); setPrimeiro(hoje); }}>
              <Repeat className="h-3.5 w-3.5" strokeWidth={1.8} /> Cobrança recorrente
            </Button>
          </div>
        </>
      )}

      {!temPlano && modo === "parcelas" && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div><Label>Valor a parcelar</Label><Input type="number" min="0" step="0.01" value={valorParcelar ?? restante} onChange={(e) => setValorParcelar(Number(e.target.value) || 0)} /></div>
          <div><Label>Parcelas</Label><Input type="number" min="1" max="60" value={qtd} onChange={(e) => setQtd(Math.max(1, Math.min(60, Math.round(Number(e.target.value) || 1))))} /></div>
          <div><Label>1º vencimento</Label><Input type="date" value={primeiro} onChange={(e) => setPrimeiro(e.target.value)} /></div>
          <div>
            <Label>A cada</Label>
            <Select value={frequencia} onValueChange={(v) => setFrequencia(v as FrequenciaRecorrencia)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{FREQUENCIAS.map((f) => <SelectItem key={f.valor} value={f.valor}>{f.rotulo}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <p className="col-span-2 text-[12px] text-text-muted sm:col-span-4">
            {qtd}× de cerca de {$((valorParcelar ?? restante) / qtd)}. O restante hoje é {$(restante)}.
          </p>
          <div className="col-span-2 flex gap-2 sm:col-span-4">
            <Button size="sm" onClick={criarParcelas}>Criar parcelas</Button>
            <Button size="sm" variant="ghost" onClick={() => setModo(null)}>Cancelar</Button>
          </div>
        </div>
      )}

      {!temPlano && modo === "recorrente" && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div>
            <Label>Frequência</Label>
            <Select value={frequencia} onValueChange={(v) => setFrequencia(v as FrequenciaRecorrencia)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{FREQUENCIAS.map((f) => <SelectItem key={f.valor} value={f.valor}>{f.rotulo}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Valor por período</Label><Input type="number" min="0" step="0.01" value={valorPeriodo ?? total} onChange={(e) => setValorPeriodo(Number(e.target.value) || 0)} /></div>
          <div><Label>1º vencimento</Label><Input type="date" value={primeiro} onChange={(e) => setPrimeiro(e.target.value)} /></div>
          <div><Label>Até (opcional)</Label><Input type="date" value={fim} onChange={(e) => setFim(e.target.value)} /></div>
          <div className="col-span-2 flex gap-2 sm:col-span-4">
            <Button size="sm" onClick={criarRecorrencia}>Criar cobrança</Button>
            <Button size="sm" variant="ghost" onClick={() => setModo(null)}>Cancelar</Button>
          </div>
        </div>
      )}

      {temPlano && (
        <>
          {ocultas > 0 && <p className="mb-1 text-[12px] text-text-muted">{ocultas} período(s) pago(s) mais antigo(s) não aparecem aqui.</p>}
          {visiveis.length === 0 && <p className="text-[12.5px] text-text-muted">A primeira cobrança vence em {formatDateBR(o.recorrencia?.inicio)}.</p>}
          <ul className="divide-y divide-border">
            {visiveis.map((c) => {
              const s = situacaoCobranca(c, hoje);
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-text">{c.descricao}</div>
                    <div className="text-[12px] text-text-muted">
                      vence {formatDateBR(c.vencimento)}
                      {c.pagamento && ` · pago em ${formatDateBR(c.pagamento.data)}`}
                    </div>
                  </div>
                  <span className="font-semibold text-text">{$(c.valor)}</span>
                  <Badge tone={SITUACAO[s].tom}>{SITUACAO[s].rotulo}</Badge>
                  {!c.pagamento && (
                    <span className="flex gap-1.5">
                      {onCobrarPix && (
                        <Button size="sm" variant="secondary" onClick={() => onCobrarPix(c.descricao.toLowerCase(), c.valor)} title="Envia o Pix copia e cola pelo WhatsApp">
                          <QrCode className="h-3.5 w-3.5" strokeWidth={1.8} /> Pix
                        </Button>
                      )}
                      <Button size="sm" variant="secondary" onClick={() => receber(c)}>
                        <Check className="h-3.5 w-3.5" strokeWidth={2} /> Recebi
                      </Button>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="mt-1.5 text-[11.5px] text-text-muted">&quot;Recebi&quot; registra o pagamento com a data de hoje, em Pix. Ele aparece em Pagamentos, logo abaixo, onde dá para remover.</p>
        </>
      )}
    </section>
  );
}
