import { describe, expect, test } from "vitest";
import { aguardandoResposta, mensagemRetorno } from "./followup";
import { defaultEmpresa } from "./estado";
import type { Empresa, Orcamento } from "./tipos";

const orc = (id: string, p: Partial<Orcamento>): Orcamento =>
  ({
    id, numero: Number(id.replace(/\D/g, "")), criadoEm: "", clienteId: "c1", data: "2026-12-01", validadeDias: 15, moeda: "BRL",
    itens: [{ id: "i", descricao: "Instalação", quantidade: 1, valorUnitario: 350 }], desconto: 0, descontoTipo: "valor", acrescimo: 0,
    condicoes: "", observacoes: "", status: "enviado", ...p,
  }) as Orcamento;

function empresa(p: Partial<Empresa["config"]> = {}): Empresa {
  const e = defaultEmpresa("e1");
  e.nome = "Clima Bom";
  e.config = { ...e.config, ...p };
  e.clientes = [{ id: "c1", nome: "Ana Souza", documento: "", telefone: "86999998888", email: "", endereco: "", observacoes: "" }];
  e.orcamentos = [
    orc("o1", { data: "2026-12-04" }), // 1 dia: ainda não pede retorno
    orc("o2", { data: "2026-11-28" }), // 7 dias
    orc("o3", { data: "2026-11-25", ultimoContato: "2026-12-04" }), // retorno recente
    orc("o4", { data: "2026-11-01" }), // vencido
    orc("o5", { status: "aprovado" }),
    orc("o6", { data: "2026-12-02", validadeDias: 3 }), // 3 dias, vence hoje
  ];
  return e;
}

describe("aguardandoResposta", () => {
  test("pedem retorno primeiro (mais esquecido antes), depois por vencimento; vencidos e respondidos ficam fora", () => {
    const lista = aguardandoResposta(empresa(), "2026-12-05");
    expect(lista.map((a) => [a.orcamento.id, a.diasSemResposta, a.pedeRetorno])).toEqual([
      ["o2", 7, true],
      ["o6", 3, true],
      ["o3", 1, false],
      ["o1", 1, false],
    ]);
  });

  test("prazo configurável; 0 desliga o lembrete", () => {
    expect(aguardandoResposta(empresa({ diasRetorno: 1 }), "2026-12-05").every((a) => a.pedeRetorno)).toBe(true);
    expect(aguardandoResposta(empresa({ diasRetorno: 0 }), "2026-12-05").some((a) => a.pedeRetorno)).toBe(false);
  });
});

test("mensagem com primeiro nome, número, valor e validade quando está perto", () => {
  const [, venceHoje] = aguardandoResposta(empresa(), "2026-12-05");
  const msg = mensagemRetorno(venceHoje, empresa());
  expect(msg).toContain("Olá, Ana! Tudo bem?");
  expect(msg).toContain("ORC-0006");
  expect(msg).toMatch(/R\$\s350,00/);
  expect(msg).toContain("Ele vale até hoje.");
  expect(msg).toContain("Clima Bom");
});
