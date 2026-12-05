// Plano de pagamento de um orçamento: parcelas com vencimento ou cobrança
// recorrente (aulas mensais, manutenção, mensalidade). O que foi RECEBIDO
// continua sendo `Orcamento.pagamentos` (os mesmos de Agenda, recibos e
// Financeiro); a cobrança fica paga quando um pagamento aponta para ela por
// `parcelaId`. Puro, coberto por lib/parcelas.test.ts.

import { totalDoOrcamento } from "./agenda";
import { paraCentavos } from "./documentos/formatos";
import { addDaysStr, uuid } from "./helpers";
import type { Empresa, FrequenciaRecorrencia, Orcamento, Pagamento, Parcela, Recorrencia } from "./tipos";

const DATA = /^\d{4}-\d{2}-\d{2}$/;

export const FREQUENCIAS: { valor: FrequenciaRecorrencia; rotulo: string }[] = [
  { valor: "semanal", rotulo: "Semanal" },
  { valor: "quinzenal", rotulo: "Quinzenal" },
  { valor: "mensal", rotulo: "Mensal" },
];

/** Soma meses mantendo o dia; dia que não existe no mês vira o último (31/01 + 1 = 28/02). */
export function somarMeses(data: string, meses: number): string {
  const ano = Number(data.slice(0, 4));
  const mes = Number(data.slice(5, 7)) - 1 + meses;
  const dia = Number(data.slice(8, 10));
  const a = ano + Math.floor(mes / 12);
  const m = ((mes % 12) + 12) % 12;
  const ultimo = new Date(Date.UTC(a, m + 1, 0)).getUTCDate();
  return `${a}-${String(m + 1).padStart(2, "0")}-${String(Math.min(dia, ultimo)).padStart(2, "0")}`;
}

/** n-ésimo vencimento (0 = o primeiro) na frequência. Mensal sempre conta a partir do primeiro (não acumula o "dia 28"). */
export function vencimentoN(primeiro: string, frequencia: FrequenciaRecorrencia, n: number): string {
  if (frequencia === "mensal") return somarMeses(primeiro, n);
  return addDaysStr(primeiro, n * (frequencia === "semanal" ? 7 : 14));
}

/** Divide `valor` em `n` parcelas iguais em centavos; os centavos que sobram vão nas primeiras. */
export function gerarParcelas(valor: number, n: number, primeiroVencimento: string, frequencia: FrequenciaRecorrencia = "mensal"): Parcela[] {
  const qtd = Math.max(1, Math.min(60, Math.round(n)));
  const total = Math.max(0, paraCentavos(valor));
  const base = Math.floor(total / qtd);
  const sobra = total - base * qtd;
  return Array.from({ length: qtd }, (_, i) => ({
    id: uuid(),
    valor: (base + (i < sobra ? 1 : 0)) / 100,
    vencimento: vencimentoN(primeiroVencimento, frequencia, i),
    descricao: `Parcela ${i + 1}/${qtd}`,
  }));
}

export type SituacaoCobranca = "paga" | "atrasada" | "vence_hoje" | "a_vencer";

export interface Cobranca {
  /** Id da parcela, ou `rec-<vencimento>` na recorrência. */
  id: string;
  descricao: string;
  valor: number;
  vencimento: string;
  pagamento?: Pagamento;
}

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Quantos períodos da recorrência entram na lista: os vencidos e os que vencem até `ate`. */
const LIMITE_PERIODOS = 120;

/**
 * Cobranças do orçamento: as parcelas, ou os períodos da recorrência do início
 * até `ate` (e até o fim, se houver). Cada uma com o pagamento que a quitou.
 */
