"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { diaDe, diasDoCronograma, formatarDeslocamento, lerDeslocamento, modelosCronogramaPadrao, removerDia } from "@/lib/cronograma";
import { uuid } from "@/lib/helpers";
import type { ItemModeloCronograma, ModeloCronograma } from "@/lib/tipos";

const botaoIcone =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-2 hover:text-danger cursor-pointer";

/** Dia a dia; dentro do dia, por deslocamento a partir do início, e sem horário no fim. */
const ordenar = (itens: ItemModeloCronograma[]) =>
  [...itens].sort((a, b) => diaDe(a) - diaDe(b) || (a.minutos ?? Infinity) - (b.minutos ?? Infinity));
const novoMomento = (dia: number): ItemModeloCronograma => ({ id: uuid(), minutos: null, titulo: "", ...(dia > 1 ? { dia } : {}) });

/** Campo "quando": guarda o texto enquanto digita e só grava ao sair do campo. */
function CampoQuando({ minutos, onChange }: { minutos: number | null; onChange: (m: number | null) => void }) {
  const mostrar = (m: number | null) => (m === null ? "" : m === 0 ? "0" : formatarDeslocamento(m));
  const [texto, setTexto] = useState(mostrar(minutos));
  const [anterior, setAnterior] = useState(minutos);
  if (anterior !== minutos) {
    setAnterior(minutos);
    setTexto(mostrar(minutos));
  }
  return (
    <Input
      className="w-[5.5rem] shrink-0"
      aria-label="Quando, em relação ao início"
      placeholder="—"
      value={texto}
      onChange={(e) => setTexto(e.target.value)}
      onBlur={() => {
        const lido = lerDeslocamento(texto);
        if (lido === undefined) {
          toast.error(`"${texto}" não é um horário relativo. Use, por exemplo, -2h, +45min, +1h30 ou 0.`);
          setTexto(mostrar(minutos));
          return;
        }
        setTexto(mostrar(lido));
        if (lido !== minutos) onChange(lido);
      }}
    />
  );
}

/**
 * Modelos de cronograma por tipo de trabalho (`config.modelosCronograma`), usados
 * no detalhe da Agenda. Os horários são relativos ao início do serviço.
 */
