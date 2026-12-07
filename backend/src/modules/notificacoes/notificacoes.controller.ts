import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, UsuarioAutenticado } from '../../auth/decorators/current-user.decorator';
import { NotificacoesService } from './notificacoes.service';

@ApiTags('Notificações')
@ApiBearerAuth()
@Controller('notificacoes')
export class NotificacoesController {
  constructor(private readonly notificacoesService: NotificacoesService) {}

  @Get()
  listarMinhas(@CurrentUser() user: UsuarioAutenticado) {
    return this.notificacoesService.listarMinhas(user.id);
  }
}
