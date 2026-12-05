"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { aplicarRamo, RAMOS, ramoPorId, textoResumoRamo } from "@/lib/ramos";

/** Seletor de ramo (Select), reaproveitado ao criar uma empresa. */
export function SeletorRamo({ value, onChange, className }: { value: string; onChange: (id: string) => void; className?: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={className} aria-label="Ramo de atividade"><SelectValue placeholder="Escolha o ramo" /></SelectTrigger>
      <SelectContent>
        {RAMOS.map((r) => (
          <SelectItem key={r.id} value={r.id}>{r.nome} — {r.exemplos}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Empresa → Ramo de atividade: aplica catálogo, etapas e modelos de exemplo do ramo (só soma). */
export function RamoAtividade() {
  const { empresaAtiva, updateEmpresaAtiva } = useStore();
  const [ramo, setRamo] = useState(empresaAtiva.config.ramo ?? "");
  const atual = ramoPorId(empresaAtiva.config.ramo);

  const aplicar = () => {
    const escolhido = ramoPorId(ramo);
    if (!escolhido) { toast.error("Escolha um ramo."); return; }
    const aviso = empresaAtiva.agendamentos.length
      ? " As etapas da Agenda ficam como estão, porque já há trabalhos agendados."
      : " As etapas da Agenda serão trocadas pelas do ramo.";
    if (!confirm(`Aplicar as sugestões de "${escolhido.nome}"? Entram serviços de exemplo e modelos que ainda não existem — nada é apagado.${aviso}`)) return;
    const { patch, resumo } = aplicarRamo(empresaAtiva, escolhido.id);
    updateEmpresaAtiva(patch);
    toast.success(textoResumoRamo(resumo));
  };

  return (
    <Card className="mb-5" id="ramo">
      <fieldset>
        <legend className="mb-3 px-1 text-xs font-semibold uppercase tracking-wide text-text-muted">Ramo de atividade</legend>
        <p className="mb-3 text-[12.5px] text-text-muted">
          Um ponto de partida para a sua área: serviços de exemplo no catálogo (com preços de exemplo — ajuste antes de enviar), etapas da Agenda, modelos de cronograma e de checklist e condições de pagamento. Tudo pode ser editado ou apagado depois.
          {atual && <> Ramo atual: <b className="text-text">{atual.nome}</b>.</>}
        </p>
        <Label>Ramo</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <SeletorRamo value={ramo} onChange={setRamo} className="w-full sm:w-96" />
          <Button type="button" variant="secondary" onClick={aplicar}>
            <Sparkles className="h-4 w-4" strokeWidth={1.8} /> Aplicar sugestões
          </Button>
        </div>
      </fieldset>
    </Card>
  );
}
