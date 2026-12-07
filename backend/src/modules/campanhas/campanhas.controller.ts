import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Perfil, Plataforma, StatusCampanha } from '@prisma/client';
import { Roles } from '../../auth/decorators/roles.decorator';
import { CampanhasService } from './campanhas.service';
import { CreateCampanhaDto, UpdateCampanhaDto } from './dto/campanha.dto';

@ApiTags('UC04 — Campanhas')
@ApiBearerAuth()
@Controller('campanhas')
export class CampanhasController {
  constructor(private readonly campanhasService: CampanhasService) {}

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS, Perfil.EQUIPE_OPERACIONAL)
  @Get()
  listar(
    @Query('clienteId') clienteId?: string,
    @Query('projetoId') projetoId?: string,
    @Query('plataforma') plataforma?: Plataforma,
    @Query('status') status?: StatusCampanha,
  ) {
    return this.campanhasService.listar({
      clienteId: clienteId ? Number(clienteId) : undefined,
      projetoId: projetoId ? Number(projetoId) : undefined,
      plataforma,
      status,
    });
  }

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS, Perfil.EQUIPE_OPERACIONAL)
  @Post()
  criar(@Body() dto: CreateCampanhaDto) {
    return this.campanhasService.criar(dto);
  }

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS, Perfil.EQUIPE_OPERACIONAL)
  @Patch(':id')
  alterar(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCampanhaDto) {
    return this.campanhasService.alterar(id, dto);
  }

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS)
  @Delete(':id')
  excluirOuEncerrar(@Param('id', ParseIntPipe) id: number) {
    return this.campanhasService.excluirOuEncerrar(id);
  }
}
