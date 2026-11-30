import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Plataforma, StatusCampanha, StatusProjeto } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCampanhaDto, UpdateCampanhaDto } from './dto/campanha.dto';

@Injectable()
export class CampanhasService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(query: {
    clienteId?: number;
    projetoId?: number;
    plataforma?: Plataforma;
    status?: StatusCampanha;
  }) {
    const where: Record<string, unknown> = {};
    if (query.projetoId) where.projetoId = Number(query.projetoId);
    if (query.plataforma) where.plataforma = query.plataforma;
    if (query.status) where.status = query.status;
    if (query.clienteId) where.projeto = { clienteId: Number(query.clienteId) };

    return this.prisma.campanha.findMany({
      where,
      orderBy: { id: 'desc' },
      include: {
        projeto: {
          select: {
            id: true,
            nome: true,
            cliente: { select: { id: true, razaoSocial: true, nomeFantasia: true } },
          },
        },
      },
    });
  }

  async criar(dto: CreateCampanhaDto) {
    const projeto = await this.prisma.projeto.findUnique({ where: { id: dto.projetoId } });
    if (
      !projeto ||
      (projeto.status !== StatusProjeto.PLANEJADO && projeto.status !== StatusProjeto.EM_ANDAMENTO)
    ) {
      throw new BadRequestException(
        'A campanha só pode ser vinculada a um projeto Planejado ou Em andamento.',
      );
    }

    if (dto.dataTermino && new Date(dto.dataTermino) <= new Date(dto.dataInicio)) {
      throw new BadRequestException('A data de término deve ser posterior à data de início.');
    }

    if (dto.plataforma === Plataforma.GOOGLE_ADS || dto.plataforma === Plataforma.META_ADS) {
      if (!dto.idExterno?.trim()) {
        throw new BadRequestException(
          'O ID externo da campanha é obrigatório para Google Ads e Meta Ads.',
        );
      }
      const duplicado = await this.prisma.campanha.findFirst({
        where: { plataforma: dto.plataforma, idExterno: dto.idExterno.trim() },
      });
      if (duplicado) {
        throw new ConflictException('Já existe campanha cadastrada com este ID externo nesta plataforma.');
      }
    }

    return this.prisma.campanha.create({
      data: {
        nome: dto.nome,
        projetoId: dto.projetoId,
        plataforma: dto.plataforma,
        idExterno: dto.idExterno?.trim() || null,
        objetivo: dto.objetivo,
        orcamentoPrevisto: dto.orcamentoPrevisto,
        dataInicio: new Date(dto.dataInicio),
        dataTermino: dto.dataTermino ? new Date(dto.dataTermino) : null,
      },
    });
  }

  async alterar(id: number, dto: UpdateCampanhaDto) {
    const campanha = await this.prisma.campanha.findUnique({
      where: { id },
      include: { _count: { select: { metricas: true } } },
    });
    if (!campanha) throw new NotFoundException('Campanha não encontrada.');

    const possuiMetricas = campanha._count.metricas > 0;
    if (possuiMetricas) {
      if (dto.plataforma && dto.plataforma !== campanha.plataforma) {
        throw new BadRequestException('Não é permitido alterar a plataforma após importar métricas.');
      }
      if (dto.idExterno !== undefined && dto.idExterno !== campanha.idExterno) {
        throw new BadRequestException('Não é permitido alterar o ID externo após importar métricas.');
      }
    }

    return this.prisma.campanha.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.dataInicio ? { dataInicio: new Date(dto.dataInicio) } : {}),
        ...(dto.dataTermino ? { dataTermino: new Date(dto.dataTermino) } : {}),
      },
    });
  }

  async excluirOuEncerrar(id: number) {
    const campanha = await this.prisma.campanha.findUnique({
      where: { id },
      include: { _count: { select: { metricas: true } } },
    });
    if (!campanha) throw new NotFoundException('Campanha não encontrada.');

    if (campanha._count.metricas > 0) {
      const encerrada = await this.prisma.campanha.update({
        where: { id },
        data: { status: StatusCampanha.ENCERRADA },
      });
      return { acao: 'ENCERRADA', campanha: encerrada };
    }

    await this.prisma.campanha.delete({ where: { id } });
    return { acao: 'EXCLUIDA' };
  }
}
