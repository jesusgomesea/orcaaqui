import { describe, expect, test } from "vitest";
import { gerarIcs, ocorrencias, porData, semanasDoMes } from "./calendario";
import type { ItemAgenda } from "./agenda";
import type { Agendamento, ItemCronograma, Orcamento } from "./tipos";

function item(p: { id: string; data: string; horario?: string; fim?: string; cronograma?: ItemCronograma[]; local?: string }): ItemAgenda {
  const agendamento = { id: p.id, cronograma: p.cronograma } as Agendamento;
  const orcamento = { servicoContrato: { servico: "Reforma", horarioFim: p.fim ?? "" } } as Orcamento;
  return { agendamento, orcamento, clienteNome: "Ana; Souza", clienteTelefone: "(86) 99999-8888", data: p.data, horario: p.horario ?? "", local: p.local ?? "", criadoEm: "", situacao: "ativo" };
}

describe("ocorrências", () => {
  test("trabalho de um dia: data e horário do serviço", () => {
    expect(ocorrencias([item({ id: "a", data: "2026-12-14", horario: "16:00", fim: "22:00" })])).toMatchObject([
      { data: "2026-12-14", dia: 1, totalDias: 1, inicio: "16:00", fim: "22:00" },
    ]);
  });

  test("obra de vários dias aparece em cada dia, com os horários do cronograma", () => {
    const cronograma: ItemCronograma[] = [
      { id: "1", horario: "07:00", titulo: "Demolição" },
      { id: "2", horario: "16:00", titulo: "Fim" },
      { id: "3", horario: "08:00", titulo: "Pintura", dia: 3 },
    ];
    const o = ocorrencias([item({ id: "a", data: "2026-12-30", horario: "07:00", cronograma })]);
    expect(o.map((x) => [x.data, x.dia, x.totalDias, x.inicio, x.fim])).toEqual([
      ["2026-12-30", 1, 3, "07:00", "16:00"],
      ["2027-01-01", 3, 3, "08:00", ""],
    ]);
  });

  test("sem data fica fora; porData ordena por horário", () => {
    const lista = ocorrencias([item({ id: "a", data: "" }), item({ id: "b", data: "2026-12-14", horario: "18:00" }), item({ id: "c", data: "2026-12-14" }), item({ id: "d", data: "2026-12-14", horario: "09:00" })]);
    expect(porData(lista).get("2026-12-14")?.map((x) => x.item.agendamento.id)).toEqual(["d", "b", "c"]);
  });
});

describe("semanasDoMes", () => {
  test("dezembro de 2026 começa numa terça", () => {
    const s = semanasDoMes("2026-12");
    expect(s[0]).toEqual(["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"]);
    expect(s.at(-1)?.[6]).toBe("2027-01-02");
    expect(s).toHaveLength(5);
  });
});

describe("gerarIcs", () => {
  const agora = "2026-12-05T10:20:30.123Z";
  test("evento com horário, local escapado e fim padrão de 2h", () => {
    const ics = gerarIcs(ocorrencias([item({ id: "a", data: "2026-12-14", horario: "23:00", local: "Rua A, 10" })]), { nomeEmpresa: "Studio", agora });
    expect(ics).toContain("BEGIN:VCALENDAR\r\n");
    expect(ics).toContain("UID:a-1@orcaaqui\r\n");
    expect(ics).toContain("DTSTAMP:20261205T102030Z\r\n");
    expect(ics).toContain("DTSTART:20261214T230000\r\nDTEND:20261215T010000\r\n");
    expect(ics).toContain("SUMMARY:Ana\\; Souza · Reforma\r\n");
    expect(ics).toContain("LOCATION:Rua A\\, 10\r\n");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  test("sem horário vira dia inteiro; vários dias numeram o título", () => {
    const cronograma: ItemCronograma[] = [{ id: "1", horario: "", titulo: "A" }, { id: "2", horario: "", titulo: "B", dia: 2 }];
    const ics = gerarIcs(ocorrencias([item({ id: "a", data: "2026-12-14", cronograma })]), { nomeEmpresa: "Studio", agora });
    expect(ics).toContain("DTSTART;VALUE=DATE:20261215\r\nDTEND;VALUE=DATE:20261216");
    expect(ics).toContain("(dia 2/2)");
  });

  test("linhas longas são dobradas em até 75 bytes", () => {
    const local = "Avenida muito comprida com acentuação ".repeat(5);
    const ics = gerarIcs(ocorrencias([item({ id: "a", data: "2026-12-14", horario: "10:00", local })]), { nomeEmpresa: "S", agora });
    for (const l of ics.split("\r\n")) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    expect(ics.replace(/\r\n /g, "")).toContain(`LOCATION:${local.trim()}`);
  });
});