export function cobrancasDoOrcamento(o: Orcamento, ate: string): Cobranca[] {
  const pagamentos = o.pagamentos ?? [];
  const pagoPor = (id: string) => pagamentos.find((p) => p.parcelaId === id);
  if (o.parcelas?.length) {
    return [...o.parcelas]
      .sort((a, b) => a.vencimento.localeCompare(b.vencimento))
      .map((p, i, todas) => ({ id: p.id, descricao: p.descricao || `Parcela ${i + 1}/${todas.length}`, valor: p.valor, vencimento: p.vencimento, pagamento: pagoPor(p.id) }));
  }
  const r = o.recorrencia;
  if (!r || !DATA.test(r.inicio)) return [];
  const valor = r.valor ?? totalDoOrcamento(o);
  const lista: Cobranca[] = [];
  for (let n = 0; n < LIMITE_PERIODOS; n++) {
    const vencimento = vencimentoN(r.inicio, r.frequencia, n);
    if (vencimento > ate || (r.fim && vencimento > r.fim)) break;
    const id = `rec-${vencimento}`;
    const rotulo =
      r.frequencia === "mensal"
        ? `Mensalidade ${MESES[Number(vencimento.slice(5, 7)) - 1]}/${vencimento.slice(2, 4)}`
        : `${r.frequencia === "semanal" ? "Semana" : "Quinzena"} de ${vencimento.slice(8, 10)}/${vencimento.slice(5, 7)}`;
    lista.push({ id, descricao: rotulo, valor, vencimento, pagamento: pagoPor(id) });
  }
  return lista;
}

export function situacaoCobranca(c: Cobranca, hoje: string): SituacaoCobranca {
  if (c.pagamento) return "paga";
  if (c.vencimento < hoje) return "atrasada";
  return c.vencimento === hoje ? "vence_hoje" : "a_vencer";
}

export interface CobrancaEmAberto extends Cobranca {
  orcamento: Orcamento;
  situacao: Exclude<SituacaoCobranca, "paga">;
}

/**
 * Cobranças não pagas da empresa, atrasadas e as que vencem nos próximos
 * `dias`, em ordem de vencimento. Só orçamentos aprovados, cujo agendamento
 * não foi cancelado.
 */
export function cobrancasEmAberto(
  empresa: Pick<Empresa, "orcamentos" | "agendamentos">,
  hoje: string,
  dias = 30
): CobrancaEmAberto[] {
  const ate = addDaysStr(hoje, dias);
  const cancelados = new Set(empresa.agendamentos.filter((a) => a.etapa === "cancelado").map((a) => a.orcamentoId));
  return empresa.orcamentos
    .filter((o) => o.status === "aprovado" && !cancelados.has(o.id))
    .flatMap((o) =>
      cobrancasDoOrcamento(o, ate)
        .filter((c) => !c.pagamento && c.vencimento <= ate)
        .map((c) => ({ ...c, orcamento: o, situacao: situacaoCobranca(c, hoje) as CobrancaEmAberto["situacao"] }))
    )
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento));
}

/** Pagamento que quita a cobrança. Parcela entra como restante; período de recorrência, como integral. */
export function pagamentoDaCobranca(c: Cobranca, data: string, forma: string): Pagamento {
  return {
    id: uuid(),
    tipo: c.id.startsWith("rec-") ? "integral" : "restante",
    valor: c.valor,
    data,
    forma: forma.trim() || "Pix",
    descricao: c.descricao,
    parcelaId: c.id,
  };
}

const ehObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Parcelas de backup: sem vencimento válido ou valor negativo saem. */
export function normalizarParcelas(bruto: unknown): Parcela[] {
  if (!Array.isArray(bruto)) return [];
  return bruto.filter(ehObjeto).flatMap((b) => {
    const vencimento = typeof b.vencimento === "string" ? b.vencimento : "";
    const valor = typeof b.valor === "number" && Number.isFinite(b.valor) ? b.valor : -1;
    if (!DATA.test(vencimento) || valor < 0) return [];
    const descricao = typeof b.descricao === "string" && b.descricao.trim() ? b.descricao.trim() : undefined;
    return [{ id: typeof b.id === "string" && b.id ? b.id : uuid(), valor, vencimento, ...(descricao ? { descricao } : {}) }];
  });
}

/** Recorrência de backup: frequência desconhecida ou início inválido = sem recorrência. */
export function normalizarRecorrencia(bruto: unknown): Recorrencia | undefined {
  if (!ehObjeto(bruto)) return undefined;
  const frequencia = FREQUENCIAS.find((f) => f.valor === bruto.frequencia)?.valor;
  const inicio = typeof bruto.inicio === "string" ? bruto.inicio : "";
  if (!frequencia || !DATA.test(inicio)) return undefined;
  const fim = typeof bruto.fim === "string" && DATA.test(bruto.fim) && bruto.fim >= inicio ? bruto.fim : undefined;
  const valor = typeof bruto.valor === "number" && Number.isFinite(bruto.valor) && bruto.valor >= 0 ? bruto.valor : undefined;
  return { frequencia, inicio, ...(fim ? { fim } : {}), ...(valor !== undefined ? { valor } : {}) };
}
