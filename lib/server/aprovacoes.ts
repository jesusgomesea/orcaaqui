import "server-only";

import { randomBytes } from "node:crypto";
import { comLimite, storeBlobs } from "@/lib/server/blobs";
import { TOKEN_VALIDO, type LinkPublico, type SnapshotAprovacao } from "@/lib/aprovacao";

// Links de aprovação (ver lib/aprovacao.ts). Store própria, fora do estado
// principal: o navegador regrava o estado inteiro a cada alteração, então
// qualquer registro do servidor dentro dele seria apagado.
// Chave: `link/<token>.json`. O token (128 bits aleatórios) é o segredo do link.

const store = () => storeBlobs("orcaaqui-aprovacoes");
const chave = (token: string) => `link/${token}.json`;

interface LinkGravado extends LinkPublico {
  usuarioId: string;
  orcamentoId: string;
  criadoEm: string;
  atualizadoEm: string;
}

const novoToken = () => randomBytes(16).toString("hex");

async function ler(token: string) {
  if (!TOKEN_VALIDO.test(token)) return null;
  const r = await comLimite("Leitura do link (Netlify Blobs)", store().getWithMetadata(chave(token), { type: "json" }));
  return r ? { link: r.data as LinkGravado, etag: r.etag } : null;
}

/**
 * Cria o link, ou atualiza a foto de um link do mesmo orçamento e da mesma
 * conta que ainda não foi aprovado. Devolve o token, ou null se o token
 * informado não serve (de outra conta/orçamento) — aí o app pede um novo.
 */
export async function salvarLink(
  usuarioId: string,
  snapshot: SnapshotAprovacao,
  tokenAtual: string | undefined,
  agora: string
): Promise<{ token: string; aprovadoEm?: string } | null> {
  if (tokenAtual) {
    const atual = await ler(tokenAtual);
    if (atual && atual.link.usuarioId === usuarioId && atual.link.orcamentoId === snapshot.orcamento.id) {
      // Já aprovado: a foto que o cliente aprovou fica como está.
      if (atual.link.aprovadoEm) return { token: tokenAtual, aprovadoEm: atual.link.aprovadoEm };
      const r = await comLimite(
        "Gravação do link (Netlify Blobs)",
        store().setJSON(chave(tokenAtual), { ...atual.link, snapshot, atualizadoEm: agora }, { onlyIfMatch: atual.etag })
      );
      // Perdeu a corrida para uma aprovação no mesmo instante: relê.
      if (!r.modified) return salvarLink(usuarioId, snapshot, tokenAtual, agora);
      return { token: tokenAtual };
    }
  }
  for (let i = 0; i < 3; i++) {
    const token = novoToken();
    const link: LinkGravado = { usuarioId, orcamentoId: snapshot.orcamento.id, snapshot, criadoEm: agora, atualizadoEm: agora };
    const r = await comLimite("Gravação do link (Netlify Blobs)", store().setJSON(chave(token), link, { onlyIfNew: true }));
    if (r.modified) return { token };
  }
  throw new Error("Não foi possível criar o link.");
}

/** Para a página pública: a foto e a situação, nunca o id da conta. */
export async function lerLinkPublico(token: string): Promise<LinkPublico | null> {
  const r = await ler(token);
  if (!r) return null;
  const { snapshot, aprovadoEm, aprovadoPor } = r.link;
  return { snapshot, ...(aprovadoEm ? { aprovadoEm } : {}), ...(aprovadoPor ? { aprovadoPor } : {}) };
}

/** Marca como aprovado (idempotente: a primeira aprovação vale). */
export async function aprovarLink(token: string, nome: string, agora: string): Promise<LinkPublico | null> {
  for (let i = 0; i < 4; i++) {
    const r = await ler(token);
    if (!r) return null;
    if (r.link.aprovadoEm) return lerLinkPublico(token);
    const novo: LinkGravado = { ...r.link, aprovadoEm: agora, ...(nome ? { aprovadoPor: nome } : {}) };
    const g = await comLimite("Gravação da aprovação (Netlify Blobs)", store().setJSON(chave(token), novo, { onlyIfMatch: r.etag }));
    if (g.modified) return { snapshot: novo.snapshot, aprovadoEm: agora, ...(nome ? { aprovadoPor: nome } : {}) };
  }
  throw new Error("Não foi possível registrar a aprovação. Tente de novo.");
}

/** Situação dos links da conta (para o app aplicar as aprovações). Token de outra conta é ignorado. */
export async function situacaoDosLinks(usuarioId: string, tokens: string[]) {
  const lidos = await Promise.all(tokens.filter((t) => TOKEN_VALIDO.test(t)).map(async (t) => ({ t, r: await ler(t) })));
  return lidos
    .filter(({ r }) => r && r.link.usuarioId === usuarioId && r.link.aprovadoEm)
    .map(({ t, r }) => ({ token: t, orcamentoId: r!.link.orcamentoId, aprovadoEm: r!.link.aprovadoEm!, ...(r!.link.aprovadoPor ? { aprovadoPor: r!.link.aprovadoPor } : {}) }));
}
