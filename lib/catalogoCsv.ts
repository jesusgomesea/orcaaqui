// Exportar e importar o catálogo (serviços e produtos) em CSV, para cadastrar ou
// reajustar em massa numa planilha. Puro, coberto por lib/catalogoCsv.test.ts.
//
// Importar NÃO duplica: cada linha atualiza o item que já existe — achado pelo
// código (coluna `codigo`, que o export traz) ou, sem código, por tipo +
// categoria + nome — e só cria o que não achou. O código de um item novo é
// sempre gerado pelo app (ele vai na `[ref]` das mensagens e não pode colidir).

import { chaveCabecalho, escreverCsv, escreverNumero, lerCsv, lerNumero } from "./csv";
import type { Servico, TipoCatalogo, UnidadeServico } from "./tipos";

export const COLUNAS_CATALOGO = [
  "tipo", "categoria", "nome", "descricao", "valor", "unidade", "preco_volume", "volume_min", "prazo", "ativo", "codigo",
] as const;

/** Cabeçalho legível; a importação aceita este ou as chaves acima, com ou sem acento. */
const ROTULOS: Record<(typeof COLUNAS_CATALOGO)[number], string> = {
  tipo: "Tipo",
  categoria: "Categoria",
  nome: "Nome",
  descricao: "Descrição",
  valor: "Valor",
  unidade: "Unidade",
  preco_volume: "Preço volume",
  volume_min: "Volume mín",
  prazo: "Prazo",
  ativo: "Ativo",
  codigo: "Código",
};

const APELIDOS: Record<string, (typeof COLUNAS_CATALOGO)[number]> = {
  volume_min: "volume_min",
  volume_minimo: "volume_min",
  a_partir_de: "volume_min",
  preco_por_volume: "preco_volume",
  valor_volume: "preco_volume",
  preco: "valor",
  valor_padrao: "valor",
  prazo_de_entrega: "prazo",
  cod: "codigo",
};

const UNIDADES: Record<string, UnidadeServico> = {
  un: "un", und: "un", unid: "un", unidade: "un", unidades: "un",
  hora: "hora", horas: "hora", h: "hora",
  foto: "foto", fotos: "foto",
  dia: "dia", dias: "dia", diaria: "dia", diarias: "dia",
  km: "km",
};

const NOME_UNIDADE: Record<UnidadeServico, string> = { un: "un", hora: "hora", foto: "foto", dia: "dia", km: "km" };

/** CSV do catálogo, pronto para abrir no Excel (`;`, BOM e números com vírgula). */
export function catalogoParaCsv(servicos: Servico[]): string {
  const ordenados = [...servicos].sort((a, b) =>
    `${a.tipo === "produto" ? 1 : 0}${a.categoria}${a.nome}`.localeCompare(`${b.tipo === "produto" ? 1 : 0}${b.categoria}${b.nome}`)
  );
  return escreverCsv(
    [
      COLUNAS_CATALOGO.map((c) => ROTULOS[c]),
      ...ordenados.map((s) => [
        s.tipo === "produto" ? "Produto" : "Serviço",
        s.categoria,
        s.nome,
        s.descricao,
        escreverNumero(s.valor),
        NOME_UNIDADE[s.unidade ?? "un"],
        s.precoVolume !== undefined ? escreverNumero(s.precoVolume) : "",
        s.volumeMin ?? "",
        s.prazo ?? "",
        s.ativo === false ? "não" : "sim",
        s.codigo ?? "",
      ]),
    ],
    { excel: true }
  );
}

/** Modelo vazio com duas linhas de exemplo, para quem vai montar a planilha do zero. */
export function modeloCatalogoCsv(): string {
  return escreverCsv(
    [
      COLUNAS_CATALOGO.map((c) => ROTULOS[c]),
      ["Serviço", "Ensaios", "Ensaio externo", "1h de ensaio em locação", "350,00", "un", "", "", "Em até 7 dias", "sim", ""],
      ["Serviço", "Extras", "Foto extra", "", "15,00", "foto", "10,00", "10", "", "sim", ""],
      ["Produto", "Álbuns", "Álbum 20x30", "Capa em couro, 20 lâminas", "450,00", "un", "", "", "Em até 30 dias", "sim", ""],
    ],
    { excel: true }
  );
}