export function ModelosCronograma() {
  const { empresaAtiva, updateConfig } = useStore();
  const modelos = empresaAtiva.config.modelosCronograma;

  const setModelos = (lista: ModeloCronograma[]) => updateConfig({ modelosCronograma: lista });
  const mudarModelo = (id: string, alterar: (m: ModeloCronograma) => ModeloCronograma) =>
    setModelos(modelos.map((m) => (m.id === id ? alterar(m) : m)));
  const mudarItem = (modeloId: string, itemId: string, patch: Partial<ItemModeloCronograma>, reordenar = false) =>
    mudarModelo(modeloId, (m) => {
      const itens = m.itens.map((i) => (i.id === itemId ? { ...i, ...patch } : i));
      return { ...m, itens: reordenar ? ordenar(itens) : itens };
    });

  return (
    <div className="mt-5">
      <div className="mb-1.5 text-[13px] font-semibold text-text">Modelos de cronograma</div>
      <p className="mb-2 text-[12px] text-text-muted">
        Usados no detalhe da Agenda para montar o cronograma de cada trabalho — evento, atendimento no local, instalação, aula, o que for. O horário de cada momento é relativo ao início do
        serviço: <strong>-2h</strong> (duas horas antes), <strong>0</strong> (no início), <strong>+45min</strong>, <strong>+1h30</strong>. Em branco = sem horário. Para obra ou curso, use "Adicionar dia": cada dia conta a partir da data do serviço, com o mesmo horário de início.
      </p>
      {modelos.length === 0 && <p className="mb-2 text-[12.5px] text-text-muted">Nenhum modelo.</p>}

      <div className="space-y-2">
        {modelos.map((m) => (
          <details key={m.id} className="rounded-2xl border border-border p-3">
            <summary className="cursor-pointer text-[13px] font-semibold text-text">
              {m.nome || "Sem nome"}{" "}
              <span className="font-normal text-text-muted">
                · {diasDoCronograma(m.itens).length > 1 ? `${diasDoCronograma(m.itens).length} dias, ` : ""}{m.itens.length} momento(s)
              </span>
            </summary>
            <div className="mt-3 space-y-2">
              <div className="flex items-center gap-2">
                <Input aria-label="Nome do modelo" value={m.nome} placeholder="Ex: Instalação, Aula, Aniversário" onChange={(e) => mudarModelo(m.id, (x) => ({ ...x, nome: e.target.value }))} />
                <button
                  type="button"
                  className={botaoIcone}
                  aria-label={`Remover o modelo ${m.nome}`}
                  onClick={() => confirm(`Remover o modelo "${m.nome}"? Os cronogramas já montados na Agenda continuam.`) && setModelos(modelos.filter((x) => x.id !== m.id))}
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                </button>
              </div>
              {diasDoCronograma(m.itens).map((dia, _k, dias) => (
                <div key={dia} className="space-y-2">
                  {dias.length > 1 && (
                    <div className="flex items-center justify-between gap-2 border-b border-border pb-1 pt-1 text-[12.5px] font-semibold text-text">
                      Dia {dia}
                      <button
                        type="button"
                        className={botaoIcone}
                        aria-label={`Remover o dia ${dia} do modelo`}
                        onClick={() => mudarModelo(m.id, (x) => ({ ...x, itens: removerDia(x.itens, dia) }))}
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                      </button>
                    </div>
                  )}
                  {m.itens.filter((i) => diaDe(i) === dia).map((i) => (
                    <div key={i.id} className="flex items-center gap-2">
                      <CampoQuando minutos={i.minutos} onChange={(min) => mudarItem(m.id, i.id, { minutos: min }, true)} />
                      <Input aria-label="Momento" placeholder="Ex: Início do serviço" value={i.titulo} onChange={(e) => mudarItem(m.id, i.id, { titulo: e.target.value })} />
                      <button
                        type="button"
                        className={botaoIcone}
                        aria-label={`Remover ${i.titulo || "momento"}`}
                        onClick={() => mudarModelo(m.id, (x) => ({ ...x, itens: x.itens.filter((y) => y.id !== i.id) }))}
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                      </button>
                    </div>
                  ))}
                  <Button type="button" variant="ghost" size="sm" onClick={() => mudarModelo(m.id, (x) => ({ ...x, itens: ordenar([...x.itens, novoMomento(dia)]) }))}>
                    <Plus className="h-3.5 w-3.5" strokeWidth={2} /> Adicionar momento{dias.length > 1 ? ` no dia ${dia}` : ""}
                  </Button>
                </div>
              ))}
              {m.itens.length === 0 && (
                <Button type="button" variant="ghost" size="sm" onClick={() => mudarModelo(m.id, (x) => ({ ...x, itens: [novoMomento(1)] }))}>
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} /> Adicionar momento
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                title="Para trabalhos de vários dias, como obra ou curso"
                onClick={() =>
                  mudarModelo(m.id, (x) => ({
                    ...x,
                    itens: x.itens.length ? [...x.itens, novoMomento(Math.max(...diasDoCronograma(x.itens)) + 1)] : [novoMomento(1), novoMomento(2)],
                  }))
                }
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} /> Adicionar dia
              </Button>
            </div>
          </details>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => setModelos([...modelos, { id: uuid(), nome: "Novo modelo", itens: [] }])}>
          <Plus className="h-3.5 w-3.5" strokeWidth={2} /> Adicionar modelo
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            const exemplos = modelosCronogramaPadrao().filter((p) => !modelos.some((m) => m.id === p.id));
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
