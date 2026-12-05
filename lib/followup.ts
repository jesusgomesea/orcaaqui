// Retorno de orçamentos enviados sem resposta ("follow-up"): quais cobrar e a
// mensagem pronta para o WhatsApp. Puro, coberto por lib/followup.test.ts.

import { totalDoOrcamento } from "./agenda";
import { addDaysStr, diffDays, formatDateBR, formatarNumeroOrcamento, formatMoney } from "./helpers";
import type { Cliente, Empresa, Orcamento } from "./tipos";

/** Dias sem resposta até o orçamento pedir retorno, quando a empresa não configurou. */
export const DIAS_RETORNO_PADRAO = 3;

const DATA = /^\d{4}-\d{2}-\d{2}$/;

export interface Aguardando {
  orcamento: Orcamento;
  cliente: Cliente | undefined;
  total: number;
  validoAte: string;
  /** Dias até vencer (0 = vence hoje). */
  venceEm: number;
  /** Dias desde o envio ou desde o último retorno. */
  diasSemResposta: number;
  /** Já passou do prazo de retorno da empresa. */
  pedeRetorno: boolean;
}

/**
 * Orçamentos enviados, ainda válidos, esperando resposta do cliente. Os que
 * pedem retorno vêm primeiro (os mais esquecidos antes); depois, o que vence antes.
 */
export function aguardandoResposta(empresa: Pick<Empresa, "orcamentos" | "clientes" | "config">, hoje: string): Aguardando[] {
  const prazo = empresa.config.diasRetorno ?? DIAS_RETORNO_PADRAO;
  return empresa.orcamentos
    .filter((o) => o.status === "enviado" && DATA.test(o.data))
    .map((o) => {
      const validoAte = addDaysStr(o.data, o.validadeDias || 0);
      const desde = o.ultimoContato && DATA.test(o.ultimoContato) && o.ultimoContato > o.data ? o.ultimoContato : o.data;
      const diasSemResposta = Math.max(0, diffDays(desde, hoje));
      return {
        orcamento: o,
        cliente: empresa.clientes.find((c) => c.id === o.clienteId),
        total: totalDoOrcamento(o),
        validoAte,
        venceEm: diffDays(hoje, validoAte),
        diasSemResposta,
        pedeRetorno: prazo > 0 && diasSemResposta >= prazo,
      };
    })
    .filter((a) => a.venceEm >= 0)
    .sort((a, b) => Number(b.pedeRetorno) - Number(a.pedeRetorno) || (a.pedeRetorno ? b.diasSemResposta - a.diasSemResposta : 0) || a.validoAte.localeCompare(b.validoAte));
}

/** Mensagem curta e educada, para qualquer área. */
export function mensagemRetorno(a: Aguardando, empresa: Pick<Empresa, "nome" | "moeda">): string {
  const primeiroNome = (a.cliente?.nome ?? "").trim().split(/\s+/)[0];
  const moeda = a.orcamento.moeda || empresa.moeda;
  const servico = a.orcamento.servicoContrato?.servico?.trim();
  const sobre = `o orçamento ${formatarNumeroOrcamento(a.orcamento.numero)}${servico ? ` (${servico})` : ""}, de ${formatMoney(a.total, moeda)}`;
  const validade = a.venceEm === 0 ? "Ele vale até hoje." : a.venceEm <= 3 ? `Ele vale até ${formatDateBR(a.validoAte)}.` : "";
  return [
    `Olá${primeiroNome ? `, ${primeiroNome}` : ""}! Tudo bem?`,
    `Passando para saber se você conseguiu ver ${sobre}. Ficou alguma dúvida ou quer ajustar algo?`,
    validade,
    empresa.nome ? `Fico à disposição. ${empresa.nome}` : "Fico à disposição.",
  ]
    .filter(Boolean)
    .join("\n\n");
}
