// Cronograma do trabalho: os momentos do dia com horário, para qualquer área
// (evento, casamento, atendimento no local, instalação, aula…). Mora no agendamento (`Agendamento.cronograma`) e só o
// prestador vê. Os modelos por tipo de evento ficam em
// `config.modelosCronograma`, com horários RELATIVOS ao início do serviço: o
// mesmo modelo serve para um início às 16h ou às 19h.
// Puro, coberto por lib/cronograma.test.ts.

import { uuid } from "./helpers";
import type { ItemCronograma, ItemModeloCronograma, ModeloCronograma } from "./tipos";

const HORARIO = /^([01]\d|2[0-3]):[0-5]\d$/;

export const horarioValido = (h: string) => HORARIO.test(h);

const paraMinutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
const paraHorario = (min: number) => {
  const m = ((min % 1440) + 1440) % 1440; // atravessa a meia-noite (festa até 01:00)
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

/** Modelos de exemplo: conta nova (e conta antiga que nunca teve modelos) começa com eles. */
export function modelosCronogramaPadrao(): ModeloCronograma[] {
  const modelo = (id: string, nome: string, itens: [number | null, string, string?][]): ModeloCronograma => ({
    id,
    nome,
    itens: itens.map(([minutos, titulo, descricao], i) => ({ id: `${id}-${i + 1}`, minutos, titulo, ...(descricao ? { descricao } : {}) })),
  });
  // Exemplos para qualquer área (evento, festa, atendimento no local, instalação, aula…);
  // cada um ajusta ou apaga os seus.
  return [
    modelo("evento", "Evento", [
      [-120, "Montagem e preparação", "Equipamento, materiais e equipe no local"],
      [-30, "Chegada dos convidados"],
      [0, "Início"],
      [90, "Momento principal", "Ex: cerimônia, apresentação, palestra"],
      [240, "Encerramento"],
      [300, "Desmontagem"],
    ]),
    modelo("casamento", "Casamento", [
      [-180, "Preparação dos noivos"],
      [-30, "Chegada dos convidados"],
      [0, "Cerimônia"],
      [45, "Fotos em família e cumprimentos"],
      [120, "Recepção", "Entrada dos noivos, brinde, bolo, primeira dança"],
      [300, "Encerramento"],
    ]),
    modelo("atendimento", "Atendimento no local", [
      [-60, "Deslocamento"],
      [-15, "Chegada e preparação"],
      [0, "Início do serviço"],
      [120, "Intervalo"],
      [210, "Finalização e limpeza"],
      [240, "Conferência com o cliente"],
    ]),
  ];
}

/**
 * Cronograma do trabalho a partir de um modelo. Com o horário de início do
 * serviço, cada momento ganha o horário de verdade (início + deslocamento);
 * sem ele, os horários ficam em branco para preencher à mão.
 */
export function aplicarModelo(modelo: ModeloCronograma, horarioInicio: string): ItemCronograma[] {
  const inicio = horarioValido(horarioInicio) ? paraMinutos(horarioInicio) : null;
  return modelo.itens.map((i) => ({
    id: uuid(),
    horario: inicio !== null && i.minutos !== null ? paraHorario(inicio + i.minutos) : "",
    titulo: i.titulo,
    ...(i.descricao ? { descricao: i.descricao } : {}),
  }));
}

/**
 * Por horário; sem horário vai para o fim, na ordem em que estava. Um evento
 * que atravessa a meia-noite (início 20:00, encerramento 01:00) fica na ordem
 * do dia: horários antes do primeiro da lista contam como do dia seguinte.
 */
export function ordenarCronograma(itens: ItemCronograma[]): ItemCronograma[] {
  const comHorario = itens.filter((i) => horarioValido(i.horario));
  if (!comHorario.length) return itens;
  // Ponto de virada: o maior intervalo entre horários consecutivos (num relógio de 24h).
  const mins = [...new Set(comHorario.map((i) => paraMinutos(i.horario)))].sort((a, b) => a - b);
  let virada = mins[0];
  let maiorVao = mins[0] + 1440 - mins[mins.length - 1];
  for (let k = 1; k < mins.length; k++) {
    const vao = mins[k] - mins[k - 1];
    if (vao > maiorVao) { maiorVao = vao; virada = mins[k]; }
  }
  const chave = (h: string) => (paraMinutos(h) - virada + 1440) % 1440;
  return [
    ...comHorario.map((i, k) => ({ i, k })).sort((a, b) => chave(a.i.horario) - chave(b.i.horario) || a.k - b.k).map((x) => x.i),
    ...itens.filter((i) => !horarioValido(i.horario)),
  ];
}

/** -90 → "-1h30"; 0 → "no início"; 45 → "+45min"; null → "sem horário". */
export function formatarDeslocamento(minutos: number | null): string {
  if (minutos === null) return "sem horário";
  if (minutos === 0) return "no início";
  const abs = Math.abs(minutos);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const texto = h && m ? `${h}h${String(m).padStart(2, "0")}` : h ? `${h}h` : `${m}min`;
  return `${minutos < 0 ? "-" : "+"}${texto}`;
}

/**
 * O que a pessoa digita no modelo: "-2h", "+1h30", "45min", "-0:30", "1:15",
 * "0" ou "início". Vazio = sem horário (null). Inválido = undefined.
 */
export function lerDeslocamento(texto: string): number | null | undefined {
  const t = texto.trim().toLowerCase().replace(/\s+/g, "");
  if (!t) return null;
  if (t === "0" || t === "inicio" || t === "início" || t === "noinicio" || t === "noinício") return 0;
  const m = /^([+-]?)(?:(\d{1,2})(?:h|:)(\d{1,2})?(?:min|m)?|(\d{1,3})(?:min|m))$/.exec(t);
  if (!m) return undefined;
  const sinal = m[1] === "-" ? -1 : 1;
  const total = m[4] !== undefined ? Number(m[4]) : Number(m[2]) * 60 + Number(m[3] ?? 0);
  if (m[3] !== undefined && Number(m[3]) >= 60) return undefined;
  if (total > 24 * 60) return undefined;
  return sinal * total || 0;
}

const ehObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const texto = (v: unknown) => (typeof v === "string" ? v : "");

/** Cronograma vindo de backup ou servidor: descarta o que não tem título; horário inválido vira vazio. */
export function normalizarCronograma(bruto: unknown): ItemCronograma[] {
  if (!Array.isArray(bruto)) return [];
  const ids = new Set<string>();
  return bruto.filter(ehObjeto).flatMap((b) => {
    const titulo = texto(b.titulo).trim();
    if (!titulo) return [];
    let id = texto(b.id).trim();
    if (!id || ids.has(id)) id = uuid();
    ids.add(id);
    const horario = texto(b.horario).trim();
    const descricao = texto(b.descricao).trim();
    return [{ id, horario: horarioValido(horario) ? horario : "", titulo, ...(descricao ? { descricao } : {}) }];
  });
}

/**
 * Modelos vindos de backup ou servidor. Sem o campo (conta antiga) ganha os de
 * exemplo; lista presente, mesmo vazia, fica como está — quem apagou os
 * exemplos não os vê voltar.
 */
export function normalizarModelosCronograma(bruto: unknown): ModeloCronograma[] {
  if (!Array.isArray(bruto)) return modelosCronogramaPadrao();
  const ids = new Set<string>();
  return bruto.filter(ehObjeto).flatMap((b) => {
    const nome = texto(b.nome).trim();
    let id = texto(b.id).trim();
    if (!nome) return [];
    if (!id || ids.has(id)) id = uuid();
    ids.add(id);
    const idsItem = new Set<string>();
    const itens: ItemModeloCronograma[] = (Array.isArray(b.itens) ? b.itens : []).filter(ehObjeto).flatMap((i) => {
      const titulo = texto(i.titulo).trim();
      if (!titulo) return [];
      let idItem = texto(i.id).trim();
      if (!idItem || idsItem.has(idItem)) idItem = uuid();
      idsItem.add(idItem);
      const min = i.minutos;
      const minutos = typeof min === "number" && Number.isFinite(min) ? Math.max(-1440, Math.min(1440, Math.round(min))) : null;
      const descricao = texto(i.descricao).trim();
      return [{ id: idItem, minutos, titulo, ...(descricao ? { descricao } : {}) }];
    });
    return [{ id, nome, itens }];
  });
}
