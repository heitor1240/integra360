import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Perfil, StatusCliente, StatusContrato } from '@prisma/client';
import { UsuarioAutenticado } from '../../auth/decorators/current-user.decorator';
import { ArmazenamentoArquivos, ArquivoUpload } from '../../common/utils/armazenamento-arquivos';
import { GeradorNumeroContrato } from '../../common/utils/gerador-numero-contrato';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateContratoDto, UpdateContratoDto } from './dto/contrato.dto';

@Injectable()
export class ContratosService {
  constructor(private readonly prisma: PrismaService) {}

  private async somarHorasNoMes(clienteId: number, ref = new Date()): Promise<number> {
    const inicioMes = new Date(ref.getFullYear(), ref.getMonth(), 1);
    const fimMes = new Date(ref.getFullYear(), ref.getMonth() + 1, 0, 23, 59, 59);

    const agg = await this.prisma.registroHoras.aggregate({
      _sum: { horas: true },
      where: {
        data: { gte: inicioMes, lte: fimMes },
        tarefa: { demanda: { clienteId } },
      },
    });
    return Number(agg._sum.horas ?? 0);
  }

  private sanitizarPorPerfil(contrato: any, perfil: Perfil) {
    if (perfil === Perfil.GERENTE_CONTAS) {
      const { valorMensal: _omit, ...rest } = contrato;
      return rest;
    }
    if (perfil === Perfil.CLIENTE) {
      return {
        id: contrato.id,
        clienteId: contrato.clienteId,
        numero: contrato.numero,
        servicosContratados: contrato.servicosContratados,
        horasMensais: contrato.horasMensais,
        horasConsumidasMes: contrato.horasConsumidasMes,
        dataInicio: contrato.dataInicio,
        dataTermino: contrato.dataTermino,
        status: contrato.status,
      };
    }
    return contrato;
  }

  async listar(user: UsuarioAutenticado, query: { clienteId?: number; status?: StatusContrato }) {
    const where: Record<string, unknown> = {};
    if (query.status) where.status = query.status;

    if (user.perfil === Perfil.CLIENTE) {
      where.cliente = { usuarioPortalId: user.id };
    } else if (query.clienteId) {
      where.clienteId = Number(query.clienteId);
    }

    const contratos = await this.prisma.contrato.findMany({
      where,
      orderBy: { id: 'desc' },
      include: {
        cliente: { select: { id: true, razaoSocial: true, nomeFantasia: true } },
        historico: { orderBy: { dataHora: 'desc' } },
      },
    });

    const enriquecidos = await Promise.all(
      contratos.map(async (c) => {
        const horasConsumidasMes = await this.somarHorasNoMes(c.clienteId);
        return this.sanitizarPorPerfil({ ...c, horasConsumidasMes }, user.perfil);
      }),
    );

    return enriquecidos;
  }

  async detalhar(id: number, user: UsuarioAutenticado) {
    const contrato = await this.prisma.contrato.findUnique({
      where: { id },
      include: {
        cliente: { select: { id: true, razaoSocial: true, nomeFantasia: true, usuarioPortalId: true } },
        historico: {
          orderBy: { dataHora: 'desc' },
          include: { usuario: { select: { id: true, nome: true } } },
        },
      },
    });
    if (!contrato) throw new NotFoundException('Contrato não encontrado.');
    if (user.perfil === Perfil.CLIENTE && contrato.cliente.usuarioPortalId !== user.id) {
      throw new ForbiddenException('Acesso negado a este contrato.');
    }

    const horasConsumidasMes = await this.somarHorasNoMes(contrato.clienteId);
    return this.sanitizarPorPerfil({ ...contrato, horasConsumidasMes }, user.perfil);
  }

  async criar(dto: CreateContratoDto, arquivo?: ArquivoUpload) {
    if (new Date(dto.dataTermino) <= new Date(dto.dataInicio)) {
      throw new BadRequestException('A data de término deve ser posterior à data de início.');
    }

    const cliente = await this.prisma.cliente.findUnique({ where: { id: dto.clienteId } });
    if (!cliente || cliente.status !== StatusCliente.ATIVO) {
      throw new BadRequestException('Cliente não encontrado ou inativo.');
    }

    let caminhoPdf: string | undefined;
    if (arquivo) {
      ArmazenamentoArquivos.validarArquivo(arquivo, 10, ['pdf']);
      caminhoPdf = ArmazenamentoArquivos.salvarArquivo(arquivo, 'contratos');
    }

    const numero = await GeradorNumeroContrato.gerarNumero(this.prisma);

    return this.prisma.contrato.create({
      data: {
        numero,
        clienteId: dto.clienteId,
        servicosContratados: dto.servicosContratados,
        valorMensal: dto.valorMensal,
        horasMensais: dto.horasMensais ?? 0,
        dataInicio: new Date(dto.dataInicio),
        dataTermino: new Date(dto.dataTermino),
        renovacaoAutomatica: dto.renovacaoAutomatica ?? false,
        diasAvisoRenovacao: dto.diasAvisoRenovacao ?? 30,
        arquivoPdf: caminhoPdf,
        status: StatusContrato.VIGENTE,
      },
    });
  }

