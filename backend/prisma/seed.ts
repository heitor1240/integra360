import {
  Objetivo,
  Perfil,
  Plataforma,
  PrismaClient,
  Prioridade,
  Segmento,
  StatusCampanha,
  StatusCliente,
  StatusContrato,
  StatusDemanda,
  StatusProjeto,
  StatusTarefa,
  TipoServico,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const existingUsers = await prisma.usuario.count();
  if (existingUsers > 0) {
    console.log('Seed já aplicado anteriormente. Pulando...');
    return;
  }

  const defaultHash = await bcrypt.hash('Gv360@2026', 10);

  // 1. Usuários internos (Gestão, Gerentes de Contas, Equipe Operacional)
  const gessica = await prisma.usuario.create({
    data: {
      nome: 'Géssica Pessoa',
      email: 'gessica@gv360.com.br',
      senhaHash: defaultHash,
      perfil: Perfil.GESTAO,
    },
  });

  const ana = await prisma.usuario.create({
    data: {
      nome: 'Ana Martins',
      email: 'ana@gv360.com.br',
      senhaHash: defaultHash,
      perfil: Perfil.GERENTE_CONTAS,
    },
  });

  const lucas = await prisma.usuario.create({
    data: {
      nome: 'Lucas Ferreira',
      email: 'lucas@gv360.com.br',
      senhaHash: defaultHash,
      perfil: Perfil.GERENTE_CONTAS,
    },
  });

  const juliana = await prisma.usuario.create({
    data: {
      nome: 'Juliana Ribeiro',
      email: 'juliana@gv360.com.br',
      senhaHash: defaultHash,
      perfil: Perfil.EQUIPE_OPERACIONAL,
    },
  });

  const felipe = await prisma.usuario.create({
    data: {
      nome: 'Felipe Rocha',
      email: 'felipe@gv360.com.br',
      senhaHash: defaultHash,
      perfil: Perfil.EQUIPE_OPERACIONAL,
    },
  });

  // 2. Usuários Portal Cliente + Clientes (correspondentes ao data.ts)
  const portalMariana = await prisma.usuario.create({
    data: {
      nome: 'Mariana Oliveira',
      email: 'mariana@vidaplena.com.br',
      senhaHash: defaultHash,
      perfil: Perfil.CLIENTE,
    },
  });
  const portalRafael = await prisma.usuario.create({
    data: {
      nome: 'Rafael Costa',
      email: 'rafael@oticavisao.com.br',
      senhaHash: defaultHash,
      perfil: Perfil.CLIENTE,
    },
  });
  const portalBeatriz = await prisma.usuario.create({
    data: {
      nome: 'Beatriz Souza',
      email: 'bia@casaejardim.com.br',
      senhaHash: defaultHash,
      perfil: Perfil.CLIENTE,
    },
  });
  const portalCamila = await prisma.usuario.create({
    data: {
      nome: 'Camila Santos',
      email: 'camila@studiobella.com.br',
      senhaHash: defaultHash,
      perfil: Perfil.CLIENTE,
    },
  });
  const portalPedro = await prisma.usuario.create({
    data: {
      nome: 'Pedro Lima',
      email: 'pedro@dentalprime.com.br',
      senhaHash: defaultHash,
      perfil: Perfil.CLIENTE,
    },
  });
  const portalJoao = await prisma.usuario.create({
    data: {
      nome: 'João Alves',
      email: 'joao@cafedopatio.com.br',
      senhaHash: defaultHash,
      perfil: Perfil.CLIENTE,
      ativo: false,
    },
  });

  const c1 = await prisma.cliente.create({
    data: {
      razaoSocial: 'Vida Plena Saúde Integrada Ltda.',
      nomeFantasia: 'Clínica Vida Plena',
      cnpj: '18624593000142',
      segmento: Segmento.CLINICA,
      emailContato: 'mariana@vidaplena.com.br',
      nomeContato: 'Mariana Oliveira',
      telefone: '44999184200',
      endereco: 'Av. Capitão Índio Bandeira, 1240 · Centro',
      planoContratado: 'Performance',
      status: StatusCliente.ATIVO,
      gerenteResponsavelId: ana.id,
      usuarioPortalId: portalMariana.id,
    },
  });

  const c2 = await prisma.cliente.create({
    data: {
      razaoSocial: 'Ótica Visão Campo Mourão Ltda.',
      nomeFantasia: 'Ótica Visão',
      cnpj: '27819403000118',
      segmento: Segmento.LOJA,
      emailContato: 'rafael@oticavisao.com.br',
      nomeContato: 'Rafael Costa',
      telefone: '44998123040',
      endereco: 'Rua Brasil, 860 · Centro',
      planoContratado: 'Crescimento',
      status: StatusCliente.ATIVO,
      gerenteResponsavelId: ana.id,
      usuarioPortalId: portalRafael.id,
    },
  });

  const c3 = await prisma.cliente.create({
    data: {
      razaoSocial: 'Casa e Jardim Comércio Ltda.',
      nomeFantasia: 'Casa & Jardim',
      cnpj: '09372615000163',
      segmento: Segmento.LOJA,
      emailContato: 'bia@casaejardim.com.br',
      nomeContato: 'Beatriz Souza',
      telefone: '44999421840',
      endereco: 'Av. Irmãos Pereira, 710 · Centro',
      planoContratado: 'Performance',
      status: StatusCliente.ATIVO,
      gerenteResponsavelId: lucas.id,
      usuarioPortalId: portalBeatriz.id,
    },
  });

  const c4 = await prisma.cliente.create({
    data: {
      razaoSocial: 'Bella Estética e Bem-estar Ltda.',
      nomeFantasia: 'Studio Bella',
      cnpj: '34620815000172',
      segmento: Segmento.PRESTADOR_SERVICO,
      emailContato: 'camila@studiobella.com.br',
      nomeContato: 'Camila Santos',
      telefone: '44998704321',
      endereco: 'Rua São Paulo, 1450 · Centro',
      planoContratado: 'Essencial',
      status: StatusCliente.ATIVO,
      gerenteResponsavelId: lucas.id,
      usuarioPortalId: portalCamila.id,
    },
  });

  const c5 = await prisma.cliente.create({
    data: {
      razaoSocial: 'Dental Prime Odontologia Ltda.',
      nomeFantasia: 'Dental Prime',
      cnpj: '41273890000150',
      segmento: Segmento.CLINICA,
      emailContato: 'pedro@dentalprime.com.br',
      nomeContato: 'Pedro Lima',
      telefone: '44999306100',
      endereco: 'Av. Manoel Mendes de Camargo, 930',
      planoContratado: 'Crescimento',
      status: StatusCliente.ATIVO,
      gerenteResponsavelId: ana.id,
      usuarioPortalId: portalPedro.id,
    },
  });

  await prisma.cliente.create({
    data: {
      razaoSocial: 'Café do Pátio Alimentos Ltda.',
      nomeFantasia: 'Café do Pátio',
      cnpj: '52810693000120',
      segmento: Segmento.OUTRO,
      emailContato: 'joao@cafedopatio.com.br',
      nomeContato: 'João Alves',
      telefone: '44998149900',
      endereco: 'Rua Harrison José Borges, 1020',
      planoContratado: 'Essencial',
      status: StatusCliente.INATIVO,
      gerenteResponsavelId: lucas.id,
      usuarioPortalId: portalJoao.id,
    },
  });

  // 3. Contratos
  await prisma.contrato.createMany({
    data: [
      {
        numero: '2026-0001',
        clienteId: c1.id,
        servicosContratados: [TipoServico.TRAFEGO_PAGO, TipoServico.REDES_SOCIAIS, TipoServico.SEO_LOCAL],
        valorMensal: 3200,
        horasMensais: 40,
        dataInicio: new Date('2026-02-10'),
        dataTermino: new Date('2027-02-10'),
        renovacaoAutomatica: true,
        diasAvisoRenovacao: 30,
        status: StatusContrato.VIGENTE,
        arquivoPdf: 'contrato_vida_plena.pdf',
      },
      {
        numero: '2026-0002',
        clienteId: c2.id,
        servicosContratados: [TipoServico.TRAFEGO_PAGO, TipoServico.REDES_SOCIAIS],
        valorMensal: 2400,
        horasMensais: 30,
        dataInicio: new Date('2026-03-18'),
        dataTermino: new Date('2026-12-18'),
        renovacaoAutomatica: true,
        diasAvisoRenovacao: 30,
        status: StatusContrato.A_VENCER,
        arquivoPdf: 'contrato_otica.pdf',
      },
      {
        numero: '2026-0003',
        clienteId: c3.id,
        servicosContratados: [TipoServico.TRAFEGO_PAGO, TipoServico.SITE_LANDING_PAGE],
        valorMensal: 3800,
        horasMensais: 45,
        dataInicio: new Date('2026-01-15'),
        dataTermino: new Date('2027-01-15'),
        renovacaoAutomatica: true,
        diasAvisoRenovacao: 30,
        status: StatusContrato.VIGENTE,
        arquivoPdf: 'contrato_casa_jardim.pdf',
      },
      {
        numero: '2026-0004',
        clienteId: c4.id,
        servicosContratados: [TipoServico.REDES_SOCIAIS],
        valorMensal: 1600,
        horasMensais: 20,
        dataInicio: new Date('2026-06-02'),
        dataTermino: new Date('2026-12-12'),
        renovacaoAutomatica: false,
        diasAvisoRenovacao: 30,
        status: StatusContrato.A_VENCER,
        arquivoPdf: 'contrato_bella.pdf',
      },
      {
        numero: '2026-0005',
        clienteId: c5.id,
        servicosContratados: [TipoServico.SEO_LOCAL, TipoServico.GOOGLE_MEU_NEGOCIO],
        valorMensal: 2200,
        horasMensais: 25,
        dataInicio: new Date('2026-05-12'),
        dataTermino: new Date('2027-05-12'),
        renovacaoAutomatica: true,
        diasAvisoRenovacao: 30,
        status: StatusContrato.VIGENTE,
        arquivoPdf: 'contrato_dental.pdf',
      },
    ],
  });

  // 4. Projetos
  const p1 = await prisma.projeto.create({
    data: {
      nome: 'Presença digital · Vida Plena',
      clienteId: c1.id,
      tipoServico: TipoServico.TRAFEGO_PAGO,
      responsavelId: ana.id,
      status: StatusProjeto.EM_ANDAMENTO,
      dataInicio: new Date('2026-11-01'),
      dataPrevistaTermino: new Date('2026-12-15'),
      orcamento: 6000,
    },
  });
  const p2 = await prisma.projeto.create({
    data: {
      nome: 'Black November 2026',
      clienteId: c2.id,
      tipoServico: TipoServico.REDES_SOCIAIS,
      responsavelId: ana.id,
      status: StatusProjeto.EM_ANDAMENTO,
      dataInicio: new Date('2026-11-01'),
      dataPrevistaTermino: new Date('2026-12-04'),
      orcamento: 4200,
    },
  });
  await prisma.projeto.create({
    data: {
      nome: 'Nova loja, novas histórias',
      clienteId: c3.id,
      tipoServico: TipoServico.SITE_LANDING_PAGE,
      responsavelId: lucas.id,
      status: StatusProjeto.PLANEJADO,
      dataInicio: new Date('2026-12-01'),
      dataPrevistaTermino: new Date('2026-12-22'),
      orcamento: 8500,
    },
  });
  const p4 = await prisma.projeto.create({
    data: {
      nome: 'Reposicionamento Studio Bella',
      clienteId: c4.id,
      tipoServico: TipoServico.REDES_SOCIAIS,
      responsavelId: lucas.id,
      status: StatusProjeto.PAUSADO,
      dataInicio: new Date('2026-10-12'),
      dataPrevistaTermino: new Date('2026-12-10'),
      orcamento: 2200,
    },
  });
  const p5 = await prisma.projeto.create({
    data: {
      nome: 'Seu sorriso, nossa prioridade',
      clienteId: c5.id,
      tipoServico: TipoServico.SEO_LOCAL,
      responsavelId: ana.id,
      status: StatusProjeto.CONCLUIDO,
      dataInicio: new Date('2026-09-01'),
      dataPrevistaTermino: new Date('2026-11-25'),
      orcamento: 3500,
    },
  });
  const p6 = await prisma.projeto.create({
    data: {
      nome: 'Campanha de Natal',
      clienteId: c3.id,
      tipoServico: TipoServico.TRAFEGO_PAGO,
      responsavelId: lucas.id,
      status: StatusProjeto.EM_ANDAMENTO,
      dataInicio: new Date('2026-11-20'),
      dataPrevistaTermino: new Date('2026-12-24'),
      orcamento: 5000,
    },
  });

  // 5. Campanhas + Métricas iniciais
  const camp1 = await prisma.campanha.create({
    data: {
      nome: 'Captação de pacientes',
      projetoId: p1.id,
      plataforma: Plataforma.GOOGLE_ADS,
      idExterno: '184920531',
      objetivo: Objetivo.CONVERSOES,
      orcamentoPrevisto: 5000,
      status: StatusCampanha.ATIVA,
      dataInicio: new Date('2026-11-01'),
      dataTermino: new Date('2026-12-31'),
      ultimaSincronizacao: new Date('2026-11-30T06:00:00Z'),
    },
  });
  const camp2 = await prisma.campanha.create({
    data: {
      nome: 'Natal Casa & Jardim',
      projetoId: p6.id,
      plataforma: Plataforma.META_ADS,
      idExterno: '23850193',
      objetivo: Objetivo.CONVERSOES,
      orcamentoPrevisto: 5000,
      status: StatusCampanha.ATIVA,
      dataInicio: new Date('2026-11-01'),
      dataTermino: new Date('2026-12-24'),
      ultimaSincronizacao: new Date('2026-11-30T06:00:00Z'),
    },
  });
  await prisma.campanha.create({
    data: {
      nome: 'Black November · Ótica',
      projetoId: p2.id,
      plataforma: Plataforma.GOOGLE_ADS,
      idExterno: '182094721',
      objetivo: Objetivo.LEADS,
      orcamentoPrevisto: 4000,
      status: StatusCampanha.ATIVA,
      dataInicio: new Date('2026-11-01'),
      dataTermino: new Date('2026-12-04'),
      ultimaSincronizacao: new Date('2026-11-30T06:00:00Z'),
    },
  });
  await prisma.campanha.create({
    data: {
      nome: 'Beleza que transforma',
      projetoId: p4.id,
      plataforma: Plataforma.META_ADS,
      idExterno: '23852081',
      objetivo: Objetivo.TRAFEGO,
      orcamentoPrevisto: 1800,
      status: StatusCampanha.PAUSADA,
      dataInicio: new Date('2026-11-01'),
      dataTermino: new Date('2026-12-10'),
      ultimaSincronizacao: new Date('2026-11-30T06:00:00Z'),
    },
  });

  await prisma.metricaCampanha.createMany({
    data: [
      {
        campanhaId: camp1.id,
        data: new Date('2026-11-29'),
        impressoes: 84250,
        cliques: 3248,
        conversoes: 186,
        investimento: 4280,
        receita: 23197.6,
        ctr: 0.0386,
        cpc: 1.3177,
        roas: 5.42,
      },
      {
        campanhaId: camp2.id,
        data: new Date('2026-11-29'),
        impressoes: 128640,
        cliques: 4126,
        conversoes: 245,
        investimento: 3840,
        receita: 18700.8,
        ctr: 0.0321,
        cpc: 0.9307,
        roas: 4.87,
      },
    ],
  });

  // 6. Demandas e Tarefas
  const d1 = await prisma.demanda.create({
    data: {
      protocolo: 'GV-2026-00001',
      clienteId: c1.id,
      projetoId: p1.id,
      titulo: 'Criativos para campanha de dezembro',
      descricao:
        'Criar peças para a campanha de consultas preventivas. Usar fotos da equipe e comunicar atendimento humanizado.',
      tipoServico: TipoServico.REDES_SOCIAIS,
      prioridade: Prioridade.ALTA,
      dataDesejada: new Date('2026-12-03'),
      prazoFinal: new Date('2026-12-03'),
      status: StatusDemanda.EM_EXECUCAO,
      historico: {
        create: [
          { evento: 'Mariana solicitou a demanda', usuarioId: portalMariana.id },
          { evento: 'Ana aceitou e vinculou ao projeto', usuarioId: ana.id },
        ],
      },
    },
  });

  await prisma.demanda.create({
    data: {
      protocolo: 'GV-2026-00002',
      clienteId: c2.id,
      projetoId: p2.id,
      titulo: 'Atualização da oferta de Black November',
      descricao: 'Alterar o desconto das lentes para 30% nas peças da campanha.',
      tipoServico: TipoServico.REDES_SOCIAIS,
      prioridade: Prioridade.URGENTE,
      dataDesejada: new Date('2026-12-02'),
      status: StatusDemanda.AGUARDANDO_TRIAGEM,
      historico: {
        create: [{ evento: 'Rafael enviou a solicitação', usuarioId: portalRafael.id }],
      },
    },
  });

  const d4 = await prisma.demanda.create({
    data: {
      protocolo: 'GV-2026-00004',
      clienteId: c5.id,
      projetoId: p5.id,
      titulo: 'Atualização do perfil Google',
      descricao: 'Atualizar horário de atendimento e adicionar novas fotos.',
      tipoServico: TipoServico.GOOGLE_MEU_NEGOCIO,
      prioridade: Prioridade.BAIXA,
      dataDesejada: new Date('2026-11-27'),
      prazoFinal: new Date('2026-11-27'),
      status: StatusDemanda.CONCLUIDA,
      historico: {
        create: [{ evento: 'Pedro aprovou a entrega', usuarioId: portalPedro.id }],
      },
    },
  });

  await prisma.tarefa.create({
    data: {
      demandaId: d1.id,
      responsavelId: juliana.id,
      titulo: 'Peças da campanha de dezembro',
      descricao: 'Desenvolvimento dos criativos para feed e stories.',
      prazo: new Date('2026-12-03'),
      estimativaHoras: 6,
      status: StatusTarefa.EM_APROVACAO,
      versoes: {
        create: [
          {
            numero: 1,
            descricao: 'Primeira versão dos criativos',
          },
          {
            numero: 2,
            descricao: 'Ajustado o título conforme retorno da cliente.',
          },
        ],
      },
      registrosHoras: {
        create: [
          {
            usuarioId: juliana.id,
            horas: 5,
            descricao: 'Criação e ajustes de layout',
          },
        ],
      },
    },
  });

  await prisma.tarefa.create({
    data: {
      demandaId: d1.id,
      responsavelId: felipe.id,
      titulo: 'Configurar campanha no Google Ads',
      descricao: 'Subir grupo de anúncios e palavras-chave.',
      prazo: new Date('2026-12-02'),
      estimativaHoras: 3,
      status: StatusTarefa.A_FAZER,
    },
  });

  await prisma.tarefa.create({
    data: {
      demandaId: d4.id,
      responsavelId: juliana.id,
      titulo: 'Atualizar Google Meu Negócio',
      descricao: 'Atualização de horários e fotos no perfil.',
      prazo: new Date('2026-11-27'),
      estimativaHoras: 2,
      status: StatusTarefa.CONCLUIDO,
    },
  });

  console.log(`Seed concluído! Admin inicial: ${gessica.email} (senha: Gv360@2026)`);
}

main()
  .catch((err) => {
    console.error('Erro ao executar seed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
