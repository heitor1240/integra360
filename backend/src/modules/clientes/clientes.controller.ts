import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Perfil, StatusCliente } from '@prisma/client';
import { CurrentUser, UsuarioAutenticado } from '../../auth/decorators/current-user.decorator';
import { Roles } from '../../auth/decorators/roles.decorator';
import { ClientesService } from './clientes.service';
import { CreateClienteDto, UpdateClienteDto } from './dto/cliente.dto';

@ApiTags('UC01 — Clientes')
@ApiBearerAuth()
@Controller('clientes')
export class ClientesController {
  constructor(private readonly clientesService: ClientesService) {}

  @Get()
  listar(
    @CurrentUser() user: UsuarioAutenticado,
    @Query('termo') termo?: string,
    @Query('cnpj') cnpj?: string,
    @Query('status') status?: StatusCliente,
    @Query('idGerente') idGerente?: string,
    @Query('pagina') pagina?: string,
  ) {
    return this.clientesService.listar(user, {
      termo,
      cnpj,
      status,
      idGerente: idGerente ? Number(idGerente) : undefined,
      pagina: pagina ? Number(pagina) : undefined,
    });
  }

  @Get(':id')
  detalhar(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: UsuarioAutenticado) {
    return this.clientesService.detalhar(id, user);
  }

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS)
  @Post()
  criar(@Body() dto: CreateClienteDto) {
    return this.clientesService.criar(dto);
  }

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS, Perfil.CLIENTE)
  @Patch(':id')
  alterar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateClienteDto,
    @CurrentUser() user: UsuarioAutenticado,
  ) {
    return this.clientesService.alterar(id, dto, user);
  }

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS)
  @Delete(':id')
  inativar(@Param('id', ParseIntPipe) id: number) {
    return this.clientesService.inativar(id);
  }
}