  async alterar(
    id: number,
    dto: UpdateContratoDto,
    user: UsuarioAutenticado,
    arquivo?: ArquivoUpload,
  ) {
    const contrato = await this.prisma.contrato.findUnique({ where: { id } });
    if (!contrato) throw new NotFoundException('Contrato não encontrado.');

    const inicio = dto.dataInicio ? new Date(dto.dataInicio) : contrato.dataInicio;
    const termino = dto.dataTermino ? new Date(dto.dataTermino) : contrato.dataTermino;
    if (termino <= inicio) {
      throw new BadRequestException('A data de término deve ser posterior à data de início.');
    }

    let caminhoPdf = contrato.arquivoPdf;
    if (arquivo) {
      ArmazenamentoArquivos.validarArquivo(arquivo, 10, ['pdf']);
      caminhoPdf = ArmazenamentoArquivos.salvarArquivo(arquivo, 'contratos');
    }

    const alteracoes: { campo: string; valorAnterior: string; valorNovo: string }[] = [];
    if (dto.valorMensal !== undefined && Number(dto.valorMensal) !== Number(contrato.valorMensal)) {
      alteracoes.push({
        campo: 'valorMensal',
        valorAnterior: String(contrato.valorMensal),
        valorNovo: String(dto.valorMensal),
      });
    }
    if (dto.dataInicio && new Date(dto.dataInicio).toISOString().slice(0, 10) !== contrato.dataInicio.toISOString().slice(0, 10)) {
      alteracoes.push({
        campo: 'dataInicio',
        valorAnterior: contrato.dataInicio.toISOString().slice(0, 10),
        valorNovo: dto.dataInicio.slice(0, 10),
      });
    }
    if (dto.dataTermino && new Date(dto.dataTermino).toISOString().slice(0, 10) !== contrato.dataTermino.toISOString().slice(0, 10)) {
      alteracoes.push({
        campo: 'dataTermino',
        valorAnterior: contrato.dataTermino.toISOString().slice(0, 10),
        valorNovo: dto.dataTermino.slice(0, 10),
      });
    }

    return this.prisma.$transaction(async (tx) => {
      if (alteracoes.length > 0) {
        await tx.historicoContrato.createMany({
          data: alteracoes.map((a) => ({
            contratoId: id,
            usuarioId: user.id,
            campo: a.campo,
            valorAnterior: a.valorAnterior,
            valorNovo: a.valorNovo,
          })),
        });
      }

      return tx.contrato.update({
        where: { id },
        data: {
          ...dto,
          ...(dto.dataInicio ? { dataInicio: new Date(dto.dataInicio) } : {}),
          ...(dto.dataTermino ? { dataTermino: new Date(dto.dataTermino) } : {}),
          arquivoPdf: caminhoPdf,
        },
      });
    });
  }

  async cancelarOuExcluir(id: number, motivo?: string) {
    const contrato = await this.prisma.contrato.findUnique({ where: { id } });
    if (!contrato) throw new NotFoundException('Contrato não encontrado.');

    const horasNoPeriodo = await this.prisma.registroHoras.count({
      where: {
        data: { gte: contrato.dataInicio, lte: contrato.dataTermino },
        tarefa: { demanda: { clienteId: contrato.clienteId } },
      },
    });

    if (horasNoPeriodo > 0) {
      if (!motivo?.trim()) {
        throw new BadRequestException(
          'Este contrato possui horas registradas no período; informe o motivo para cancelá-lo.',
        );
      }
      const cancelado = await this.prisma.contrato.update({
        where: { id },
        data: { status: StatusContrato.CANCELADO, motivoCancelamento: motivo.trim() },
      });
      return { acao: 'CANCELADO', contrato: cancelado };
    }

    await this.prisma.contrato.delete({ where: { id } });
    return { acao: 'EXCLUIDO' };
  }
}
