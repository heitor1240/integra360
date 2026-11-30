import { Injectable, Logger } from '@nestjs/common';
import { StatusNotificacao, TipoNotificacao } from '@prisma/client';
import * as nodemailer from 'nodemailer';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class NotificacoesService {
  private readonly logger = new Logger(NotificacoesService.name);

  constructor(private readonly prisma: PrismaService) {}

  private criarTransporter() {
    if (!process.env.SMTP_HOST) return null;
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  }

  async listarMinhas(usuarioId: number) {
    return this.prisma.notificacao.findMany({
      where: { destinatarioId: usuarioId },
      orderBy: { dataHora: 'desc' },
      take: 30,
    });
  }

  async notificar(destinatarioId: number, tipo: TipoNotificacao, mensagem: string) {
    const destinatario = await this.prisma.usuario.findUnique({
      where: { id: destinatarioId },
      select: { id: true, email: true, nome: true },
    });
    if (!destinatario) return null;

    const notif = await this.prisma.notificacao.create({
      data: {
        destinatarioId,
        tipo,
        mensagem,
        status: StatusNotificacao.PENDENTE,
      },
    });

    const enviado = await this.enviarEmail(destinatario.email, `GV360 · ${tipo}`, mensagem);
    if (enviado) {
      return this.prisma.notificacao.update({
        where: { id: notif.id },
        data: { status: StatusNotificacao.ENVIADA },
      });
    }
    return notif;
  }

  async reenviarPendentes() {
    const pendentes = await this.prisma.notificacao.findMany({
      where: { status: StatusNotificacao.PENDENTE },
      include: { destinatario: { select: { email: true } } },
    });

    let reenviadas = 0;
    for (const n of pendentes) {
      const ok = await this.enviarEmail(
        n.destinatario.email,
        `GV360 · ${n.tipo}`,
        n.mensagem,
      );
      if (ok) {
        await this.prisma.notificacao.update({
          where: { id: n.id },
          data: { status: StatusNotificacao.ENVIADA },
        });
        reenviadas++;
      }
    }
    return { totalPendentes: pendentes.length, reenviadas };
  }

  private async enviarEmail(para: string, assunto: string, corpo: string): Promise<boolean> {
    try {
      const transporter = this.criarTransporter();
      if (!transporter) {
        this.logger.debug(`[DEV-EMAIL] Para: ${para} | ${assunto} -> ${corpo}`);
        return true;
      }
      await transporter.sendMail({
        from: process.env.SMTP_FROM ?? 'noreply@gv360.com.br',
        to: para,
        subject: assunto,
        text: corpo,
      });
      return true;
    } catch (err) {
      this.logger.warn(`Falha ao enviar e-mail para ${para}: ${String(err)}`);
      return false;
    }
  }
}
