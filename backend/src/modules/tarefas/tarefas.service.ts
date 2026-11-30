import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Perfil, StatusContrato, StatusTarefa } from '@prisma/client';
import { extname } from 'path';
import { UsuarioAutenticado } from '../../auth/decorators/current-user.decorator';
import { ArmazenamentoArquivos, ArquivoUpload } from '../../common/utils/armazenamento-arquivos';
import { PrismaService } from '../../prisma/prisma.service';
import { RegistrarHorasDto } from './dto/tarefa.dto';

@Injectable()
export class TarefasService {
  constructor(private readonly prisma: PrismaService) {}

  async listarMinhas(user: UsuarioAutenticado) {
    const where =
      user.perfil === Perfil.EQUIPE_OPERACIONAL ? { responsavelId: user.id } : {};

    return this.prisma.tarefa.findMany({
      where,
      orderBy: { prazo: 'asc' },
      include: {
        responsavel: { select: { id: true, nome: true } },
        demanda: {
          select: {
            id: true,
            protocolo: true,
            titulo: true,
            cliente: { select: { id: true, razaoSocial: true, nomeFantasia: true } },
            projeto: { select: { id: true, nome: true } },
          },
        },
        versoes: { orderBy: { numero: 'desc' }, include: { arquivos: true } },
        registrosHoras: true,
        ajustes: { orderBy: { dataHora: 'desc' } },
      },
    });
  }

  private async obterTarefaAutorizada(idTarefa: number, user: UsuarioAutenticado) {
    const tarefa = await this.prisma.tarefa.findUnique({
      where: { id: idTarefa },
      include: { demanda: true, versoes: true },
    });
    if (!tarefa) throw new NotFoundException('Tarefa não encontrada.');
    if (user.perfil === Perfil.EQUIPE_OPERACIONAL && tarefa.responsavelId !== user.id) {
      throw new ForbiddenException('Você só pode alterar tarefas atribuídas a você.');
    }
    return tarefa;
  }

  async iniciar(idTarefa: number, user: UsuarioAutenticado) {
    const tarefa = await this.obterTarefaAutorizada(idTarefa, user);

    return this.prisma.$transaction(async (tx) => {
      const atualizada = await tx.tarefa.update({
        where: { id: idTarefa },
        data: {
          status: StatusTarefa.EM_ANDAMENTO,
          dataInicio: tarefa.dataInicio ?? new Date(),
        },
      });
      await tx.historicoDemanda.create({
        data: {
          demandaId: tarefa.demandaId,
          usuarioId: user.id,
          evento: `${user.nome} iniciou a tarefa "${tarefa.titulo}".`,
        },
      });
      return atualizada;
    });
  }

  async anexarEntrega(
    idTarefa: number,
    descricao: string,
    arquivos: ArquivoUpload[],
    user: UsuarioAutenticado,
  ) {
    await this.obterTarefaAutorizada(idTarefa, user);
    if (!arquivos || arquivos.length === 0) {
      throw new BadRequestException('Envie ao menos um arquivo para a versão da entrega.');
    }

    const anexosCriados: {
      nomeArquivo: string;
      formato: string;
      tamanhoBytes: number;
      caminho: string;
    }[] = [];

    for (const arq of arquivos) {
      ArmazenamentoArquivos.validarArquivo(arq, 100);
      const caminho = ArmazenamentoArquivos.salvarArquivo(arq, `entregas/tarefa-${idTarefa}`);
      anexosCriados.push({
        nomeArquivo: arq.originalname,
        formato: extname(arq.originalname).replace('.', '').toLowerCase(),
        tamanhoBytes: arq.size,
        caminho,
      });
    }

    const ultimaVersao = await this.prisma.versaoEntrega.findFirst({
      where: { tarefaId: idTarefa },
      orderBy: { numero: 'desc' },
    });
    const proximoNumero = (ultimaVersao?.numero ?? 0) + 1;

    return this.prisma.versaoEntrega.create({
      data: {
        tarefaId: idTarefa,
        numero: proximoNumero,
        descricao,
        arquivos: { create: anexosCriados },
      },
      include: { arquivos: true },
    });
  }

  async registrarHoras(idTarefa: number, dto: RegistrarHorasDto, user: UsuarioAutenticado) {
    const tarefa = await this.obterTarefaAutorizada(idTarefa, user);

    const hojeInicio = new Date();
    hojeInicio.setHours(0, 0, 0, 0);
    const hojeFim = new Date();
    hojeFim.setHours(23, 59, 59, 999);

    const totalDia = await this.prisma.registroHoras.aggregate({
      _sum: { horas: true },
      where: {
        usuarioId: user.id,
        data: { gte: hojeInicio, lte: hojeFim },
      },
    });
    const horasHoje = Number(totalDia._sum.horas ?? 0);
    if (horasHoje + dto.horas > 24) {
      throw new BadRequestException('O total de horas registradas no dia não pode ultrapassar 24 horas.');
    }

    const registro = await this.prisma.registroHoras.create({
      data: {
        tarefaId: idTarefa,
        usuarioId: user.id,
        horas: dto.horas,
        descricao: dto.descricao ?? '',
      },
    });

    // Verifica se excedeu as horas contratadas no mês (UC07 fluxo 10b)
    const inicioMes = new Date(hojeInicio.getFullYear(), hojeInicio.getMonth(), 1);
    const fimMes = new Date(hojeInicio.getFullYear(), hojeInicio.getMonth() + 1, 0, 23, 59, 59);

    const [contrato, somaMes] = await Promise.all([
      this.prisma.contrato.findFirst({
        where: {
          clienteId: tarefa.demanda.clienteId,
          status: { in: [StatusContrato.VIGENTE, StatusContrato.A_VENCER] },
        },
      }),
      this.prisma.registroHoras.aggregate({
        _sum: { horas: true },
        where: {
          data: { gte: inicioMes, lte: fimMes },
          tarefa: { demanda: { clienteId: tarefa.demanda.clienteId } },
        },
      }),
    ]);

    const horasMes = Number(somaMes._sum.horas ?? 0);
    const alertaExcedente =
      contrato && contrato.horasMensais > 0 && horasMes > contrato.horasMensais;

    return { registro, horasMes, alertaExcedente };
  }

  async enviarParaAprovacao(idTarefa: number, user: UsuarioAutenticado) {
    const tarefa = await this.obterTarefaAutorizada(idTarefa, user);
    if (tarefa.versoes.length === 0) {
      throw new BadRequestException('O envio para aprovação exige ao menos uma versão de entrega anexada.');
    }

    return this.prisma.$transaction(async (tx) => {
      const atualizada = await tx.tarefa.update({
        where: { id: idTarefa },
        data: { status: StatusTarefa.EM_APROVACAO },
      });
      await tx.historicoDemanda.create({
        data: {
          demandaId: tarefa.demandaId,
          usuarioId: user.id,
          evento: `${user.nome} enviou a tarefa "${tarefa.titulo}" para aprovação do cliente.`,
        },
      });
      return atualizada;
    });
  }
}