export class ErroCatalogoCsv extends Error {}

export interface ErroLinha {
  /** Linha da planilha (o cabeçalho é a 1). */
  linha: number;
  motivo: string;
}

// Estoque fica fora da planilha: é uma contagem do que existe agora, não um dado de catálogo.
export type DadosCatalogo = Omit<Servico, "id" | "codigo" | "estoque">;

export interface PlanoImportacao {
  novos: DadosCatalogo[];
  atualizacoes: { id: string; nome: string; patch: Partial<DadosCatalogo> }[];
  /** Linhas iguais ao que já está cadastrado. */
  semMudanca: number;
  erros: ErroLinha[];
}

const chaveItem = (tipo: TipoCatalogo | undefined, categoria: string, nome: string) =>
  `${tipo === "produto" ? "p" : "s"}|${chaveCabecalho(categoria)}|${chaveCabecalho(nome)}`;

function lerTipo(v: string): TipoCatalogo | undefined | null {
  const t = chaveCabecalho(v);
  if (!t || t.startsWith("serv")) return undefined;
  if (t.startsWith("prod")) return "produto";
  return null;
}

function lerAtivo(v: string): boolean | null {
  const t = chaveCabecalho(v);
  if (!t || ["sim", "s", "1", "true", "ativo", "x"].includes(t)) return true;
  if (["nao", "n", "0", "false", "inativo"].includes(t)) return false;
  return null;
}

/** Coluna da planilha de onde sai cada campo. */
const COLUNA_DO_CAMPO: Record<keyof DadosCatalogo, (typeof COLUNAS_CATALOGO)[number]> = {
  tipo: "tipo",
  categoria: "categoria",
  nome: "nome",
  descricao: "descricao",
  valor: "valor",
  unidade: "unidade",
  precoVolume: "preco_volume",
  volumeMin: "volume_min",
  prazo: "prazo",
  ativo: "ativo",
};

/**
 * Campos que mudam de `atual` para `novo`, só entre as colunas que a planilha
 * trouxe: uma planilha só com Nome/Valor/Código reajusta preço sem apagar
 * descrição e prazo nem reativar o que está inativo. Dentro de uma coluna
 * presente, vazio conta (apaga o prazo, tira o preço por volume).
 */
function diferenca(atual: Servico, novo: DadosCatalogo, presentes: Set<string>): Partial<DadosCatalogo> {
  const patch: Partial<DadosCatalogo> = {};
  const campos = (Object.keys(COLUNA_DO_CAMPO) as (keyof DadosCatalogo)[]).filter((k) => presentes.has(COLUNA_DO_CAMPO[k]));
  for (const k of campos) {
    const a = k === "unidade" ? (atual.unidade ?? "un") : atual[k];
    const n = k === "unidade" ? (novo.unidade ?? "un") : novo[k];
    if (a !== n) (patch as Record<string, unknown>)[k] = novo[k];
  }
  return patch;
}

