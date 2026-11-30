import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  Plataforma,
  StatusCliente,
  StatusContrato,
  StatusProjeto,
  StatusTarefa,
} from '@prisma/client';
import { ExportadorCSV } from '../../common/utils/exportador-csv';
import { PrismaService } from '../../prisma/prisma.service';

export interface FiltroDashboardQuery {
  clienteId?: number;
  inicio?: string;
  fim?: string;
  plataformas?: Plataforma[];
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  private resolverPeriodo(inicioStr?: string, fimStr?: string) {
    const fim = fimStr ? new Date(fimStr) : new Date();
    const inicio = inicioStr
      ? new Date(inicioStr)
      : new Date(fim.getTime() - 29 * 86400000);

    if (fim < inicio) {
      throw new BadRequestException('Período inválido: data inicial posterior à final.');
    }
    const dias = Math.ceil((fim.getTime() - inicio.getTime()) / 86400000);
    if (dias > 365) {
      throw new BadRequestException('Período inválido (máximo de 365 dias).');
    }
    return { inicio, fim };
  }

  async consultar(query: FiltroDashboardQuery) {
    const { inicio, fim } = this.resolverPeriodo(query.inicio, query.fim);
    const clienteFilter = query.clienteId ? { id: query.clienteId } : {};

    // RN13: Cartões do topo dependem apenas do filtro Cliente (não de plataforma)
    const [
      clientesAtivos,
      projetosEmAndamento,
      contratosAVencer,
      aprovacoesPendentes,
      totalMetricas,
      ultimaCampanhaSync,
    ] = await Promise.all([
      this.prisma.cliente.count({
        where: { ...clienteFilter, status: StatusCliente.ATIVO },
      }),
      this.prisma.projeto.count({
        where: {
          ...(query.clienteId ? { clienteId: query.clienteId } : {}),
          status: StatusProjeto.EM_ANDAMENTO,
        },
      }),
      this.prisma.contrato.count({
        where: {
          ...(query.clienteId ? { clienteId: query.clienteId } : {}),
          status: StatusContrato.A_VENCER,
        },
      }),
      this.prisma.tarefa.count({
        where: {
          status: StatusTarefa.EM_APROVACAO,
          ...(query.clienteId ? { demanda: { clienteId: query.clienteId } } : {}),
        },
      }),
      this.prisma.metricaCampanha.count(),
      this.prisma.campanha.findFirst({
        where: { ultimaSincronizacao: { not: null } },
        orderBy: { ultimaSincronizacao: 'desc' },
        select: { ultimaSincronizacao: true },
      }),
    ]);

    const plataformas =
      query.plataformas && query.plataformas.length > 0
        ? query.plataformas
        : [Plataforma.GOOGLE_ADS, Plataforma.META_ADS];

    const metricas = await this.prisma.metricaCampanha.findMany({
      where: {
        data: { gte: inicio, lte: fim },
        campanha: {
          plataforma: { in: plataformas },
          ...(query.clienteId ? { projeto: { clienteId: query.clienteId } } : {}),
        },
      },
      include: {
        campanha: {
          include: {
            projeto: {
              include: {
                cliente: { select: { id: true, nomeFantasia: true, razaoSocial: true } },
              },
            },
          },
        },
      },
      orderBy: { data: 'asc' },
    });

    // Série diária (Investimento x Conversões)
    const mapaDiario = new Map<
      string,
      { data: string; investimento: number; conversoes: number; cliques: number }
    >();
    // Consolidação por campanha
    const mapaCampanhas = new Map<
      number,
      {
        campanhaId: number;
        cliente: string;
        campanha: string;
        plataforma: Plataforma;
        impressoes: number;
        cliques: number;
        conversoes: number;
        investimento: number;
        receita: number;
      }
    >();

    for (const m of metricas) {
      const diaIso = m.data.toISOString().slice(0, 10);
      const dia = mapaDiario.get(diaIso) ?? {
        data: diaIso,
        investimento: 0,
        conversoes: 0,
        cliques: 0,
      };
      dia.investimento += Number(m.investimento);
      dia.conversoes += m.conversoes;
      dia.cliques += m.cliques;
      mapaDiario.set(diaIso, dia);

      const c = mapaCampanhas.get(m.campanhaId) ?? {
        campanhaId: m.campanhaId,
        cliente:
          m.campanha.projeto.cliente.nomeFantasia ?? m.campanha.projeto.cliente.razaoSocial,
        campanha: m.campanha.nome,
        plataforma: m.campanha.plataforma,
        impressoes: 0,
        cliques: 0,
        conversoes: 0,
        investimento: 0,
        receita: 0,
      };
      c.impressoes += m.impressoes;
      c.cliques += m.cliques;
      c.conversoes += m.conversoes;
      c.investimento += Number(m.investimento);
      c.receita += Number(m.receita);
      mapaCampanhas.set(m.campanhaId, c);
    }

    const tabelaCampanhas = Array.from(mapaCampanhas.values())
      .map((c) => ({
        ...c,
        ctr: c.impressoes > 0 ? Number(((c.cliques / c.impressoes) * 100).toFixed(2)) : 0,
        roas: c.investimento > 0 ? Number((c.receita / c.investimento).toFixed(2)) : 0,
      }))
      .sort((a, b) => b.roas - a.roas);

    return {
      possuiMetricas: totalMetricas > 0,
      cards: {
        clientesAtivos,
        projetosEmAndamento,
        contratosAVencer,
        aprovacoesPendentes,
      },
      ultimaSincronizacao: ultimaCampanhaSync?.ultimaSincronizacao ?? null,
      serieDiaria: Array.from(mapaDiario.values()),
      campanhas: tabelaCampanhas,
    };
  }

  async detalharCampanha(idCampanha: number, inicioStr?: string, fimStr?: string) {
    const { inicio, fim } = this.resolverPeriodo(inicioStr, fimStr);
    const campanha = await this.prisma.campanha.findUnique({
      where: { id: idCampanha },
      include: {
        projeto: {
          include: { cliente: { select: { id: true, nomeFantasia: true, razaoSocial: true } } },
        },
      },
    });
    if (!campanha) throw new NotFoundException('Campanha não encontrada.');

    const diarias = await this.prisma.metricaCampanha.findMany({
      where: { campanhaId: idCampanha, data: { gte: inicio, lte: fim } },
      orderBy: { data: 'asc' },
    });

    const totalInvestido = diarias.reduce((acc, d) => acc + Number(d.investimento), 0);

    return {
      campanha: {
        id: campanha.id,
        nome: campanha.nome,
        plataforma: campanha.plataforma,
        orcamentoPrevisto: Number(campanha.orcamentoPrevisto),
        totalInvestido: Number(totalInvestido.toFixed(2)),
      },
      diarias,
    };
  }

  async exportarCsv(idCampanha: number, inicioStr?: string, fimStr?: string) {
    const detalhe = await this.detalharCampanha(idCampanha, inicioStr, fimStr);
    const rows = detalhe.diarias.map((d) => ({
      Data: d.data.toISOString().slice(0, 10),
      Campanha: detalhe.campanha.nome,
      Impressoes: d.impressoes,
      Cliques: d.cliques,
      CTR: Number(d.ctr),
      Conversoes: d.conversoes,
      Investimento: Number(d.investimento),
      CPC: Number(d.cpc),
      ROAS: Number(d.roas),
    }));

    return {
      filename: `metricas_${detalhe.campanha.nome.toLowerCase().replace(/\s+/g, '_')}.csv`,
      content: ExportadorCSV.gerarCsv(rows),
    };
  }
}
