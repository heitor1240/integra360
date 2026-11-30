import { BadRequestException, Injectable } from '@nestjs/common';
import { Plataforma, StatusCampanha } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ImportarMetricasDto } from './dto/metricas.dto';

@Injectable()
export class MetricasService {
  constructor(private readonly prisma: PrismaService) {}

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

  private gerarSerieDiariaSimulada(
    campanhaId: number,
    plataforma: Plataforma,
    inicio: Date,
    fim: Date,
  ) {
    const fator = plataforma === Plataforma.GOOGLE_ADS ? 1.15 : 0.95;
    const registros: {
      data: Date;
      impressoes: number;
      cliques: number;
      conversoes: number;
      investimento: number;
      receita: number;
    }[] = [];

    const cur = new Date(inicio);
    for (let i = 0; cur <= fim && i <= 90; i++, cur.setDate(cur.getDate() + 1)) {
      const wave = 0.8 + Math.abs(Math.sin((campanhaId + i) * 0.7)) * 0.45;
      const impressoes = Math.round(2500 * fator * wave);
      const cliques = Math.round(impressoes * (0.032 + (campanhaId % 3) * 0.004));
      const conversoes = Math.max(1, Math.round(cliques * 0.055));
      const investimento = Number((cliques * (1.05 / fator)).toFixed(2));
      const receita = Number((investimento * (2.6 + (campanhaId % 4) * 0.85)).toFixed(2));

      registros.push({
        data: new Date(cur),
        impressoes,
        cliques,
        conversoes,
        investimento,
        receita,
      });
    }
    return registros;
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
    campanhas: { id: number; plataforma: Plataforma }[],
    inicio: Date,
    fim: Date,
  ) {
    let registrosImportados = 0;
    const agora = new Date();

    for (const camp of campanhas) {
      const diarias = this.gerarSerieDiariaSimulada(camp.id, camp.plataforma, inicio, fim);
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
    }

    return {
      campanhasAtualizadas: campanhas.length,
      registrosImportados,
      dataHoraSincronizacao: agora,
    };
  }
}
