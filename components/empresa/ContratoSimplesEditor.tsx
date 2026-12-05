"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import { useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { CONTRATO_SIMPLES_PADRAO, MARCADORES_CONTRATO, marcadoresDesconhecidos } from "@/lib/contratoSimples";
import type { ContratoSimples } from "@/lib/tipos";

/** Empresa → Contrato simples: modelo de texto editável, impresso a partir do detalhe da Agenda. */
export function ContratoSimplesEditor() {
  const { empresaAtiva, updateEmpresaAtiva } = useStore();
  const c: ContratoSimples = empresaAtiva.contratoSimples ?? { habilitado: false, texto: CONTRATO_SIMPLES_PADRAO, cidade: "" };
  const set = (patch: Partial<ContratoSimples>) => updateEmpresaAtiva({ contratoSimples: { ...c, ...patch } });
  const erros = c.habilitado ? marcadoresDesconhecidos(c.texto) : [];

  return (
    <Card className="mb-5">
      <fieldset>
        <legend className="mb-3 px-1 text-xs font-semibold uppercase tracking-wide text-text-muted">Contrato simples</legend>
        <label className="flex cursor-pointer items-center gap-2 text-[13px] text-text">
          <input type="checkbox" className="h-4 w-4 accent-primary" checked={c.habilitado} onChange={(e) => set({ habilitado: e.target.checked })} />
          Gerar contrato simples a partir dos trabalhos da Agenda
        </label>
        <p className="mt-1.5 text-[12px] text-text-muted">
          Um contrato curto, para qualquer ramo, preenchido com os dados da empresa, do cliente e do orçamento e impresso em PDF pelo detalhe do trabalho na Agenda.
        </p>

        {c.habilitado && (
          <div className="mt-3 space-y-3">
            <div className="flex gap-2 rounded-2xl border border-warning/40 bg-surface-2 p-3 text-[12.5px] text-text">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" strokeWidth={1.8} />
              <span>O texto padrão é só um ponto de partida, não é orientação jurídica. Revise com um advogado antes de usar e ajuste às regras do seu serviço (cancelamento, prazos, garantia).</span>
            </div>
            <div className="sm:w-72">
              <Label>Cidade (foro e assinatura)</Label>
              <Input value={c.cidade} placeholder="Ex: Teresina – PI" onChange={(e) => set({ cidade: e.target.value })} />
            </div>
            <div>
              <div className="mb-1 flex items-end justify-between gap-2">
                <Label className="mb-0">Texto do contrato</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => confirm("Voltar ao texto padrão? Suas alterações no texto serão perdidas.") && set({ texto: CONTRATO_SIMPLES_PADRAO })}
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.8} /> Restaurar padrão
                </Button>
              </div>
              <Textarea rows={16} className="font-mono text-[12.5px]" value={c.texto} onChange={(e) => set({ texto: e.target.value })} />
              {erros.length > 0 && (
                <p className="mt-1 text-[12px] text-danger">
                  Marcador(es) que não existem: {erros.map((m) => `{{${m}}}`).join(", ")}. Confira a grafia na lista abaixo.
                </p>
              )}
              <p className="mt-1.5 text-[11.5px] text-text-muted">
                Linha toda em MAIÚSCULAS vira título; parágrafos são separados por uma linha em branco; uma linha de ______ seguida do nome vira campo de assinatura. Campo sem dado sai como ______ para preencher à mão.
              </p>
            </div>
            <details className="text-[12px] text-text-muted">
              <summary className="cursor-pointer text-text">Marcadores disponíveis</summary>
              <ul className="mt-2 grid gap-x-4 gap-y-0.5 sm:grid-cols-2">
                {MARCADORES_CONTRATO.map(([chave, rotulo]) => (
                  <li key={chave}><code className="text-text">{`{{${chave}}}`}</code> — {rotulo}</li>
                ))}
              </ul>
            </details>
          </div>
        )}
      </fieldset>
    </Card>
  );
}
