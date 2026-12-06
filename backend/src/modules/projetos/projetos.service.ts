import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Perfil, StatusCliente, StatusProjeto, StatusTarefa, TipoServico } from '@prisma/client';
import { UsuarioAutenticado } from '../../auth/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProjetoDto, UpdateProjetoDto } from './dto/projeto.dto';

@Injectable()
export class ProjetosService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(
    user: UsuarioAutenticado,
    query: {
      clienteId?: number;
      responsavelId?: number;
      tipoServico?: TipoServico;
      status?: StatusProjeto;
      visao?: 'lista' | 'kanban' | 'calendario';
    },
  ) {
    const where: Record<string, unknown> = {};
    if (query.status) where.status = query.status;
    if (query.tipoServico) where.tipoServico = query.tipoServico;

    if (user.perfil === Perfil.CLIENTE) {
      where.cliente = { usuarioPortalId: user.id };
    } else if (user.perfil === Perfil.EQUIPE_OPERACIONAL) {
      where.demandas = { some: { tarefas: { some: { responsavelId: user.id } } } };
    } else {
      if (query.clienteId) where.clienteId = Number(query.clienteId);
      if (query.responsavelId) where.responsavelId = Number(query.responsavelId);
    }

    const projetos = await this.prisma.projeto.findMany({
      where,
      orderBy:
        query.visao === 'calendario'
          ? { dataPrevistaTermino: 'asc' }
          : { id: 'desc' },
      include: {
        cliente: { select: { id: true, razaoSocial: true, nomeFantasia: true } },
        responsavel: { select: { id: true, nome: true } },
        demandas: {
          select: {
            id: true,
            tarefas: { select: { id: true, status: true } },
          },
        },
      },
    });

    if (query.visao === 'kanban') {
      const agrupado: Record<StatusProjeto, typeof projetos> = {
        PLANEJADO: [],
        EM_ANDAMENTO: [],
        PAUSADO: [],
        CONCLUIDO: [],
        CANCELADO: [],
      };
      for (const p of projetos) {
        agrupado[p.status].push(p);
      }
      return agrupado;
    }

    return projetos;
  }

  async criar(dto: CreateProjetoDto) {
    if (new Date(dto.dataPrevistaTermino) < new Date(dto.dataInicio)) {
      throw new BadRequestException('A data prevista de término deve ser igual ou posterior à data de início.');
    }

    const [cliente, responsavel, duplicado] = await Promise.all([
      this.prisma.cliente.findUnique({ where: { id: dto.clienteId } }),
      this.prisma.usuario.findUnique({ where: { id: dto.responsavelId } }),
      this.prisma.projeto.findUnique({
        where: { clienteId_nome: { clienteId: dto.clienteId, nome: dto.nome } },
      }),
    ]);

    if (!cliente || cliente.status !== StatusCliente.ATIVO) {
      throw new BadRequestException('Cliente não encontrado ou inativo.');
    }
    if (
      !responsavel ||
      !responsavel.ativo ||
      (responsavel.perfil !== Perfil.GERENTE_CONTAS && responsavel.perfil !== Perfil.GESTAO)
    ) {
      throw new BadRequestException('Responsável deve ter perfil Gerente de Contas ou Gestão.');
    }
    if (duplicado) {
      throw new ConflictException('Já existe um projeto com este nome para este cliente.');
    }

    return this.prisma.projeto.create({
      data: {
        nome: dto.nome,
        clienteId: dto.clienteId,
        tipoServico: dto.tipoServico,
        descricao: dto.descricao,
        dataInicio: new Date(dto.dataInicio),
        dataPrevistaTermino: new Date(dto.dataPrevistaTermino),
        orcamento: dto.orcamento,
        responsavelId: dto.responsavelId,
        status: StatusProjeto.PLANEJADO,
      },
      include: {
        cliente: { select: { id: true, razaoSocial: true, nomeFantasia: true } },
        responsavel: { select: { id: true, nome: true } },
      },
    });
  }

  async alterar(id: number, dto: UpdateProjetoDto) {
    const projeto = await this.prisma.projeto.findUnique({
      where: { id },
      include: {
        demandas: { include: { tarefas: true } },
      },
    });
    if (!projeto) throw new NotFoundException('Projeto não encontrado.');

    const tarefas = projeto.demandas.flatMap((d) => d.tarefas);
    if (dto.clienteId && dto.clienteId !== projeto.clienteId && tarefas.length > 0) {
      throw new BadRequestException('Não é permitido alterar o cliente de um projeto que já possui tarefas.');
    }

    const inicio = dto.dataInicio ? new Date(dto.dataInicio) : projeto.dataInicio;
    const termino = dto.dataPrevistaTermino
      ? new Date(dto.dataPrevistaTermino)
      : projeto.dataPrevistaTermino;
    if (termino < inicio) {
      throw new BadRequestException('A data prevista de término deve ser igual ou posterior à data de início.');
    }

    if (dto.status === StatusProjeto.CONCLUIDO) {
      const pendentes = tarefas.filter((t) => t.status !== StatusTarefa.CONCLUIDO);
      if (pendentes.length > 0) {
        throw new BadRequestException('O projeto só pode ser concluído quando todas as tarefas estiverem concluídas.');
      }
    }

    return this.prisma.projeto.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.dataInicio ? { dataInicio: new Date(dto.dataInicio) } : {}),
        ...(dto.dataPrevistaTermino ? { dataPrevistaTermino: new Date(dto.dataPrevistaTermino) } : {}),
      },
    });
  }

  async excluirOuCancelar(id: number) {
    const projeto = await this.prisma.projeto.findUnique({
      where: { id },
      include: {
        campanhas: { select: { id: true } },
        demandas: { include: { tarefas: { select: { id: true } } } },
      },
    });
    if (!projeto) throw new NotFoundException('Projeto não encontrado.');

    const possuiTarefas = projeto.demandas.some((d) => d.tarefas.length > 0);
    const possuiCampanhas = projeto.campanhas.length > 0;

    if (possuiTarefas || possuiCampanhas) {
      const cancelado = await this.prisma.projeto.update({
        where: { id },
        data: { status: StatusProjeto.CANCELADO },
      });
      return { acao: 'CANCELADO', projeto: cancelado };
    }

    await this.prisma.projeto.delete({ where: { id } });
    return { acao: 'EXCLUIDO' };
  }
}
