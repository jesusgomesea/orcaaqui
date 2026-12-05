// Estoque de produtos do catálogo. Só controla o produto que tem `estoque`
// (número); os outros seguem sem controle.
//
// A baixa é uma SINCRONIZAÇÃO idempotente, não um evento: cada orçamento
// guarda em `estoqueBaixado` quanto já tirou de cada produto, e
// `sincronizarEstoque` acerta a diferença entre isso e o que deveria estar
// baixado agora (aprovado e não cancelado → as quantidades dos itens; senão
// → nada). Assim aprovar, voltar para enviado, editar a quantidade, cancelar
// ou excluir o agendamento — por qualquer tela — deixa o estoque certo, e
// rodar de novo não muda nada. Puro, coberto por lib/estoque.test.ts.

import { ETAPA_CANCELADO, type Empresa, type Orcamento, type Servico } from "./tipos";

/** Quanto este orçamento deveria ter baixado de cada produto controlado. */
function baixaDevida(o: Orcamento, controlados: Map<string, Servico>, cancelados: Set<string>): Record<string, number> {
  if (o.status !== "aprovado" || cancelados.has(o.id)) return {};
  const devida: Record<string, number> = {};
  for (const i of o.itens) {
    if (!i.servicoId || !controlados.has(i.servicoId)) continue;
    devida[i.servicoId] = (devida[i.servicoId] ?? 0) + (Number(i.quantidade) || 0);
  }
  return devida;
}

const iguais = (a: Record<string, number>, b: Record<string, number>) => {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
};

/** Acerta o estoque dos produtos controlados com os orçamentos aprovados. Devolve a mesma empresa se nada mudou. */
export function sincronizarEstoque(empresa: Empresa): Empresa {
  const controlados = new Map(empresa.servicos.filter((s) => s.tipo === "produto" && typeof s.estoque === "number").map((s) => [s.id, s]));
  const cancelados = new Set(empresa.agendamentos.filter((a) => a.etapa === ETAPA_CANCELADO).map((a) => a.orcamentoId));
  const delta = new Map<string, number>();
  let mudouOrcamento = false;

  const orcamentos = empresa.orcamentos.map((o) => {
    const antes = o.estoqueBaixado ?? {};
    const devida = baixaDevida(o, controlados, cancelados);
    // Produto que saiu do controle (sem estoque ou excluído) não volta nem sai mais nada.
    const antesControlado = Object.fromEntries(Object.entries(antes).filter(([id]) => controlados.has(id)));
    if (iguais(antesControlado, devida) && iguais(antes, devida)) return o;
    for (const id of new Set([...Object.keys(antesControlado), ...Object.keys(devida)])) {
      const d = (devida[id] ?? 0) - (antesControlado[id] ?? 0);
      if (d) delta.set(id, (delta.get(id) ?? 0) + d);
    }
    mudouOrcamento = true;
    const { estoqueBaixado: _antigo, ...resto } = o;
    return Object.keys(devida).length ? { ...resto, estoqueBaixado: devida } : resto;
  });

  if (!mudouOrcamento) return empresa;
  const servicos = delta.size
    ? empresa.servicos.map((s) => (delta.has(s.id) ? { ...s, estoque: Math.round(((s.estoque ?? 0) - delta.get(s.id)!) * 1000) / 1000 } : s))
    : empresa.servicos;
  return { ...empresa, servicos, orcamentos };
}

/**
 * Liga (ou recontagem de) o estoque de um produto: `quantidade` é o que existe
 * AGORA. Orçamentos já aprovados passam a contar como baixados, sem tirar de
 * novo do que acabou de ser contado.
 */
export function definirEstoque(empresa: Empresa, servicoId: string, quantidade: number | undefined): Empresa {
  const servicos = empresa.servicos.map((s) => {
    if (s.id !== servicoId) return s;
    const { estoque: _e, ...resto } = s;
    return quantidade === undefined ? resto : { ...resto, estoque: quantidade };
  });
  const comEstoque = { ...empresa, servicos };
  if (quantidade === undefined) return comEstoque;
  const controlados = new Map(servicos.filter((s) => s.id === servicoId).map((s) => [s.id, s]));
  const cancelados = new Set(empresa.agendamentos.filter((a) => a.etapa === ETAPA_CANCELADO).map((a) => a.orcamentoId));
  return {
    ...comEstoque,
    orcamentos: empresa.orcamentos.map((o) => {
      const devida = baixaDevida(o, controlados, cancelados)[servicoId];
      const antes = { ...(o.estoqueBaixado ?? {}) };
      if (devida) antes[servicoId] = devida;
      else delete antes[servicoId];
      const { estoqueBaixado: _x, ...resto } = o;
      return Object.keys(antes).length ? { ...resto, estoqueBaixado: antes } : resto;
    }),
  };
}

/** Produtos controlados com estoque no mínimo ou abaixo (0 ou negativo por padrão). */
export function estoqueBaixo(servicos: Servico[], minimo = 0): Servico[] {
  return servicos.filter((s) => s.tipo === "produto" && typeof s.estoque === "number" && s.ativo !== false && s.estoque <= minimo);
}

/** Backup: estoque só em produto e só número finito. */
export function normalizarEstoqueServico(s: Servico): Servico {
  if (!("estoque" in s)) return s;
  const { estoque, ...resto } = s;
  return s.tipo === "produto" && typeof estoque === "number" && Number.isFinite(estoque) ? { ...resto, estoque } : resto;
}

/** Backup: `estoqueBaixado` só com quantidades positivas. */
export function normalizarEstoqueBaixado(o: Orcamento): Orcamento {
  if (!("estoqueBaixado" in o)) return o;
  const { estoqueBaixado: bruto, ...resto } = o;
  if (!bruto || typeof bruto !== "object") return resto;
  const limpo = Object.fromEntries(Object.entries(bruto).filter(([, q]) => typeof q === "number" && Number.isFinite(q) && q > 0));
  return Object.keys(limpo).length ? { ...resto, estoqueBaixado: limpo } : resto;
}
