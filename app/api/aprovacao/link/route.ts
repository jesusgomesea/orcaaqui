import { usuarioLogado } from "@/app/api/documentos/_comum";
import { salvarLink } from "@/lib/server/aprovacoes";
import { respostaDeFalha } from "@/lib/server/blobs";
import { LIMITE_SNAPSHOT, lerSnapshot, TOKEN_VALIDO } from "@/lib/aprovacao";

/**
 * POST `{ snapshot, token? }` (com login) → `{ token, aprovadoEm? }`. Cria o
 * link de aprovação ou atualiza a foto de um link ainda não aprovado.
 */
export async function POST(request: Request) {
  let usuario;
  try {
    usuario = await usuarioLogado();
  } catch (e) {
    return respostaDeFalha("aprovacao", e);
  }
  if (!usuario) return Response.json({ erro: "Não autenticado" }, { status: 401 });

  let corpo: Record<string, unknown>;
  try {
    const texto = await request.text();
    if (texto.length > LIMITE_SNAPSHOT + 1_000) return Response.json({ erro: "Orçamento grande demais para o link (a logo é grande?)." }, { status: 413 });
    corpo = JSON.parse(texto);
  } catch {
    return Response.json({ erro: "Corpo inválido." }, { status: 400 });
  }
  const snapshot = lerSnapshot(corpo?.snapshot);
  if (!snapshot) return Response.json({ erro: "Orçamento inválido para o link." }, { status: 400 });
  const token = typeof corpo.token === "string" && TOKEN_VALIDO.test(corpo.token) ? corpo.token : undefined;
  try {
    const r = await salvarLink(usuario.id, snapshot, token, new Date().toISOString());
    return Response.json(r);
  } catch (e) {
    return respostaDeFalha("aprovacao", e);
  }
}
