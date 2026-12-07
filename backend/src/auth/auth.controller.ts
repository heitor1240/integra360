import { Body, Controller, Delete, Get, Post, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { AuthService } from './auth.service';
import { CurrentUser, UsuarioAutenticado } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { TrocarSenhaDto } from './dto/trocar-senha.dto';

@ApiTags('Autenticação & Google OAuth 2.0')
@ApiBearerAuth()
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Public()
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Public()
  @Get('google')
  async googleAuth(@Query('linkToken') linkToken: string | undefined, @Res() res: Response) {
    const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:8080';
    try {
      const url = await this.authService.gerarUrlGoogleOAuth(linkToken);
      res.redirect(url);
    } catch (err) {
      const msg = encodeURIComponent(
        err instanceof Error ? err.message : 'Google OAuth indisponível.',
      );
      res.redirect(`${frontendUrl}/login?googleError=${msg}`);
    }
  }

  @Public()
  @Get('google/callback')
  async googleCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') error: string | undefined,
    @Res() res: Response,
  ) {
    const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:8080';
    if (error || !code) {
      const msg = encodeURIComponent(error ?? 'Autorização com Google cancelada.');
      res.redirect(`${frontendUrl}/login?googleError=${msg}`);
      return;
    }

    try {
      const result = await this.authService.processarCallbackGoogle(code, state);
      if (result.mode === 'linked') {
        res.redirect(`${frontendUrl}/?googleLinked=1`);
        return;
      }
      res.redirect(`${frontendUrl}/login?token=${encodeURIComponent(result.accessToken)}`);
    } catch (err) {
      const msg = encodeURIComponent(
        err instanceof Error ? err.message : 'Erro ao autenticar com Google.',
      );
      res.redirect(`${frontendUrl}/login?googleError=${msg}`);
    }
  }

  @Get('me')
  me(@CurrentUser() user: UsuarioAutenticado) {
    return user;
  }

  @Post('trocar-senha')
  trocarSenha(@CurrentUser() user: UsuarioAutenticado, @Body() dto: TrocarSenhaDto) {
    return this.authService.trocarSenha(user, dto);
  }

  @Delete('google/desvincular')
  desvincularGoogle(@CurrentUser() user: UsuarioAutenticado) {
    return this.authService.desvincularGoogle(user);
  }
}
