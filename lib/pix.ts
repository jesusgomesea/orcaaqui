// Pix "copia e cola" (BR Code estático do Banco Central), gerado só a partir
// da chave Pix da empresa: sem banco, sem custo. Cola em qualquer app de banco.
// Formato: Manual de Padrões para Iniciação do Pix (EMV-MPM), campos TLV com
// CRC16-CCITT no fim. Puro, coberto por lib/pix.test.ts.

import type { PixEmpresa, TipoChavePix } from "./tipos";

export const TIPOS_CHAVE_PIX: { valor: TipoChavePix; rotulo: string; exemplo: string }[] = [
  { valor: "cpf", rotulo: "CPF ou CNPJ", exemplo: "123.456.789-09" },
  { valor: "telefone", rotulo: "Telefone", exemplo: "(86) 99999-8888" },
  { valor: "email", rotulo: "E-mail", exemplo: "contato@empresa.com" },
  { valor: "aleatoria", rotulo: "Chave aleatória", exemplo: "123e4567-e12b-12d1-a456-426655440000" },
];

const digitos = (s: string) => s.replace(/\D/g, "");

/** Chave no formato que o Pix exige, ou null se não for válida para o tipo. */
export function normalizarChavePix(tipo: TipoChavePix, chave: string): string | null {
  const t = chave.trim();
  switch (tipo) {
    case "cpf": {
      const d = digitos(t);
      return d.length === 11 || d.length === 14 ? d : null;
    }
    case "telefone": {
      let d = digitos(t);
      if (d.startsWith("55") && d.length >= 12) d = d.slice(2);
      return d.length === 10 || d.length === 11 ? `+55${d}` : null;
    }
    case "email": {
      const e = t.toLowerCase();
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 77 ? e : null;
    }
    case "aleatoria": {
      const a = t.toLowerCase();
      return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(a) ? a : null;
    }
  }
}

/** Texto do BR Code: sem acento, só ASCII imprimível, cortado no tamanho do campo. */
function ascii(s: string, max: number): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\x20-\x7E]/g, "")
    .trim()
    .slice(0, max);
}

const tlv = (id: string, valor: string) => `${id}${String(valor.length).padStart(2, "0")}${valor}`;

/** CRC16-CCITT (polinômio 0x1021, início 0xFFFF), em 4 hexadecimais maiúsculos. */
export function crc16(texto: string): string {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export interface DadosPix {
  chave: string;
  nome: string;
  cidade: string;
  /** Em reais; ausente ou zero = quem paga digita o valor. */
  valor?: number;
  /** Identificador que aparece no extrato (até 25 letras/números); ausente = "***". */
  txid?: string;
  /** Mensagem para quem paga (curta; alguns bancos mostram). */
  descricao?: string;
}

/** Código "Pix copia e cola". A chave já deve estar normalizada (`normalizarChavePix`). */
export function gerarPixCopiaECola(d: DadosPix): string {
  // O campo 26 inteiro cabe em 99: GUI (18) + chave (4 + tamanho) + descrição (4 + tamanho).
  const descricao = d.descricao ? ascii(d.descricao, Math.max(0, 73 - d.chave.length)) : "";
  const conta = tlv("00", "br.gov.bcb.pix") + tlv("01", d.chave) + (descricao ? tlv("02", descricao) : "");
  const txid = (d.txid ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***";
  const valor = d.valor && d.valor > 0 ? (Math.round(d.valor * 100) / 100).toFixed(2) : "";
  const corpo =
    tlv("00", "01") +
    tlv("26", conta) +
    tlv("52", "0000") +
    tlv("53", "986") +
    (valor ? tlv("54", valor) : "") +
    tlv("58", "BR") +
    tlv("59", ascii(d.nome, 25) || "RECEBEDOR") +
    tlv("60", ascii(d.cidade, 15) || "BRASIL") +
    tlv("62", tlv("05", txid)) +
    "6304";
  return corpo + crc16(corpo);
}

/** Pix vindo de backup ou servidor: tipo desconhecido ou sem chave = sem Pix. */
export function normalizarPix(bruto: unknown): PixEmpresa | undefined {
  if (typeof bruto !== "object" || bruto === null) return undefined;
  const b = bruto as Record<string, unknown>;
  const tipo = TIPOS_CHAVE_PIX.find((t) => t.valor === b.tipo)?.valor;
  const texto = (v: unknown) => (typeof v === "string" ? v : "");
  if (!tipo || !texto(b.chave).trim()) return undefined;
  return { tipo, chave: texto(b.chave), nome: texto(b.nome), cidade: texto(b.cidade) };
}

/** Pix da empresa pronto para uso, ou null se faltar algo (chave inválida). */
export function pixDaEmpresa(pix: PixEmpresa | undefined, nomeEmpresa: string): Omit<DadosPix, "valor" | "txid" | "descricao"> | null {
  if (!pix) return null;
  const chave = normalizarChavePix(pix.tipo, pix.chave);
  if (!chave) return null;
  return { chave, nome: pix.nome.trim() || nomeEmpresa, cidade: pix.cidade };
}
