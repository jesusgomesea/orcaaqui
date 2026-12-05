import { describe, expect, test } from "vitest";
import { catalogoParaCsv, ErroCatalogoCsv, modeloCatalogoCsv, planejarImportacaoCatalogo } from "./catalogoCsv";
import type { Servico } from "./tipos";

const existentes: Servico[] = [
  { id: "s1", codigo: "ENS", categoria: "Ensaios", nome: "Ensaio externo", descricao: "1h", valor: 350, prazo: "Em até 7 dias" },
  { id: "s2", codigo: "FTX", categoria: "Extras", nome: "Foto extra", descricao: "", valor: 15, unidade: "foto", precoVolume: 10, volumeMin: 10 },
  { id: "p1", codigo: "ALB", categoria: "Álbuns", nome: "Álbum 20x30", descricao: "", valor: 450, tipo: "produto", ativo: false },
];

describe("exportar", () => {
  test("ida e volta: o export reimportado não muda nada", () => {
    const plano = planejarImportacaoCatalogo(catalogoParaCsv(existentes), existentes);
    expect(plano).toEqual({ novos: [], atualizacoes: [], semMudanca: 3, erros: [] });
  });

  test("formato para o Excel: ; e números com vírgula", () => {
    const csv = catalogoParaCsv(existentes);
    expect(csv.startsWith("\uFEFFTipo;Categoria;Nome;")).toBe(true);
    expect(csv).toContain("Produto;Álbuns;Álbum 20x30;;450,00;un;;;;não;ALB");
    expect(csv).toContain("Serviço;Extras;Foto extra;;15,00;foto;10,00;10;;sim;FTX");
  });

  test("o modelo importa sem erro num catálogo vazio", () => {
    const plano = planejarImportacaoCatalogo(modeloCatalogoCsv(), []);
    expect(plano.erros).toEqual([]);
    expect(plano.novos.map((n) => n.nome)).toEqual(["Ensaio externo", "Foto extra", "Álbum 20x30"]);
    expect(plano.novos[2].tipo).toBe("produto");
  });
});

describe("importar", () => {
  test("atualiza pelo código, pelo nome (sem código) e cria o resto", () => {
    const csv = [
      "Tipo;Categoria;Nome;Valor;Código",
      "Serviço;Ensaios;Ensaio externo NOVO NOME;400,00;ENS", // pelo código: muda nome e valor
      "Produto;Álbuns;álbum 20X30;500;", // pelo nome (ignora caixa)
      "Produto;Molduras;Quadro 30x40;180;", // novo
    ].join("\n");
    const plano = planejarImportacaoCatalogo(csv, existentes);
    expect(plano.erros).toEqual([]);
    expect(plano.atualizacoes).toEqual([
      // Só as colunas presentes mudam: descrição, prazo e "inativo" ficam como estavam.
      { id: "s1", nome: "Ensaio externo", patch: { nome: "Ensaio externo NOVO NOME", valor: 400 } },
      { id: "p1", nome: "Álbum 20x30", patch: { nome: "álbum 20X30", valor: 500 } },
    ]);
    expect(plano.novos).toEqual([{ categoria: "Molduras", nome: "Quadro 30x40", descricao: "", valor: 180, tipo: "produto" }]);
  });

  test("reajuste só com Código e Valor: muda o preço e nada mais", () => {
    const plano = planejarImportacaoCatalogo(["Código;Nome;Valor", "FTX;Foto extra;18,00", "ALB;Álbum 20x30;450"].join("\n"), existentes);
    expect(plano).toEqual({ novos: [], atualizacoes: [{ id: "s2", nome: "Foto extra", patch: { valor: 18 } }], semMudanca: 1, erros: [] });
  });

  test("coluna presente e vazia apaga: prazo em branco tira o prazo", () => {
    const plano = planejarImportacaoCatalogo(["Código;Nome;Valor;Prazo", "ENS;Ensaio externo;350;"].join("\n"), existentes);
    expect(plano.atualizacoes).toEqual([{ id: "s1", nome: "Ensaio externo", patch: { prazo: undefined } }]);
  });

  test("sem a coluna Tipo, acha o produto e não o transforma em serviço", () => {
    const plano = planejarImportacaoCatalogo("Categoria,Nome,Valor,Ativo\nÁlbuns,Álbum 20x30,450,não", existentes);
    expect(plano).toEqual({ novos: [], atualizacoes: [], semMudanca: 1, erros: [] });
  });

  test("erros por linha não impedem as outras", () => {
    const csv = [
      "nome,valor,tipo,unidade,preco_volume,volume_min,ativo",
      ",10,,,,,", // sem nome
      "A,abc,,,,,", // valor
      "B,10,kit,,,,", // tipo
      "C,10,,caixa,,,", // unidade
      "D,10,,,5,,", // volume pela metade
      "E,10,,,12,5,", // preço volume maior
      "F,10,,,5,1,", // volume mínimo
      "G,10,,,,,talvez", // ativo
      "H,10,,horas,8,4,sim", // ok
      "H,11,,,,,", // repetido
    ].join("\n");
    const plano = planejarImportacaoCatalogo(csv, []);
    expect(plano.erros.map((e) => e.linha)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 11]);
    expect(plano.erros.at(-1)?.motivo).toBe("repete o item da linha 10");
    expect(plano.novos).toEqual([{ categoria: "", nome: "H", descricao: "", valor: 10, unidade: "hora", precoVolume: 8, volumeMin: 4 }]);
  });

  test("sem as colunas Nome e Valor, recusa o arquivo inteiro", () => {
    expect(() => planejarImportacaoCatalogo("produto;preço\nx;1", existentes)).toThrow(ErroCatalogoCsv);
    expect(() => planejarImportacaoCatalogo("", existentes)).toThrow(ErroCatalogoCsv);
  });
});
