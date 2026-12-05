// CSV sem dependência, pensado para o Excel em português:
// - lê separador `,`, `;` ou tab (detectado pelo cabeçalho), aspas com quebra de
//   linha dentro, aspas dobradas, BOM e CRLF;
// - escreve com `;` + BOM quando é para abrir no Excel (com `,` o Excel em
//   pt-BR joga tudo numa coluna só);
// - decodifica o arquivo como UTF-8 e, se não for, como Windows-1252 (o "CSV
//   separado por vírgulas" que o Excel salva no Windows).
// Puro, coberto por lib/csv.test.ts.

export type SeparadorCsv = "," | ";" | "\t";

/** Separador mais frequente fora de aspas na primeira linha. */
function detectarSeparador(texto: string): SeparadorCsv {
  const contagem: Record<SeparadorCsv, number> = { ",": 0, ";": 0, "\t": 0 };
  let aspas = false;
  for (const c of texto) {
    if (c === '"') aspas = !aspas;
    else if (!aspas && (c === "\n" || c === "\r")) break;
    else if (!aspas && c in contagem) contagem[c as SeparadorCsv]++;
  }
  const [maisUsado, vezes] = (Object.entries(contagem) as [SeparadorCsv, number][]).sort((a, b) => b[1] - a[1])[0];
  return vezes > 0 ? maisUsado : ",";
}

/** Linhas e células do CSV. Linhas totalmente vazias são descartadas. */
export function lerCsv(bruto: string): string[][] {
  const texto = bruto.replace(/^﻿/, "");
  const sep = detectarSeparador(texto);
  const linhas: string[][] = [];
  let linha: string[] = [];
  let celula = "";
  let aspas = false;

  const fecharLinha = () => {
    linha.push(celula);
    if (linha.some((c) => c.trim() !== "")) linhas.push(linha);
    linha = [];
    celula = "";
  };

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c === '"' && texto[i + 1] === '"') { celula += '"'; i++; }
      else if (c === '"') aspas = false;
      else celula += c;
    } else if (c === '"') {
      aspas = true;
    } else if (c === sep) {
      linha.push(celula);
      celula = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && texto[i + 1] === "\n") i++;
      fecharLinha();
    } else {
      celula += c;
    }
  }
  if (celula !== "" || linha.length) fecharLinha();
  return linhas;
}

function celulaCsv(v: unknown, sep: SeparadorCsv): string {
  const s = String(v ?? "");
  return s.includes(sep) || /["\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Monta o CSV. Com `excel`, usa `;`, CRLF e BOM para o Excel em pt-BR abrir certo. */
export function escreverCsv(linhas: unknown[][], opcoes: { excel?: boolean } = {}): string {
  const sep: SeparadorCsv = opcoes.excel ? ";" : ",";
  const fim = opcoes.excel ? "\r\n" : "\n";
  const corpo = linhas.map((l) => l.map((v) => celulaCsv(v, sep)).join(sep)).join(fim);
  return opcoes.excel ? `﻿${corpo}${fim}` : corpo;
}

/** "Preço volume" → "preco_volume" (sem acento, minúsculo, espaço vira _). */
export function chaveCabecalho(h: string): string {
  return h
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

/**
 * Número escrito à brasileira ou não: "1.500,00", "1500.5", "R$ 150", "150,5".
 * Vazio ou inválido → null.
 */
export function lerNumero(texto: string): number | null {
  const t = texto.replace(/R\$|\s/gi, "").trim();
  if (!t) return null;
  let normal: string;
  if (t.includes(",") && t.includes(".")) {
    // O último dos dois é o separador decimal.
    normal = t.lastIndexOf(",") > t.lastIndexOf(".") ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
  } else if (t.includes(",")) {
    normal = t.replace(/\./g, "").replace(",", ".");
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) {
    normal = t.replace(/\./g, ""); // 1.500 = mil e quinhentos
  } else {
    normal = t;
  }
  if (!/^-?\d+(\.\d+)?$/.test(normal)) return null;
  const n = Number(normal);
  return Number.isFinite(n) ? n : null;
}

/** 1500 → "1500,00" (o Excel em pt-BR lê como número). */
export function escreverNumero(n: number): string {
  return (Math.round(n * 100) / 100).toFixed(2).replace(".", ",");
}

/** Texto do arquivo: UTF-8 se for válido, senão Windows-1252 (CSV salvo pelo Excel). */
export function decodificarArquivo(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
