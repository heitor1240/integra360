import { Controller, Get } from '@nestjs/common';
import { CurrentUser, UsuarioAutenticado } from '../../auth/decorators/current-user.decorator';
import { NotificacoesService } from './notificacoes.service';

@Controller('notificacoes')
export class NotificacoesController {
  constructor(private readonly notificacoesService: NotificacoesService) {}

  @Get()
  listarMinhas(@CurrentUser() user: UsuarioAutenticado) {
    return this.notificacoesService.listarMinhas(user.id);
  }
}
