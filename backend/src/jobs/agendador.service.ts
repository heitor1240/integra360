import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Perfil, StatusContrato, TipoNotificacao } from '@prisma/client';
import { MetricasService } from '../modules/metricas/metricas.service';
import { NotificacoesService } from '../modules/notificacoes/notificacoes.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AgendadorService {
  private readonly logger = new Logger(AgendadorService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly metricasService: MetricasService,
    private readonly notificacoesService: NotificacoesService,
  ) {}

  // RN11 (DC22): Todos os dias às 6h importa métricas do dia anterior para campanhas ativas
  @Cron('0 6 * * *')
  async importarMetricasDiarias() {
    this.logger.log('Executando importação diária de métricas (RN11)...');
    await this.metricasService.importarTodasAtivasDiaAnterior();
  }

  // DC13: Rotina diária de vencimentos e consumo de horas dos contratos
  @Cron('0 7 * * *')
  async verificarContratosDiarios() {
    const hoje = new Date();
    const gestores = await this.prisma.usuario.findMany({
      where: { perfil: Perfil.GESTAO, ativo: true },
      select: { id: true },
    });

    const vigentes = await this.prisma.contrato.findMany({
      where: { status: StatusContrato.VIGENTE },
      include: { cliente: true },
    });

    for (const c of vigentes) {
      const limiteAviso = new Date(c.dataTermino);
      limiteAviso.setDate(limiteAviso.getDate() - c.diasAvisoRenovacao);

      if (hoje >= limiteAviso && hoje <= c.dataTermino) {
        await this.prisma.contrato.update({
          where: { id: c.id },
          data: { status: StatusContrato.A_VENCER },
        });
        for (const g of gestores) {
          await this.notificacoesService.notificar(
            g.id,
            TipoNotificacao.CONTRATO_A_VENCER,
            `Contrato ${c.numero} (${c.cliente.nomeFantasia ?? c.cliente.razaoSocial}) está próximo do vencimento.`,
          );
        }
      }

      if (c.horasMensais > 0) {
        const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
        const fimMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0, 23, 59, 59);
        const agg = await this.prisma.registroHoras.aggregate({
          _sum: { horas: true },
          where: {
            data: { gte: inicioMes, lte: fimMes },
            tarefa: { demanda: { clienteId: c.clienteId } },
          },
        });
        const usadas = Number(agg._sum.horas ?? 0);
        const pct = (usadas / c.horasMensais) * 100;
        if (pct >= 80) {
          await this.notificacoesService.notificar(
            c.cliente.gerenteResponsavelId,
            TipoNotificacao.HORAS_CONTRATO,
            `Cliente ${c.cliente.nomeFantasia ?? c.cliente.razaoSocial} atingiu ${Math.round(pct)}% das horas contratadas.`,
          );
        }
      }
    }
  }

  // DC24: Reenvio periódico de notificações pendentes
  @Cron('0 * * * *')
  async reenviarNotificacoesPendentes() {
    await this.notificacoesService.reenviarPendentes();
  }
}
