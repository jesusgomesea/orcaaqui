// Relatórios do negócio e exportação do financeiro para o contador.
// Puro (a data de hoje entra como argumento), coberto por lib/relatorios.test.ts.

import { totalDoOrcamento } from "./agenda";
import { escreverCsv, escreverNumero } from "./csv";
import { entradas, saidasOrdenadas } from "./financeiro";
import { addDaysStr, diffDays, formatarNumeroOrcamento } from "./helpers";
import { paraCentavos } from "./documentos/formatos";
import type { Empresa, Orcamento, TipoPagamento } from "./tipos";

const TIPO_PAGAMENTO: Record<TipoPagamento, string> = { sinal: "Sinal", restante: "Restante", integral: "Integral", outro: "Outro" };

/** Período fechado, em datas AAAA-MM-DD (as duas pontas contam). */
export interface Periodo {
  de: string;
  ate: string;
}

const noPeriodo = (data: string, p: Periodo) => !!data && data >= p.de && data <= p.ate;
const somar = (valores: number[]) => valores.reduce((s, v) => s + paraCentavos(v), 0) / 100;

export type ChavePeriodo = "mes" | "3m" | "12m" | "ano";

export const PERIODOS: { valor: ChavePeriodo; rotulo: string }[] = [
  { valor: "mes", rotulo: "Este mês" },
  { valor: "3m", rotulo: "Últimos 3 meses" },
  { valor: "12m", rotulo: "Últimos 12 meses" },
  { valor: "ano", rotulo: "Este ano" },
];

