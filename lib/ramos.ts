// Ramo de atividade: um ponto de partida para quem chega de uma área
// específica. Cada ramo sugere um catálogo de exemplo, as etapas da Agenda,
// modelos de cronograma e de checklist e as condições padrão. Nada aqui é
// regra: tudo vira dado comum da empresa e pode ser editado ou apagado.
// Puro, coberto por lib/ramos.test.ts.

import { codigoServicoLivre } from "./estado";
import { modelosCronogramaPadrao } from "./cronograma";
import { uuid } from "./helpers";
import type { ConfigEmpresa, Empresa, EtapaAgenda, ModeloChecklist, Servico, UnidadeServico } from "./tipos";

/** [nome, descrição, valor, unidade, prazo?, produto?] */
type Item = [string, string, number, UnidadeServico, string?, "produto"?];

export interface Ramo {
  id: string;
  nome: string;
  /** Quem se encaixa, em poucas palavras. */
  exemplos: string;
  /** Categoria → itens. */
  catalogo: Record<string, Item[]>;
  /** Em ordem; a última é a de concluído. */
  etapas: [string, string, string][];
  /** Ids de `modelosCronogramaPadrao()`. */
  cronogramas: string[];
  checklists: [string, string, string[]][];
  condicoes: string;
}

const CONDICOES_PADRAO = "Sinal de 40% na confirmação, restante na entrega.";

