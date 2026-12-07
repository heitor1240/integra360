import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Perfil, StatusProjeto, TipoServico } from '@prisma/client';
import { CurrentUser, UsuarioAutenticado } from '../../auth/decorators/current-user.decorator';
import { Roles } from '../../auth/decorators/roles.decorator';
import { CreateProjetoDto, UpdateProjetoDto } from './dto/projeto.dto';
import { ProjetosService } from './projetos.service';

@ApiTags('UC02 — Projetos')
@ApiBearerAuth()
@Controller('projetos')
export class ProjetosController {
  constructor(private readonly projetosService: ProjetosService) {}

  @Get()
  listar(
    @CurrentUser() user: UsuarioAutenticado,
    @Query('clienteId') clienteId?: string,
    @Query('responsavelId') responsavelId?: string,
    @Query('tipoServico') tipoServico?: TipoServico,
    @Query('status') status?: StatusProjeto,
    @Query('visao') visao?: 'lista' | 'kanban' | 'calendario',
  ) {
    return this.projetosService.listar(user, {
      clienteId: clienteId ? Number(clienteId) : undefined,
      responsavelId: responsavelId ? Number(responsavelId) : undefined,
      tipoServico,
      status,
      visao,
    });
  }

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS)
  @Post()
  criar(@Body() dto: CreateProjetoDto) {
    return this.projetosService.criar(dto);
  }

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS)
  @Patch(':id')
  alterar(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateProjetoDto) {
    return this.projetosService.alterar(id, dto);
  }

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS)
  @Delete(':id')
  excluirOuCancelar(@Param('id', ParseIntPipe) id: number) {
    return this.projetosService.excluirOuCancelar(id);
  }
}