/** Período a partir de hoje: "3m" = do 1º dia de dois meses atrás até hoje. */
export function periodoDe(chave: ChavePeriodo, hoje: string): Periodo {
  const ano = Number(hoje.slice(0, 4));
  const mes = Number(hoje.slice(5, 7));
  const inicioMes = (voltar: number) => {
    const total = ano * 12 + mes - 1 - voltar;
    return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}-01`;
  };
  if (chave === "ano") return { de: `${ano}-01-01`, ate: hoje };
  return { de: inicioMes(chave === "mes" ? 0 : chave === "3m" ? 2 : 11), ate: hoje };
}

/** Período de um mês inteiro ("2026-11") ou de um ano inteiro ("2026"). */
export function periodoDoMesOuAno(mesOuAno: string): Periodo {
  if (/^\d{4}$/.test(mesOuAno)) return { de: `${mesOuAno}-01-01`, ate: `${mesOuAno}-12-31` };
  const fim = addDaysStr(`${mesOuAno.slice(0, 7)}-01`, 40).slice(0, 7);
  return { de: `${mesOuAno}-01`, ate: addDaysStr(`${fim}-01`, -1) };
}

export interface ItemRanking {
  nome: string;
  quantidade: number;
  valor: number;
}

export interface Indicadores {
  /** Orçamentos do período (pela data do orçamento), sem rascunhos. */
  orcamentos: number;
  aprovados: number;
  recusados: number;
  /** Ainda sem resposta (enviados dentro da validade). */
  emAberto: number;
  /** Aprovados ÷ orçamentos do período, em %. null quando não há orçamento. */
  conversao: number | null;
  /** Total aprovado, na moeda da empresa. */
  aprovadoTotal: number;
  /** Média dos aprovados; null sem aprovado. */
  ticketMedio: number | null;
  /** Até 5, por valor. Item sem catálogo entra pela descrição. */
  maisVendidos: ItemRanking[];
  /** Clientes com 2 ou mais orçamentos aprovados (em qualquer época) que aprovaram algo no período. */
  clientesRecorrentes: { nome: string; aprovados: number }[];
  /** Clientes diferentes com orçamento aprovado no período. */
  clientesAtendidos: number;
  /** Orçamentos em outra moeda, fora dos totais. */
  outraMoeda: number;
}

/** Indicadores de vendas do período, só na moeda da empresa. */
export function indicadores(empresa: Empresa, periodo: Periodo, hoje: string): Indicadores {
  const naMoeda = (o: Orcamento) => (o.moeda || empresa.moeda) === empresa.moeda;
  const doPeriodo = empresa.orcamentos.filter((o) => o.status !== "rascunho" && noPeriodo(o.data, periodo));
  const validos = doPeriodo.filter(naMoeda);
  const aprovados = validos.filter((o) => o.status === "aprovado");
  const recusados = validos.filter((o) => o.status === "recusado").length;
  const emAberto = validos.filter((o) => o.status === "enviado" && diffDays(hoje, addDaysStr(o.data, o.validadeDias || 0)) >= 0).length;
  const aprovadoTotal = somar(aprovados.map(totalDoOrcamento));

  const ranking = new Map<string, ItemRanking>();
  for (const o of aprovados) {
    for (const i of o.itens) {
      const servico = i.servicoId ? empresa.servicos.find((s) => s.id === i.servicoId) : undefined;
      const nome = (servico?.nome ?? i.descricao).trim() || "Sem descrição";
      const chave = servico ? `s:${servico.id}` : `d:${nome.toLowerCase()}`;
      const atual = ranking.get(chave) ?? { nome, quantidade: 0, valor: 0 };
      atual.quantidade += Number(i.quantidade) || 0;
      atual.valor = somar([atual.valor, (Number(i.quantidade) || 0) * (Number(i.valorUnitario) || 0)]);
      ranking.set(chave, atual);
    }
  }

  const aprovadosPorCliente = new Map<string, number>();
  for (const o of empresa.orcamentos) if (o.status === "aprovado" && o.clienteId) aprovadosPorCliente.set(o.clienteId, (aprovadosPorCliente.get(o.clienteId) ?? 0) + 1);
  const clientesDoPeriodo = [...new Set(aprovados.map((o) => o.clienteId).filter(Boolean))];

  return {
    orcamentos: validos.length,
    aprovados: aprovados.length,
    recusados,
    emAberto,
    conversao: validos.length ? Math.round((aprovados.length / validos.length) * 1000) / 10 : null,
    aprovadoTotal,
    ticketMedio: aprovados.length ? Math.round((aprovadoTotal / aprovados.length) * 100) / 100 : null,
    maisVendidos: [...ranking.values()].sort((a, b) => b.valor - a.valor || b.quantidade - a.quantidade).slice(0, 5),
    clientesRecorrentes: clientesDoPeriodo
      .filter((id) => (aprovadosPorCliente.get(id) ?? 0) >= 2)
      .map((id) => ({ nome: empresa.clientes.find((c) => c.id === id)?.nome ?? "(cliente removido)", aprovados: aprovadosPorCliente.get(id) ?? 0 }))
      .sort((a, b) => b.aprovados - a.aprovados || a.nome.localeCompare(b.nome)),
    clientesAtendidos: clientesDoPeriodo.length,
    outraMoeda: doPeriodo.length - validos.length,
  };
}

/**
 * Entradas e saídas do período numa planilha para o contador (abre no Excel):
 * uma linha por lançamento, entrada positiva e saída negativa, em ordem de data.
 */
export function financeiroParaCsv(empresa: Empresa, periodo: Periodo): string {
  const nomeCliente = (id: string) => empresa.clientes.find((c) => c.id === id)?.nome ?? "";
  const linhas: { data: string; celulas: unknown[] }[] = [];
  for (const e of entradas(empresa)) {
    if (!noPeriodo(e.data, periodo)) continue;
    const doTrabalho = e.origem === "pagamento";
    linhas.push({
      data: e.data,
      celulas: [
        e.data,
        "Entrada",
        doTrabalho ? `Pagamento (${TIPO_PAGAMENTO[e.tipo]})` : "Entrada avulsa",
        e.descricao ?? "",
        doTrabalho ? "Serviços" : e.categoria,
        doTrabalho ? nomeCliente(e.orcamento.clienteId) : "",
        doTrabalho ? formatarNumeroOrcamento(e.orcamento.numero) : "",
        e.forma,
        escreverNumero(e.valor),
        e.moeda,
      ],
    });
  }
  for (const s of saidasOrdenadas(empresa.saidas)) {
    if (!noPeriodo(s.data, periodo)) continue;
    const o = s.orcamentoId ? empresa.orcamentos.find((x) => x.id === s.orcamentoId) : undefined;
    linhas.push({
      data: s.data,
      celulas: [
        s.data,
        "Saída",
        "Saída",
        s.descricao,
        s.categoria,
        o ? nomeCliente(o.clienteId) : "",
        o ? formatarNumeroOrcamento(o.numero) : "",
        s.forma ?? "",
        escreverNumero(-s.valor),
        empresa.moeda,
      ],
    });
  }
  linhas.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
  return escreverCsv(
    [["Data", "Tipo", "Origem", "Descrição", "Categoria", "Cliente", "Orçamento", "Forma", "Valor", "Moeda"], ...linhas.map((l) => l.celulas)],
    { excel: true }
  );
}

/** Nome do arquivo: "financeiro-studio-luz-2026-11.csv". */
export function nomeArquivoFinanceiro(nomeEmpresa: string, rotulo: string): string {
  const slug = nomeEmpresa
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `financeiro-${slug || "empresa"}-${rotulo}.csv`;
}

