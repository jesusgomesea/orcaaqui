// Contrato simples: um modelo de texto curto, para qualquer ramo, que cada
// empresa edita à vontade (Empresa → Contrato simples). Diferente do contrato
// .docx do prestador (templates/, numerado no servidor), este é preenchido e
// impresso no navegador, pelo mesmo caminho do PDF do orçamento.
//
// O texto padrão é um ponto de partida, NÃO uma orientação jurídica: a tela
// pede que seja revisado por um advogado. Puro, coberto por lib/contratoSimples.test.ts.

import { calcularSinal } from "./documentos/formatos";
import { valorPorExtenso, dataPorExtenso } from "./documentos/extenso";
import { calcOrcamentoTotais, escapeHtml, formatDateBR, formatMoney, formatarNumeroOrcamento, logoSegura } from "./helpers";
import type { Cliente, ContratoSimples, Empresa, Orcamento } from "./tipos";

export const MARCADORES_CONTRATO: [string, string][] = [
  ["empresa_nome", "Nome da empresa"],
  ["empresa_documento", "CPF/CNPJ da empresa"],
  ["empresa_endereco", "Endereço da empresa"],
  ["empresa_telefone", "Telefone da empresa"],
  ["empresa_email", "E-mail da empresa"],
  ["cliente_nome", "Nome do cliente"],
  ["cliente_documento", "CPF/CNPJ do cliente"],
  ["cliente_endereco", "Endereço do cliente"],
  ["cliente_telefone", "Telefone do cliente"],
  ["cliente_email", "E-mail do cliente"],
  ["orcamento_numero", "Número do orçamento"],
  ["itens", "Itens do orçamento, um por linha"],
  ["data_servico", "Data do serviço"],
  ["horario", "Horário do serviço"],
  ["local", "Local do serviço"],
  ["prazo_entrega", "Prazo de entrega"],
  ["valor_total", "Valor total"],
  ["valor_total_extenso", "Valor total por extenso"],
  ["sinal", "Valor do sinal"],
  ["restante", "Valor restante"],
  ["condicoes", "Condições do orçamento"],
  ["cidade", "Cidade (foro e assinatura)"],
  ["data_hoje", "Data de hoje por extenso"],
];

export const CONTRATO_SIMPLES_PADRAO = `CONTRATO DE PRESTAÇÃO DE SERVIÇOS

CONTRATADA: {{empresa_nome}}, documento {{empresa_documento}}, com endereço em {{empresa_endereco}}, telefone {{empresa_telefone}}, e-mail {{empresa_email}}.

CONTRATANTE: {{cliente_nome}}, documento {{cliente_documento}}, com endereço em {{cliente_endereco}}, telefone {{cliente_telefone}}, e-mail {{cliente_email}}.

As partes acima combinam a prestação de serviços descrita abaixo, nas condições a seguir.

CLÁUSULA 1 – DO OBJETO
A CONTRATADA prestará ao CONTRATANTE os serviços e/ou fornecerá os produtos do orçamento {{orcamento_numero}}:
{{itens}}

CLÁUSULA 2 – DA DATA E DO LOCAL
O serviço será realizado em {{data_servico}}, {{horario}}, no local: {{local}}. Prazo de entrega: {{prazo_entrega}}.

CLÁUSULA 3 – DO VALOR E DO PAGAMENTO
O valor total é de {{valor_total}} ({{valor_total_extenso}}), com sinal de {{sinal}} na assinatura deste contrato e o restante de {{restante}}. Condições combinadas: {{condicoes}}

CLÁUSULA 4 – DAS OBRIGAÇÕES DA CONTRATADA
Executar o serviço com qualidade, no prazo combinado, e avisar o CONTRATANTE com antecedência sobre qualquer imprevisto.

CLÁUSULA 5 – DAS OBRIGAÇÕES DO CONTRATANTE
Fornecer as informações e o acesso necessários ao serviço e efetuar os pagamentos nas datas combinadas.

CLÁUSULA 6 – DO CANCELAMENTO E DA REMARCAÇÃO
Se o CONTRATANTE cancelar, o sinal não será devolvido, por cobrir a reserva da data e os custos já assumidos. A remarcação depende de disponibilidade e deve ser pedida com pelo menos 7 dias de antecedência. Se a CONTRATADA cancelar, devolverá todo o valor pago.

CLÁUSULA 7 – DO FORO
Fica eleito o foro da comarca de {{cidade}} para resolver qualquer questão sobre este contrato.

E, por estarem de acordo, as partes assinam este contrato.

{{cidade}}, {{data_hoje}}.

______________________________________
{{empresa_nome}} – CONTRATADA

______________________________________
{{cliente_nome}} – CONTRATANTE`;

/** Campo sem dado: linha para preencher à mão no papel. */
const EM_BRANCO = "____________________";

export function normalizarContratoSimples(bruto: unknown): ContratoSimples | undefined {
  if (!bruto || typeof bruto !== "object") return undefined;
  const b = bruto as Record<string, unknown>;
  const texto = typeof b.texto === "string" && b.texto.trim() ? b.texto : CONTRATO_SIMPLES_PADRAO;
  return { habilitado: b.habilitado === true, texto, cidade: typeof b.cidade === "string" ? b.cidade : "" };
}

