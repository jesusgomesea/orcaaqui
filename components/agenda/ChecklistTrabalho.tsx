"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ListChecks, Plus, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { aplicarModeloChecklist, progressoChecklist } from "@/lib/checklist";
import { uuid } from "@/lib/helpers";
import type { Agendamento, ItemChecklist } from "@/lib/tipos";

const botaoIcone =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-2 hover:text-danger cursor-pointer";

/** Checklist do trabalho no detalhe da Agenda (só o prestador vê). */
export function ChecklistTrabalho({ agendamento }: { agendamento: Agendamento }) {
  const { empresaAtiva, updateAgendamento } = useStore();
  const modelos = empresaAtiva.config.modelosChecklist;
  const itens = agendamento.checklist ?? [];
  const [novo, setNovo] = useState("");
  const [modeloId, setModeloId] = useState(modelos[0]?.id ?? "");
  const modelo = modelos.find((m) => m.id === modeloId) ?? modelos[0];
  const { feitos, total } = progressoChecklist(itens);

  const gravar = (alterar: (l: ItemChecklist[]) => ItemChecklist[]) =>
    updateAgendamento(agendamento.id, (a) => ({ ...a, checklist: alterar(a.checklist ?? []) }));

  const adicionar = () => {
    const texto = novo.trim();
    if (!texto) return;
    gravar((l) => [...l, { id: uuid(), texto, feito: false }]);
    setNovo("");
  };

  return (
    <section className="mb-4 rounded-2xl border border-border p-3.5 text-[13px]">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-semibold text-text">
          <ListChecks className="h-4 w-4 text-text-muted" strokeWidth={1.8} /> Checklist
        </span>
        {total > 0 && <span className={cn("text-[12px]", feitos === total ? "text-success" : "text-text-muted")}>{feitos}/{total} feitos</span>}
      </div>
      {total > 0 && (
        <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
          <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${(feitos / total) * 100}%` }} />
        </div>
      )}
      {itens.length === 0 && <p className="mb-2 text-[12.5px] text-text-muted">Nada na lista. Use um modelo ou escreva o que precisa levar ou conferir.</p>}

      <ul className="space-y-0.5">
        {itens.map((i) => (
          <li key={i.id} className="flex items-center gap-2">
            <label className="flex min-h-9 min-w-0 flex-1 cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                className="h-4.5 w-4.5 shrink-0 accent-[var(--primary)]"
                checked={i.feito}
                onChange={(e) => gravar((l) => l.map((x) => (x.id === i.id ? { ...x, feito: e.target.checked } : x)))}
              />
              <span className={cn("min-w-0 break-words", i.feito ? "text-text-muted line-through" : "text-text")}>{i.texto}</span>
            </label>
            <button type="button" className={botaoIcone} aria-label={`Remover ${i.texto}`} onClick={() => gravar((l) => l.filter((x) => x.id !== i.id))}>
              <Trash2 className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </li>
        ))}
      </ul>

      <form
        className="mt-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          adicionar();
        }}
      >
        <Input placeholder="Ex: Levar extensão de 10 m" value={novo} onChange={(e) => setNovo(e.target.value)} aria-label="Novo item do checklist" />
        <Button type="submit" variant="secondary" size="icon" aria-label="Adicionar item">
          <Plus className="h-4 w-4" />
        </Button>
      </form>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        {modelos.length > 0 && (
          <>
            <Select value={modelo?.id ?? ""} onValueChange={setModeloId}>
              <SelectTrigger className="w-52" aria-label="Modelo de checklist"><SelectValue /></SelectTrigger>
              <SelectContent>{modelos.map((m) => <SelectItem key={m.id} value={m.id}>{m.nome}</SelectItem>)}</SelectContent>
            </Select>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                if (!modelo) return;
                const antes = itens.length;
                gravar((l) => aplicarModeloChecklist(l, modelo));
                const somados = aplicarModeloChecklist(itens, modelo).length - antes;
                toast.success(somados ? `${somados} item(ns) de "${modelo.nome}" na lista.` : "Os itens desse modelo já estão na lista.");
              }}
            >
              Somar modelo
            </Button>
          </>
        )}
        {feitos > 0 && (
          <Button type="button" variant="ghost" size="sm" onClick={() => gravar((l) => l.map((x) => ({ ...x, feito: false })))}>
            Desmarcar tudo
          </Button>
        )}
      </div>
    </section>
  );
}
