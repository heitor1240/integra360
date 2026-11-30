import { PrismaService } from '../../prisma/prisma.service';

export class GeradorProtocolo {
  static async gerarProtocolo(prisma: PrismaService, ano = new Date().getFullYear()): Promise<string> {
    const prefixo = `GV-${ano}-`;
    const ultimo = await prisma.demanda.findFirst({
      where: { protocolo: { startsWith: prefixo } },
      orderBy: { protocolo: 'desc' },
      select: { protocolo: true },
    });

    const proximoNumero = ultimo
      ? Number(ultimo.protocolo.slice(prefixo.length)) + 1
      : 1;

    return `${prefixo}${String(proximoNumero).padStart(5, '0')}`;
  }
}
