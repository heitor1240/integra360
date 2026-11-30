import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { SenhaUtil } from '../common/utils/senha.util';
import { PrismaService } from '../prisma/prisma.service';
import { UsuarioAutenticado } from './decorators/current-user.decorator';
import { LoginDto } from './dto/login.dto';
import { TrocarSenhaDto } from './dto/trocar-senha.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
      include: { clientePortal: { select: { id: true } } },
    });

    if (!usuario || !usuario.ativo) {
      throw new UnauthorizedException('Credenciais inválidas ou usuário inativo.');
    }

    const senhaValida = await SenhaUtil.comparar(dto.senha, usuario.senhaHash);
    if (!senhaValida) {
      throw new UnauthorizedException('Credenciais inválidas ou usuário inativo.');
    }

    const payload = { sub: usuario.id, email: usuario.email };
    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        perfil: usuario.perfil,
        senhaProvisoria: usuario.senhaProvisoria,
        clienteId: usuario.clientePortal?.id ?? null,
      },
    };
  }

  async trocarSenha(user: UsuarioAutenticado, dto: TrocarSenhaDto) {
    const usuario = await this.prisma.usuario.findUnique({ where: { id: user.id } });
    if (!usuario) {
      throw new UnauthorizedException('Usuário não encontrado.');
    }

    const senhaValida = await SenhaUtil.comparar(dto.senhaAtual, usuario.senhaHash);
    if (!senhaValida) {
      throw new BadRequestException('A senha atual está incorreta.');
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
}
