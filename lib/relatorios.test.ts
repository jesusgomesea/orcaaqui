import { describe, expect, test } from "vitest";
import { financeiroParaCsv, indicadores, nomeArquivoFinanceiro, periodoDe, periodoDoMesOuAno } from "./relatorios";
import { lerCsv } from "./csv";
import { defaultEmpresa } from "./estado";
import type { Empresa, Orcamento } from "./tipos";

const orc = (id: string, p: Partial<Orcamento>): Orcamento =>
  ({
    id, numero: Number(id.replace(/\D/g, "")) || 1, criadoEm: "", clienteId: "c1", data: "2026-11-10", validadeDias: 15, moeda: "BRL",
    itens: [], desconto: 0, descontoTipo: "valor", acrescimo: 0, condicoes: "", observacoes: "", status: "enviado", ...p,
  }) as Orcamento;

function empresa(): Empresa {
  const e = defaultEmpresa("e1");
  e.clientes = [
    { id: "c1", nome: "Ana", documento: "", telefone: "", email: "", endereco: "", observacoes: "" },
    { id: "c2", nome: "Bia", documento: "", telefone: "", email: "", endereco: "", observacoes: "" },
  ];
  e.servicos = [{ id: "s1", codigo: "ENS", categoria: "", nome: "Ensaio", descricao: "", valor: 300 }];
  e.orcamentos = [
    orc("o1", { status: "aprovado", itens: [{ id: "i", descricao: "Ensaio", quantidade: 1, valorUnitario: 300, servicoId: "s1" }], pagamentos: [{ id: "p1", tipo: "sinal", valor: 120, data: "2026-11-12", forma: "Pix" }] }),
    orc("o2", { status: "aprovado", itens: [{ id: "i", descricao: "Ensaio", quantidade: 2, valorUnitario: 300, servicoId: "s1" }, { id: "j", descricao: "Álbum", quantidade: 1, valorUnitario: 100 }] }),
    orc("o3", { status: "recusado", clienteId: "c2" }),
    orc("o4", { status: "enviado", data: "2026-11-28" }), // em aberto
    orc("o5", { status: "rascunho" }), // não conta
    orc("o6", { status: "aprovado", moeda: "USD" }), // outra moeda
    orc("o7", { status: "aprovado", data: "2026-01-10" }), // fora do período, mas conta para recorrência
  ];
  e.saidas = [{ id: "s", data: "2026-11-05", descricao: "Tripé", categoria: "Equipamento", valor: 1500, orcamentoId: "o1" }];
  e.entradasAvulsas = [{ id: "a", data: "2026-11-20", descricao: "Venda notebook", categoria: "Venda de equipamento", valor: 800 }];
  return e;
}

describe("períodos", () => {
  test("a partir de hoje", () => {
    expect(periodoDe("mes", "2026-12-05")).toEqual({ de: "2026-12-01", ate: "2026-12-05" });
    expect(periodoDe("3m", "2026-01-15")).toEqual({ de: "2025-11-01", ate: "2026-01-15" });
    expect(periodoDe("12m", "2026-12-05")).toEqual({ de: "2026-01-01", ate: "2026-12-05" });
    expect(periodoDe("ano", "2026-12-05")).toEqual({ de: "2026-01-01", ate: "2026-12-05" });
  });
  test("mês ou ano inteiro", () => {
    expect(periodoDoMesOuAno("2026-02")).toEqual({ de: "2026-02-01", ate: "2026-02-28" });
    expect(periodoDoMesOuAno("2026-12")).toEqual({ de: "2026-12-01", ate: "2026-12-31" });
    expect(periodoDoMesOuAno("2026")).toEqual({ de: "2026-01-01", ate: "2026-12-31" });
  });
});

describe("indicadores", () => {
  const r = indicadores(empresa(), periodoDoMesOuAno("2026-11"), "2026-12-05");
  test("conversão, ticket e contagens", () => {
    expect(r).toMatchObject({ orcamentos: 4, aprovados: 2, recusados: 1, emAberto: 1, conversao: 50, aprovadoTotal: 1000, ticketMedio: 500, outraMoeda: 1, clientesAtendidos: 1 });
  });
  test("mais vendidos pelo catálogo, e item livre pela descrição", () => {
    expect(r.maisVendidos).toEqual([{ nome: "Ensaio", quantidade: 3, valor: 900 }, { nome: "Álbum", quantidade: 1, valor: 100 }]);
  });
  test("recorrente conta aprovados de qualquer época (e moeda)", () => {
    expect(r.clientesRecorrentes).toEqual([{ nome: "Ana", aprovados: 4 }]);
  });
  test("sem orçamento, sem divisão por zero", () => {
    expect(indicadores(empresa(), periodoDoMesOuAno("2025"), "2026-12-05")).toMatchObject({ orcamentos: 0, conversao: null, ticketMedio: null });
  });
});

describe("CSV do financeiro", () => {
  test("entradas positivas, saídas negativas, em ordem de data", () => {
    const linhas = lerCsv(financeiroParaCsv(empresa(), periodoDoMesOuAno("2026-11")));
    expect(linhas[0]).toEqual(["Data", "Tipo", "Origem", "Descrição", "Categoria", "Cliente", "Orçamento", "Forma", "Valor", "Moeda"]);
    expect(linhas.slice(1).map((l) => [l[0], l[1], l[8]])).toEqual([
      ["2026-11-05", "Saída", "-1500,00"],
      ["2026-11-12", "Entrada", "120,00"],
      ["2026-11-20", "Entrada", "800,00"],
    ]);
    expect(linhas[1][5]).toBe("Ana"); // saída ligada ao trabalho da Ana
    expect(linhas[2][2]).toBe("Pagamento (Sinal)");
  });
  test("nome do arquivo", () => {
    expect(nomeArquivoFinanceiro("Estúdio Luz & Cia", "2026-11")).toBe("financeiro-estudio-luz-cia-2026-11.csv");
  });
});
