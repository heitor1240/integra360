import { Body, Controller, Post } from '@nestjs/common';
import { Perfil } from '@prisma/client';
import { Roles } from '../../auth/decorators/roles.decorator';
import { ImportarMetricasDto } from './dto/metricas.dto';
import { MetricasService } from './metricas.service';

@Controller('metricas')
export class MetricasController {
  constructor(private readonly metricasService: MetricasService) {}

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS)
  @Post('importar')
  importar(@Body() dto: ImportarMetricasDto) {
    return this.metricasService.importar(dto);
  }
}
