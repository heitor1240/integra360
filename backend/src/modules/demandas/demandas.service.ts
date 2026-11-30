import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Perfil,
  StatusContrato,
  StatusDemanda,
  StatusProjeto,
  TipoServico,
} from '@prisma/client';
import { extname } from 'path';
import { UsuarioAutenticado } from '../../auth/decorators/current-user.decorator';
import { ArmazenamentoArquivos, ArquivoUpload } from '../../common/utils/armazenamento-arquivos';
import { GeradorProtocolo } from '../../common/utils/gerador-protocolo';
import { PrismaService } from '../../prisma/prisma.service';
import {
  AceitarDemandaDto,
  AguardarClienteDto,
  CreateDemandaDto,
  CreateTarefaDemandaDto,
  RecusarDemandaDto,
} from './dto/demanda.dto';

@Injectable()
export class DemandasService {
  constructor(private readonly prisma: PrismaService) {}

  private adicionarDiasUteis(dataBase: Date, diasUteis: number): Date {
    const d = new Date(dataBase);
    let restantes = diasUteis;
    while (restantes > 0) {
      d.setDate(d.getDate() + 1);
      const dia = d.getDay();
      if (dia !== 0 && dia !== 6) restantes--;
    }
    d.setHours(0, 0, 0, 0);
    return d;
  }

  async servicosDisponiveis(user: UsuarioAutenticado, clienteIdQuery?: number) {
    const clienteId = user.perfil === Perfil.CLIENTE ? user.clienteId : clienteIdQuery;
    if (!clienteId) {
      return { temContratoVigente: false, servicos: [TipoServico.SOLICITACAO_ORCAMENTO] };
    }

    const contrato = await this.prisma.contrato.findFirst({
      where: {
        clienteId,
        status: { in: [StatusContrato.VIGENTE, StatusContrato.A_VENCER] },
      },
      orderBy: { dataTermino: 'desc' },
    });

    if (!contrato || contrato.servicosContratados.length === 0) {
      return { temContratoVigente: false, servicos: [TipoServico.SOLICITACAO_ORCAMENTO] };
    }

    return { temContratoVigente: true, servicos: contrato.servicosContratados };
  }

  async listar(user: UsuarioAutenticado, status?: StatusDemanda) {
    const where: Record<string, unknown> = {};
    if (status) where.status = status;

    if (user.perfil === Perfil.CLIENTE) {
      where.cliente = { usuarioPortalId: user.id };
    } else if (user.perfil === Perfil.EQUIPE_OPERACIONAL) {
      where.tarefas = { some: { responsavelId: user.id } };
    }

    return this.prisma.demanda.findMany({
      where,
      orderBy: [{ prioridade: 'desc' }, { dataSolicitacao: 'asc' }],
      include: {
        cliente: { select: { id: true, razaoSocial: true, nomeFantasia: true } },
        projeto: { select: { id: true, nome: true } },
        anexos: true,
        tarefas: {
          include: { responsavel: { select: { id: true, nome: true } } },
        },
        historico: {
          orderBy: { dataHora: 'asc' },
          include: { usuario: { select: { id: true, nome: true } } },
        },
      },
    });
  }

  async solicitar(
    user: UsuarioAutenticado,
    dto: CreateDemandaDto,
    arquivos?: ArquivoUpload[],
  ) {
    const clienteId = user.perfil === Perfil.CLIENTE ? user.clienteId : dto.clienteId;
    if (!clienteId) {
      throw new BadRequestException('Cliente não identificado.');
    }

    const minimaData = this.adicionarDiasUteis(new Date(), 2);
    const dataDesejada = new Date(dto.dataDesejada);
    if (dataDesejada < minimaData) {
      throw new BadRequestException(
        `A data desejada deve respeitar o prazo mínimo de 2 dias úteis (a partir de ${minimaData.toISOString().slice(0, 10)}).`,
      );
    }

    const anexosSalvos: {
      nomeArquivo: string;
      formato: string;
      tamanhoBytes: number;
      caminho: string;
    }[] = [];

    if (arquivos && arquivos.length > 0) {
      for (const arq of arquivos) {
        ArmazenamentoArquivos.validarArquivo(arq, 25, ['pdf', 'jpg', 'png', 'docx', 'zip']);
        const caminho = ArmazenamentoArquivos.salvarArquivo(arq, 'demandas');
        anexosSalvos.push({
          nomeArquivo: arq.originalname,
          formato: extname(arq.originalname).replace('.', '').toLowerCase(),
          tamanhoBytes: arq.size,
          caminho,
        });
      }
    }

    const protocolo = await GeradorProtocolo.gerarProtocolo(this.prisma);

    return this.prisma.demanda.create({
      data: {
        protocolo,
        clienteId,
        tipoServico: dto.tipoServico,
        titulo: dto.titulo,
        descricao: dto.descricao,
        prioridade: dto.prioridade,
        dataDesejada,
        status: StatusDemanda.AGUARDANDO_TRIAGEM,
        anexos: anexosSalvos.length > 0 ? { create: anexosSalvos } : undefined,
        historico: {
          create: {
            evento: `${user.nome} solicitou a demanda (${protocolo})`,
            usuarioId: user.id,
          },
        },
      },
      include: { anexos: true, historico: true },
    });
  }

