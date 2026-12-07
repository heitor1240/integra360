import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Perfil } from '@prisma/client';
import { memoryStorage } from 'multer';
import { CurrentUser, UsuarioAutenticado } from '../../auth/decorators/current-user.decorator';
import { Roles } from '../../auth/decorators/roles.decorator';
import { ArquivoUpload } from '../../common/utils/armazenamento-arquivos';
import { AnexarEntregaDto, RegistrarHorasDto } from './dto/tarefa.dto';
import { TarefasService } from './tarefas.service';

@ApiTags('UC07 — Tarefas')
@ApiBearerAuth()
@Controller('tarefas')
export class TarefasController {
  constructor(private readonly tarefasService: TarefasService) {}

  @Roles(Perfil.EQUIPE_OPERACIONAL, Perfil.GERENTE_CONTAS, Perfil.GESTAO)
  @Get('minhas')
  listarMinhas(@CurrentUser() user: UsuarioAutenticado) {
    return this.tarefasService.listarMinhas(user);
  }

  @Roles(Perfil.EQUIPE_OPERACIONAL, Perfil.GERENTE_CONTAS, Perfil.GESTAO)
  @Post(':id/iniciar')
  iniciar(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: UsuarioAutenticado) {
    return this.tarefasService.iniciar(id, user);
  }

  @Roles(Perfil.EQUIPE_OPERACIONAL, Perfil.GERENTE_CONTAS, Perfil.GESTAO)
  @UseInterceptors(FilesInterceptor('arquivos', 10, { storage: memoryStorage() }))
  @Post(':id/entregas')
  anexarEntrega(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AnexarEntregaDto,
    @UploadedFiles() arquivos: ArquivoUpload[],
    @CurrentUser() user: UsuarioAutenticado,
  ) {
    return this.tarefasService.anexarEntrega(id, dto.descricao, arquivos, user);
  }

  @Roles(Perfil.EQUIPE_OPERACIONAL, Perfil.GERENTE_CONTAS, Perfil.GESTAO)
  @Post(':id/horas')
  registrarHoras(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RegistrarHorasDto,
    @CurrentUser() user: UsuarioAutenticado,
  ) {
    return this.tarefasService.registrarHoras(id, dto, user);
  }

  @Roles(Perfil.EQUIPE_OPERACIONAL, Perfil.GERENTE_CONTAS, Perfil.GESTAO)
  @Post(':id/enviar-aprovacao')
  enviarParaAprovacao(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UsuarioAutenticado,
  ) {
    return this.tarefasService.enviarParaAprovacao(id, user);
  }
}