/** Lê o CSV e diz o que vai ser criado, atualizado e o que tem erro — sem gravar nada. */
export function planejarImportacaoCatalogo(texto: string, existentes: Servico[]): PlanoImportacao {
  const linhas = lerCsv(texto);
  if (linhas.length < 1) throw new ErroCatalogoCsv("O arquivo está vazio.");

  const colunas = linhas[0].map((h) => {
    const k = chaveCabecalho(h);
    return (COLUNAS_CATALOGO as readonly string[]).includes(k) ? k : APELIDOS[k];
  });
  if (!colunas.includes("nome") || !colunas.includes("valor")) {
    throw new ErroCatalogoCsv('A planilha precisa das colunas "Nome" e "Valor" na primeira linha. Use "Baixar modelo" para ver o formato.');
  }

  const presentes = new Set(colunas.filter(Boolean));
  // Preço por volume só vale com as duas colunas juntas.
  if (!presentes.has("preco_volume") || !presentes.has("volume_min")) {
    presentes.delete("preco_volume");
    presentes.delete("volume_min");
  }
  // Sem a coluna Tipo, acha o item em qualquer tipo; sem Categoria, só pelo nome.
  const semColunaTipo = !presentes.has("tipo");
  const comCategoria = presentes.has("categoria");
  const chave = (tipo: TipoCatalogo | undefined, categoria: string, nome: string) =>
    chaveItem(tipo, comCategoria ? categoria : "", nome);
  const porCodigo = new Map(existentes.filter((s) => s.codigo).map((s) => [s.codigo!.toUpperCase(), s]));
  const porChave = new Map(existentes.map((s) => [chave(s.tipo, s.categoria, s.nome), s]));
  const vistos = new Map<string, number>();

  const plano: PlanoImportacao = { novos: [], atualizacoes: [], semMudanca: 0, erros: [] };

  linhas.slice(1).forEach((celulas, i) => {
    const linha = i + 2;
    const v = (col: string) => (celulas[colunas.indexOf(col)] ?? "").trim();
    const erro = (motivo: string) => plano.erros.push({ linha, motivo });

    const nome = v("nome");
    if (!nome) return erro("sem nome");

    const tipo = lerTipo(v("tipo"));
    if (tipo === null) return erro(`tipo "${v("tipo")}" — use Serviço ou Produto`);

    const valor = lerNumero(v("valor"));
    if (valor === null || valor < 0) return erro(`valor "${v("valor")}" inválido`);

    const textoUnidade = chaveCabecalho(v("unidade"));
    const unidade = textoUnidade ? UNIDADES[textoUnidade] : "un";
    if (!unidade) return erro(`unidade "${v("unidade")}" — use un, hora, foto, dia ou km`);

    const pv = v("preco_volume");
    const vm = v("volume_min");
    let precoVolume: number | undefined;
    let volumeMin: number | undefined;
    if (pv || vm) {
      const p = lerNumero(pv);
      const m = lerNumero(vm);
      if (p === null || m === null) return erro("preço por volume precisa de \"Preço volume\" e \"Volume mín\" juntos");
      if (!Number.isInteger(m) || m < 2) return erro("\"Volume mín\" precisa ser um número inteiro a partir de 2");
      if (p < 0 || p >= valor) return erro("\"Preço volume\" precisa ser menor que o valor");
      precoVolume = p;
      volumeMin = m;
    }

    const ativo = lerAtivo(v("ativo"));
    if (ativo === null) return erro(`ativo "${v("ativo")}" — use sim ou não`);

    const categoria = v("categoria");
    const prazo = v("prazo");
    const dados: DadosCatalogo = {
      categoria,
      nome,
      descricao: v("descricao"),
      valor,
      ...(unidade !== "un" ? { unidade } : {}),
      ...(precoVolume !== undefined ? { precoVolume, volumeMin } : {}),
      ...(prazo ? { prazo } : {}),
      ...(ativo ? {} : { ativo: false }),
      ...(tipo ? { tipo } : {}),
    };

    const codigo = v("codigo").toUpperCase();
    const existente =
      (codigo && porCodigo.get(codigo)) ||
      porChave.get(chave(tipo, categoria, nome)) ||
      (semColunaTipo ? porChave.get(chave("produto", categoria, nome)) : undefined);
    if (semColunaTipo && existente) {
      delete dados.tipo;
      if (existente.tipo) dados.tipo = existente.tipo;
    }
    const chaveDaLinha = existente ? `id:${existente.id}` : `novo:${chave(tipo, categoria, nome)}`;
    const repetida = vistos.get(chaveDaLinha);
    if (repetida) return erro(`repete o item da linha ${repetida}`);
    vistos.set(chaveDaLinha, linha);

    if (!existente) {
      plano.novos.push(dados);
      return;
    }
    const patch = diferenca(existente, dados, presentes);
    if (Object.keys(patch).length) plano.atualizacoes.push({ id: existente.id, nome: existente.nome, patch });
    else plano.semMudanca++;
  });

  return plano;
}
