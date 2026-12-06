import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Perfil, StatusCliente, StatusContrato, StatusDemanda } from '@prisma/client';
import { UsuarioAutenticado } from '../../auth/decorators/current-user.decorator';
import { SenhaUtil } from '../../common/utils/senha.util';
import { ValidadorCNPJ } from '../../common/utils/validador-cnpj';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateClienteDto, UpdateClienteDto } from './dto/cliente.dto';

@Injectable()
export class ClientesService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(
    user: UsuarioAutenticado,
    query: { termo?: string; cnpj?: string; status?: StatusCliente; idGerente?: number; pagina?: number },
  ) {
    const pagina = Math.max(1, Number(query.pagina ?? 1));
    const take = 20;
    const skip = (pagina - 1) * take;

    const where: Record<string, unknown> = {};
    if (user.perfil === Perfil.CLIENTE) {
      where.usuarioPortalId = user.id;
    } else {
      if (query.status) where.status = query.status;
      if (query.idGerente) where.gerenteResponsavelId = Number(query.idGerente);
      if (query.cnpj) where.cnpj = ValidadorCNPJ.limpar(query.cnpj);
      if (query.termo) {
        where.OR = [
          { razaoSocial: { contains: query.termo, mode: 'insensitive' } },
          { nomeFantasia: { contains: query.termo, mode: 'insensitive' } },
        ];
      }
    }

    const [itens, total] = await Promise.all([
      this.prisma.cliente.findMany({
        where,
        skip,
        take,
        orderBy: { id: 'asc' },
        include: {
          gerenteResponsavel: { select: { id: true, nome: true, email: true } },
        },
      }),
      this.prisma.cliente.count({ where }),
    ]);

    return { itens, total, pagina, totalPaginas: Math.ceil(total / take) };
  }

  async detalhar(id: number, user: UsuarioAutenticado) {
    const cliente = await this.prisma.cliente.findUnique({
      where: { id },
      include: {
        gerenteResponsavel: { select: { id: true, nome: true, email: true } },
        projetos: true,
        contratos: true,
        demandas: { where: { status: { notIn: [StatusDemanda.CONCLUIDA, StatusDemanda.RECUSADA] } } },
      },
    });
    if (!cliente) throw new NotFoundException('Cliente não encontrado.');
    if (user.perfil === Perfil.CLIENTE && cliente.usuarioPortalId !== user.id) {
      throw new ForbiddenException('Acesso negado a este cliente.');
    }
    return cliente;
  }

  async criar(dto: CreateClienteDto) {
    const cnpjLimpo = ValidadorCNPJ.limpar(dto.cnpj);
    if (!ValidadorCNPJ.validar(cnpjLimpo)) {
      throw new BadRequestException('CNPJ inválido.');
    }

    const [cnpjExiste, emailExiste, gerente] = await Promise.all([
      this.prisma.cliente.findUnique({ where: { cnpj: cnpjLimpo } }),
      this.prisma.usuario.findUnique({ where: { email: dto.emailContato.toLowerCase().trim() } }),
      this.prisma.usuario.findUnique({ where: { id: dto.gerenteResponsavelId } }),
    ]);

    if (cnpjExiste) throw new ConflictException('Já existe cliente cadastrado com este CNPJ.');
    if (emailExiste) throw new ConflictException('Já existe usuário cadastrado com este e-mail.');
    if (
      !gerente ||
      !gerente.ativo ||
      (gerente.perfil !== Perfil.GERENTE_CONTAS && gerente.perfil !== Perfil.GESTAO)
    ) {
      throw new BadRequestException('Gerente responsável inválido.');
    }

    const senhaProvisoria = SenhaUtil.gerarSenhaProvisoria();
    const senhaHash = await SenhaUtil.hash(senhaProvisoria);

    const cliente = await this.prisma.$transaction(async (tx) => {
      const usuarioPortal = await tx.usuario.create({
        data: {
          nome: dto.nomeContato,
          email: dto.emailContato.toLowerCase().trim(),
          senhaHash,
          perfil: Perfil.CLIENTE,
          senhaProvisoria: true,
        },
      });

      return tx.cliente.create({
        data: {
          razaoSocial: dto.razaoSocial,
          nomeFantasia: dto.nomeFantasia,
          cnpj: cnpjLimpo,
          segmento: dto.segmento,
          emailContato: dto.emailContato.toLowerCase().trim(),
          nomeContato: dto.nomeContato,
          telefone: dto.telefone,
          endereco: dto.endereco,
          planoContratado: dto.planoContratado,
          gerenteResponsavelId: dto.gerenteResponsavelId,
          usuarioPortalId: usuarioPortal.id,
        },
        include: {
          gerenteResponsavel: { select: { id: true, nome: true, email: true } },
        },
      });
    });

    return {
      cliente,
      acessoPortal: {
        email: cliente.emailContato,
        senhaProvisoria,
      },
    };
  }

  async alterar(id: number, dto: UpdateClienteDto, user: UsuarioAutenticado) {
    const cliente = await this.prisma.cliente.findUnique({ where: { id } });
    if (!cliente) throw new NotFoundException('Cliente não encontrado.');

    if (user.perfil === Perfil.CLIENTE) {
      if (cliente.usuarioPortalId !== user.id) {
        throw new ForbiddenException('Sem permissão para alterar este cliente.');
      }
      // Cliente altera apenas nome, email e telefone do próprio contato (UC01)
      dto = {
        nomeContato: dto.nomeContato,
        emailContato: dto.emailContato,
        telefone: dto.telefone,
      };
    }

    const novoEmail = dto.emailContato?.toLowerCase().trim();
    if (novoEmail && novoEmail !== cliente.emailContato) {
      const emailEmUso = await this.prisma.usuario.findUnique({ where: { email: novoEmail } });
      if (emailEmUso && emailEmUso.id !== cliente.usuarioPortalId) {
        throw new ConflictException('E-mail já utilizado por outro usuário.');
      }
    }

    return this.prisma.$transaction(async (tx) => {
      if (cliente.usuarioPortalId && (novoEmail || dto.nomeContato)) {
        await tx.usuario.update({
          where: { id: cliente.usuarioPortalId },
          data: {
            ...(novoEmail ? { email: novoEmail } : {}),
            ...(dto.nomeContato ? { nome: dto.nomeContato } : {}),
          },
        });
      }

      return tx.cliente.update({
        where: { id },
        data: {
          ...dto,
          ...(novoEmail ? { emailContato: novoEmail } : {}),
        },
      });
    });
  }

  async inativar(id: number) {
    const cliente = await this.prisma.cliente.findUnique({
      where: { id },
      include: {
        contratos: {
          where: { status: { in: [StatusContrato.VIGENTE, StatusContrato.A_VENCER] } },
        },
      },
    });
    if (!cliente) throw new NotFoundException('Cliente não encontrado.');

    if (cliente.contratos.length > 0) {
      throw new BadRequestException(
        'Não é permitido inativar cliente com contrato Vigente ou A vencer.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      if (cliente.usuarioPortalId) {
        await tx.usuario.update({
          where: { id: cliente.usuarioPortalId },
          data: { ativo: false },
        });
      }
      return tx.cliente.update({
        where: { id },
        data: { status: StatusCliente.INATIVO },
      });
    });
  }
}
