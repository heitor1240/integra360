import { Body, Controller, Get, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { CurrentUser, UsuarioAutenticado } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';
import { LoginDto } from './dto/login.dto';
import { TrocarSenhaDto } from './dto/trocar-senha.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get('me')
  me(@CurrentUser() user: UsuarioAutenticado) {
    return user;
  }

  @Post('trocar-senha')
  trocarSenha(@CurrentUser() user: UsuarioAutenticado, @Body() dto: TrocarSenhaDto) {
    return this.authService.trocarSenha(user, dto);
  }
}
