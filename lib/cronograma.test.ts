import { describe, expect, test } from "vitest";
import {
  aplicarModelo,
  formatarDeslocamento,
  lerDeslocamento,
  modelosCronogramaPadrao,
  normalizarModelosCronograma,
  ordenarCronograma,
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
    expect(normalizarModelosCronograma(undefined).map((m) => m.nome)).toEqual(["Evento", "Casamento", "Atendimento no local"]);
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
