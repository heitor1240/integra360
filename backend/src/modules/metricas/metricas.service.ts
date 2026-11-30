import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { Plataforma, StatusCampanha } from '@prisma/client';
import { GoogleAdsClient, MetricaDiariaExterna } from '../../integrations/google-ads.client';
import { MetaAdsClient } from '../../integrations/meta-ads.client';
import { PrismaService } from '../../prisma/prisma.service';
import { ImportarMetricasDto } from './dto/metricas.dto';

@Injectable()
export class MetricasService {
  private readonly logger = new Logger(MetricasService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly googleAdsClient: GoogleAdsClient,
    private readonly metaAdsClient: MetaAdsClient,
  ) {}

  private validarPeriodo(inicioStr: string, fimStr: string) {
    const inicio = new Date(inicioStr);
    const fim = new Date(fimStr);
    const hoje = new Date();
    hoje.setHours(23, 59, 59, 999);

    if (fim < inicio) {
      throw new BadRequestException('A data final deve ser igual ou posterior à data inicial.');
    }
    if (fim > hoje) {
      throw new BadRequestException('A data final não pode ser posterior à data atual.');
    }
    const dias = Math.ceil((fim.getTime() - inicio.getTime()) / 86400000);
    if (dias > 90) {
      throw new BadRequestException('O período máximo para importação é de 90 dias.');
    }
    return { inicio, fim };
  }

  async importar(dto: ImportarMetricasDto) {
    const { inicio, fim } = this.validarPeriodo(dto.inicio, dto.fim);

    const campanhas = await this.prisma.campanha.findMany({
      where: {
        status: StatusCampanha.ATIVA,
        plataforma: { in: [Plataforma.GOOGLE_ADS, Plataforma.META_ADS] },
        projeto: { clienteId: { in: dto.idsClientes } },
      },
    });

    return this.sincronizarCampanhas(campanhas, inicio, fim);
  }

  async importarTodasAtivasDiaAnterior() {
    const ontem = new Date();
    ontem.setDate(ontem.getDate() - 1);
    ontem.setHours(0, 0, 0, 0);

    const campanhas = await this.prisma.campanha.findMany({
      where: {
        status: StatusCampanha.ATIVA,
        plataforma: { in: [Plataforma.GOOGLE_ADS, Plataforma.META_ADS] },
      },
    });

    return this.sincronizarCampanhas(campanhas, ontem, ontem);
  }

  private async sincronizarCampanhas(
    campanhas: { id: number; plataforma: Plataforma; idExterno: string | null }[],
    inicio: Date,
    fim: Date,
  ) {
    let registrosImportados = 0;
    let campanhasAtualizadas = 0;
    const erros: string[] = [];
    const agora = new Date();

    for (const camp of campanhas) {
      if (!camp.idExterno) continue;

      let diarias: MetricaDiariaExterna[];
      try {
        diarias =
          camp.plataforma === Plataforma.GOOGLE_ADS
            ? await this.googleAdsClient.obterMetricas(camp.idExterno, inicio, fim)
            : await this.metaAdsClient.obterMetricas(camp.idExterno, inicio, fim);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg === 'CAMPANHA_NAO_ENCONTRADA') {
          await this.prisma.campanha.update({
            where: { id: camp.id },
            data: { pendencia: true },
          });
          erros.push(`Campanha #${camp.id} (${camp.idExterno}) não encontrada na plataforma.`);
          continue;
        }
        if (err instanceof BadRequestException) {
          throw err;
        }
        this.logger.warn(`Falha ao sincronizar campanha #${camp.id}: ${msg}`);
        await this.prisma.metricaCampanha.updateMany({
          where: { campanhaId: camp.id },
          data: { desatualizada: true },
        });
        erros.push(msg);
        continue;
      }

      for (const item of diarias) {
        const ctr = item.impressoes > 0 ? item.cliques / item.impressoes : 0;
        const cpc = item.cliques > 0 ? item.investimento / item.cliques : 0;
        const roas = item.investimento > 0 ? item.receita / item.investimento : 0;

        await this.prisma.metricaCampanha.upsert({
          where: { campanhaId_data: { campanhaId: camp.id, data: item.data } },
          update: {
            impressoes: item.impressoes,
            cliques: item.cliques,
            conversoes: item.conversoes,
            investimento: item.investimento,
            receita: item.receita,
            ctr,
            cpc,
            roas,
            desatualizada: false,
          },
          create: {
            campanhaId: camp.id,
            data: item.data,
            impressoes: item.impressoes,
            cliques: item.cliques,
            conversoes: item.conversoes,
            investimento: item.investimento,
            receita: item.receita,
            ctr,
            cpc,
            roas,
            desatualizada: false,
          },
        });
        registrosImportados++;
      }

      await this.prisma.campanha.update({
        where: { id: camp.id },
        data: { ultimaSincronizacao: agora, pendencia: false },
      });
      campanhasAtualizadas++;
    }

    return {
      campanhasAtualizadas,
      registrosImportados,
      dataHoraSincronizacao: agora,
      erros,
    };
  }
}
