import { usuarioLogado } from "@/app/api/documentos/_comum";
import { situacaoDosLinks } from "@/lib/server/aprovacoes";
import { respostaDeFalha } from "@/lib/server/blobs";

/** POST `{ tokens }` (com login) → `{ aprovados: [{ token, orcamentoId, aprovadoEm, aprovadoPor? }] }`. */
export async function POST(request: Request) {
  try {
    const usuario = await usuarioLogado();
    if (!usuario) return Response.json({ erro: "Não autenticado" }, { status: 401 });
    const corpo = (await request.json().catch(() => null)) as { tokens?: unknown } | null;
    const tokens = Array.isArray(corpo?.tokens) ? corpo.tokens.filter((t): t is string => typeof t === "string").slice(0, 40) : [];
    const aprovados = tokens.length ? await situacaoDosLinks(usuario.id, tokens) : [];
    return Response.json({ aprovados }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return respostaDeFalha("aprovacao", e);
  }
}
