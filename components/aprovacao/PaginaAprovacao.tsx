"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { documentoDoLink, motivoSemAprovacao, TOKEN_VALIDO, type LinkPublico } from "@/lib/aprovacao";
import { corHexValida, corSobre, COR_MARCA } from "@/lib/cor";
import { linkWhatsApp } from "@/lib/gerador";
import { todayStr } from "@/lib/helpers";

type Estado = { tipo: "carregando" } | { tipo: "erro"; mensagem: string } | { tipo: "ok"; link: LinkPublico };

const dataHora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Página pública: o cliente vê o orçamento e aprova. Sem login. */
export function PaginaAprovacao() {
  const token = useSearchParams().get("t") ?? "";
  const [estado, setEstado] = useState<Estado>(() =>
    TOKEN_VALIDO.test(token) ? { tipo: "carregando" } : { tipo: "erro", mensagem: "Link incompleto. Confira se ele foi copiado inteiro." }
  );
  const [nome, setNome] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erroAprovar, setErroAprovar] = useState("");

  useEffect(() => {
    if (!TOKEN_VALIDO.test(token)) return;
    let ativo = true;
    fetch(`/api/aprovacao?t=${token}`, { cache: "no-store" })
      .then(async (r) => {
        const corpo = await r.json().catch(() => ({}));
        if (!ativo) return;
        if (!r.ok) { setEstado({ tipo: "erro", mensagem: corpo.erro ?? "Não foi possível abrir o orçamento." }); return; }
        setEstado({ tipo: "ok", link: corpo as LinkPublico });
        setNome((corpo as LinkPublico).snapshot.cliente?.nome ?? "");
      })
      .catch(() => ativo && setEstado({ tipo: "erro", mensagem: "Sem conexão. Tente de novo em instantes." }));
    return () => { ativo = false; };
  }, [token]);

  const link = estado.tipo === "ok" ? estado.link : null;
  const html = useMemo(() => (link ? documentoDoLink(link.snapshot) : ""), [link]);
  const cor = link && corHexValida(link.snapshot.empresa.corPrimaria) ? link.snapshot.empresa.corPrimaria : COR_MARCA;

  // A cor da empresa vira o destaque da página, como CorDaEmpresa faz no app (no <html>,
  // porque os tons derivados saem por color-mix de :root).
  useEffect(() => {
    const raiz = document.documentElement.style;
    raiz.setProperty("--primary", cor);
    raiz.setProperty("--sobre-primary", corSobre(cor));
    return () => {
      raiz.removeProperty("--primary");
      raiz.removeProperty("--sobre-primary");
    };
  }, [cor]);

  const aprovar = async (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) { setErroAprovar("Informe seu nome."); return; }
    setEnviando(true);
    setErroAprovar("");
    try {
      const r = await fetch("/api/aprovacao", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ t: token, nome }),
      });
      const corpo = await r.json().catch(() => ({}));
      if (!r.ok) { setErroAprovar(corpo.erro ?? "Não foi possível aprovar. Tente de novo."); return; }
      setEstado({ tipo: "ok", link: corpo as LinkPublico });
    } catch {
      setErroAprovar("Sem conexão. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  };

  if (!link) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg items-center px-4 text-center text-text">
        <p className="w-full text-[14px] text-text-muted">{estado.tipo === "erro" ? estado.mensagem : "Abrindo o orçamento…"}</p>
      </main>
    );
  }

  const { snapshot, aprovadoEm, aprovadoPor } = link;
  const motivo = aprovadoEm ? null : motivoSemAprovacao(snapshot, todayStr());
  const telefone = snapshot.empresa.telefone;

  return (
    <main className="mx-auto w-full max-w-[860px] px-3 py-6 text-text sm:px-6 sm:py-10">
      <h1 className="mb-1 text-[20px] font-bold">{snapshot.empresa.nome || "Orçamento"}</h1>
      <p className="mb-4 text-[13px] text-text-muted">Orçamento {snapshot.numero}{snapshot.cliente?.nome ? ` para ${snapshot.cliente.nome}` : ""}</p>

      <div className="vidro mb-5 rounded-[var(--radius-cartao)] p-4 sm:p-6">
        {aprovadoEm ? (
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-primary-texto" strokeWidth={1.8} />
            <div className="text-[14px]">
              <b>Orçamento aprovado.</b> {aprovadoPor ? `Aprovado por ${aprovadoPor}` : "Aprovado"} em {dataHora(aprovadoEm)}. {snapshot.empresa.nome || "A empresa"} vai entrar em contato para os próximos passos.
            </div>
          </div>
        ) : motivo ? (
          <p className="text-[14px]">{motivo}</p>
        ) : (
          <form onSubmit={aprovar} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Label>Seu nome</Label>
              <Input value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" maxLength={80} />
            </div>
            <Button type="submit" disabled={enviando}>{enviando ? "Aprovando…" : "Aprovar orçamento"}</Button>
          </form>
        )}
        {erroAprovar && <p className="mt-2 text-[13px] text-danger">{erroAprovar}</p>}
        {telefone && (
          <a
            className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-primary-texto hover:underline"
            href={linkWhatsApp(telefone, `Olá! Sobre o orçamento ${snapshot.numero}: `)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle className="h-4 w-4" strokeWidth={1.8} /> Tirar dúvida ou pedir ajuste pelo WhatsApp
          </a>
        )}
      </div>

      {/* O mesmo documento do PDF: autocontido, com cores claras fixas e tudo escapado (gerarOrcamentoHtml). */}
      <div className="overflow-x-auto rounded-[var(--radius-cartao)] bg-white p-3 text-[#111] sm:p-6" dangerouslySetInnerHTML={{ __html: html }} />
    </main>
  );
}
