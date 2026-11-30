import { PrismaService } from '../../prisma/prisma.service';

export class GeradorNumeroContrato {
  static async gerarNumero(prisma: PrismaService, ano = new Date().getFullYear()): Promise<string> {
    const prefixo = `${ano}-`;
    const ultimo = await prisma.contrato.findFirst({
      where: { numero: { startsWith: prefixo } },
      orderBy: { numero: 'desc' },
      select: { numero: true },
    });

    const proximoNumero = ultimo
      ? Number(ultimo.numero.slice(prefixo.length)) + 1
      : 1;

    return `${prefixo}${String(proximoNumero).padStart(4, '0')}`;
  }
}
