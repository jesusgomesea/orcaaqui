import { describe, expect, test } from "vitest";
import { custoEquipe, escalaPaga, mensagemParaEquipe, normalizarEquipe, normalizarEscala, saidaDaEscala } from "./equipe";
import type { EscalaEquipe, MembroEquipe, Orcamento } from "./tipos";

const membro: MembroEquipe = { id: "m1", nome: "João Lima", telefone: "86988887777", funcao: "Assistente", valorPadrao: 150 };
const escala: EscalaEquipe[] = [
  { id: "e1", membroId: "m1", funcao: "Assistente", valor: 150, saidaId: "s1" },
  { id: "e2", membroId: "m2", funcao: "Ajudante", valor: 100.5, saidaId: "apagada" },
  { id: "e3", membroId: "m3", funcao: "", valor: 80 },
];

describe("equipe", () => {
  test("pago só se a saída ainda existe", () => {
    expect(escala.map((e) => escalaPaga(e, [{ id: "s1" }]))).toEqual([true, false, false]);
    expect(custoEquipe({ equipe: escala }, [{ id: "s1" }])).toEqual({ total: 330.5, pago: 150, aPagar: 180.5 });
  });

  test("saída ligada ao trabalho, na categoria da equipe", () => {
    expect(saidaDaEscala(escala[0], membro, "o1", "2026-12-05")).toMatchObject({
      data: "2026-12-05", descricao: "João Lima — Assistente", categoria: "Equipe e freelancers", valor: 150, orcamentoId: "o1",
    });
  });

  test("mensagem com função, data, local, valor e cronograma; sem dados do cliente", () => {
    const o = { servicoContrato: { servico: "Instalação", dataServico: "2026-12-14", horarioInicio: "08:00", local: "Rua A, 10" } } as Orcamento;
    const msg = mensagemParaEquipe(escala[0], membro, { cronograma: [{ id: "c", horario: "09:00", titulo: "Montagem", dia: 2 }] }, o, "BRL", "Clima Bom");
    expect(msg).toContain("Olá, João!");
    expect(msg).toContain("*Sua função:* Assistente");
    expect(msg).toContain("*Quando:* 14/12/2026, às 08:00");
    expect(msg).toContain("*Local:* Rua A, 10");
    expect(msg).toMatch(/\*Valor:\* R\$\s150,00/);
    expect(msg).toContain("Dia 2 · 09:00 Montagem");
  });

  test("normalização", () => {
    expect(normalizarEquipe([{ id: "a", nome: " Ana ", valorPadrao: -5 }, { nome: "" }])).toEqual([{ id: "a", nome: "Ana", telefone: "", funcao: "" }]);
    expect(normalizarEscala([{ id: "x", membroId: "a", valor: "10" }, { id: "y" }])).toEqual([{ id: "x", membroId: "a", funcao: "", valor: 0 }]);
  });
});
