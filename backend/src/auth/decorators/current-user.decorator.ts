import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Perfil } from '@prisma/client';

export interface UsuarioAutenticado {
  id: number;
  nome: string;
  email: string;
  perfil: Perfil;
  senhaProvisoria: boolean;
  clienteId?: number | null;
  googleEmail?: string | null;
  avatarUrl?: string | null;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): UsuarioAutenticado => {
    const request = ctx.switchToHttp().getRequest<{ user: UsuarioAutenticado }>();
    return request.user;
  },
);
