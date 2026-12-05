import { describe, expect, test } from "vitest";
import { chaveCabecalho, decodificarArquivo, escreverCsv, escreverNumero, lerCsv, lerNumero } from "./csv";

describe("lerCsv", () => {
  test("vírgula, aspas dobradas e quebra de linha dentro de aspas", () => {
    expect(lerCsv('nome,obs\nAna,"linha1\nlinha2"\n"Bia ""B""",x\n')).toEqual([
      ["nome", "obs"],
      ["Ana", "linha1\nlinha2"],
      ['Bia "B"', "x"],
    ]);
  });

  test("ponto e vírgula do Excel pt-BR, BOM, CRLF e linhas vazias", () => {
    expect(lerCsv("\uFEFFNome;Valor\r\nÁlbum;1.500,00\r\n;\r\n\r\nFoto;15,5\r\n")).toEqual([
      ["Nome", "Valor"],
      ["Álbum", "1.500,00"],
      ["Foto", "15,5"],
    ]);
  });

  test("tab como separador e última linha sem quebra", () => {
    expect(lerCsv("a\tb\n1\t2")).toEqual([["a", "b"], ["1", "2"]]);
  });
});

describe("escreverCsv", () => {
  test("Excel: ; + BOM + CRLF e aspas quando precisa", () => {
    const csv = escreverCsv([["Nome", "Obs"], ["Ana; Bia", 'diz "oi"\nok']], { excel: true });
    expect(csv).toBe('\uFEFFNome;Obs\r\n"Ana; Bia";"diz ""oi""\nok"\r\n');
    expect(lerCsv(csv)).toEqual([["Nome", "Obs"], ["Ana; Bia", 'diz "oi"\nok']]);
  });
});

describe("números e cabeçalho", () => {
  test.each([
    ["1.500,00", 1500], ["1500,5", 1500.5], ["1500.5", 1500.5], ["R$ 2.350,90", 2350.9],
    ["1.500", 1500], ["1,500.25", 1500.25], ["0", 0], ["", null], ["abc", null], ["12,3,4", null],
  ])("lerNumero(%j) = %j", (t, esperado) => expect(lerNumero(t)).toBe(esperado));

  test("escreverNumero com vírgula e 2 casas", () => {
    expect(escreverNumero(1500)).toBe("1500,00");
    expect(escreverNumero(0.1 + 0.2)).toBe("0,30");
  });

  test("chaveCabecalho tira acento, caixa e espaço", () => {
    expect(chaveCabecalho(" Preço volume ")).toBe("preco_volume");
    expect(chaveCabecalho("Volume mín")).toBe("volume_min");
  });
});

test("decodificarArquivo: UTF-8 válido, senão Windows-1252 (CSV salvo pelo Excel)", () => {
  expect(decodificarArquivo(new TextEncoder().encode("Álbum").buffer as ArrayBuffer)).toBe("Álbum");
  // "Álbum" em Windows-1252: Á = 0xC1
  expect(decodificarArquivo(new Uint8Array([0xc1, 0x6c, 0x62, 0x75, 0x6d]).buffer)).toBe("Álbum");
});

test("clientes: CSV do Excel (;) com observação de várias linhas volta igual", async () => {
  const { clientesParaCsv, csvParaClientes } = await import("./helpers");
  const ana = { id: "1", nome: "Ana", documento: "", telefone: "(86) 9", email: "", endereco: "Rua A; 10", observacoes: "linha1\nlinha2" };
  expect(csvParaClientes(clientesParaCsv([ana]))).toEqual([{ nome: "Ana", documento: "", telefone: "(86) 9", email: "", endereco: "Rua A; 10", observacoes: "linha1\nlinha2" }]);
  expect(csvParaClientes("Nome;E-mail\nBia;bia@x.com")).toEqual([{ nome: "Bia", documento: "", telefone: "", email: "bia@x.com", endereco: "", observacoes: "" }]);
});
