import { describe, expect, test } from "vitest";
import {
  aplicarModelo,
  dataDoDia,
  diaDe,
  diasDoCronograma,
  formatarDeslocamento,
  lerDeslocamento,
  modelosCronogramaPadrao,
  normalizarModelosCronograma,
  ordenarCronograma,
  removerDia,
} from "./cronograma";
import type { ItemCronograma } from "./tipos";

const item = (horario: string, titulo: string): ItemCronograma => ({ id: titulo, horario, titulo });

describe("aplicarModelo", () => {
  const casamento = modelosCronogramaPadrao().find((m) => m.id === "casamento")!;

  test("horários saem do início do serviço", () => {
    const c = aplicarModelo(casamento, "16:00");
    expect(c.map((i) => `${i.horario} ${i.titulo}`)).toEqual([
      "13:00 Preparação dos noivos",
      "15:30 Chegada dos convidados",
      "16:00 Cerimônia",
      "16:45 Fotos em família e cumprimentos",
      "18:00 Recepção",
      "21:00 Encerramento",
    ]);
    expect(new Set(c.map((i) => i.id)).size).toBe(c.length);
  });

  test("atravessa a meia-noite", () => {
    expect(aplicarModelo(casamento, "20:00").at(-1)?.horario).toBe("01:00");
  });

  test("sem horário de início, os horários ficam em branco", () => {
    expect(aplicarModelo(casamento, "").every((i) => i.horario === "")).toBe(true);
  });
});

describe("ordenarCronograma", () => {
  test("por horário; sem horário no fim, na ordem em que estava", () => {
    const c = [item("", "Nota A"), item("17:00", "Família"), item("16:00", "Cerimônia"), item("", "Nota B")];
    expect(ordenarCronograma(c).map((i) => i.titulo)).toEqual(["Cerimônia", "Família", "Nota A", "Nota B"]);
  });

  test("festa que passa da meia-noite fica no fim", () => {
    const c = [item("01:00", "Encerramento"), item("20:00", "Cerimônia"), item("22:00", "Festa")];
    expect(ordenarCronograma(c).map((i) => i.titulo)).toEqual(["Cerimônia", "Festa", "Encerramento"]);
  });
});

describe("deslocamento do modelo", () => {
  test.each([
    ["-2h", -120], ["+1h30", 90], ["45min", 45], ["-0:30", -30], ["1:15", 75], ["0", 0], ["início", 0], ["", null],
  ])("lê %s", (texto, esperado) => {
    expect(lerDeslocamento(texto)).toBe(esperado);
  });

  test.each(["abc", "90", "1h75", "30h"])("recusa %s", (texto) => {
    expect(lerDeslocamento(texto)).toBeUndefined();
  });

  test("escreve de volta", () => {
    expect([-90, 0, 45, 120, null].map(formatarDeslocamento)).toEqual(["-1h30", "no início", "+45min", "+2h", "sem horário"]);
    for (const m of [-90, 45, 120, -30]) expect(lerDeslocamento(formatarDeslocamento(m))).toBe(m);
  });
});

describe("normalizarModelosCronograma", () => {
  test("sem o campo, ganha os exemplos; lixo é descartado", () => {
    expect(normalizarModelosCronograma(undefined).map((m) => m.nome)).toEqual(["Evento", "Casamento", "Atendimento no local", "Obra / reforma", "Curso"]);
    const m = normalizarModelosCronograma([
      { id: "x", nome: "Aniversário", itens: [{ id: "1", minutos: 30.4, titulo: "Parabéns" }, { titulo: "" }, { titulo: "Bolo", minutos: "x" }] },
      { nome: "" },
      "lixo",
    ]);
    expect(m).toEqual([
      { id: "x", nome: "Aniversário", itens: [{ id: "1", minutos: 30, titulo: "Parabéns" }, { id: expect.any(String), minutos: null, titulo: "Bolo" }] },
    ]);
  });
});

describe("vários dias", () => {
  const obra = modelosCronogramaPadrao().find((m) => m.id === "obra")!;
  const curso = modelosCronogramaPadrao().find((m) => m.id === "curso")!;

  test("o modelo de obra vai do dia 1 ao 5 e mantém os dias ao aplicar", () => {
    const c = aplicarModelo(obra, "07:00");
    expect(diasDoCronograma(c)).toEqual([1, 2, 3, 4, 5]);
    expect(c.filter((i) => diaDe(i) === 2).map((i) => `${i.horario} ${i.titulo}`)).toEqual([
      "07:00 Instalações elétricas e hidráulicas",
      "16:00 Fim do expediente",
    ]);
    expect(c[0]).not.toHaveProperty("dia"); // dia 1 fica sem o campo
    expect(diasDoCronograma(aplicarModelo(curso, "08:00"))).toEqual([1, 2]);
  });

  test("ordena dia a dia, e por horário dentro do dia", () => {
    const c = [{ ...item("08:00", "B2"), dia: 2 }, item("10:00", "A2"), { ...item("07:00", "B1"), dia: 2 }, item("08:00", "A1")];
    expect(ordenarCronograma(c).map((i) => i.titulo)).toEqual(["A1", "A2", "B1", "B2"]);
  });

  test("data de cada dia sai da data do serviço", () => {
    expect(dataDoDia("2026-12-30", 3)).toBe("2027-01-01");
    expect(dataDoDia("", 2)).toBe("");
  });

  test("remover um dia puxa os seguintes", () => {
    const c = [item("", "A"), { ...item("", "B"), dia: 2 }, { ...item("", "C"), dia: 3 }];
    expect(removerDia(c, 2)).toEqual([item("", "A"), { ...item("", "C"), dia: 2 }]);
    expect(removerDia(c, 1)).toEqual([item("", "B"), { ...item("", "C"), dia: 2 }]);
  });

  test("dia inválido vindo de backup vira dia 1", () => {
    const m = normalizarModelosCronograma([{ id: "x", nome: "X", itens: [{ id: "1", minutos: 0, titulo: "a", dia: 2 }, { id: "2", minutos: 0, titulo: "b", dia: 0.5 }] }]);
    expect(m[0].itens.map((i) => i.dia)).toEqual([2, undefined]);
  });
});