export const RAMOS: Ramo[] = [
  {
    id: "fotografia",
    nome: "Fotografia e vídeo",
    exemplos: "ensaios, casamentos, eventos, filmagem",
    catalogo: {
      Ensaios: [
        ["Ensaio externo", "Ensaio em locação, com fotos tratadas", 350, "hora", "Em até 10 dias"],
        ["Ensaio de gestante", "Ensaio com até 2 trocas de roupa", 450, "un", "Em até 10 dias"],
      ],
      Eventos: [
        ["Cobertura de evento", "Fotógrafo no local, fotos tratadas em galeria online", 300, "hora", "Em até 15 dias"],
        ["Casamento", "Making of, cerimônia e festa", 3500, "un", "Em até 45 dias"],
        ["Fotos extras", "Fotos tratadas além do pacote", 15, "foto"],
      ],
      Produtos: [
        ["Álbum 30x30", "Álbum com 20 lâminas", 600, "un", "Em até 30 dias", "produto"],
        ["Pendrive personalizado", "Pendrive com todas as fotos", 80, "un", undefined, "produto"],
      ],
    },
    etapas: [
      ["recebido", "Recebido", "Orçamento aprovado, falta confirmar a data"],
      ["confirmado", "Confirmado", "Data combinada com o cliente"],
      ["sinal_pago", "Sinal pago", "Data reservada"],
      ["realizado", "Realizado", "Fotos feitas, em edição"],
      ["entregue", "Entregue", "Galeria e produtos entregues"],
    ],
    cronogramas: ["evento", "casamento", "atendimento"],
    checklists: [
      ["foto-equipamento", "Equipamento", ["Baterias carregadas", "Cartões formatados", "Lentes limpas", "Flash e pilhas", "Equipamento reserva"]],
      ["foto-entrega", "Entrega das fotos", ["Seleção", "Edição", "Galeria online enviada", "Backup em dois lugares", "Pedir avaliação / indicação"]],
    ],
    condicoes: CONDICOES_PADRAO,
  },
  {
    id: "eventos",
    nome: "Eventos e festas",
    exemplos: "buffet, decoração, DJ, cerimonial",
    catalogo: {
      Festa: [
        ["Decoração", "Decoração completa do espaço", 1500, "un"],
        ["Buffet por pessoa", "Salgados, doces e bebidas não alcoólicas", 65, "un"],
        ["DJ e som", "Som, iluminação básica e DJ", 250, "hora"],
        ["Cerimonial", "Roteiro e coordenação no dia", 1200, "un"],
        ["Montagem e desmontagem", "Equipe para montar e desmontar", 300, "un"],
      ],
      Locação: [["Mesa com 4 cadeiras", "Locação por evento", 15, "un", undefined, "produto"]],
    },
    etapas: [
      ["recebido", "Recebido", "Orçamento aprovado, falta confirmar a data"],
      ["confirmado", "Confirmado", "Data e local combinados"],
      ["sinal_pago", "Sinal pago", "Data reservada"],
      ["montagem", "Montagem", "Fornecedores e equipe confirmados"],
      ["realizado", "Realizado", "Evento feito"],
    ],
    cronogramas: ["evento", "casamento"],
    checklists: [
      ["evento-antes", "Antes do evento", ["Confirmar número de convidados", "Confirmar fornecedores", "Escalar equipe", "Transporte do material", "Conferir o espaço"]],
      ["evento-dia", "Dia do evento", ["Montagem pronta 1 h antes", "Teste de som e luz", "Receber o restante", "Desmontagem e limpeza"]],
    ],
    condicoes: CONDICOES_PADRAO,
  },
  {
    id: "obra",
    nome: "Obras e reformas",
    exemplos: "pedreiro, pintor, eletricista, encanador",
    catalogo: {
      "Mão de obra": [
        ["Diária de profissional", "Um profissional por dia de trabalho", 250, "dia"],
        ["Pintura (por m²)", "Duas demãos, sem material", 25, "un"],
        ["Ponto elétrico", "Instalação ou troca de tomada/interruptor", 80, "un"],
      ],
      Serviços: [
        ["Visita técnica", "Avaliação no local e orçamento detalhado", 100, "un"],
        ["Deslocamento", "Ida e volta até a obra", 2, "km"],
      ],
    },
    etapas: [
      ["recebido", "Recebido", "Orçamento aprovado, falta marcar o início"],
      ["sinal_pago", "Sinal pago", "Início marcado, material comprado"],
      ["execucao", "Em execução", "Obra em andamento"],
      ["vistoria", "Vistoria", "Conferir com o cliente"],
      ["concluido", "Concluído", "Obra entregue"],
    ],
    cronogramas: ["obra", "atendimento"],
    checklists: [
      ["obra-inicio", "Início da obra", ["Proteger piso e móveis", "Conferir material entregue", "Autorização do condomínio", "Fotos do antes"]],
      ["obra-entrega", "Entrega da obra", ["Limpeza final", "Vistoria com o cliente", "Fotos do depois", "Explicar a garantia", "Receber o restante"]],
    ],
    condicoes: "Sinal de 40% para início e compra de material, restante na entrega da obra.",
  },
  {
    id: "aulas",
    nome: "Aulas e cursos",
    exemplos: "professor particular, cursos, workshops, treinos",
    catalogo: {
      Aulas: [
        ["Aula particular", "Aula individual, presencial ou online", 80, "hora"],
        ["Pacote com 4 aulas", "Quatro aulas de 1 hora", 280, "un"],
        ["Mensalidade", "Turma com aulas semanais", 250, "un"],
      ],
      Cursos: [
        ["Curso", "Curso completo com certificado", 600, "un"],
        ["Material didático", "Apostila impressa", 50, "un", undefined, "produto"],
      ],
    },
    etapas: [
      ["recebido", "Inscrito", "Inscrição recebida"],
      ["confirmado", "Confirmado", "Vaga confirmada"],
      ["sinal_pago", "Pago", "Pagamento recebido"],
      ["andamento", "Em andamento", "Aulas acontecendo"],
      ["concluido", "Concluído", "Curso encerrado"],
    ],
    cronogramas: ["curso", "atendimento"],
    checklists: [
      ["aula-preparo", "Preparação", ["Material pronto", "Sala ou link da aula", "Lista de presença", "Enviar lembrete aos alunos"]],
      ["aula-fim", "Encerramento", ["Certificados", "Pesquisa de satisfação", "Oferecer a próxima turma"]],
    ],
    condicoes: "Pagamento na inscrição. Desistência com até 7 dias de antecedência tem reembolso integral.",
  },
  {
    id: "tecnico",
    nome: "Assistência técnica e manutenção",
    exemplos: "celulares, computadores, eletrodomésticos, ar-condicionado",
    catalogo: {
      Serviços: [
        ["Diagnóstico", "Avaliação do defeito", 80, "un"],
        ["Mão de obra", "Hora técnica", 90, "hora"],
        ["Manutenção preventiva", "Limpeza e revisão completa", 150, "un", "Em até 3 dias"],
        ["Visita técnica", "Atendimento no local", 100, "un"],
      ],
      Peças: [["Peça de reposição", "Troque o nome pela peça", 100, "un", undefined, "produto"]],
    },
    etapas: [
      ["recebido", "Recebido", "Aparelho recebido"],
      ["diagnostico", "Diagnóstico", "Defeito avaliado"],
      ["sinal_pago", "Aprovado", "Cliente aprovou o reparo"],
      ["reparo", "Em reparo", "Aguardando peça ou em conserto"],
      ["entregue", "Entregue", "Devolvido ao cliente"],
    ],
    cronogramas: ["atendimento"],
    checklists: [
      ["tec-recebimento", "Recebimento", ["Fotos do aparelho", "Anotar acessórios recebidos", "Senha ou backup combinados", "Defeito relatado pelo cliente"]],
      ["tec-entrega", "Entrega", ["Teste completo", "Limpeza", "Explicar a garantia", "Receber o pagamento"]],
    ],
    condicoes: "Pagamento na entrega. Garantia de 90 dias sobre o serviço executado.",
  },
  {
    id: "beleza",
    nome: "Beleza e estética",
    exemplos: "maquiagem, cabelo, unhas, estética",
    catalogo: {
      Atendimentos: [
        ["Maquiagem social", "Maquiagem com cílios", 150, "un"],
        ["Penteado", "Penteado para evento", 120, "un"],
        ["Dia da noiva", "Maquiagem, penteado e teste", 600, "un"],
        ["Design de sobrancelha", "Com henna", 50, "un"],
        ["Atendimento a domicílio", "Taxa de deslocamento", 50, "un"],
      ],
    },
    etapas: [
      ["recebido", "Recebido", "Pedido de horário"],
      ["confirmado", "Confirmado", "Horário marcado"],
      ["sinal_pago", "Sinal pago", "Horário reservado"],
      ["realizado", "Realizado", "Atendimento feito"],
    ],
    cronogramas: ["atendimento", "casamento"],
    checklists: [
      ["beleza-maleta", "Maleta", ["Pincéis higienizados", "Produtos conferidos", "Iluminação", "Descartáveis"]],
      ["beleza-noiva", "Dia da noiva", ["Confirmar horário e endereço", "Teste feito", "Kit retoque para a noiva"]],
    ],
    condicoes: CONDICOES_PADRAO,
  },
  {
    id: "digital",
    nome: "Design, marketing e sites",
    exemplos: "designer, social media, desenvolvedor, redator",
    catalogo: {
      Projetos: [
        ["Identidade visual", "Logo, cores e tipografia, com manual", 1500, "un", "Em até 20 dias"],
        ["Site institucional", "Até 5 páginas, responsivo", 2500, "un", "Em até 30 dias"],
      ],
      Mensal: [
        ["Gestão de redes sociais", "12 posts por mês, com legendas", 900, "un"],
        ["Post avulso", "Arte e legenda", 60, "un"],
      ],
      Extras: [["Hora de alteração", "Alterações fora do escopo", 100, "hora"]],
    },
    etapas: [
      ["recebido", "Briefing", "Coletando informações"],
      ["sinal_pago", "Sinal pago", "Projeto iniciado"],
      ["producao", "Em produção", "Criando"],
      ["revisao", "Em revisão", "Aguardando aprovação do cliente"],
      ["entregue", "Entregue", "Arquivos finais entregues"],
    ],
    cronogramas: ["atendimento"],
    checklists: [
      ["digital-briefing", "Briefing", ["Objetivo e público", "Referências", "Logo e arquivos", "Acessos (redes, domínio, hospedagem)"]],
      ["digital-entrega", "Entrega", ["Arquivos finais", "Aprovação por escrito", "Receber o restante", "Pedir depoimento"]],
    ],
    condicoes: "50% para iniciar, 50% na entrega. Inclui até 2 rodadas de alteração.",
  },
];

