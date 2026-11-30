import { Controller, Get, Header, Param, ParseIntPipe, Query, Res } from '@nestjs/common';
import { Perfil, Plataforma } from '@prisma/client';
import { Response } from 'express';
import { Roles } from '../../auth/decorators/roles.decorator';
import { DashboardService } from './dashboard.service';

@Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  consultar(
    @Query('clienteId') clienteId?: string,
    @Query('inicio') inicio?: string,
    @Query('fim') fim?: string,
    @Query('plataformas') plataformas?: string,
  ) {
    const plats = plataformas
      ? (plataformas.split(',').filter(Boolean) as Plataforma[])
      : undefined;

    return this.dashboardService.consultar({
      clienteId: clienteId ? Number(clienteId) : undefined,
      inicio,
      fim,
      plataformas: plats,
    });
  }

  @Get('campanhas/:id')
  detalharCampanha(
    @Param('id', ParseIntPipe) id: number,
    @Query('inicio') inicio?: string,
    @Query('fim') fim?: string,
  ) {
    return this.dashboardService.detalharCampanha(id, inicio, fim);
  }

  @Get('campanhas/:id/csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportarCsv(
    @Param('id', ParseIntPipe) id: number,
    @Query('inicio') inicio: string | undefined,
    @Query('fim') fim: string | undefined,
    @Res() res: Response,
  ) {
    const { filename, content } = await this.dashboardService.exportarCsv(id, inicio, fim);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(content);
  }
}
