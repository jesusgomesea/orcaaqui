"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { Download, FileSpreadsheet, Trash2, UploadCloud } from "lucide-react";
import { useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input, Textarea, Label } from "@/components/ui/input";
import { TableWrap, Table, Thead, Th, Tr, Td } from "@/components/ui/table";
import { downloadFile, formatMoney, todayStr } from "@/lib/helpers";
import { decodificarArquivo } from "@/lib/csv";
import {
  catalogoParaCsv, ErroCatalogoCsv, modeloCatalogoCsv, planejarImportacaoCatalogo, type PlanoImportacao,
} from "@/lib/catalogoCsv";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { nomeUnidade, UNIDADES } from "@/lib/gerador";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Servico, TipoCatalogo, UnidadeServico } from "@/lib/tipos";


type ServicoForm = Omit<Servico, "id"> & { id?: string; _isEdit: boolean };

function servicoVazio(tipo: TipoCatalogo): Omit<Servico, "id"> {
  return { categoria: "", nome: "", descricao: "", valor: 0, ...(tipo === "produto" ? { tipo } : {}) };
}

const ehProduto = (s: Pick<Servico, "tipo">) => s.tipo === "produto";
const nomeTipo = (s: Pick<Servico, "tipo">) => (ehProduto(s) ? "produto" : "serviço");

type Filtro = "todos" | TipoCatalogo;

