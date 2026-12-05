import { describe, expect, test } from "vitest";
import {
  camposContratoSimples,
  CONTRATO_SIMPLES_PADRAO,
  contratoSimplesHtml,
  MARCADORES_CONTRATO,
  marcadoresDesconhecidos,
  normalizarContratoSimples,
  preencherContrato,
} from "./contratoSimples";
import { mergeEmpresa } from "./estado";
import type { Cliente, Orcamento } from "./tipos";

const empresa = mergeEmpresa({
  id: "e",
  nome: "Reforma & Cia",
  documento: "12.345.678/0001-90",
  contratoSimples: { habilitado: true, texto: CONTRATO_SIMPLES_PADRAO, cidade: "Teresina – PI" },
});
const cliente: Cliente = { id: "c", nome: "Ana <b>Souza</b>", documento: "", telefone: "86999998888", email: "", endereco: "", observacoes: "" };
const orc = {
  id: "o", numero: 12, criadoEm: "2026-12-01", clienteId: "c", data: "2026-12-01", validadeDias: 15, moeda: "BRL",
  itens: [
    { id: "1", descricao: "Pintura (m²)", quantidade: 40, valorUnitario: 25 },
    { id: "2", descricao: "  ", quantidade: 1, valorUnitario: 0 },
  ],
  desconto: 0, descontoTipo: "valor", acrescimo: 0, condicoes: "", observacoes: "", status: "aprovado",
  servicoContrato: { dataServico: "2026-12-20", horarioInicio: "08:00", horarioFim: "", local: "Rua A, 10", prazoEntrega: "" },
} as unknown as Orcamento;

describe("contrato simples", () => {
  test("o texto padrão só usa marcadores que existem, e todos são preenchidos", () => {
    expect(marcadoresDesconhecidos(CONTRATO_SIMPLES_PADRAO)).toEqual([]);
    const campos = camposContratoSimples(orc, cliente, empresa, "2026-12-05");
    expect(Object.keys(campos).sort()).toEqual(MARCADORES_CONTRATO.map(([c]) => c).sort());
    expect(preencherContrato(CONTRATO_SIMPLES_PADRAO, campos)).not.toContain("{{");
  });

  test("campos: valores, sinal de 40%, datas e o que falta em branco", () => {
    const c = camposContratoSimples(orc, cliente, empresa, "2026-12-05");
    expect(c.valor_total).toMatch(/R\$\s1\.000,00/);
    expect(c.sinal).toMatch(/R\$\s400,00/);
    expect(c.restante).toMatch(/R\$\s600,00/);
    expect(c.valor_total_extenso).toBe("mil reais");
    expect(c.itens).toMatch(/^• 40 × Pintura \(m²\) – R\$\s1\.000,00$/);
    expect(c.data_servico).toBe("20/12/2026");
    expect(c.horario).toBe("a partir das 08:00");
    expect(c.cliente_documento).toMatch(/^_+$/);
    expect(c.prazo_entrega).toBe("a combinar");
    expect(c.condicoes).toBe(empresa.condicoesPadrao);
    expect(c.cidade).toBe("Teresina – PI");
    expect(c.data_hoje).toBe("5 de dezembro de 2026");
    expect(c.orcamento_numero).toBe("ORC-0012");
  });

  test("preencher mantém marcador desconhecido; desconhecidos são apontados", () => {
    expect(preencherContrato("Oi {{cliente_nome}} {{ nome }}", { cliente_nome: "Ana" })).toBe("Oi Ana {{ nome }}");
    expect(marcadoresDesconhecidos("{{cliente_nome}} {{clinte_nome}} {{clinte_nome}}")).toEqual(["clinte_nome"]);
  });

  test("HTML: escapado, título, cláusulas e assinatura", () => {
    const texto = preencherContrato(CONTRATO_SIMPLES_PADRAO, camposContratoSimples(orc, cliente, empresa, "2026-12-05"));
    const html = contratoSimplesHtml(texto, empresa);
    expect(html).toContain("Ana &lt;b&gt;Souza&lt;/b&gt;");
    expect(html).not.toContain("<b>Souza");
    expect(html).toContain("Reforma &amp; Cia");
    expect(html).toMatch(/<h1[^>]*>CONTRATO DE PRESTAÇÃO DE SERVIÇOS<\/h1>/);
    expect(html).toMatch(/<h2[^>]*>CLÁUSULA 1 – DO OBJETO<\/h2>/);
    expect(html).toMatch(/border-top:1px solid #333[^>]*>Ana &lt;b&gt;Souza&lt;\/b&gt; – CONTRATANTE/);
  });

  test("normalizar: sem objeto = desligado; texto vazio volta ao padrão", () => {
    expect(normalizarContratoSimples(undefined)).toBeUndefined();
    expect(normalizarContratoSimples({ habilitado: "sim", texto: " ", cidade: 3 })).toEqual({ habilitado: false, texto: CONTRATO_SIMPLES_PADRAO, cidade: "" });
    expect(mergeEmpresa({ id: "x" }).contratoSimples).toBeUndefined();
    expect(empresa.contratoSimples?.habilitado).toBe(true);
  });
});
