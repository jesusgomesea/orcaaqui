import { aprovarLink, lerLinkPublico } from "@/lib/server/aprovacoes";
import { respostaDeFalha } from "@/lib/server/blobs";
import { limparNome, motivoSemAprovacao, TOKEN_VALIDO } from "@/lib/aprovacao";
import { hojeNoFuso } from "@/lib/documentos/formatos";

// Rotas PÚBLICAS do link de aprovação (sem login): quem tem o token vê o
// orçamento e aprova. Nunca devolvem o id da conta nem leem o estado dela.

const NAO_ENCONTRADO = { erro: "Link não encontrado. Confira se ele foi copiado inteiro." };
const SEM_CACHE = { "Cache-Control": "no-store" };

/** GET ?t=<token> → `{ snapshot, aprovadoEm?, aprovadoPor? }`. */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("t") ?? "";
  if (!TOKEN_VALIDO.test(token)) return Response.json(NAO_ENCONTRADO, { status: 404 });
  try {
    const link = await lerLinkPublico(token);
    if (!link) return Response.json(NAO_ENCONTRADO, { status: 404 });
    return Response.json(link, { headers: SEM_CACHE });
  } catch (e) {
    return respostaDeFalha("aprovacao", e);
  }
}

/** POST `{ t, nome }` → aprova (a primeira aprovação vale) e devolve o link atualizado. */
export async function POST(request: Request) {
  let corpo: Record<string, unknown>;
  try {
    const texto = await request.text();
    if (texto.length > 2_000) return Response.json({ erro: "Corpo inválido." }, { status: 400 });
    corpo = JSON.parse(texto);
  } catch {
    return Response.json({ erro: "Corpo inválido." }, { status: 400 });
  }
  const token = typeof corpo?.t === "string" ? corpo.t : "";
  if (!TOKEN_VALIDO.test(token)) return Response.json(NAO_ENCONTRADO, { status: 404 });
  const nome = limparNome(corpo.nome);
  if (!nome) return Response.json({ erro: "Informe seu nome para aprovar." }, { status: 422 });
  try {
    const link = await lerLinkPublico(token);
    if (!link) return Response.json(NAO_ENCONTRADO, { status: 404 });
    if (link.aprovadoEm) return Response.json(link, { headers: SEM_CACHE });
    const motivo = motivoSemAprovacao(link.snapshot, hojeNoFuso());
    if (motivo) return Response.json({ erro: motivo }, { status: 409 });
    const aprovado = await aprovarLink(token, nome, new Date().toISOString());
    if (!aprovado) return Response.json(NAO_ENCONTRADO, { status: 404 });
    return Response.json(aprovado, { headers: SEM_CACHE });
  } catch (e) {
    return respostaDeFalha("aprovacao", e);
  }
}