function ServicoForm({
  servico,
  onSave,
  onCancel,
}: {
  servico: ServicoForm;
  onSave: (dados: ServicoForm) => void;
  onCancel: () => void;
}) {
  const [f, setF] = useState(servico);
  const set = (patch: Partial<ServicoForm>) => setF((p) => ({ ...p, ...patch }));

  const temVolume = f.precoVolume !== undefined || f.volumeMin !== undefined;

  const handleSave = () => {
    if (!f.nome.trim()) { toast.error(`Informe o nome do ${nomeTipo(f)}.`); return; }
    if (temVolume) {
      if (!f.volumeMin || f.volumeMin < 2) { toast.error("A quantidade mínima do preço por volume precisa ser 2 ou mais."); return; }
      if (f.precoVolume === undefined || f.precoVolume >= f.valor) { toast.error("O preço por volume precisa ser menor que o valor padrão."); return; }
    }
    onSave(f);
  };

  return (
    <>
      <DialogTitle>{servico._isEdit ? "Editar" : "Novo"} {nomeTipo(f)}</DialogTitle>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label>Tipo</Label>
          <Select value={f.tipo ?? "servico"} onValueChange={(v) => set({ tipo: v === "produto" ? "produto" : undefined })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="servico">Serviço — o que você faz (ensaio, cobertura, edição)</SelectItem>
              <SelectItem value="produto">Produto — o que você entrega (álbum, pendrive, quadro)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Categoria</Label>
          <Input value={f.categoria} onChange={(e) => set({ categoria: e.target.value })} placeholder={ehProduto(f) ? "Ex: Álbuns" : "Ex: Ensaios"} />
        </div>
        <div>
          <Label>Nome *</Label>
          <Input value={f.nome} onChange={(e) => set({ nome: e.target.value })} autoFocus />
        </div>
        <div className="sm:col-span-2">
          <Label>Descrição</Label>
          <Textarea rows={2} value={f.descricao} onChange={(e) => set({ descricao: e.target.value })} />
        </div>
        <div>
          <Label>Valor padrão (por unidade)</Label>
          <Input type="number" min="0" step="0.01" value={f.valor} onChange={(e) => set({ valor: Number(e.target.value) || 0 })} />
        </div>
        <div>
          <Label>Unidade</Label>
          <Select value={f.unidade ?? "un"} onValueChange={(v) => set({ unidade: v as UnidadeServico })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {UNIDADES.map((u) => <SelectItem key={u.id} value={u.id}>{u.nome}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {ehProduto(f) && (
          <div className="sm:col-span-2 rounded-2xl border border-border p-3">
            <label className="flex cursor-pointer items-center gap-2 text-[13px] text-text">
              <input
                type="checkbox"
                className="h-4 w-4 accent-primary"
                checked={f.estoque !== undefined}
                onChange={(e) => set({ estoque: e.target.checked ? 0 : undefined })}
              />
              Controlar estoque
            </label>
            {f.estoque !== undefined && (
              <div className="mt-2">
                <Label>Quantidade em estoque agora</Label>
                <Input type="number" step="1" value={f.estoque} onChange={(e) => set({ estoque: Number(e.target.value) || 0 })} />
                <p className="mt-1 text-[11.5px] text-text-muted">
                  Baixa sozinho quando um orçamento com este produto é aprovado e volta se ele for cancelado ou deixar de ser aprovado. Os já aprovados contam como entregues.
                </p>
              </div>
            )}
          </div>
        )}
        <div className="sm:col-span-2">
          <Label>Prazo de entrega (opcional)</Label>
          <Input value={f.prazo ?? ""} onChange={(e) => set({ prazo: e.target.value || undefined })} placeholder="Ex: Em até 7 dias" />
        </div>
        <div className="sm:col-span-2 rounded-2xl border border-border p-3">
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-text">
            <input
              type="checkbox"
              className="h-4 w-4 accent-primary"
              checked={temVolume}
              onChange={(e) => set(e.target.checked ? { volumeMin: 10, precoVolume: f.valor } : { volumeMin: undefined, precoVolume: undefined })}
            />
            Preço menor por volume
          </label>
          {temVolume && (
            <div className="mt-2 grid grid-cols-2 gap-3">
              <div>
                <Label>A partir de (quantidade)</Label>
                <Input type="number" min="2" step="1" value={f.volumeMin ?? ""} onChange={(e) => set({ volumeMin: Math.floor(Number(e.target.value) || 0) })} />
              </div>
              <div>
                <Label>Preço por unidade</Label>
                <Input type="number" min="0" step="0.01" value={f.precoVolume ?? ""} onChange={(e) => set({ precoVolume: Number(e.target.value) || 0 })} />
              </div>
              <p className="col-span-2 text-[11.5px] text-text-muted">Atingida a quantidade, TODAS as unidades saem pelo preço por volume.</p>
            </div>
          )}
        </div>
        <label className="sm:col-span-2 flex cursor-pointer items-center gap-2 text-[13px] text-text">
          <input type="checkbox" className="h-4 w-4 accent-primary" checked={f.ativo !== false} onChange={(e) => set({ ativo: e.target.checked ? undefined : false })} />
          Ativo (aparece no gerador de orçamento)
        </label>
      </div>
      {f.codigo && <p className="mt-3 text-[11.5px] text-text-muted">Código na mensagem do orçamento: <code>{f.codigo}</code></p>}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button onClick={handleSave}>Salvar</Button>
      </div>
    </>
  );
}

export default function ServicosPage() {
  const { empresaAtiva, addServico, updateServico, removeServico } = useStore();
  const [modalServico, setModalServico] = useState<ServicoForm | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [filtro, setFiltro] = useState<Filtro>("todos");
  const csvInputRef = useRef<HTMLInputElement>(null);
  const [plano, setPlano] = useState<PlanoImportacao | null>(null);
  const qtdProdutos = empresaAtiva.servicos.filter(ehProduto).length;
  const qtdServicos = empresaAtiva.servicos.length - qtdProdutos;
  const list = [...empresaAtiva.servicos]
    .filter((s) => filtro === "todos" || (filtro === "produto") === ehProduto(s))
    .sort((a, b) => (a.categoria + a.nome).localeCompare(b.categoria + b.nome));

  const openNovo = (tipo: TipoCatalogo) => { setModalServico({ ...servicoVazio(tipo), _isEdit: false }); setModalOpen(true); };
  const openEditar = (s: Servico) => { setModalServico({ ...s, _isEdit: true }); setModalOpen(true); };

  const handleSave = (dados: ServicoForm) => {
    const { _isEdit, id, ...campos } = dados;
    if (_isEdit && id) updateServico(id, campos);
    else addServico(campos);
    setModalOpen(false);
    toast.success(ehProduto(dados) ? "Produto salvo." : "Serviço salvo.");
  };

  const nomeArquivo = (o: string) => `${o}-${(empresaAtiva.nome || "orcaaqui").replace(/[\\/:*?"<>|]+/g, "")}-${todayStr()}.csv`;

  const handleExportar = () => {
    if (empresaAtiva.servicos.length === 0) { toast.error("Nada no catálogo para exportar."); return; }
    downloadFile(nomeArquivo("catalogo"), catalogoParaCsv(empresaAtiva.servicos), "text/csv;charset=utf-8");
    toast.success("Catálogo exportado. Edite na planilha e importe de volta para atualizar em massa.");
  };

  const handleModelo = () => downloadFile("modelo-catalogo.csv", modeloCatalogoCsv(), "text/csv;charset=utf-8");

  const handleArquivo = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const arquivo = input.files?.[0];
    if (!arquivo) return;
    try {
      const texto = decodificarArquivo(await arquivo.arrayBuffer());
      const p = planejarImportacaoCatalogo(texto, empresaAtiva.servicos);
      if (!p.novos.length && !p.atualizacoes.length && !p.erros.length) {
        toast.info(p.semMudanca ? "A planilha é igual ao catálogo: nada para importar." : "Nenhuma linha encontrada no arquivo.");
        return;
      }
      setPlano(p);
    } catch (erro) {
      toast.error(erro instanceof ErroCatalogoCsv ? erro.message : "Não foi possível ler o arquivo CSV.");
    } finally {
      input.value = "";
    }
  };

  const confirmarImportacao = () => {
    if (!plano) return;
    for (const novo of plano.novos) addServico(novo);
    for (const a of plano.atualizacoes) updateServico(a.id, a.patch);
    const partes = [
      plano.novos.length && `${plano.novos.length} novo(s)`,
      plano.atualizacoes.length && `${plano.atualizacoes.length} atualizado(s)`,
    ].filter(Boolean);
    toast.success(`Catálogo importado: ${partes.join(", ")}.`);
    setPlano(null);
  };

  const handleExcluir = (s: Servico) => {
    if (!confirm(`Confirma a exclusão de "${s.nome}"?`)) return;
    removeServico(s.id);
    toast.success(ehProduto(s) ? "Produto excluído." : "Serviço excluído.");
  };

  return (
    <div>
      <h1 className="mb-5 text-[21px] font-bold text-text">Serviços e produtos</h1>
      <p className="mb-4 text-[13px] text-text-muted">
        Cadastre o que você faz (serviços) e o que você entrega (produtos, como álbum ou pendrive), por categoria e com preço padrão. Os dois alimentam o gerador de orçamento (com preço por volume e prazo) e o seletor do formulário livre. Mudar um preço avisa, ao colar uma mensagem antiga, que a tabela mudou.
      </p>
      <div className="mb-4 flex flex-wrap gap-2.5">
        <Button onClick={() => openNovo("servico")}>+ Novo serviço</Button>
        <Button variant="secondary" onClick={() => openNovo("produto")}>+ Novo produto</Button>
        <Button variant="secondary" onClick={() => csvInputRef.current?.click()}>
          <UploadCloud className="h-4 w-4" strokeWidth={1.8} /> Importar CSV
        </Button>
        <Button variant="secondary" onClick={handleExportar}>
          <Download className="h-4 w-4" strokeWidth={1.8} /> Exportar CSV
        </Button>
        <Button variant="ghost" onClick={handleModelo}>
          <FileSpreadsheet className="h-4 w-4" strokeWidth={1.8} /> Baixar modelo
        </Button>
        <input ref={csvInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleArquivo} />
      </div>
      <Tabs value={filtro} onValueChange={(v) => setFiltro(v as Filtro)}>
        <TabsList>
          <TabsTrigger value="todos">Todos ({empresaAtiva.servicos.length})</TabsTrigger>
          <TabsTrigger value="servico">Serviços ({qtdServicos})</TabsTrigger>
          <TabsTrigger value="produto">Produtos ({qtdProdutos})</TabsTrigger>
        </TabsList>
      </Tabs>
      <Card className="p-0 md:p-5">
        {list.length === 0 ? (
          <EmptyState
            message={filtro === "produto" ? "Nenhum produto cadastrado ainda." : filtro === "servico" ? "Nenhum serviço cadastrado ainda." : "Nada cadastrado ainda."}
          />
        ) : (
          <>
          <ul className="divide-y divide-border md:hidden">
            {list.map((s) => (
              <li key={s.id} className="flex items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13.5px] font-semibold text-text">
                    {s.nome} {ehProduto(s) && <Badge tone="green">Produto</Badge>} {s.ativo === false && <Badge>Inativo</Badge>} {s.estoque !== undefined && <Badge tone={s.estoque <= 0 ? "red" : "gray"}>{s.estoque <= 0 ? "Sem estoque" : `${s.estoque} em estoque`}</Badge>}
                  </div>
                  <div className="text-[12px] text-text-muted">
                    {formatMoney(s.valor, empresaAtiva.moeda)} / {nomeUnidade(s.unidade)}
                    {s.precoVolume !== undefined && s.volumeMin !== undefined && ` · ${formatMoney(s.precoVolume, empresaAtiva.moeda)} a partir de ${s.volumeMin}`}
                  </div>
                  {(s.categoria || s.prazo) && (
                    <div className="truncate text-[11.5px] text-text-muted">{[s.categoria, s.prazo].filter(Boolean).join(" · ")}</div>
                  )}
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <Button variant="secondary" size="sm" onClick={() => openEditar(s)}>Editar</Button>
                  <Button variant="danger" size="sm" onClick={() => handleExcluir(s)} aria-label={`Excluir ${s.nome}`}>
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <TableWrap className="hidden md:block">
            <Table>
              <Thead><tr><Th>Categoria</Th><Th>Nome</Th><Th>Valor</Th><Th>Prazo</Th><Th></Th></tr></Thead>
              <tbody>
                {list.map((s) => (
                  <Tr key={s.id}>
                    <Td>{s.categoria || "-"}</Td>
                    <Td className="font-semibold">
                      {s.nome} {ehProduto(s) && <Badge tone="green">Produto</Badge>} {s.ativo === false && <Badge>Inativo</Badge>} {s.estoque !== undefined && <Badge tone={s.estoque <= 0 ? "red" : "gray"}>{s.estoque <= 0 ? "Sem estoque" : `${s.estoque} em estoque`}</Badge>}
                    </Td>
                    <Td>
                      {formatMoney(s.valor, empresaAtiva.moeda)}
                      <span className="text-text-muted"> / {nomeUnidade(s.unidade)}</span>
                      {s.precoVolume !== undefined && s.volumeMin !== undefined && (
                        <div className="text-[11.5px] text-text-muted">
                          {formatMoney(s.precoVolume, empresaAtiva.moeda)} a partir de {s.volumeMin}
                        </div>
                      )}
                    </Td>
                    <Td>{s.prazo || "-"}</Td>
                    <Td className="whitespace-nowrap">
                      <div className="flex justify-end gap-1.5">
                        <Button variant="secondary" size="sm" onClick={() => openEditar(s)}>Editar</Button>
                        <Button variant="danger" size="sm" onClick={() => handleExcluir(s)}>Excluir</Button>
                      </div>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </TableWrap>
          </>
        )}
      </Card>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          {modalServico && <ServicoForm servico={modalServico} onSave={handleSave} onCancel={() => setModalOpen(false)} />}
        </DialogContent>
      </Dialog>

      <Dialog open={!!plano} onOpenChange={(aberto) => !aberto && setPlano(null)}>
        <DialogContent>
          {plano && (
            <>
              <DialogTitle>Importar catálogo</DialogTitle>
              <ul className="mb-3 space-y-1 text-[13.5px] text-text">
                <li><strong>{plano.novos.length}</strong> novo(s) para cadastrar</li>
                <li><strong>{plano.atualizacoes.length}</strong> já cadastrado(s) para atualizar</li>
                {plano.semMudanca > 0 && <li className="text-text-muted">{plano.semMudanca} igual(is) ao que já está cadastrado</li>}
              </ul>
              {plano.atualizacoes.length > 0 && (
                <details className="mb-3 text-[12.5px] text-text-muted">
                  <summary className="cursor-pointer">Ver o que será atualizado</summary>
                  <ul className="mt-1.5 max-h-40 list-disc space-y-0.5 overflow-y-auto pl-5">
                    {plano.atualizacoes.map((a) => (
                      <li key={a.id}>{a.nome}: {Object.keys(a.patch).join(", ")}</li>
                    ))}
                  </ul>
                </details>
              )}
              {plano.erros.length > 0 && (
                <div className="mb-3 rounded-xl border border-danger-border bg-danger-tint p-2.5 text-[12.5px] text-danger" role="alert">
                  <div className="mb-1 font-semibold">{plano.erros.length} linha(s) com problema ficarão de fora:</div>
                  <ul className="max-h-40 list-disc space-y-0.5 overflow-y-auto pl-5">
                    {plano.erros.map((e) => <li key={e.linha}>Linha {e.linha}: {e.motivo}</li>)}
                  </ul>
                </div>
              )}
              <p className="mb-4 text-[12px] text-text-muted">
                Os itens são achados pelo código (coluna Código do arquivo exportado) ou por tipo, categoria e nome. Colunas que não estão na planilha não mudam nada. Nada é excluído.
              </p>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setPlano(null)}>Cancelar</Button>
                <Button onClick={confirmarImportacao} disabled={!plano.novos.length && !plano.atualizacoes.length}>Importar</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
