// Lista mantida manualmente a cada entrega. Cada item precisa de um `id`
// crescente (serve pra ordenar e pra saber o que o usuário já viu — comparação
// simples de string, por isso o prefixo de data). Adicionar sempre no topo.
export type TipoNovidade = "novidade" | "melhoria" | "correcao" | "lancamento";

export interface Novidade {
  id: string;
  data: string;
  tipo: TipoNovidade;
  titulo: string;
  descricao: string;
}

export const NOVIDADES: Novidade[] = [
  {
    id: "2026-12-05-10",
    data: "2026-12-05",
    tipo: "novidade",
    titulo: "Link para o cliente aprovar",
    descricao:
      "Na lista de orçamentos, o botão de link gera uma página só daquele orçamento para mandar ao cliente pelo WhatsApp. Ele vê o orçamento completo (com o Pix, se houver) e clica em \"Aprovar orçamento\". Na próxima vez que você abrir o app, o orçamento já aparece aprovado e entra na Agenda sozinho, com o nome de quem aprovou. Mudou o orçamento? Abra o link de novo pelo botão e o cliente passa a ver a versão atualizada.",
  },
  {
    id: "2026-12-05-09",
    data: "2026-12-05",
    tipo: "novidade",
    titulo: "Ramo de atividade e contrato simples",
    descricao:
      "Escolha a sua área em Empresa → Ramo de atividade (fotografia, eventos, obras, aulas, assistência técnica, beleza ou design e marketing) e o catálogo, as etapas da Agenda, os modelos de cronograma e checklist e as condições de pagamento chegam com exemplos para ajustar — nada do que você já tem é apagado. Ao criar uma empresa nova, dá para escolher o ramo na hora. E em Empresa → Contrato simples há um modelo de contrato curto, editável, que sai preenchido com os dados do cliente e do orçamento pelo botão \"Contrato\" no detalhe do trabalho na Agenda. Revise o texto com um advogado antes de usar.",
  },
  {
    id: "2026-12-05-08",
    data: "2026-12-05",
    tipo: "novidade",
    titulo: "Estoque de produtos",
    descricao:
      "Em Serviços e produtos, edite um produto e ligue \"Controlar estoque\" com a quantidade que você tem agora. Quando um orçamento com o produto é aprovado, o estoque baixa sozinho; se ele voltar a enviado ou o trabalho for cancelado na Agenda, a quantidade volta. A lista mostra quanto sobra e avisa quando acabou.",
  },
  {
    id: "2026-12-05-07",
    data: "2026-12-05",
    tipo: "novidade",
    titulo: "Equipe e freelancers",
    descricao:
      "Cadastre quem trabalha com você em Empresa → Equipe e freelancers (função, WhatsApp e valor de costume). No detalhe de cada trabalho da Agenda, escale a pessoa, mande os detalhes pelo WhatsApp (data, local, função, valor e cronograma) e marque \"Paguei\": o pagamento vira uma saída ligada ao trabalho, e o \"Custos e resultado\" já mostra o lucro de verdade.",
  },
  {
    id: "2026-12-05-06",
    data: "2026-12-05",
    tipo: "novidade",
    titulo: "Parcelas com vencimento e cobrança recorrente",
    descricao:
      "No detalhe de cada agendamento, \"Plano de pagamento\" divide o restante em parcelas com vencimento (mensais, quinzenais ou semanais) ou cria uma cobrança recorrente, para aulas, manutenção ou mensalidade. Cada cobrança mostra se está paga, vence hoje ou está atrasada, com \"Recebi\" e, se você tiver chave Pix, o botão para mandar o Pix pelo WhatsApp. No Financeiro, a aba \"A receber\" junta tudo o que está atrasado e o que vence nos próximos 30 dias.",
  },
  {
    id: "2026-12-05-05",
    data: "2026-12-05",
    tipo: "novidade",
    titulo: "Checklist de cada trabalho",
    descricao:
      "No detalhe de cada agendamento há um checklist: o que levar, o que conferir antes e na entrega. Marque conforme for fazendo — a lista da Agenda mostra quanto já foi feito. Use \"Somar modelo\" para trazer listas prontas (Antes do serviço, Materiais e equipamentos, Entrega), que você edita ou cria em Empresa → Orçamento e agenda.",
  },
  {
    id: "2026-12-05-04",
    data: "2026-12-05",
    tipo: "novidade",
    titulo: "Lembrete para pedir retorno do cliente",
    descricao:
      "O Painel agora mostra os orçamentos \"Aguardando resposta\". Os que estão há alguns dias sem resposta (3, por padrão — ajuste em Empresa → Orçamento e agenda) ficam em destaque, e \"Pedir retorno\" abre o WhatsApp do cliente com uma mensagem pronta e educada. O app anota o retorno e só volta a lembrar depois do mesmo prazo.",
  },
  {
    id: "2026-12-05-03",
    data: "2026-12-05",
    tipo: "novidade",
    titulo: "Calendário na Agenda e integração com Google Agenda / iPhone",
    descricao:
      "A Agenda ganhou a visualização \"Calendário\": o mês em grade, com os trabalhos de cada dia — obra e curso de vários dias aparecem em todos os dias do cronograma. \"Exportar agenda\" baixa os próximos trabalhos num arquivo que entra no Google Agenda, no calendário do iPhone ou no Outlook, e no detalhe de cada agendamento \"Adicionar à minha agenda\" faz o mesmo para um trabalho só, já com o cronograma do dia na descrição.",
  },
  {
    id: "2026-12-05-02",
    data: "2026-12-05",
    tipo: "novidade",
    titulo: "Relatórios e planilha do financeiro para o contador",
    descricao:
      "No Financeiro, a aba \"Relatórios\" mostra quantos orçamentos viraram trabalho (taxa de conversão), o total aprovado, o ticket médio, os serviços e produtos mais vendidos e os clientes que voltaram — no mês, nos últimos 3 ou 12 meses ou no ano. E os botões \"CSV do mês\" e \"CSV do ano\" baixam todas as entradas e saídas numa planilha que abre direto no Excel, pronta para mandar ao contador.",
  },
  {
    id: "2026-12-05-01",
    data: "2026-12-05",
    tipo: "novidade",
    titulo: "Pix copia e cola",
    descricao:
      "Cadastre sua chave Pix em Empresa → Pagamento e condições. O orçamento em PDF passa a trazer o código \"Pix copia e cola\", e no detalhe da Agenda os botões \"Cobrar por Pix\" copiam o código já com o valor do sinal ou do restante e abrem o WhatsApp do cliente com a mensagem pronta. É gratuito e não depende de banco.",
  },
  {
    id: "2026-12-04-03",
    data: "2026-12-04",
    tipo: "melhoria",
    titulo: "Cronograma de vários dias, para obra e curso",
    descricao:
      "O cronograma da Agenda agora aceita vários dias: use \"Adicionar dia\" e cada dia aparece com a data, contada a partir da data do serviço (Dia 1 · seg., 14/12; Dia 2 · ter., 15/12…). Há dois modelos novos de exemplo, \"Obra / reforma\" (5 dias) e \"Curso\" (2 dias). Se você já tinha os modelos, clique em \"Restaurar exemplos\" em Empresa → Orçamento e agenda para trazê-los.",
  },
  {
    id: "2026-12-04-02",
    data: "2026-12-04",
    tipo: "novidade",
    titulo: "Cronograma do trabalho na Agenda",
    descricao:
      "No detalhe de cada agendamento há agora o \"Cronograma\": os momentos do dia com horário — montagem, início, intervalo, entrega; ou, num casamento, cerimônia, fotos em família e recepção. Escolha um modelo e clique em \"Usar modelo\": os horários saem do horário de início do serviço. Depois ajuste, acrescente ou remova momentos à vontade. Os modelos (Evento, Casamento e Atendimento no local vêm de exemplo) ficam em Empresa → Orçamento e agenda, com horários relativos ao início, como -2h ou +45min, e servem para qualquer área.",
  },
  {
    id: "2026-12-04-01",
    data: "2026-12-04",
    tipo: "novidade",
    titulo: "Serviços e produtos em planilha",
    descricao:
      "Em Serviços e produtos, \"Exportar CSV\" baixa o catálogo inteiro numa planilha que abre direto no Excel. Edite preços, prazos e categorias, ou acrescente linhas, e use \"Importar CSV\": o app mostra o que vai ser criado e atualizado (e as linhas com problema) antes de gravar, sem duplicar nem excluir nada. Para começar do zero, use \"Baixar modelo\". A importação de clientes também ficou melhor: aceita o CSV salvo pelo Excel (com ponto e vírgula e acentos) e observações com várias linhas.",
  },
  {
    id: "2026-11-20-01",
    data: "2026-11-20",
    tipo: "correcao",
    titulo: "O tema escuro não se perde mais ao atualizar a página",
    descricao:
      "Quem usava o tema escuro (ou o claro) via a página voltar para o claro toda vez que atualizava. Agora o tema escolhido fica, em qualquer tela.",
  },
  {
    id: "2026-11-19-01",
    data: "2026-11-19",
    tipo: "melhoria",
    titulo: "Visual novo: vidro na cor da sua empresa",
    descricao:
      "O app ganhou um visual de vidro: os cartões, a barra lateral, a barra de abas do celular e as janelas ficaram translúcidos sobre um fundo que se move devagar na cor da sua empresa. O botão principal virou um \"gel\" na mesma cor, e a aba e o item de menu abertos ganharam um realce. O texto continua nítido, no claro e no escuro. Quem pediu ao sistema menos transparência ou menos movimento continua vendo o fundo liso e parado, e o PDF impresso não muda.",
  },
  {
    id: "2026-11-13-01",
    data: "2026-11-13",
    tipo: "novidade",
    titulo: "Entradas avulsas no Financeiro",
    descricao:
      "Além dos pagamentos dos orçamentos, agora dá para lançar dinheiro que entrou por outro caminho — a venda de um notebook usado, o aluguel de um equipamento, um reembolso. Use \"+ Nova entrada\" no Financeiro: o valor soma no recebido e no saldo do mês, aparece na aba Entradas (com categoria) e entra no gráfico do Painel.",
  },
  {
    id: "2026-11-12-01",
    data: "2026-11-12",
    tipo: "correcao",
    titulo: "Correções de segurança dos dados",
    descricao:
      "Voltar para o app depois de usar outro aparelho não troca mais a empresa aberta (antes, uma edição podia ir para a empresa errada). Excluir um orçamento agora avisa e apaga junto o agendamento e os pagamentos, em vez de deixar a Agenda com valores errados. Duplicar um orçamento não leva mais o código da mensagem do original, então colar a aprovação atualiza o orçamento certo. No Montar orçamento pela tabela do EJ, o preço salvo é sempre o do pacote escolhido. E \"Sair\" grava a última alteração antes de encerrar a sessão.",
  },
  {
    id: "2026-11-10-04",
    data: "2026-11-10",
    tipo: "novidade",
    titulo: "Financeiro: saídas, saldo do mês e produtos no catálogo",
    descricao:
      "Nova tela Financeiro: registre as saídas (um tripé novo, o Uber de um ensaio, a assinatura do Lightroom) com categoria e, se quiser, ligadas a um orçamento. Veja mês a mês o que entrou (os pagamentos registrados), o que saiu e o saldo, além das saídas por categoria. O Painel ganhou o saldo do mês, o gráfico de entradas x saídas e as saídas por categoria, e o detalhe de cada agendamento mostra os custos e o resultado daquele trabalho. O catálogo agora tem Serviços e Produtos (álbum, pendrive, quadro), cada um com suas categorias.",
  },
  {
    id: "2026-11-10-03",
    data: "2026-11-10",
    tipo: "correcao",
    titulo: "CPF não trava mais o contrato",
    descricao:
      "Para gerar contrato e recibo, basta o CPF ter 11 números. Se os dígitos verificadores não conferirem, o app só avisa para você conferir — o contrato sai do mesmo jeito.",
  },
  {
    id: "2026-11-10-02",
    data: "2026-11-10",
    tipo: "melhoria",
    titulo: "Corrija o cliente direto no contrato",
    descricao:
      "Na janela de contrato e recibos aparece o cliente ligado ao orçamento e o que falta nele (CPF ou e-mail). Dá para editar os dados ali mesmo, sem refazer o orçamento. Se houver outro cadastro com o mesmo nome ou WhatsApp — comum quando o cliente foi criado de novo pelo Montar orçamento —, o app avisa e deixa usar esse cadastro no orçamento. CPF que perdeu o zero do começo (comum ao vir de planilha) passa a ser aceito, e um CPF inválido agora diz o motivo.",
  },
  {
    id: "2026-11-10-01",
    data: "2026-11-10",
    tipo: "correcao",
    titulo: "Contrato com menos exigências",
    descricao:
      "Para gerar o contrato, agora bastam o serviço e o CPF e o e-mail do cliente. O que não estiver preenchido (pacote, data, local, prazo, tempo em campo, fotos) sai como \"a combinar\", e contratos com valor zero são aceitos. Orçamentos montados pelo catálogo passam a levar para o contrato o serviço, o pacote, o tempo em campo, as fotos e o prazo de entrega dos itens escolhidos — inclusive os que já estavam salvos.",
  },
  {
    id: "2026-11-09-04",
    data: "2026-11-09",
    tipo: "novidade",
    titulo: "Parcerias",
    descricao:
      "Marque um orçamento como \"É uma parceria\" e cadastre o que o parceiro dá em troca: divulgação (posts, stories, reels, link na bio), permuta com valor estimado, indicação de clientes ou outra contrapartida, cada uma com quantidade e prazo. Use o desconto para o que não for pago em dinheiro. A proposta sai no PDF e no WhatsApp, e na Agenda você registra o que o parceiro já cumpriu (com o link do post), vendo o que está pendente ou atrasado.",
  },
  {
    id: "2026-11-09-03",
    data: "2026-11-09",
    tipo: "novidade",
    titulo: "Cara nova",
    descricao:
      "O Orça Aqui ganhou um visual novo: tema escuro por padrão, cartões arredondados, botões em pílula e a fonte Geist. A cor de destaque agora é a cor da sua empresa (em Empresa → Identidade). No celular, a barra de baixo flutua e tem um botão + para montar um orçamento de qualquer tela. E o Orça Aqui tem logo própria.",
  },
  {
    id: "2026-11-09-02",
    data: "2026-11-09",
    tipo: "melhoria",
    titulo: "Celular e computador sem um apagar o outro",
    descricao:
      "Se você salvar no celular e o computador estiver aberto com dados antigos, o Orça Aqui agora avisa e pede para recarregar, em vez de um aparelho apagar o que o outro salvou. Ao voltar para o app, ele já busca o que mudou. A logo da empresa passou a ser reduzida ao enviar, o que deixa o salvamento mais rápido no celular, e a mensagem de WhatsApp do orçamento livre voltou a ter as linhas em branco entre os blocos.",
  },
  {
    id: "2026-11-09-01",
    data: "2026-11-09",
    tipo: "correcao",
    titulo: "Contrato e recibo em PDF direto do navegador",
    descricao:
      "Ao gerar um contrato ou recibo, a janela de impressão abre com o documento pronto: escolha \"Salvar como PDF\". Cabeçalho, logo e \"Página X de Y\" saem em todas as páginas. No histórico, o botão PDF abre de novo qualquer versão, e o botão .docx continua baixando o arquivo do Word para quem quiser editar.",
  },
  {
    id: "2026-11-08-05",
    data: "2026-11-08",
    tipo: "melhoria",
    titulo: "Melhor no celular",
    descricao:
      "No celular, o menu virou uma barra fixa embaixo (Painel, Orçamentos, Agenda, Clientes e Mais), e o topo ficou compacto. Orçamentos, clientes, serviços e o painel aparecem em cartões, sem tabela espremida, e as janelas e o formulário de orçamento se ajustam à tela.",
  },
  {
    id: "2026-11-08-04",
    data: "2026-11-08",
    tipo: "novidade",
    titulo: "Agenda: do orçamento aprovado à entrega",
    descricao:
      "Nova tela Agenda. Quando o cliente aprovar, cole a mensagem que ele devolveu (do Montar orçamento ou do site do EJ) ou use \"Cliente aprovou → agendar\" na lista de orçamentos: o valor é recalculado pela tabela, o orçamento fica aprovado e o agendamento é criado. Acompanhe etapas (configuráveis em Empresa), pagamentos com o sinal sugerido, extras de pós-venda, valor combinado e notas. O Painel ganhou \"a receber\" e os próximos serviços.",
  },
  {
    id: "2026-11-08-03",
    data: "2026-11-08",
    tipo: "novidade",
    titulo: "Montar orçamento pelo catálogo",
    descricao:
      "Em Orçamentos, \"Montar orçamento\" monta pelo seu catálogo: escolha os serviços e as quantidades (com preço menor por volume, se configurado), a faixa de deslocamento, desconto e acréscimo, e veja total, sinal e restante na hora. O cliente pode ser só nome e WhatsApp. \"Enviar pelo WhatsApp\" salva o orçamento como enviado e abre a conversa com a mensagem pronta. Em Empresa → Orçamento e agenda, configure o percentual do sinal, a validade e as faixas de deslocamento.",
  },
  {
    id: "2026-11-08-02",
    data: "2026-11-08",
    tipo: "correcao",
    titulo: "Mais estabilidade ao carregar e salvar",
    descricao:
      "Corrigimos uma falha do armazenamento que podia deixar a tela em \"Carregando seus dados…\" ou travar a gravação, principalmente no primeiro acesso de uma conta nova e ao gerar contratos e recibos. Se algo falhar, a mensagem agora diz o motivo.",
  },
  {
    id: "2026-11-08-01",
    data: "2026-11-08",
    tipo: "novidade",
    titulo: "Contrato e recibo gerados a partir do orçamento",
    descricao:
      "Em Empresa → Contratos e recibos, ative a geração e preencha seus dados de prestador. No orçamento aprovado, o botão de contrato gera o PDF com os dados do cliente e do serviço, e cada pagamento registrado ganha o seu recibo. Tudo fica no histórico do orçamento e do cliente; gerar de novo cria uma nova versão sem apagar a anterior.",
  },
  {
    id: "2026-09-10-02",
    data: "2026-09-10",
    tipo: "correcao",
    titulo: "O número do orçamento não muda mais",
    descricao:
      "Antes, excluir um orçamento renumerava todos os seguintes — o ORC que o cliente tinha em mãos deixava de bater com o daqui. Agora o número é gravado na criação e não muda mais. Os orçamentos que já existiam mantiveram exatamente os números que você via.",
  },
  {
    id: "2026-09-10-01",
    data: "2026-09-10",
    tipo: "novidade",
    titulo: "Página inicial de apresentação",
    descricao:
      "O endereço principal do Orça Aqui agora abre uma página que apresenta o serviço, em vez de ir direto para a tela de entrada. Quem já está logado é levado ao painel, que passou a ficar em /painel.",
  },
  {
    id: "2026-09-09-01",
    data: "2026-09-09",
    tipo: "novidade",
    titulo: "Conta própria e dados na nuvem",
    descricao:
      "Agora o Orça Aqui tem login. Seus dados ficam salvos na sua conta, não mais só no navegador — dá pra acessar do computador, do celular ou de outro lugar e encontrar tudo igual. Na primeira entrada, os dados que já estavam neste navegador são enviados automaticamente pra sua conta.",
  },
  {
    id: "2026-08-16-06",
    data: "2026-08-16",
    tipo: "novidade",
    titulo: "Página de novidades",
    descricao: "Agora dá pra acompanhar por aqui o que muda no Orça Aqui a cada atualização.",
  },
  {
    id: "2026-08-16-05",
    data: "2026-08-16",
    tipo: "novidade",
    titulo: "Suporte a mais de uma empresa",
    descricao: "Cadastre e alterne entre várias empresas no mesmo navegador, cada uma com seus próprios clientes, orçamentos e serviços.",
  },
  {
    id: "2026-08-16-04",
    data: "2026-08-16",
    tipo: "novidade",
    titulo: "Gráfico de faturamento",
    descricao: "O Painel agora mostra um gráfico com orçado x aprovado nos últimos meses.",
  },
  {
    id: "2026-08-16-03",
    data: "2026-08-16",
    tipo: "novidade",
    titulo: "Importar e exportar clientes em CSV",
    descricao: "Migre sua lista de clientes de uma planilha ou exporte pra levar pra outro lugar.",
  },
  {
    id: "2026-08-16-02",
    data: "2026-08-16",
    tipo: "novidade",
    titulo: "Múltiplas moedas",
    descricao: "Escolha a moeda padrão da empresa e ajuste por orçamento quando o cliente for de fora.",
  },
  {
    id: "2026-08-16-01",
    data: "2026-08-16",
    tipo: "novidade",
    titulo: "Catálogo de serviços",
    descricao: "Cadastre seus serviços com preço padrão e selecione ao montar um orçamento, sem digitar tudo de novo.",
  },
  {
    id: "2026-08-15-02",
    data: "2026-08-15",
    tipo: "correcao",
    titulo: "Corrigido: tela em branco ao abrir o PDF gerado localmente",
    descricao: "O build agora funciona tanto hospedado quanto abrindo o arquivo direto do computador.",
  },
  {
    id: "2026-08-15-01",
    data: "2026-08-15",
    tipo: "lancamento",
    titulo: "Orça Aqui no ar",
    descricao: "Primeira versão: monte orçamentos com sua logo e cor, envie por WhatsApp ou gere PDF, tudo salvo no seu navegador.",
  },
];

export const TIPO_LABEL: Record<TipoNovidade, string> = {
  novidade: "Novidade",
  melhoria: "Melhoria",
  correcao: "Correção",
  lancamento: "Lançamento",
};

export const TIPO_TONE: Record<TipoNovidade, "gray" | "amber" | "green" | "red"> = {
  novidade: "green",
  melhoria: "amber",
  correcao: "red",
  lancamento: "gray",
};
