import { describe, expect, test } from "vitest";
import { definirEstoque, estoqueBaixo, normalizarEstoqueBaixado, normalizarEstoqueServico, sincronizarEstoque } from "./estoque";
import { mergeEmpresa } from "./estado";
import type { Agendamento, Empresa, Orcamento, Servico } from "./tipos";

const album: Servico = { id: "album", categoria: "Produtos", nome: "Álbum", descricao: "", valor: 300, tipo: "produto", estoque: 10 };
const pendrive: Servico = { id: "pen", categoria: "Produtos", nome: "Pendrive", descricao: "", valor: 50, tipo: "produto" };
const ensaio: Servico = { id: "ensaio", categoria: "Ensaios", nome: "Ensaio", descricao: "", valor: 500 };

const orc = (id: string, status: Orcamento["status"], qtd = 2, extra: Partial<Orcamento> = {}): Orcamento =>
  ({
    id, numero: 1, criadoEm: "2026-12-01", clienteId: "", data: "2026-12-01", validadeDias: 15, moeda: "BRL",
    itens: [
      { id: "i1", descricao: "Álbum", quantidade: qtd, valorUnitario: 300, servicoId: "album" },
      { id: "i2", descricao: "Pendrive", quantidade: 1, valorUnitario: 50, servicoId: "pen" },
      { id: "i3", descricao: "Ensaio", quantidade: 1, valorUnitario: 500, servicoId: "ensaio" },
    ],
    desconto: 0, descontoTipo: "valor", acrescimo: 0, condicoes: "", observacoes: "", status, ...extra,
  }) as Orcamento;

const empresa = (orcamentos: Orcamento[], agendamentos: Agendamento[] = [], servicos = [album, pendrive, ensaio]): Empresa =>
  mergeEmpresa({ id: "e", nome: "Loja", servicos, orcamentos, agendamentos, proximoNumero: 9 });

const estoque = (e: Empresa) => e.servicos.find((s) => s.id === "album")!.estoque;

describe("estoque", () => {
  test("aprovar baixa só produto controlado e é idempotente", () => {
    const e = sincronizarEstoque(empresa([orc("a", "aprovado")]));
    expect(estoque(e)).toBe(8);
    expect(e.orcamentos[0].estoqueBaixado).toEqual({ album: 2 });
    expect(e.servicos.find((s) => s.id === "pen")!.estoque).toBeUndefined();
    const de_novo = sincronizarEstoque(e);
    expect(de_novo).toBe(e);
  });

  test("rascunho/enviado não baixa; voltar de aprovado devolve", () => {
    expect(estoque(sincronizarEstoque(empresa([orc("a", "enviado")])))).toBe(10);
    const aprovado = sincronizarEstoque(empresa([orc("a", "aprovado")]));
    const voltou = sincronizarEstoque({ ...aprovado, orcamentos: aprovado.orcamentos.map((o) => ({ ...o, status: "enviado" as const })) });
    expect(estoque(voltou)).toBe(10);
    expect(voltou.orcamentos[0].estoqueBaixado).toBeUndefined();
  });

  test("mudar a quantidade acerta a diferença", () => {
    const e = sincronizarEstoque(empresa([orc("a", "aprovado")]));
    const mais = sincronizarEstoque({ ...e, orcamentos: [{ ...e.orcamentos[0], itens: orc("a", "aprovado", 5).itens }] });
    expect(estoque(mais)).toBe(5);
  });

  test("cancelar o trabalho na Agenda devolve; excluir o orçamento não mexe", () => {
    const e = sincronizarEstoque(empresa([orc("a", "aprovado")]));
    const ag = { id: "g", orcamentoId: "a", etapa: "cancelado" } as Agendamento;
    expect(estoque(sincronizarEstoque({ ...e, agendamentos: [ag] }))).toBe(10);
    expect(estoque(sincronizarEstoque({ ...e, orcamentos: [] }))).toBe(8);
  });

  test("ligar o controle conta os aprovados como já entregues", () => {
    const base = empresa([orc("a", "aprovado")], [], [{ ...album, estoque: undefined }, pendrive, ensaio]);
    const ligado = sincronizarEstoque(definirEstoque(base, "album", 4));
    expect(estoque(ligado)).toBe(4);
    expect(ligado.orcamentos[0].estoqueBaixado).toEqual({ album: 2 });
    // Desligar e ligar de novo também não baixa de novo.
    const outra = sincronizarEstoque(definirEstoque(sincronizarEstoque(definirEstoque(ligado, "album", undefined)), "album", 7));
    expect(estoque(outra)).toBe(7);
    // Um novo aprovado baixa normalmente.
    const novo = sincronizarEstoque({ ...outra, orcamentos: [...outra.orcamentos, orc("b", "aprovado", 3)] });
    expect(estoque(novo)).toBe(4);
  });

  test("produto que saiu do controle para de baixar e limpa o registro", () => {
    const e = sincronizarEstoque(empresa([orc("a", "aprovado")]));
    const semControle = sincronizarEstoque(definirEstoque(e, "album", undefined));
    expect(semControle.orcamentos[0].estoqueBaixado).toBeUndefined();
    expect(estoque(semControle)).toBeUndefined();
  });

  test("estoqueBaixo e normalização de backup", () => {
    expect(estoqueBaixo([{ ...album, estoque: 0 }, pendrive, { ...album, id: "x", estoque: 3 }]).map((s) => s.id)).toEqual(["album"]);
    expect(normalizarEstoqueServico({ ...ensaio, estoque: 5 }).estoque).toBeUndefined();
    expect(normalizarEstoqueServico({ ...album, estoque: Number.NaN }).estoque).toBeUndefined();
    const o = normalizarEstoqueBaixado({ ...orc("a", "aprovado"), estoqueBaixado: { album: 2, x: -1, y: "3" as unknown as number } });
    expect(o.estoqueBaixado).toEqual({ album: 2 });
    expect(empresa([{ ...orc("a", "aprovado"), estoqueBaixado: "lixo" as unknown as Record<string, number> }]).orcamentos[0].estoqueBaixado).toBeUndefined();
  });
});
