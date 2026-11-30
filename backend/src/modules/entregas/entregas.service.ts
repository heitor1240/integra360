import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Perfil, StatusDemanda, StatusTarefa } from '@prisma/client';
import { UsuarioAutenticado } from '../../auth/decorators/current-user.decorator';
import { ArmazenamentoArquivos, ArquivoUpload } from '../../common/utils/armazenamento-arquivos';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class EntregasService {
  constructor(private readonly prisma: PrismaService) {}

  async listarPendentes(user: UsuarioAutenticado) {
    const where: Record<string, unknown> = { status: StatusTarefa.EM_APROVACAO };
    if (user.perfil === Perfil.CLIENTE) {
      where.demanda = { cliente: { usuarioPortalId: user.id } };
    }

    return this.prisma.tarefa.findMany({
      where,
      orderBy: { prazo: 'asc' },
      include: {
        responsavel: { select: { id: true, nome: true } },
        demanda: {
          select: {
            id: true,
            protocolo: true,
            titulo: true,
            clienteId: true,
            projeto: { select: { id: true, nome: true } },
          },
        },
        versoes: { orderBy: { numero: 'desc' }, include: { arquivos: true } },
        ajustes: { orderBy: { rodada: 'desc' } },
      },
    });
  }

  private async validarAcessoEntrega(idTarefa: number, user: UsuarioAutenticado) {
    const tarefa = await this.prisma.tarefa.findUnique({
      where: { id: idTarefa },
      include: {
        demanda: { include: { cliente: true } },
        versoes: { orderBy: { numero: 'desc' } },
      },
    });
    if (!tarefa) throw new NotFoundException('Entrega/tarefa não encontrada.');

    if (user.perfil === Perfil.CLIENTE && tarefa.demanda.cliente.usuarioPortalId !== user.id) {
      throw new ForbiddenException('Somente o cliente vinculado à entrega pode avaliá-la.');
    }
    if (tarefa.status !== StatusTarefa.EM_APROVACAO) {
      throw new BadRequestException('Esta tarefa não está aguardando aprovação.');
    }
    if (tarefa.versoes.length === 0) {
      throw new BadRequestException('Nenhuma versão de entrega encontrada.');
    }
    return tarefa;
  }

  async aprovar(idTarefa: number, user: UsuarioAutenticado) {
    const tarefa = await this.validarAcessoEntrega(idTarefa, user);
    const ultimaVersao = tarefa.versoes[0];

    return this.prisma.$transaction(async (tx) => {
      const aprovacao = await tx.aprovacaoEntrega.create({
        data: {
          versaoId: ultimaVersao.id,
          usuarioId: user.id,
        },
      });

      await tx.tarefa.update({
        where: { id: idTarefa },
        data: { status: StatusTarefa.CONCLUIDO },
      });

      await tx.historicoDemanda.create({
        data: {
          demandaId: tarefa.demandaId,
          usuarioId: user.id,
          evento: `${user.nome} aprovou a entrega v${ultimaVersao.numero} da tarefa "${tarefa.titulo}".`,
        },
      });

      const pendentes = await tx.tarefa.count({
        where: {
          demandaId: tarefa.demandaId,
          status: { not: StatusTarefa.CONCLUIDO },
        },
      });

      let demandaConcluida = false;
      if (pendentes === 0) {
        await tx.demanda.update({
          where: { id: tarefa.demandaId },
          data: { status: StatusDemanda.CONCLUIDA },
        });
        demandaConcluida = true;
      }

      return { aprovacao, demandaConcluida };
    });
  }

  async solicitarAjuste(
    idTarefa: number,
    comentario: string,
    user: UsuarioAutenticado,
    referencia?: ArquivoUpload,
  ) {
    const tarefa = await this.validarAcessoEntrega(idTarefa, user);
    const ultimaVersao = tarefa.versoes[0];

    let referenciaCaminho: string | undefined;
    if (referencia) {
      ArmazenamentoArquivos.validarArquivo(referencia, 25);
      referenciaCaminho = ArmazenamentoArquivos.salvarArquivo(
        referencia,
        `ajustes/tarefa-${idTarefa}`,
      );
    }

    const rodadasAnteriores = await this.prisma.ajusteEntrega.count({
      where: { tarefaId: idTarefa },
    });
    const rodada = rodadasAnteriores + 1;
    const limiteAtingido = rodadasAnteriores >= 3;

    const ajuste = await this.prisma.$transaction(async (tx) => {
      const criado = await tx.ajusteEntrega.create({
        data: {
          tarefaId: idTarefa,
          versaoId: ultimaVersao.id,
          comentario,
          rodada,
          referenciaCaminho,
        },
      });

      await tx.tarefa.update({
        where: { id: idTarefa },
        data: { status: StatusTarefa.AJUSTE_SOLICITADO },
      });

      await tx.historicoDemanda.create({
        data: {
          demandaId: tarefa.demandaId,
          usuarioId: user.id,
          evento: `${user.nome} solicitou ajuste (rodada ${rodada}) na tarefa "${tarefa.titulo}".`,
        },
      });

      return criado;
    });

    return {
      ajuste,
      limiteAtingido,
      aviso: limiteAtingido
        ? 'Limite de 3 rodadas de ajuste atingido; a solicitação será analisada pelo gerente.'
        : undefined,
    };
  }
}
