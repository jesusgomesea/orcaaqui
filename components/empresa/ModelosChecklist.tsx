"use client";

import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { modelosChecklistPadrao } from "@/lib/checklist";
import { uuid } from "@/lib/helpers";
import type { ModeloChecklist } from "@/lib/tipos";

const botaoIcone =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-2 hover:text-danger cursor-pointer";

/** Modelos de checklist (`config.modelosChecklist`), somados ao checklist de um trabalho na Agenda. */
export function ModelosChecklist() {
  const { empresaAtiva, updateConfig } = useStore();
  const modelos = empresaAtiva.config.modelosChecklist;
  const setModelos = (lista: ModeloChecklist[]) => updateConfig({ modelosChecklist: lista });
  const mudar = (id: string, alterar: (m: ModeloChecklist) => ModeloChecklist) => setModelos(modelos.map((m) => (m.id === id ? alterar(m) : m)));

  return (
    <div className="mt-5">
      <div className="mb-1.5 text-[13px] font-semibold text-text">Modelos de checklist</div>
      <p className="mb-2 text-[12px] text-text-muted">
        Listas prontas (materiais, o que conferir antes, a entrega) para somar ao checklist de cada trabalho na Agenda.
      </p>
      {modelos.length === 0 && <p className="mb-2 text-[12.5px] text-text-muted">Nenhum modelo.</p>}
      <div className="space-y-2">
        {modelos.map((m) => (
          <details key={m.id} className="rounded-2xl border border-border p-3">
            <summary className="cursor-pointer text-[13px] font-semibold text-text">
              {m.nome || "Sem nome"} <span className="font-normal text-text-muted">· {m.itens.length} item(ns)</span>
            </summary>
            <div className="mt-3 space-y-2">
              <div className="flex items-center gap-2">
                <Input aria-label="Nome do modelo" value={m.nome} placeholder="Ex: Instalação" onChange={(e) => mudar(m.id, (x) => ({ ...x, nome: e.target.value }))} />
                <button
                  type="button"
                  className={botaoIcone}
                  aria-label={`Remover o modelo ${m.nome}`}
                  onClick={() => confirm(`Remover o modelo "${m.nome}"? Os checklists já montados na Agenda continuam.`) && setModelos(modelos.filter((x) => x.id !== m.id))}
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                </button>
              </div>
              {m.itens.map((i) => (
                <div key={i.id} className="flex items-center gap-2">
                  <Input
                    aria-label="Item"
                    value={i.texto}
                    placeholder="Ex: Levar escada"
                    onChange={(e) => mudar(m.id, (x) => ({ ...x, itens: x.itens.map((y) => (y.id === i.id ? { ...y, texto: e.target.value } : y)) }))}
                  />
                  <button type="button" className={botaoIcone} aria-label={`Remover ${i.texto || "item"}`} onClick={() => mudar(m.id, (x) => ({ ...x, itens: x.itens.filter((y) => y.id !== i.id) }))}>
                    <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                  </button>
                </div>
              ))}
              <Button type="button" variant="ghost" size="sm" onClick={() => mudar(m.id, (x) => ({ ...x, itens: [...x.itens, { id: uuid(), texto: "" }] }))}>
                <Plus className="h-3.5 w-3.5" strokeWidth={2} /> Adicionar item
              </Button>
            </div>
          </details>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => setModelos([...modelos, { id: uuid(), nome: "Novo checklist", itens: [] }])}>
          <Plus className="h-3.5 w-3.5" strokeWidth={2} /> Adicionar modelo
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            const exemplos = modelosChecklistPadrao().filter((p) => !modelos.some((m) => m.id === p.id));
            if (!exemplos.length) { toast("Os modelos de exemplo já estão na lista."); return; }
            setModelos([...modelos, ...exemplos]);
            toast.success(`De volta à lista: ${exemplos.map((e) => e.nome).join(", ")}.`);
          }}
        >
          Restaurar exemplos
        </Button>
      </div>
    </div>
  );
}