export function camposContratoSimples(
  o: Orcamento,
  cliente: Cliente | undefined,
  empresa: Empresa,
  hoje: string
): Record<string, string> {
  const moeda = o.moeda || empresa.moeda;
  const $ = (v: number) => formatMoney(v, moeda);
  const { total } = calcOrcamentoTotais(o.itens, o.desconto, o.descontoTipo, o.acrescimo);
  const { sinal, restante } = calcularSinal(total, o.sinalPercentual ?? empresa.config.sinalPercentual ?? 40) // = percentualSinal (lib/agenda.ts), sem importar: estado.ts importa este arquivo;
  const sc = o.servicoContrato;
  const ou = (v: string | undefined) => (v && v.trim() ? v.trim() : EM_BRANCO);
  const itens = o.itens
    .filter((i) => i.descricao.trim())
    .map((i) => `• ${i.quantidade} × ${i.descricao.trim()} – ${$((Number(i.quantidade) || 0) * (Number(i.valorUnitario) || 0))}`)
    .join("\n");
  const horario = sc?.horarioInicio ? (sc.horarioFim ? `das ${sc.horarioInicio} às ${sc.horarioFim}` : `a partir das ${sc.horarioInicio}`) : "em horário a combinar";
  return {
    empresa_nome: ou(empresa.nome),
    empresa_documento: ou(empresa.documento),
    empresa_endereco: ou(empresa.endereco),
    empresa_telefone: ou(empresa.telefone),
    empresa_email: ou(empresa.email),
    cliente_nome: ou(cliente?.nome),
    cliente_documento: ou(cliente?.documento),
    cliente_endereco: ou(cliente?.endereco),
    cliente_telefone: ou(cliente?.telefone),
    cliente_email: ou(cliente?.email),
    orcamento_numero: formatarNumeroOrcamento(o.numero),
    itens: itens || EM_BRANCO,
    data_servico: sc?.dataServico ? formatDateBR(sc.dataServico) : "data a combinar",
    horario,
    local: ou(sc?.local),
    prazo_entrega: sc?.prazoEntrega?.trim() || "a combinar",
    valor_total: $(total),
    // Por extenso só existe em reais.
    valor_total_extenso: moeda === "BRL" ? valorPorExtenso(total) : $(total),
    sinal: $(sinal),
    restante: $(restante),
    condicoes: (o.condicoes || empresa.condicoesPadrao).trim() || "a combinar",
    cidade: ou(empresa.contratoSimples?.cidade),
    data_hoje: dataPorExtenso(hoje),
  };
}

/** Troca os `{{marcadores}}` conhecidos; um desconhecido fica como está, para quem editou ver o erro. */
export function preencherContrato(texto: string, campos: Record<string, string>): string {
  return texto.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (todo, chave: string) => (chave in campos ? campos[chave] : todo));
}

/** Marcadores do texto que não existem (erro de digitação ao editar o modelo). */
export function marcadoresDesconhecidos(texto: string): string[] {
  const conhecidos = new Set(MARCADORES_CONTRATO.map(([c]) => c));
  return [...new Set([...texto.matchAll(/\{\{\s*([^}]*?)\s*\}\}/g)].map((m) => m[1]))].filter((c) => !conhecidos.has(c));
}

const ehTitulo = (linha: string) => /\p{L}/u.test(linha) && linha === linha.toLocaleUpperCase("pt-BR") && linha.length <= 90;

/**
 * HTML autocontido para impressão (cores claras fixas, como o do orçamento).
 * Tudo escapado: o texto é do usuário e os dados podem vir de CSV de terceiros.
 */
export function contratoSimplesHtml(textoPreenchido: string, empresa: Empresa): string {
  const cor = /^#[0-9a-f]{3,8}$/i.test(empresa.corPrimaria) ? empresa.corPrimaria : "#333333";
  const logo = logoSegura(empresa.logoDataUrl);
  const blocos = textoPreenchido.replace(/\r\n?/g, "\n").split(/\n\s*\n/).map((b) => b.split("\n").map((l) => l.trimEnd()).filter((l) => l.trim()));
  const corpo = blocos
    .filter((linhas) => linhas.length)
    .map((linhas, i) => {
      const [primeira, ...resto] = linhas;
      if (i === 0 && ehTitulo(primeira) && !resto.length) {
        return `<h1 style="font-size:17px;text-align:center;margin:0 0 18px;letter-spacing:.04em">${escapeHtml(primeira)}</h1>`;
      }
      if (/^_{5,}$/.test(primeira.trim())) {
        return `<div style="margin:36px auto 0;width:70%;text-align:center;border-top:1px solid #333;padding-top:4px">${linhas.slice(1).map(escapeHtml).join("<br>")}</div>`;
      }
      const titulo = ehTitulo(primeira) && resto.length ? `<h2 style="font-size:13px;margin:16px 0 4px">${escapeHtml(primeira)}</h2>` : "";
      const texto = (titulo ? resto : linhas).map(escapeHtml).join("<br>");
      return `${titulo}${texto ? `<p style="margin:0 0 10px;text-align:justify">${texto}</p>` : ""}`;
    })
    .join("");
  return `<div style="font-family:Georgia,'Times New Roman',serif;color:#111;background:#fff;font-size:12.5px;line-height:1.55;max-width:720px;margin:0 auto;padding:8px 4px">
${logo ? `<div style="text-align:center;margin-bottom:10px"><img src="${logo}" alt="" style="max-height:60px;max-width:200px"></div>` : ""}
<div style="height:3px;background:${cor};margin-bottom:18px"></div>
${corpo}
</div>`;
}
