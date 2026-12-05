import { describe, expect, test } from "vitest";
import { crc16, gerarPixCopiaECola, normalizarChavePix, normalizarPix, pixDaEmpresa } from "./pix";

describe("BR Code", () => {
  test("exemplo do manual do Banco Central", () => {
    const codigo = gerarPixCopiaECola({ chave: "123e4567-e12b-12d1-a456-426655440000", nome: "Fulano de Tal", cidade: "BRASILIA" });
    expect(codigo).toBe(
      "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D"
    );
  });

  test("com valor, sem acento e com txid", () => {
    const codigo = gerarPixCopiaECola({ chave: "+5586999998888", nome: "Estúdio Ação Ótima Fotografia Ltda", cidade: "Teresina", valor: 1500, txid: "ORC-0012" });
    expect(codigo).toContain("54071500.00");
    expect(codigo).toContain("5925Estudio Acao Otima Fotog");
    expect(codigo).toContain("6008Teresina");
    expect(codigo).toContain("62110507ORC0012");
    expect(codigo.slice(-4)).toBe(crc16(codigo.slice(0, -4)));
  });

  test("descrição cabe no campo da conta", () => {
    const codigo = gerarPixCopiaECola({ chave: "a@b.co", nome: "X", cidade: "Y", descricao: "x".repeat(200) });
    const tamanho26 = Number(codigo.slice(codigo.indexOf("26") + 2, codigo.indexOf("26") + 4));
    expect(tamanho26).toBeLessThanOrEqual(99);
  });
});

describe("chave", () => {
  test.each([
    ["cpf", "123.456.789-09", "12345678909"],
    ["cpf", "12.345.678/0001-95", "12345678000195"],
    ["telefone", "(86) 99999-8888", "+5586999998888"],
    ["telefone", "+55 86 99999-8888", "+5586999998888"],
    ["email", " Contato@Empresa.com ", "contato@empresa.com"],
    ["aleatoria", "123E4567-E12B-12D1-A456-426655440000", "123e4567-e12b-12d1-a456-426655440000"],
  ] as const)("%s %s", (tipo, chave, esperado) => {
    expect(normalizarChavePix(tipo, chave)).toBe(esperado);
  });

  test.each([["cpf", "123"], ["telefone", "999"], ["email", "sem-arroba"], ["aleatoria", "abc"]] as const)("recusa %s %s", (tipo, chave) => {
    expect(normalizarChavePix(tipo, chave)).toBeNull();
  });

  test("pix da empresa usa o nome da empresa quando o do recebedor está vazio", () => {
    expect(pixDaEmpresa({ tipo: "email", chave: "a@b.co", nome: "", cidade: "Teresina" }, "Studio Luz")).toEqual({ chave: "a@b.co", nome: "Studio Luz", cidade: "Teresina" });
    expect(pixDaEmpresa({ tipo: "cpf", chave: "1", nome: "", cidade: "" }, "X")).toBeNull();
    expect(normalizarPix({ tipo: "boleto", chave: "x" })).toBeUndefined();
  });
});
