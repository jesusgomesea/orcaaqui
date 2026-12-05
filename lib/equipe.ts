// Equipe e freelancers: quem a empresa chama (`Empresa.equipe`) e quem vai em
// cada trabalho (`Agendamento.equipe`). Pagar alguém vira uma SAÍDA ligada ao
// orçamento — por isso o "Custos e resultado" do trabalho já mostra o lucro
// de verdade. Puro, coberto por lib/equipe.test.ts.

import { horarioValido, ordenarCronograma } from "./cronograma";
import { formatDateBR, formatMoney, uuid } from "./helpers";
import type { Agendamento, CodigoMoeda, EscalaEquipe, MembroEquipe, Orcamento, Saida } from "./tipos";

export const CATEGORIA_EQUIPE = "Equipe e freelancers";

/** A escala foi paga se a saída que a pagou ainda existe (excluir a saída "despaga"). */
export function escalaPaga(e: EscalaEquipe, saidas: Pick<Saida, "id">[]): boolean {
  return !!e.saidaId && saidas.some((s) => s.id === e.saidaId);
}

export function custoEquipe(a: Pick<Agendamento, "equipe">, saidas: Pick<Saida, "id">[]): { total: number; pago: number; aPagar: number } {
  const lista = a.equipe ?? [];
  const cent = (v: number) => Math.round(v * 100);
  const total = lista.reduce((s, e) => s + cent(e.valor), 0);
  const pago = lista.filter((e) => escalaPaga(e, saidas)).reduce((s, e) => s + cent(e.valor), 0);
  return { total: total / 100, pago: pago / 100, aPagar: (total - pago) / 100 };
}

/** Saída que paga a escala (o id volta para gravar em `saidaId`). */
export function saidaDaEscala(e: EscalaEquipe, membro: MembroEquipe | undefined, orcamentoId: string, data: string): Saida {
  const nome = membro?.nome ?? "Equipe";
  return {
    id: uuid(),
    data,
    descricao: e.funcao ? `${nome} — ${e.funcao}` : nome,
    categoria: CATEGORIA_EQUIPE,
    valor: e.valor,
    forma: "Pix",
    orcamentoId,
  };
}

/**
 * Mensagem para o membro da equipe com o que ele precisa saber: função,
 * quando, onde, valor e o cronograma. Sem telefone nem documento do cliente.
 */
export function mensagemParaEquipe(
  e: EscalaEquipe,
  membro: MembroEquipe | undefined,
  a: Pick<Agendamento, "cronograma">,
  o: Orcamento | undefined,
  moeda: CodigoMoeda,
  nomeEmpresa: string
): string {
  const sc = o?.servicoContrato;
  const primeiroNome = (membro?.nome ?? "").trim().split(/\s+/)[0];
  const quando = sc?.dataServico ? `${formatDateBR(sc.dataServico)}${horarioValido(sc.horarioInicio ?? "") ? `, às ${sc.horarioInicio}` : ""}` : "data a combinar";
  const cronograma = ordenarCronograma(a.cronograma ?? []).map((c) => `${c.dia && c.dia > 1 ? `Dia ${c.dia} · ` : ""}${c.horario || "--:--"} ${c.titulo}`);
  return [
    `Olá${primeiroNome ? `, ${primeiroNome}` : ""}! Detalhes do trabalho${nomeEmpresa ? ` (${nomeEmpresa})` : ""}:`,
    [
      sc?.servico ? `*Serviço:* ${sc.servico}` : "",
      e.funcao ? `*Sua função:* ${e.funcao}` : "",
      `*Quando:* ${quando}`,
      sc?.local ? `*Local:* ${sc.local}` : "",
      e.valor > 0 ? `*Valor:* ${formatMoney(e.valor, moeda)}` : "",
    ].filter(Boolean).join("\n"),
    cronograma.length ? `*Cronograma:*\n${cronograma.join("\n")}` : "",
    "Pode confirmar?",
  ]
    .filter(Boolean)
    .join("\n\n");
}

const ehObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const texto = (v: unknown) => (typeof v === "string" ? v : "");
const numero = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : undefined);

export function normalizarEquipe(bruto: unknown): MembroEquipe[] {
  if (!Array.isArray(bruto)) return [];
  const ids = new Set<string>();
  return bruto.filter(ehObjeto).flatMap((b) => {
    const nome = texto(b.nome).trim();
    let id = texto(b.id).trim();
    if (!nome) return [];
    if (!id || ids.has(id)) id = uuid();
    ids.add(id);
    const valorPadrao = numero(b.valorPadrao);
    return [{ id, nome, telefone: texto(b.telefone), funcao: texto(b.funcao), ...(valorPadrao !== undefined ? { valorPadrao } : {}) }];
  });
}

export function normalizarEscala(bruto: unknown): EscalaEquipe[] {
  if (!Array.isArray(bruto)) return [];
  return bruto.filter(ehObjeto).flatMap((b) => {
    const membroId = texto(b.membroId).trim();
    if (!membroId) return [];
    const saidaId = texto(b.saidaId).trim();
    return [{ id: texto(b.id).trim() || uuid(), membroId, funcao: texto(b.funcao), valor: numero(b.valor) ?? 0, ...(saidaId ? { saidaId } : {}) }];
  });
}
