// Checklist de cada trabalho (materiais, equipamentos, documentos, o que
// conferir antes e na entrega), para qualquer área. Mora no agendamento
// (`Agendamento.checklist`); os modelos ficam em `config.modelosChecklist`.
// Aplicar um modelo SOMA à lista (dá para juntar "Materiais" e "Entrega").
// Puro, coberto por lib/checklist.test.ts.

import { uuid } from "./helpers";
import type { ItemChecklist, ModeloChecklist } from "./tipos";

/** Exemplos genéricos: conta nova (e conta que nunca teve modelos) começa com eles. */
export function modelosChecklistPadrao(): ModeloChecklist[] {
  const modelo = (id: string, nome: string, textos: string[]): ModeloChecklist => ({
    id,
    nome,
    itens: textos.map((texto, i) => ({ id: `${id}-${i + 1}`, texto })),
  });
  return [
    modelo("antes", "Antes do serviço", [
      "Confirmar data, horário e endereço com o cliente",
      "Sinal recebido",
      "Separar materiais e equipamentos",
      "Conferir baterias, cabos e peças de reserva",
      "Combinar acesso ao local (portaria, estacionamento)",
    ]),
    modelo("materiais", "Materiais e equipamentos", ["Ferramentas", "Materiais de consumo", "Equipamento principal", "Equipamento reserva", "Itens de limpeza"]),
    modelo("entrega", "Entrega", [
      "Conferir o serviço com o cliente",
      "Registrar fotos do resultado",
      "Receber o restante",
      "Enviar recibo",
      "Pedir avaliação / indicação",
    ]),
  ];
}

/** Junta os itens do modelo aos que já existem, sem repetir texto igual (sem acento/caixa). */
export function aplicarModeloChecklist(atual: ItemChecklist[], modelo: ModeloChecklist): ItemChecklist[] {
  const chave = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
  const existentes = new Set(atual.map((i) => chave(i.texto)));
  const novos = modelo.itens
    .filter((i) => i.texto.trim() && !existentes.has(chave(i.texto)) && existentes.add(chave(i.texto)))
    .map((i) => ({ id: uuid(), texto: i.texto.trim(), feito: false }));
  return [...atual, ...novos];
}

/** Feitos / total, contando só itens com texto. */
export function progressoChecklist(itens: ItemChecklist[] | undefined): { feitos: number; total: number } {
  const validos = (itens ?? []).filter((i) => i.texto.trim());
  return { feitos: validos.filter((i) => i.feito).length, total: validos.length };
}

const ehObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const texto = (v: unknown) => (typeof v === "string" ? v : "");

/** Checklist de backup ou servidor: sem texto sai; `feito` só true se for true. */
export function normalizarChecklist(bruto: unknown): ItemChecklist[] {
  if (!Array.isArray(bruto)) return [];
  const ids = new Set<string>();
  return bruto.filter(ehObjeto).flatMap((b) => {
    const t = texto(b.texto).trim();
    if (!t) return [];
    let id = texto(b.id).trim();
    if (!id || ids.has(id)) id = uuid();
    ids.add(id);
    return [{ id, texto: t, feito: b.feito === true }];
  });
}

/** Sem o campo (conta antiga) ganha os exemplos; lista presente, mesmo vazia, fica. */
export function normalizarModelosChecklist(bruto: unknown): ModeloChecklist[] {
  if (!Array.isArray(bruto)) return modelosChecklistPadrao();
  const ids = new Set<string>();
  return bruto.filter(ehObjeto).flatMap((b) => {
    const nome = texto(b.nome).trim();
    if (!nome) return [];
    let id = texto(b.id).trim();
    if (!id || ids.has(id)) id = uuid();
    ids.add(id);
    const itens = (Array.isArray(b.itens) ? b.itens : []).filter(ehObjeto).flatMap((i) => {
      const t = texto(i.texto).trim();
      return t ? [{ id: texto(i.id).trim() || uuid(), texto: t }] : [];
    });
    return [{ id, nome, itens }];
  });
}
