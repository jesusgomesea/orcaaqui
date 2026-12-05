// Link de aprovação: uma página pública (/aprovar?t=<token>) onde o cliente
// vê o orçamento e clica em "Aprovar". Regras puras, cobertas por
// lib/aprovacao.test.ts; o armazenamento fica em lib/server/aprovacoes.ts.
//
// Desenho:
// - O link guarda uma FOTO do orçamento (`SnapshotAprovacao`), enviada pelo
//   app de quem montou — a rota pública nunca lê o estado da conta.
// - Aprovar só marca o link no servidor. Quem aplica a aprovação (orçamento
//   aprovado + agendamento) é o próprio app do prestador, ao abrir ou voltar
//   para a aba (`aplicarAprovacao`). Assim uma rota pública nunca regrava o
//   estado da conta, e não há corrida com o salvamento do aparelho dele.

import { agendarOrcamento } from "./colar";
import { addDaysStr } from "./helpers";
import { mergeEmpresa } from "./estado";
import { gerarOrcamentoHtml } from "./orcamento";
import type { Cliente, Empresa, Orcamento, PixEmpresa } from "./tipos";

export const TOKEN_VALIDO = /^[a-z0-9]{32}$/;

/** Cliente como aparece no documento — o que o próprio cliente já vê no PDF. */
export type ClienteDoLink = Pick<Cliente, "nome" | "documento" | "telefone" | "email" | "endereco">;

/** Empresa como aparece no documento: nada de catálogo, clientes ou outros orçamentos. */
export interface EmpresaDoLink {
  nome: string;
  documento: string;
  telefone: string;
  email: string;
  site: string;
  endereco: string;
  logoDataUrl: string;
  corPrimaria: string;
  moeda: Empresa["moeda"];
  dadosBancarios: string;
  condicoesPadrao: string;
  pix?: PixEmpresa;
  sinalPercentual: number;
}

export interface SnapshotAprovacao {
  numero: string;
  orcamento: Orcamento;
  cliente: ClienteDoLink | null;
  empresa: EmpresaDoLink;
}

/** O que a página pública recebe. Nunca leva o id da conta. */
export interface LinkPublico {
  snapshot: SnapshotAprovacao;
  aprovadoEm?: string;
  aprovadoPor?: string;
}

/** Limite da foto gravada (a logo vem comprimida, ~10–40 KB). */
export const LIMITE_SNAPSHOT = 300 * 1024;

export function criarSnapshot(o: Orcamento, cliente: Cliente | undefined, empresa: Empresa, numero: string): SnapshotAprovacao {
  // Fora da foto: o que é só do prestador (pagamentos, plano, estoque, parceria em andamento fica — é proposta).
  const {
    pagamentos: _p, parcelas: _pa, recorrencia: _r, estoqueBaixado: _e, aprovacaoLink: _l, refEj: _ref, ultimoContato: _u,
    ...orcamento
  } = o;
  return {
    numero,
    orcamento: orcamento as Orcamento,
    cliente: cliente
      ? { nome: cliente.nome, documento: cliente.documento, telefone: cliente.telefone, email: cliente.email, endereco: cliente.endereco }
      : null,
    empresa: {
      nome: empresa.nome,
      documento: empresa.documento,
      telefone: empresa.telefone,
      email: empresa.email,
      site: empresa.site,
      endereco: empresa.endereco,
      logoDataUrl: empresa.logoDataUrl,
      corPrimaria: empresa.corPrimaria,
      moeda: empresa.moeda,
      dadosBancarios: empresa.dadosBancarios,
      condicoesPadrao: empresa.condicoesPadrao,
      ...(empresa.pix ? { pix: empresa.pix } : {}),
      sinalPercentual: o.sinalPercentual ?? empresa.config.sinalPercentual,
    },
  };
}

const ehObjeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** Confere a forma da foto enviada pelo app (servidor). Só o essencial: o conteúdo é do próprio prestador. */
export function lerSnapshot(bruto: unknown): SnapshotAprovacao | null {
  if (!ehObjeto(bruto) || typeof bruto.numero !== "string" || !ehObjeto(bruto.orcamento) || !ehObjeto(bruto.empresa)) return null;
  const o = bruto.orcamento;
  if (typeof o.id !== "string" || !Array.isArray(o.itens) || typeof o.data !== "string") return null;
  if (bruto.cliente !== null && !ehObjeto(bruto.cliente)) return null;
  if (typeof bruto.empresa.nome !== "string") return null;
  if (JSON.stringify(bruto).length > LIMITE_SNAPSHOT) return null;
  return bruto as unknown as SnapshotAprovacao;
}

/** Válido até (inclusive): a data do orçamento + validade. */
export function validoAte(s: SnapshotAprovacao): string {
  return addDaysStr(s.orcamento.data, Number(s.orcamento.validadeDias) || 0);
}

/** Por que não dá para aprovar agora (ou null se dá). */
export function motivoSemAprovacao(s: SnapshotAprovacao, hoje: string): string | null {
  if (s.orcamento.status === "recusado") return "Este orçamento foi recusado.";
  if (validoAte(s) < hoje) return "A validade deste orçamento acabou. Peça um orçamento atualizado.";
  return null;
}

/** Nome de quem aprovou: uma linha, sem marcação, até 80 caracteres. */
export function limparNome(nome: unknown): string {
  return typeof nome === "string" ? nome.replace(/[\p{Cc}<>]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 80) : "";
}

/** Orçamentos da empresa com link enviado e aprovação ainda não aplicada no app. */
export function linksPendentes(empresa: Empresa): { orcamentoId: string; token: string }[] {
  return empresa.orcamentos
    .filter((o) => o.aprovacaoLink && !o.aprovacaoLink.aprovadoEm && o.status !== "recusado")
    .map((o) => ({ orcamentoId: o.id, token: o.aprovacaoLink!.token }));
}

/** Aplica no app a aprovação feita pelo link: aprovado + agendamento (sem duplicar) + registro no orçamento. */
export function aplicarAprovacao(
  empresa: Empresa,
  orcamentoId: string,
  aprovacao: { aprovadoEm: string; aprovadoPor?: string },
  agora: Date = new Date()
): Empresa | null {
  const r = agendarOrcamento(empresa, orcamentoId, agora);
  if (!r) return null;
  return {
    ...r.empresa,
    orcamentos: r.empresa.orcamentos.map((o) =>
      o.id === orcamentoId && o.aprovacaoLink
        ? { ...o, aprovacaoLink: { ...o.aprovacaoLink, aprovadoEm: aprovacao.aprovadoEm, ...(aprovacao.aprovadoPor ? { aprovadoPor: aprovacao.aprovadoPor } : {}) } }
        : o
    ),
  };
}

/** Endereço público do link. */
export const urlDoLink = (origem: string, token: string) => `${origem}/aprovar?t=${token}`;

/** Mensagem do WhatsApp com o link. */
export function mensagemLink(nomeCliente: string, numero: string, url: string, empresa: string): string {
  const primeiro = nomeCliente.trim().split(/\s+/)[0];
  return `Olá${primeiro ? `, ${primeiro}` : ""}! Segue o orçamento ${numero}${empresa ? ` da ${empresa}` : ""}. Dá para ver tudo e aprovar por aqui:\n${url}`;
}

/** O documento do orçamento (o mesmo HTML do PDF, tudo escapado) a partir da foto do link. */
export function documentoDoLink(s: SnapshotAprovacao): string {
  const { sinalPercentual, ...dados } = s.empresa;
  const empresa = mergeEmpresa({ ...dados, config: { sinalPercentual } as Empresa["config"] });
  const cliente = s.cliente ? { id: "", observacoes: "", ...s.cliente } : undefined;
  return gerarOrcamentoHtml(s.orcamento, cliente, s.numero, empresa);
}
