import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Perfil } from '@prisma/client';
import { SenhaUtil } from '../common/utils/senha.util';
import { PrismaService } from '../prisma/prisma.service';
import { UsuarioAutenticado } from './decorators/current-user.decorator';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { TrocarSenhaDto } from './dto/trocar-senha.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  private formatUsuario(usuario: {
    id: number;
    nome: string;
    email: string;
    perfil: Perfil;
    senhaProvisoria: boolean;
    googleEmail: string | null;
    avatarUrl: string | null;
    clientePortal?: { id: number } | null;
  }) {
    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      perfil: usuario.perfil,
      senhaProvisoria: usuario.senhaProvisoria,
      clienteId: usuario.clientePortal?.id ?? null,
      googleEmail: usuario.googleEmail,
      avatarUrl: usuario.avatarUrl,
    };
  }

  private async emitirToken(usuario: { id: number; email: string }) {
    return this.jwtService.signAsync({ sub: usuario.id, email: usuario.email });
  }

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase().trim();
    const existente = await this.prisma.usuario.findUnique({ where: { email } });
    if (existente) {
      throw new ConflictException('Já existe uma conta cadastrada com este e-mail.');
    }

    const senhaHash = await SenhaUtil.hash(dto.senha);
    const usuario = await this.prisma.usuario.create({
      data: {
        nome: dto.nome.trim(),
        email,
        senhaHash,
        perfil: dto.perfil ?? Perfil.CLIENTE,
        senhaProvisoria: false,
      },
      include: { clientePortal: { select: { id: true } } },
    });

    const accessToken = await this.emitirToken(usuario);
    return { accessToken, usuario: this.formatUsuario(usuario) };
  }

  async login(dto: LoginDto) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
      include: { clientePortal: { select: { id: true } } },
    });

    if (!usuario || !usuario.ativo) {
      throw new UnauthorizedException('Credenciais inválidas ou usuário inativo.');
    }

    if (!usuario.senhaHash) {
      throw new UnauthorizedException(
        'Esta conta usa login pelo Google. Clique em "Continuar com Google".',
      );
    }

    const senhaValida = await SenhaUtil.comparar(dto.senha, usuario.senhaHash);
    if (!senhaValida) {
      throw new UnauthorizedException('Credenciais inválidas ou usuário inativo.');
    }

    const accessToken = await this.emitirToken(usuario);
    return { accessToken, usuario: this.formatUsuario(usuario) };
  }

  async trocarSenha(user: UsuarioAutenticado, dto: TrocarSenhaDto) {
    const usuario = await this.prisma.usuario.findUnique({ where: { id: user.id } });
    if (!usuario) {
      throw new UnauthorizedException('Usuário não encontrado.');
    }

    if (usuario.senhaHash) {
      const senhaValida = await SenhaUtil.comparar(dto.senhaAtual, usuario.senhaHash);
      if (!senhaValida) {
        throw new BadRequestException('A senha atual está incorreta.');
      }
    }

    const novoHash = await SenhaUtil.hash(dto.novaSenha);
    await this.prisma.usuario.update({
      where: { id: user.id },
      data: {
        senhaHash: novoHash,
        senhaProvisoria: false,
      },
    });

    return { mensagem: 'Senha atualizada com sucesso.' };
  }

  async gerarUrlGoogleOAuth(linkToken?: string): Promise<string> {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const callbackUrl =
      process.env.GOOGLE_CALLBACK_URL ?? 'http://localhost:3001/api/auth/google/callback';

    if (!clientId) {
      throw new BadRequestException(
        'OAuth do Google não configurado no servidor (defina GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET no backend/.env).',
      );
    }

    let state = 'login';
    if (linkToken) {
      try {
        const decoded = await this.jwtService.verifyAsync<{ sub: number }>(linkToken);
        state = await this.jwtService.signAsync(
          { linkUserId: decoded.sub },
          { expiresIn: '10m' },
        );
      } catch {
        throw new UnauthorizedException('Sessão inválida para vincular conta Google.');
      }
    }

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'offline',
      prompt: 'consent',
      state,
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  async processarCallbackGoogle(code: string, state?: string) {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const callbackUrl =
      process.env.GOOGLE_CALLBACK_URL ?? 'http://localhost:3001/api/auth/google/callback';

    if (!clientId || !clientSecret) {
      throw new BadRequestException('GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET não configurados.');
    }

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: callbackUrl,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      throw new UnauthorizedException('Falha ao trocar código OAuth com o Google.');
    }

    const tokens = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
    };
    if (!tokens.access_token) {
      throw new UnauthorizedException('Token de acesso do Google não recebido.');
    }

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!profileRes.ok) {
      throw new UnauthorizedException('Não foi possível obter o perfil do Google.');
    }

    const profile = (await profileRes.json()) as {
      id: string;
      email: string;
      name?: string;
      picture?: string;
    };

    // Caso seja vinculação de conta já autenticada
    if (state && state !== 'login') {
      try {
        const decoded = await this.jwtService.verifyAsync<{ linkUserId?: number }>(state);
        if (decoded.linkUserId) {
          const outro = await this.prisma.usuario.findUnique({
            where: { googleId: profile.id },
          });
          if (outro && outro.id !== decoded.linkUserId) {
            throw new ConflictException('Esta conta Google já está vinculada a outro usuário.');
          }
          await this.prisma.usuario.update({
            where: { id: decoded.linkUserId },
            data: {
              googleId: profile.id,
              googleEmail: profile.email.toLowerCase(),
              avatarUrl: profile.picture ?? null,
              ...(tokens.refresh_token ? { googleRefreshToken: tokens.refresh_token } : {}),
            },
          });
          return { mode: 'linked' as const };
        }
      } catch (err) {
        if (err instanceof ConflictException) throw err;
      }
    }

    // Login ou cadastro automático via Google
    const email = profile.email.toLowerCase().trim();
    let usuario = await this.prisma.usuario.findFirst({
      where: { OR: [{ googleId: profile.id }, { email }] },
      include: { clientePortal: { select: { id: true } } },
    });

    if (usuario) {
      if (!usuario.ativo) {
        throw new UnauthorizedException('Usuário inativo.');
      }
      usuario = await this.prisma.usuario.update({
        where: { id: usuario.id },
        data: {
          googleId: profile.id,
          googleEmail: email,
          avatarUrl: profile.picture ?? usuario.avatarUrl,
          ...(tokens.refresh_token ? { googleRefreshToken: tokens.refresh_token } : {}),
        },
        include: { clientePortal: { select: { id: true } } },
      });
    } else {
      usuario = await this.prisma.usuario.create({
        data: {
          nome: profile.name?.trim() || email.split('@')[0],
          email,
          perfil: Perfil.CLIENTE,
          googleId: profile.id,
          googleEmail: email,
          avatarUrl: profile.picture ?? null,
          googleRefreshToken: tokens.refresh_token ?? null,
        },
        include: { clientePortal: { select: { id: true } } },
      });
    }

    const accessToken = await this.emitirToken(usuario);
    return { mode: 'login' as const, accessToken };
  }

  async desvincularGoogle(user: UsuarioAutenticado) {
    const usuario = await this.prisma.usuario.findUnique({ where: { id: user.id } });
    if (!usuario) throw new UnauthorizedException('Usuário não encontrado.');
    if (!usuario.senhaHash) {
      throw new BadRequestException(
        'Defina uma senha local antes de desvincular sua conta Google.',
      );
    }

    await this.prisma.usuario.update({
      where: { id: user.id },
      data: {
        googleId: null,
        googleEmail: null,
        googleRefreshToken: null,
      },
    });

    return { mensagem: 'Conta Google desvinculada com sucesso.' };
  }
}
