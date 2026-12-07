import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Perfil, StatusContrato } from '@prisma/client';
import { memoryStorage } from 'multer';
import { CurrentUser, UsuarioAutenticado } from '../../auth/decorators/current-user.decorator';
import { Roles } from '../../auth/decorators/roles.decorator';
import { ArquivoUpload } from '../../common/utils/armazenamento-arquivos';
import { ContratosService } from './contratos.service';
import { CancelarContratoDto, CreateContratoDto, UpdateContratoDto } from './dto/contrato.dto';

@ApiTags('UC03 — Contratos')
@ApiBearerAuth()
@Controller('contratos')
export class ContratosController {
  constructor(private readonly contratosService: ContratosService) {}

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS, Perfil.CLIENTE)
  @Get()
  listar(
    @CurrentUser() user: UsuarioAutenticado,
    @Query('clienteId') clienteId?: string,
    @Query('status') status?: StatusContrato,
  ) {
    return this.contratosService.listar(user, {
      clienteId: clienteId ? Number(clienteId) : undefined,
      status,
    });
  }

  @Roles(Perfil.GESTAO, Perfil.GERENTE_CONTAS, Perfil.CLIENTE)
  @Get(':id')
  detalhar(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: UsuarioAutenticado) {
    return this.contratosService.detalhar(id, user);
  }

  @Roles(Perfil.GESTAO)
  @UseInterceptors(FileInterceptor('arquivo', { storage: memoryStorage() }))
  @Post()
  criar(@Body() dto: CreateContratoDto, @UploadedFile() arquivo?: ArquivoUpload) {
    return this.contratosService.criar(dto, arquivo);
  }

  @Roles(Perfil.GESTAO)
  @UseInterceptors(FileInterceptor('arquivo', { storage: memoryStorage() }))
  @Patch(':id')
  alterar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateContratoDto,
    @CurrentUser() user: UsuarioAutenticado,
    @UploadedFile() arquivo?: ArquivoUpload,
  ) {
    return this.contratosService.alterar(id, dto, user, arquivo);
  }

  @Roles(Perfil.GESTAO)
  @Delete(':id')
  cancelarOuExcluir(
    @Param('id', ParseIntPipe) id: number,
    @Body() body?: CancelarContratoDto,
  ) {
    return this.contratosService.cancelarOuExcluir(id, body?.motivo);
  }
}
