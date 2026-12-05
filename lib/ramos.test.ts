import { describe, expect, test } from "vitest";
import { aplicarRamo, RAMOS, textoResumoRamo } from "./ramos";
import { defaultEmpresa, mergeEmpresa } from "./estado";
import { modelosCronogramaPadrao } from "./cronograma";
import type { Agendamento, Empresa } from "./tipos";

const aplicar = (e: Empresa, id: string) => {
  const r = aplicarRamo(e, id);
  return { empresa: { ...e, ...r.patch }, resumo: r.resumo };
};

describe("ramos de atividade", () => {
  test("todo ramo é coerente: ids únicos, cronogramas existentes, catálogo e etapas", () => {
    const idsCron = new Set(modelosCronogramaPadrao().map((m) => m.id));
    expect(new Set(RAMOS.map((r) => r.id)).size).toBe(RAMOS.length);
    for (const r of RAMOS) {
      expect(r.cronogramas.every((id) => idsCron.has(id))).toBe(true);
      expect(Object.values(r.catalogo).flat().length).toBeGreaterThan(0);
      expect(r.etapas.length).toBeGreaterThanOrEqual(3);
      expect(new Set(r.etapas.map(([id]) => id)).size).toBe(r.etapas.length);
      expect(r.etapas.some(([id]) => id === "cancelado")).toBe(false);
    }
  });

  test("empresa nova: catálogo com códigos únicos, etapas, modelos e condições", () => {
    const { empresa, resumo } = aplicar(defaultEmpresa("e1"), "obra");
    expect(empresa.config.ramo).toBe("obra");
    expect(empresa.servicos.length).toBe(5);
    expect(new Set(empresa.servicos.map((s) => s.codigo)).size).toBe(5);
    expect(empresa.servicos.find((s) => s.nome === "Diária de profissional")!.unidade).toBe("dia");
    expect(empresa.config.etapasAgenda.at(-1)!.id).toBe("concluido");
    expect(empresa.config.modelosChecklist[0].id).toBe("obra-inicio");
    expect(empresa.condicoesPadrao).toMatch(/compra de material/);
    expect(resumo).toEqual({ servicos: 5, etapas: true, modelos: 2 });
    // Passa pela normalização sem perder nada.
    expect(mergeEmpresa(empresa).servicos.map((s) => s.codigo)).toEqual(empresa.servicos.map((s) => s.codigo));
  });

  test("aplicar de novo não duplica; só soma o que falta", () => {
    const uma = aplicar(defaultEmpresa("e1"), "fotografia").empresa;
    const duas = aplicar(uma, "fotografia");
    expect(duas.empresa.servicos.length).toBe(uma.servicos.length);
    expect(duas.resumo.servicos).toBe(0);
    expect(duas.resumo.modelos).toBe(0);
    expect(textoResumoRamo({ ...duas.resumo, etapas: false })).toMatch(/Nada novo/);
    expect(duas.empresa.servicos.some((s) => s.tipo === "produto")).toBe(true);
  });

  test("com trabalhos agendados as etapas ficam; condições editadas ficam", () => {
    const base = mergeEmpresa({ id: "e", condicoesPadrao: "Pagamento à vista.", agendamentos: [{ id: "a", orcamentoId: "o", clienteId: "", etapa: "recebido" } as Agendamento] });
    const { empresa, resumo } = aplicar(base, "digital");
    expect(empresa.config.etapasAgenda).toEqual(base.config.etapasAgenda);
    expect(empresa.condicoesPadrao).toBe("Pagamento à vista.");
    expect(resumo.etapas).toBe(false);
  });

  test("ramo desconhecido não muda nada; ramo vai e volta do backup", () => {
    expect(aplicarRamo(defaultEmpresa("e"), "x").patch).toEqual({});
    const e = mergeEmpresa(aplicar(defaultEmpresa("e"), "beleza").empresa);
    expect(e.config.ramo).toBe("beleza");
  });
});
