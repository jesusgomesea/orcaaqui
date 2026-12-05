"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CalendarClock, Plus, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { aplicarModelo, dataDoDia, diaDe, diasDoCronograma, horarioValido, ordenarCronograma, removerDia } from "@/lib/cronograma";
import { uuid } from "@/lib/helpers";
import type { Agendamento, ItemCronograma } from "@/lib/tipos";

const botaoIcone =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-2 hover:text-danger cursor-pointer";

/**
 * Cronograma do trabalho, no detalhe da Agenda (só o prestador vê).
 * Começa de um modelo de Empresa → "Modelos de cronograma", com os horários
 * calculados a partir do horário de início do serviço, e se ajusta à mão.
 */
/** "ter., 15/12" — o dia da semana ajuda a ver fim de semana numa obra. */
function rotuloData(data: string) {
  if (!data) return "";
  return new Date(`${data}T00:00:00`).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });
}

export function CronogramaEvento({ agendamento, horarioInicio, dataServico }: { agendamento: Agendamento; horarioInicio: string; dataServico: string }) {
  const { empresaAtiva, updateAgendamento } = useStore();
  const modelos = empresaAtiva.config.modelosCronograma;
  const itens = agendamento.cronograma ?? [];
  const [modeloId, setModeloId] = useState(modelos[0]?.id ?? "");
  const modelo = modelos.find((m) => m.id === modeloId) ?? modelos[0];

  const gravar = (alterar: (lista: ItemCronograma[]) => ItemCronograma[]) =>
    updateAgendamento(agendamento.id, (a) => ({ ...a, cronograma: alterar(a.cronograma ?? []) }));
  const dias = diasDoCronograma(itens);
  const variosDias = dias.length > 1;
  const novoMomento = (dia: number): ItemCronograma => ({ id: uuid(), horario: "", titulo: "", ...(dia > 1 ? { dia } : {}) });
  // Sem nada ainda, "Adicionar dia" já abre o dia 1 e o dia 2.
  const adicionarDia = () => gravar((l) => (l.length ? [...l, novoMomento(Math.max(...diasDoCronograma(l)) + 1)] : [novoMomento(1), novoMomento(2)]));
  const mudarItem = (id: string, patch: Partial<ItemCronograma>) => gravar((l) => l.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const aplicar = () => {
    if (!modelo) return;
    if (itens.length && !confirm(`Trocar o cronograma atual pelo modelo "${modelo.nome}"?`)) return;
    gravar(() => aplicarModelo(modelo, horarioInicio));
    toast.success(horarioValido(horarioInicio) ? `Modelo "${modelo.nome}" aplicado a partir das ${horarioInicio}.` : `Modelo "${modelo.nome}" aplicado. Preencha o horário de início para calcular os horários.`);
  };

  return (
    <section className="mb-4 rounded-2xl border border-border p-3.5 text-[13px]">
      <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-text">
        <CalendarClock className="h-4 w-4 text-text-muted" strokeWidth={1.8} /> Cronograma
      </div>
      {itens.length === 0 && (
        <p className="mb-2 text-[12.5px] text-text-muted">
          Nenhum momento ainda. Use um modelo ou adicione à mão os momentos (ex.: montagem, início, intervalo, entrega). Para obra ou curso, adicione dias.
        </p>
      )}

      <div className="space-y-3">
        {dias.map((dia) => (
          <div key={dia}>
            {variosDias && (
              <div className="mb-1.5 flex items-center justify-between gap-2 border-b border-border pb-1">
                <span className="font-semibold text-text">
                  Dia {dia}
                  {dataDoDia(dataServico, dia) && <span className="font-normal text-text-muted"> · {rotuloData(dataDoDia(dataServico, dia))}</span>}
                </span>
                <span className="flex items-center gap-1">
                  <Button type="button" variant="ghost" size="sm" onClick={() => gravar((l) => [...l, novoMomento(dia)])}>
                    <Plus className="h-3.5 w-3.5" strokeWidth={2} /> Momento
                  </Button>
                  <button
                    type="button"
                    className={botaoIcone}
                    aria-label={`Remover o dia ${dia}`}
                    onClick={() => confirm(`Remover o dia ${dia} e os momentos dele? Os dias seguintes sobem uma posição.`) && gravar((l) => removerDia(l, dia))}
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                  </button>
                </span>
              </div>
            )}
            <ul className="space-y-2">
              {itens.filter((i) => diaDe(i) === dia).map((i) => (
                <li key={i.id} className="flex items-start gap-2">
                  <Input
                    type="time"
                    className="w-[6.5rem] shrink-0"
                    aria-label="Horário"
                    value={i.horario}
                    onChange={(e) => mudarItem(i.id, { horario: e.target.value })}
                    onBlur={() => gravar(ordenarCronograma)}
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Input aria-label="Momento" placeholder="Ex: Início do serviço" value={i.titulo} onChange={(e) => mudarItem(i.id, { titulo: e.target.value })} />
                    <Input
                      aria-label="Detalhes"
                      placeholder="Detalhes (opcional)"
                      className="text-[13px]"
                      value={i.descricao ?? ""}
                      onChange={(e) => mudarItem(i.id, { descricao: e.target.value || undefined })}
                    />
                  </div>
                  <button type="button" className={botaoIcone} aria-label={`Remover ${i.titulo || "momento"}`} onClick={() => gravar((l) => l.filter((x) => x.id !== i.id))}>
                    <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {!variosDias && (
          <Button type="button" variant="secondary" size="sm" onClick={() => gravar((l) => [...l, novoMomento(dias[0] ?? 1)])}>
            <Plus className="h-3.5 w-3.5" strokeWidth={2} /> Adicionar momento
          </Button>
        )}
        <Button type="button" variant="secondary" size="sm" onClick={adicionarDia} title="Para trabalhos de vários dias, como obra ou curso">
          <Plus className="h-3.5 w-3.5" strokeWidth={2} /> Adicionar dia
        </Button>
        {modelos.length > 0 && (
          <div className="flex items-center gap-2">
            <Select value={modelo?.id ?? ""} onValueChange={setModeloId}>
              <SelectTrigger className="w-40" aria-label="Modelo de cronograma"><SelectValue /></SelectTrigger>
              <SelectContent>{modelos.map((m) => <SelectItem key={m.id} value={m.id}>{m.nome}</SelectItem>)}</SelectContent>
            </Select>
            <Button type="button" variant="secondary" size="sm" onClick={aplicar}>Usar modelo</Button>
          </div>
        )}
      </div>
      <p className="mt-2 text-[11.5px] text-text-muted">
        {horarioValido(horarioInicio)
          ? `Os modelos calculam os horários a partir do início (${horarioInicio})${variosDias ? ", e os dias a partir da data do serviço" : ""}.`
          : "Preencha o horário acima para o modelo calcular os horários."}{" "}
        Modelos em Empresa → Orçamento e agenda.
      </p>
    </section>
  );
}
