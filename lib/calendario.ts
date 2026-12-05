// Calendário da Agenda e arquivo .ics (Google Agenda, iPhone, Outlook).
// Puro, coberto por lib/calendario.test.ts.
//
// Um trabalho aparece em cada dia do seu cronograma (obra, curso de vários
// dias); sem cronograma de vários dias, só na data do serviço.

import { addDaysStr } from "./helpers";
import { dataDoDia, diaDe, diasDoCronograma, horarioValido, ordenarCronograma } from "./cronograma";
import type { ItemAgenda } from "./agenda";

export interface OcorrenciaDia {
  item: ItemAgenda;
  data: string;
  /** Dia do trabalho (1 em trabalho de um dia). */
  dia: number;
  /** Total de dias do trabalho. */
  totalDias: number;
  /** Primeiro horário do dia (cronograma do dia, senão o início do serviço). */
  inicio: string;
  /** Último horário do cronograma do dia, ou o fim do serviço no dia 1. "" = sem fim. */
  fim: string;
}

/** Em que dias (e horários) cada trabalho acontece. Sem data de serviço, fica fora. */
export function ocorrencias(itens: ItemAgenda[]): OcorrenciaDia[] {
  return itens.flatMap((item) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.data)) return [];
    const cronograma = ordenarCronograma(item.agendamento.cronograma ?? []);
    const dias = cronograma.length ? diasDoCronograma(cronograma) : [1];
    const totalDias = Math.max(...dias);
    const fimServico = item.orcamento?.servicoContrato?.horarioFim ?? "";
    return dias.map((dia) => {
      const horarios = cronograma.filter((c) => diaDe(c) === dia && horarioValido(c.horario)).map((c) => c.horario);
      const inicio = horarios[0] ?? (horarioValido(item.horario) ? item.horario : "");
      const ultimo = horarios.length > 1 ? horarios[horarios.length - 1] : "";
      return {
        item,
        data: dataDoDia(item.data, dia),
        dia,
        totalDias,
        inicio,
        fim: ultimo || (dia === 1 && horarioValido(fimServico) ? fimServico : ""),
      };
    });
  });
}

/** Ocorrências agrupadas por data, cada dia em ordem de horário (sem horário no fim). */
export function porData(lista: OcorrenciaDia[]): Map<string, OcorrenciaDia[]> {
  const mapa = new Map<string, OcorrenciaDia[]>();
  for (const o of lista) mapa.set(o.data, [...(mapa.get(o.data) ?? []), o]);
  for (const [k, v] of mapa) mapa.set(k, v.sort((a, b) => (a.inicio || "99").localeCompare(b.inicio || "99")));
  return mapa;
}

/**
 * Semanas do mês ("2026-12"), de domingo a sábado, completadas com os dias
 * dos meses vizinhos para a grade ficar retangular.
 */
export function semanasDoMes(mes: string): string[][] {
  const primeiro = `${mes}-01`;
  const diaSemana = new Date(`${primeiro}T00:00:00`).getDay();
  let dia = addDaysStr(primeiro, -diaSemana);
  const semanas: string[][] = [];
  do {
    const semana: string[] = [];
    for (let i = 0; i < 7; i++) {
      semana.push(dia);
      dia = addDaysStr(dia, 1);
    }
    semanas.push(semana);
  } while (dia.slice(0, 7) === mes);
  return semanas;
}

// ---------- .ics ----------

/** Texto escapado para o .ics (RFC 5545). */
function textoIcs(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Quebra linhas longas (máximo de 75 bytes por linha, continuação começa com espaço). */
function dobrar(linha: string): string {
  const partes: string[] = [];
  let atual = "";
  let bytes = 0;
  for (const c of linha) {
    const b = new TextEncoder().encode(c).length;
    if (bytes + b > (partes.length ? 74 : 75)) {
      partes.push(atual);
      atual = "";
      bytes = 0;
    }
    atual += c;
    bytes += b;
  }
  partes.push(atual);
  return partes.join("\r\n ");
}

const dataIcs = (d: string) => d.replace(/-/g, "");
const dataHoraIcs = (d: string, h: string) => `${dataIcs(d)}T${h.replace(":", "")}00`;
const somarHoras = (d: string, h: string, horas: number) => {
  const min = Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5)) + horas * 60;
  return { data: addDaysStr(d, Math.floor(min / 1440)), horario: `${String(Math.floor((min % 1440) / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}` };
};

export interface OpcoesIcs {
  /** Nome do calendário / da empresa. */
  nomeEmpresa: string;
  /** Momento da geração, ISO (vai em DTSTAMP). */
  agora: string;
}

/**
 * Um evento por dia de trabalho. Com horário: do início ao fim do dia (sem
 * fim conhecido, 2 horas; fim antes do início = passou da meia-noite). Sem
 * horário: evento de dia inteiro. Horário "flutuante" (sem fuso): o app de
 * agenda usa o fuso de quem importa, que é o do prestador.
 */
export function gerarIcs(lista: OcorrenciaDia[], opcoes: OpcoesIcs): string {
  const stamp = opcoes.agora.replace(/[-:]/g, "").replace(/\.\d+/, "").replace(/Z?$/, "Z");
  const linhas = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Orca Aqui//Agenda//PT-BR", "CALSCALE:GREGORIAN", `X-WR-CALNAME:${textoIcs(opcoes.nomeEmpresa || "Orça Aqui")}`];
  for (const o of lista) {
    const { item } = o;
    const titulo = [item.clienteNome, item.orcamento?.servicoContrato?.servico].filter(Boolean).join(" · ") + (o.totalDias > 1 ? ` (dia ${o.dia}/${o.totalDias})` : "");
    const cronogramaDoDia = ordenarCronograma(item.agendamento.cronograma ?? []).filter((c) => diaDe(c) === o.dia);
    const descricao = [
      ...cronogramaDoDia.map((c) => `${c.horario || "--:--"} ${c.titulo}${c.descricao ? ` (${c.descricao})` : ""}`),
      item.clienteTelefone ? `WhatsApp: ${item.clienteTelefone}` : "",
    ].filter(Boolean).join("\n");

    linhas.push("BEGIN:VEVENT", `UID:${item.agendamento.id}-${o.dia}@orcaaqui`, `DTSTAMP:${stamp}`);
    if (o.inicio) {
      const fim = o.fim && o.fim !== o.inicio ? { data: o.fim < o.inicio ? addDaysStr(o.data, 1) : o.data, horario: o.fim } : somarHoras(o.data, o.inicio, 2);
      linhas.push(`DTSTART:${dataHoraIcs(o.data, o.inicio)}`, `DTEND:${dataHoraIcs(fim.data, fim.horario)}`);
    } else {
      linhas.push(`DTSTART;VALUE=DATE:${dataIcs(o.data)}`, `DTEND;VALUE=DATE:${dataIcs(addDaysStr(o.data, 1))}`);
    }
    linhas.push(`SUMMARY:${textoIcs(titulo)}`);
    if (item.local) linhas.push(`LOCATION:${textoIcs(item.local)}`);
    if (descricao) linhas.push(`DESCRIPTION:${textoIcs(descricao)}`);
    linhas.push("END:VEVENT");
  }
  linhas.push("END:VCALENDAR");
  return linhas.map(dobrar).join("\r\n") + "\r\n";
}
