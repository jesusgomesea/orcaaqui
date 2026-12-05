import { describe, expect, test } from "vitest";
import { cobrancasDoOrcamento, cobrancasEmAberto, gerarParcelas, normalizarRecorrencia, pagamentoDaCobranca, situacaoCobranca, somarMeses, vencimentoN } from "./parcelas";
import { mergeEmpresa } from "./estado";
import type { Orcamento } from "./tipos";

const orc = (p: Partial<Orcamento>): Orcamento =>
  ({
    id: "o1", numero: 1, criadoEm: "", clienteId: "c1", data: "2026-12-01", validadeDias: 15, moeda: "BRL",
    itens: [{ id: "i", descricao: "Aula", quantidade: 1, valorUnitario: 200 }], desconto: 0, descontoTipo: "valor", acrescimo: 0,
    condicoes: "", observacoes: "", status: "aprovado", ...p,
  }) as Orcamento;

describe("datas", () => {
  test("mês sem o dia vira o último dia; mensal conta sempre do primeiro", () => {
    expect(somarMeses("2026-01-31", 1)).toBe("2026-02-28");
    expect(somarMeses("2026-11-15", 3)).toBe("2027-02-15");
    expect(vencimentoN("2026-01-31", "mensal", 2)).toBe("2026-03-31");
    expect(vencimentoN("2026-12-28", "semanal", 1)).toBe("2027-01-04");
    expect(vencimentoN("2026-12-01", "quinzenal", 2)).toBe("2026-12-29");
  });
});

describe("gerarParcelas", () => {
  test("centavos que sobram vão nas primeiras; soma bate", () => {
    const p = gerarParcelas(1000, 3, "2026-12-10");
    expect(p.map((x) => x.valor)).toEqual([333.34, 333.33, 333.33]);
    expect(p.map((x) => x.vencimento)).toEqual(["2026-12-10", "2027-01-10", "2027-02-10"]);
    expect(p[2].descricao).toBe("Parcela 3/3");
  });
});

describe("cobranças", () => {
  test("parcela paga pelo pagamento que aponta para ela", () => {
    const parcelas = gerarParcelas(600, 2, "2026-12-01");
    const o = orc({ parcelas, pagamentos: [pagamentoDaCobranca({ id: parcelas[0].id, descricao: "Parcela 1/2", valor: 300, vencimento: "2026-12-01" }, "2026-12-01", "")] });
    const c = cobrancasDoOrcamento(o, "2027-12-31");
    expect(c.map((x) => situacaoCobranca(x, "2027-01-05"))).toEqual(["paga", "atrasada"]);
    expect(o.pagamentos![0]).toMatchObject({ tipo: "restante", forma: "Pix", parcelaId: parcelas[0].id });
  });

  test("recorrência mensal gera os períodos até a data pedida e respeita o fim", () => {
    const o = orc({ recorrencia: { frequencia: "mensal", inicio: "2026-10-05", fim: "2027-01-05" } });
    expect(cobrancasDoOrcamento(o, "2027-12-31").map((c) => [c.descricao, c.valor])).toEqual([
      ["Mensalidade out/26", 200], ["Mensalidade nov/26", 200], ["Mensalidade dez/26", 200], ["Mensalidade jan/27", 200],
    ]);
    expect(cobrancasDoOrcamento(o, "2026-11-30")).toHaveLength(2);
    expect(pagamentoDaCobranca(cobrancasDoOrcamento(o, "2026-10-31")[0], "2026-10-05", "Dinheiro")).toMatchObject({ tipo: "integral", parcelaId: "rec-2026-10-05" });
  });

  test("em aberto: atrasadas e próximas, sem pagas, sem canceladas", () => {
    const parcelas = gerarParcelas(300, 3, "2026-11-05");
    const pago = pagamentoDaCobranca({ id: parcelas[0].id, descricao: "", valor: 100, vencimento: "2026-11-05" }, "2026-11-05", "Pix");
    const empresa = {
      orcamentos: [
        orc({ id: "a", parcelas, pagamentos: [pago] }), // 05/11 paga, 05/12 vence hoje, 05/01 fora
        orc({ id: "b", recorrencia: { frequencia: "semanal", inicio: "2026-11-28", valor: 50 } }), // 28/11 atrasada, 05/12, 12/12
        orc({ id: "c", parcelas: gerarParcelas(100, 1, "2026-12-01") }), // cancelado
        orc({ id: "d", status: "enviado", parcelas: gerarParcelas(100, 1, "2026-12-01") }), // não aprovado
      ],
      agendamentos: [{ orcamentoId: "c", etapa: "cancelado" }] as never,
    };
    expect(cobrancasEmAberto(empresa, "2026-12-05", 10).map((c) => [c.orcamento.id, c.vencimento, c.situacao, c.valor])).toEqual([
      ["b", "2026-11-28", "atrasada", 50],
      ["a", "2026-12-05", "vence_hoje", 100],
      ["b", "2026-12-05", "vence_hoje", 50],
      ["b", "2026-12-12", "a_vencer", 50],
    ]);
  });
});

describe("normalização", () => {
  test("recorrência e parcelas inválidas somem; com as duas, valem as parcelas", () => {
    expect(normalizarRecorrencia({ frequencia: "anual", inicio: "2026-01-01" })).toBeUndefined();
    expect(normalizarRecorrencia({ frequencia: "mensal", inicio: "2026-01-01", fim: "2025-01-01" })).toEqual({ frequencia: "mensal", inicio: "2026-01-01" });
    const e = mergeEmpresa({
      id: "x",
      orcamentos: [
        orc({ id: "a", parcelas: [{ id: "p", valor: 10, vencimento: "2026-12-01" }], recorrencia: { frequencia: "mensal", inicio: "2026-12-01" } }),
        orc({ id: "b", parcelas: [{ id: "p", valor: -1, vencimento: "x" }] as never }),
      ],
    });
    expect(e.orcamentos[0].parcelas).toHaveLength(1);
    expect("recorrencia" in e.orcamentos[0]).toBe(false);
    expect("parcelas" in e.orcamentos[1]).toBe(false);
  });
});