  async aceitar(id: number, dto: AceitarDemandaDto, user: UsuarioAutenticado) {
    const [demanda, projeto] = await Promise.all([
      this.prisma.demanda.findUnique({ where: { id } }),
      this.prisma.projeto.findUnique({ where: { id: dto.projetoId } }),
    ]);
    if (!demanda) throw new NotFoundException('Demanda não encontrada.');
    if (!projeto) throw new NotFoundException('Projeto não encontrado.');

    if (
      projeto.clienteId !== demanda.clienteId ||
      (projeto.status !== StatusProjeto.PLANEJADO && projeto.status !== StatusProjeto.EM_ANDAMENTO)
    ) {
      throw new BadRequestException(
        'A demanda só pode ser vinculada a um projeto Planejado ou Em andamento do mesmo cliente.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const atualizada = await tx.demanda.update({
        where: { id },
        data: {
          projetoId: dto.projetoId,
          prazoFinal: new Date(dto.prazoFinal),
          justificativaPrazo: dto.justificativaPrazo,
        },
      });
      await tx.historicoDemanda.create({
        data: {
          demandaId: id,
          usuarioId: user.id,
          evento: `${user.nome} vinculou ao projeto "${projeto.nome}"`,
        },
      });
      return atualizada;
    });
  }

  async recusar(id: number, dto: RecusarDemandaDto, user: UsuarioAutenticado) {
    const demanda = await this.prisma.demanda.findUnique({ where: { id } });
    if (!demanda) throw new NotFoundException('Demanda não encontrada.');

    return this.prisma.$transaction(async (tx) => {
      const atualizada = await tx.demanda.update({
        where: { id },
        data: { status: StatusDemanda.RECUSADA, motivoRecusa: dto.motivoRecusa },
      });
      await tx.historicoDemanda.create({
        data: {
          demandaId: id,
          usuarioId: user.id,
          evento: `Demanda recusada por ${user.nome}: ${dto.motivoRecusa}`,
        },
      });
      return atualizada;
    });
  }

  async aguardarCliente(id: number, dto: AguardarClienteDto, user: UsuarioAutenticado) {
    const demanda = await this.prisma.demanda.findUnique({ where: { id } });
    if (!demanda) throw new NotFoundException('Demanda não encontrada.');

    return this.prisma.$transaction(async (tx) => {
      const atualizada = await tx.demanda.update({
        where: { id },
        data: {
          status: StatusDemanda.AGUARDANDO_CLIENTE,
          informacoesFaltantes: dto.informacoesFaltantes,
        },
      });
      await tx.historicoDemanda.create({
        data: {
          demandaId: id,
          usuarioId: user.id,
          evento: `${user.nome} solicitou informações ao cliente: ${dto.informacoesFaltantes}`,
        },
      });
      return atualizada;
    });
  }

  async atribuirTarefa(idDemanda: number, dto: CreateTarefaDemandaDto) {
    const [demanda, responsavel] = await Promise.all([
      this.prisma.demanda.findUnique({ where: { id: idDemanda } }),
      this.prisma.usuario.findUnique({ where: { id: dto.responsavelId } }),
    ]);

    if (!demanda) throw new NotFoundException('Demanda não encontrada.');
    if (!responsavel || responsavel.perfil !== Perfil.EQUIPE_OPERACIONAL) {
      throw new BadRequestException('Somente membros com perfil Equipe Operacional podem ser responsáveis.');
    }

    const prazoTarefa = new Date(dto.prazo);
    if (demanda.prazoFinal && prazoTarefa > demanda.prazoFinal) {
      throw new BadRequestException('O prazo da tarefa deve ser igual ou anterior ao prazo final da demanda.');
    }

    return this.prisma.tarefa.create({
      data: {
        demandaId: idDemanda,
        responsavelId: dto.responsavelId,
        titulo: dto.titulo,
        descricao: dto.descricao,
        prazo: prazoTarefa,
        estimativaHoras: dto.estimativaHoras,
      },
      include: { responsavel: { select: { id: true, nome: true } } },
    });
  }

  async concluirTriagem(idDemanda: number, user: UsuarioAutenticado) {
    const demanda = await this.prisma.demanda.findUnique({
      where: { id: idDemanda },
      include: { _count: { select: { tarefas: true } } },
    });
    if (!demanda) throw new NotFoundException('Demanda não encontrada.');
    if (!demanda.projetoId) {
      throw new ForbiddenException('Vincule a demanda a um projeto antes de concluir a triagem.');
    }
    if (demanda._count.tarefas === 0) {
      throw new BadRequestException('É necessária ao menos uma tarefa atribuída para concluir a triagem.');
    }

    return this.prisma.$transaction(async (tx) => {
      const atualizada = await tx.demanda.update({
        where: { id: idDemanda },
        data: { status: StatusDemanda.EM_EXECUCAO },
      });
      await tx.historicoDemanda.create({
        data: {
          demandaId: idDemanda,
          usuarioId: user.id,
          evento: `Triagem concluída por ${user.nome}; demanda em execução.`,
        },
      });
      return atualizada;
    });
  }
}