export const ramoPorId = (id: string | undefined) => RAMOS.find((r) => r.id === id);

const chave = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

export interface ResumoRamo {
  servicos: number;
  etapas: boolean;
  modelos: number;
}

/**
 * O que aplicar o ramo muda na empresa: SOMA o que falta, nunca apaga.
 * - Catálogo: entra o item cujo nome ainda não existe (sem acento/caixa).
 * - Etapas da Agenda: trocadas só sem nenhum agendamento (senão um trabalho ficaria numa etapa que sumiu).
 * - Modelos de cronograma e checklist: entram os que faltam (pelo id).
 * - Condições padrão: trocadas só se ainda forem as de fábrica ou estiverem vazias.
 */
export function aplicarRamo(empresa: Empresa, ramoId: string): { patch: Partial<Empresa>; resumo: ResumoRamo } {
  const ramo = ramoPorId(ramoId);
  if (!ramo) return { patch: {}, resumo: { servicos: 0, etapas: false, modelos: 0 } };

  const nomes = new Set(empresa.servicos.map((s) => chave(s.nome)));
  const usados = new Set(empresa.servicos.map((s) => s.codigo).filter((c): c is string => !!c));
  const novos: Servico[] = [];
  for (const [categoria, itens] of Object.entries(ramo.catalogo)) {
    for (const [nome, descricao, valor, unidade, prazo, tipo] of itens) {
      if (nomes.has(chave(nome))) continue;
      const id = uuid();
      const codigo = codigoServicoLivre(id, usados);
      usados.add(codigo);
      nomes.add(chave(nome));
      novos.push({
        id, codigo, categoria, nome, descricao, valor,
        ...(unidade !== "un" ? { unidade } : {}),
        ...(prazo ? { prazo } : {}),
        ...(tipo ? { tipo } : {}),
      });
    }
  }

  const trocaEtapas = empresa.agendamentos.length === 0;
  const etapasAgenda: EtapaAgenda[] = ramo.etapas.map(([id, nome, descricao]) => ({ id, nome, descricao }));

  const idsCron = new Set(empresa.config.modelosCronograma.map((m) => m.id));
  const cron = modelosCronogramaPadrao().filter((m) => ramo.cronogramas.includes(m.id) && !idsCron.has(m.id));
  const idsCheck = new Set(empresa.config.modelosChecklist.map((m) => m.id));
  const check: ModeloChecklist[] = ramo.checklists
    .filter(([id]) => !idsCheck.has(id))
    .map(([id, nome, textos]) => ({ id, nome, itens: textos.map((texto, i) => ({ id: `${id}-${i + 1}`, texto })) }));

  const config: ConfigEmpresa = {
    ...empresa.config,
    ramo: ramo.id,
    ...(trocaEtapas ? { etapasAgenda } : {}),
    // Os do ramo vêm primeiro: são os mais prováveis de uso.
    modelosCronograma: [...cron, ...empresa.config.modelosCronograma],
    modelosChecklist: [...check, ...empresa.config.modelosChecklist],
  };
  const trocaCondicoes = !empresa.condicoesPadrao.trim() || empresa.condicoesPadrao === CONDICOES_PADRAO;

  return {
    patch: {
      servicos: [...empresa.servicos, ...novos],
      config,
      ...(trocaCondicoes ? { condicoesPadrao: ramo.condicoes } : {}),
    },
    resumo: { servicos: novos.length, etapas: trocaEtapas, modelos: cron.length + check.length },
  };
}

export function textoResumoRamo(r: ResumoRamo): string {
  const partes = [
    r.servicos && `${r.servicos} item(ns) no catálogo`,
    r.modelos && `${r.modelos} modelo(s) de cronograma/checklist`,
    r.etapas && "etapas da Agenda",
  ].filter(Boolean);
  return partes.length ? `Adicionado: ${partes.join(", ")}.` : "Nada novo: a empresa já tinha tudo o que o ramo sugere.";
}
