import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Perfil, StatusDemanda } from '@prisma/client';
import { memoryStorage } from 'multer';
import { CurrentUser, UsuarioAutenticado } from '../../auth/decorators/current-user.decorator';
import { Roles } from '../../auth/decorators/roles.decorator';
import { ArquivoUpload } from '../../common/utils/armazenamento-arquivos';
import { DemandasService } from './demandas.service';
import {
  AceitarDemandaDto,
  AguardarClienteDto,
  CreateDemandaDto,
  CreateTarefaDemandaDto,
  RecusarDemandaDto,
} from './dto/demanda.dto';

@ApiTags('UC05 & UC06 — Demandas')
@ApiBearerAuth()
@Controller('demandas')
export class DemandasController {
  constructor(private readonly demandasService: DemandasService) {}

  @Get('servicos-disponiveis')
  servicosDisponiveis(
    @CurrentUser() user: UsuarioAutenticado,
    @Query('clienteId') clienteId?: string,
  ) {
    return this.demandasService.servicosDisponiveis(
      user,
      clienteId ? Number(clienteId) : undefined,
    );
  }

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS)
  @Get('equipe')
  listarEquipeOperacional() {
    return this.demandasService.listarEquipeOperacional();
  }

  @Get()
  listar(@CurrentUser() user: UsuarioAutenticado, @Query('status') status?: StatusDemanda) {
    return this.demandasService.listar(user, status);
  }

  @Roles(Perfil.CLIENTE, Perfil.GESTAO, Perfil.GERENTE_CONTAS)
  @UseInterceptors(FilesInterceptor('arquivos', 10, { storage: memoryStorage() }))
  @Post()
  solicitar(
    @CurrentUser() user: UsuarioAutenticado,
    @Body() dto: CreateDemandaDto,
    @UploadedFiles() arquivos?: ArquivoUpload[],
  ) {
    return this.demandasService.solicitar(user, dto, arquivos);
  }

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS)
  @Post(':id/aceitar')
  aceitar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AceitarDemandaDto,
    @CurrentUser() user: UsuarioAutenticado,
  ) {
    return this.demandasService.aceitar(id, dto, user);
  }

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS)
  @Post(':id/recusar')
  recusar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RecusarDemandaDto,
    @CurrentUser() user: UsuarioAutenticado,
  ) {
    return this.demandasService.recusar(id, dto, user);
  }

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS)
  @Post(':id/aguardar-cliente')
  aguardarCliente(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AguardarClienteDto,
    @CurrentUser() user: UsuarioAutenticado,
  ) {
    return this.demandasService.aguardarCliente(id, dto, user);
  }

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS)
  @Post(':id/tarefas')
  atribuirTarefa(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateTarefaDemandaDto,
  ) {
    return this.demandasService.atribuirTarefa(id, dto);
  }

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS)
  @Post(':id/concluir-triagem')
  concluirTriagem(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UsuarioAutenticado,
  ) {
    return this.demandasService.concluirTriagem(id, user);
  }
}
