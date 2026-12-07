import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Perfil } from '@prisma/client';
import { memoryStorage } from 'multer';
import { CurrentUser, UsuarioAutenticado } from '../../auth/decorators/current-user.decorator';
import { Roles } from '../../auth/decorators/roles.decorator';
import { ArquivoUpload } from '../../common/utils/armazenamento-arquivos';
import { SolicitarAjusteDto } from './dto/entrega.dto';
import { EntregasService } from './entregas.service';

@ApiTags('UC08 — Entregas & Aprovações')
@ApiBearerAuth()
@Controller('entregas')
export class EntregasController {
  constructor(private readonly entregasService: EntregasService) {}

  @Roles(Perfil.CLIENTE, Perfil.GERENTE_CONTAS, Perfil.GESTAO)
  @Get('pendentes')
  listarPendentes(@CurrentUser() user: UsuarioAutenticado) {
    return this.entregasService.listarPendentes(user);
  }

  @Roles(Perfil.CLIENTE, Perfil.GESTAO)
  @Post(':idTarefa/aprovar')
  aprovar(
    @Param('idTarefa', ParseIntPipe) idTarefa: number,
    @CurrentUser() user: UsuarioAutenticado,
  ) {
    return this.entregasService.aprovar(idTarefa, user);
  }

  @Roles(Perfil.CLIENTE, Perfil.GESTAO)
  @UseInterceptors(FileInterceptor('referencia', { storage: memoryStorage() }))
  @Post(':idTarefa/solicitar-ajuste')
  solicitarAjuste(
    @Param('idTarefa', ParseIntPipe) idTarefa: number,
    @Body() dto: SolicitarAjusteDto,
    @CurrentUser() user: UsuarioAutenticado,
    @UploadedFile() referencia?: ArquivoUpload,
  ) {
    return this.entregasService.solicitarAjuste(idTarefa, dto.comentario, user, referencia);
  }
}
