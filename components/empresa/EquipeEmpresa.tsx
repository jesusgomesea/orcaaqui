"use client";

import { Plus, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { uuid } from "@/lib/helpers";
import type { MembroEquipe } from "@/lib/tipos";

const botaoIcone =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-2 hover:text-danger cursor-pointer";

/** Cadastro da equipe e dos freelancers (`empresa.equipe`), escalados nos trabalhos da Agenda. */
export function EquipeEmpresa() {
  const { empresaAtiva, updateEmpresaAtiva } = useStore();
  const equipe = empresaAtiva.equipe;
  const set = (lista: MembroEquipe[]) => updateEmpresaAtiva({ equipe: lista });
  const mudar = (id: string, patch: Partial<MembroEquipe>) => set(equipe.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  const escalado = (id: string) => empresaAtiva.agendamentos.some((a) => a.equipe?.some((e) => e.membroId === id));

  return (
    <Card className="mb-5">
      <fieldset>
        <legend className="mb-3 px-1 text-xs font-semibold uppercase tracking-wide text-text-muted">Equipe e freelancers</legend>
        <p className="mb-3 text-[12px] text-text-muted">
          Quem você chama para trabalhar com você. No detalhe de cada trabalho da Agenda, escale a pessoa, envie os detalhes pelo WhatsApp e marque quando pagar — o pagamento entra como saída do trabalho.
        </p>
        {equipe.length === 0 && <p className="mb-2 text-[12.5px] text-text-muted">Ninguém cadastrado.</p>}
        <div className="space-y-3">
          {equipe.map((m) => (
            <div key={m.id} className="grid grid-cols-2 gap-2 rounded-2xl border border-border p-3 sm:grid-cols-[1.4fr_1fr_1fr_7rem_auto] sm:items-end">
              <div className="col-span-2 sm:col-span-1"><Label>Nome</Label><Input value={m.nome} onChange={(e) => mudar(m.id, { nome: e.target.value })} /></div>
              <div><Label>Função</Label><Input value={m.funcao} placeholder="Ex: Assistente" onChange={(e) => mudar(m.id, { funcao: e.target.value })} /></div>
              <div><Label>WhatsApp</Label><Input value={m.telefone} inputMode="tel" placeholder="(86) 99999-8888" onChange={(e) => mudar(m.id, { telefone: e.target.value })} /></div>
              <div>
                <Label>Valor padrão</Label>
                <Input type="number" min="0" step="0.01" value={m.valorPadrao ?? ""} placeholder="0" onChange={(e) => mudar(m.id, { valorPadrao: e.target.value === "" ? undefined : Math.max(0, Number(e.target.value) || 0) })} />
              </div>
              <button
                type="button"
                className={botaoIcone}
                aria-label={`Remover ${m.nome || "pessoa"}`}
                onClick={() => {
                  const aviso = escalado(m.id) ? ` ${m.nome} está escalado(a) em trabalhos; lá vai aparecer como "removido(a)".` : "";
                  if (confirm(`Remover ${m.nome || "esta pessoa"} da equipe?${aviso}`)) set(equipe.filter((x) => x.id !== m.id));
                }}
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.8} />
              </button>
            </div>
          ))}
        </div>
        <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => set([...equipe, { id: uuid(), nome: "", telefone: "", funcao: "" }])}>
          <Plus className="h-3.5 w-3.5" strokeWidth={2} /> Adicionar pessoa
        </Button>
      </fieldset>
    </Card>
  );
}
