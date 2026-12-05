"use client";

import { useStore } from "@/lib/store";
import { Input, Label } from "@/components/ui/input";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { normalizarChavePix, TIPOS_CHAVE_PIX } from "@/lib/pix";
import type { PixEmpresa, TipoChavePix } from "@/lib/tipos";

/**
 * Chave Pix da empresa (`empresa.pix`): com ela o orçamento em PDF traz o "Pix
 * copia e cola" e a Agenda cobra sinal e restante pelo WhatsApp.
 */
export function PixEmpresaCampos() {
  const { empresaAtiva, updateEmpresaAtiva } = useStore();
  const pix: PixEmpresa = empresaAtiva.pix ?? { tipo: "cpf", chave: "", nome: "", cidade: "" };
  const set = (patch: Partial<PixEmpresa>) => {
    const novo = { ...pix, ...patch };
    // Sem chave, nada de Pix (o campo some do estado).
    updateEmpresaAtiva({ pix: novo.chave.trim() || novo.nome.trim() || novo.cidade.trim() ? novo : undefined });
  };
  const tipo = TIPOS_CHAVE_PIX.find((t) => t.valor === pix.tipo) ?? TIPOS_CHAVE_PIX[0];
  const invalida = pix.chave.trim() !== "" && !normalizarChavePix(pix.tipo, pix.chave);

  return (
    <div className="mb-3 rounded-2xl border border-border p-3.5">
      <div className="mb-1 text-[13px] font-semibold text-text">Pix copia e cola</div>
      <p className="mb-3 text-[12px] text-text-muted">
        Com a chave preenchida, o orçamento em PDF traz o código &quot;Pix copia e cola&quot; e a Agenda envia a cobrança do sinal e do restante já com o valor. Gratuito, sem ligar ao banco.
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[11rem_1fr]">
        <div>
          <Label>Tipo de chave</Label>
          <Select value={pix.tipo} onValueChange={(v) => set({ tipo: v as TipoChavePix })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{TIPOS_CHAVE_PIX.map((t) => <SelectItem key={t.valor} value={t.valor}>{t.rotulo}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Chave Pix</Label>
          <Input value={pix.chave} placeholder={tipo.exemplo} onChange={(e) => set({ chave: e.target.value })} aria-invalid={invalida} />
          {invalida && <p className="mt-1 text-[11.5px] text-danger">Essa chave não parece um(a) {tipo.rotulo.toLowerCase()} válido(a).</p>}
        </div>
        <div>
          <Label>Cidade</Label>
          <Input value={pix.cidade} placeholder="Ex: Teresina" onChange={(e) => set({ cidade: e.target.value })} />
        </div>
        <div>
          <Label>Nome do recebedor (opcional)</Label>
          <Input value={pix.nome} placeholder={empresaAtiva.nome || "Nome como está no banco"} onChange={(e) => set({ nome: e.target.value })} />
        </div>
      </div>
    </div>
  );
}
