import { describe, expect, test } from "vitest";
import { aplicarModeloChecklist, modelosChecklistPadrao, normalizarChecklist, normalizarModelosChecklist, progressoChecklist } from "./checklist";
import { mergeEmpresa } from "./estado";

describe("checklist", () => {
  test("aplicar modelo soma à lista sem repetir (ignora acento e caixa)", () => {
    const [antes] = modelosChecklistPadrao();
    const atual = [{ id: "x", texto: "sinal recebido", feito: true }];
    const nova = aplicarModeloChecklist(atual, antes);
    expect(nova[0]).toEqual(atual[0]);
    expect(nova.map((i) => i.texto)).not.toContain("Sinal recebido");
    expect(nova).toHaveLength(antes.itens.length);
    expect(nova.slice(1).every((i) => !i.feito)).toBe(true);
    expect(aplicarModeloChecklist(nova, antes)).toHaveLength(nova.length);
  });

  test("progresso conta só itens com texto", () => {
    expect(progressoChecklist([{ id: "1", texto: "a", feito: true }, { id: "2", texto: "b", feito: false }, { id: "3", texto: " ", feito: true }])).toEqual({ feitos: 1, total: 2 });
    expect(progressoChecklist(undefined)).toEqual({ feitos: 0, total: 0 });
  });

  test("normalização de backup", () => {
    expect(normalizarChecklist([{ id: "1", texto: " A ", feito: "sim" }, { texto: "" }, "lixo"])).toEqual([{ id: "1", texto: "A", feito: false }]);
    expect(normalizarModelosChecklist(undefined).map((m) => m.nome)).toEqual(["Antes do serviço", "Materiais e equipamentos", "Entrega"]);
    expect(normalizarModelosChecklist([])).toEqual([]);
  });

  test("conta antiga ganha os modelos; checklist do agendamento passa pela limpeza", () => {
    const e = mergeEmpresa({ id: "x", config: { sinalPercentual: 40 } as never, agendamentos: [{ id: "a", orcamentoId: "o", checklist: [{ id: "1", texto: "Tripé", feito: true }] }] as never });
    expect(e.config.modelosChecklist).toHaveLength(3);
    expect(e.agendamentos[0].checklist).toEqual([{ id: "1", texto: "Tripé", feito: true }]);
  });
});
