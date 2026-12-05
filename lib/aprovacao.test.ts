import { describe, expect, test } from "vitest";
import {
  aplicarAprovacao,
  criarSnapshot,
  documentoDoLink,
  LIMITE_SNAPSHOT,
  lerSnapshot,
  limparNome,
  linksPendentes,
  mensagemLink,
  motivoSemAprovacao,
  urlDoLink,
} from "./aprovacao";
import { camposDaCopia } from "./orcamento";
import { mergeEmpresa } from "./estado";
import type { Cliente, Orcamento } from "./tipos";

const TOKEN = "a".repeat(32);
const cliente: Cliente = { id: "c", nome: "Ana <img src=x onerror=alert(1)> Souza", documento: "", telefone: "86999998888", email: "", endereco: "", observacoes: "segredo do prestador" };
const orc = (patch: Partial<Orcamento> = {}): Orcamento =>
  ({
    id: "o", numero: 12, criadoEm: "2026-12-01", clienteId: "c", data: "2026-12-01", validadeDias: 15, moeda: "BRL",
    itens: [{ id: "1", descricao: "Pintura", quantidade: 2, valorUnitario: 100 }],
    desconto: 0, descontoTipo: "valor", acrescimo: 0, condicoes: "", observacoes: "", status: "enviado",
    pagamentos: [{ id: "p", tipo: "sinal", valor: 80, data: "2026-12-02", forma: "Pix" }],
    aprovacaoLink: { token: TOKEN },
    ...patch,
  }) as Orcamento;
const empresa = mergeEmpresa({ id: "e", nome: "Studio", clientes: [cliente], orcamentos: [orc()], config: { sinalPercentual: 30 } as never });

describe("link de aprovação", () => {
  test("a foto leva só o que o cliente vê", () => {
    const s = criarSnapshot(orc(), cliente, empresa, "ORC-0012");
    expect(s.orcamento.pagamentos).toBeUndefined();
    expect(s.orcamento.aprovacaoLink).toBeUndefined();
    expect(s.cliente).not.toHaveProperty("observacoes");
    expect(s.empresa).not.toHaveProperty("clientes");
    expect(s.empresa).not.toHaveProperty("servicos");
    expect(s.empresa.sinalPercentual).toBe(30);
    expect(lerSnapshot(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  test("lerSnapshot recusa forma errada e foto grande demais", () => {
    expect(lerSnapshot(null)).toBeNull();
    expect(lerSnapshot({ numero: "x", orcamento: {}, empresa: { nome: "" }, cliente: null })).toBeNull();
    const s = criarSnapshot(orc(), undefined, { ...empresa, logoDataUrl: "data:image/png;base64," + "A".repeat(LIMITE_SNAPSHOT) }, "ORC-0012");
    expect(lerSnapshot(s)).toBeNull();
    expect(lerSnapshot(criarSnapshot(orc(), undefined, empresa, "ORC-0012"))).not.toBeNull();
  });

  test("validade e recusa impedem a aprovação", () => {
    const s = criarSnapshot(orc(), cliente, empresa, "ORC-0012");
    expect(motivoSemAprovacao(s, "2026-12-16")).toBeNull();
    expect(motivoSemAprovacao(s, "2026-12-17")).toMatch(/validade/);
    expect(motivoSemAprovacao(criarSnapshot(orc({ status: "recusado" }), cliente, empresa, "x"), "2026-12-02")).toMatch(/recusado/);
  });

  test("documento do link é o HTML do PDF, escapado", () => {
    const html = documentoDoLink(criarSnapshot(orc(), cliente, empresa, "ORC-0012"));
    expect(html).toContain("ORC-0012");
    expect(html).toContain("&lt;img src=x");
    expect(html).not.toContain("<img src=x");
  });

  test("pendentes e aplicação: aprovado, agendado uma vez, registro de quem aprovou", () => {
    expect(linksPendentes(empresa)).toEqual([{ orcamentoId: "o", token: TOKEN }]);
    const e = aplicarAprovacao(empresa, "o", { aprovadoEm: "2026-12-03T10:00:00Z", aprovadoPor: "Ana" })!;
    const o = e.orcamentos[0];
    expect(o.status).toBe("aprovado");
    expect(o.aprovacaoLink).toEqual({ token: TOKEN, aprovadoEm: "2026-12-03T10:00:00Z", aprovadoPor: "Ana" });
    expect(e.agendamentos).toHaveLength(1);
    expect(linksPendentes(e)).toEqual([]);
    expect(aplicarAprovacao(e, "o", { aprovadoEm: "x" })!.agendamentos).toHaveLength(1);
    expect(aplicarAprovacao(empresa, "nao-existe", { aprovadoEm: "x" })).toBeNull();
  });

  test("backup: token inválido some; cópia não herda o link", () => {
    const e = mergeEmpresa({ id: "e", orcamentos: [orc({ aprovacaoLink: { token: "curto" } }), orc({ id: "o2", aprovacaoLink: { token: TOKEN, aprovadoEm: 5 as never } })] });
    expect(e.orcamentos[0].aprovacaoLink).toBeUndefined();
    expect(e.orcamentos[1].aprovacaoLink).toEqual({ token: TOKEN });
    expect(camposDaCopia(orc(), () => "n", "2026-12-05")).not.toHaveProperty("aprovacaoLink");
  });

  test("nome, url e mensagem", () => {
    expect(limparNome("  Ana\n<b>Souza</b>  ")).toBe("Ana b Souza /b");
    expect(limparNome(3)).toBe("");
    expect(limparNome("x".repeat(100))).toHaveLength(80);
    expect(urlDoLink("https://orcaaqui.netlify.app", TOKEN)).toBe(`https://orcaaqui.netlify.app/aprovar?t=${TOKEN}`);
    expect(mensagemLink("Ana Souza", "ORC-0012", "URL", "Studio")).toBe("Olá, Ana! Segue o orçamento ORC-0012 da Studio. Dá para ver tudo e aprovar por aqui:\nURL");
  });
});
