import { INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { Perfil, StatusDemanda, StatusTarefa } from '@prisma/client';
import { IncomingMessage, ServerResponse } from 'http';
import { Socket } from 'net';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RolesGuard } from './auth/guards/roles.guard';
import { SenhaUtil } from './common/utils/senha.util';
import { DemandasModule } from './modules/demandas/demandas.module';
import { EntregasModule } from './modules/entregas/entregas.module';
import { PrismaModule } from './prisma/prisma.module';
import { PrismaService } from './prisma/prisma.service';
import { setupSwagger } from './swagger';

async function dispatchHttp(
  app: INestApplication,
  method: string,
  url: string,
  options: { headers?: Record<string, string>; body?: unknown } = {},
): Promise<{ status: number; body: any }> {
  const expressApp = app.getHttpAdapter().getInstance();
  const payload = options.body !== undefined ? JSON.stringify(options.body) : '';

  const socket = new Socket();
  const req = new IncomingMessage(socket);
  req.method = method;
  req.url = url;
  req.headers = {
    'content-type': 'application/json',
    'content-length': String(Buffer.byteLength(payload)),
    ...Object.fromEntries(
      Object.entries(options.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v]),
    ),
  };

  if (payload) {
    req.push(Buffer.from(payload));
  }
  req.push(null);

  const res = new ServerResponse(req);
  const chunks: Buffer[] = [];
  const origWrite = res.write.bind(res);
  const origEnd = res.end.bind(res);

  res.write = ((chunk: any, ...args: any[]) => {
    if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    return origWrite(chunk, ...args);
  }) as any;

  return new Promise((resolve) => {
    res.end = ((chunk: any, ...args: any[]) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      origEnd(chunk, ...args);
      const text = Buffer.concat(chunks).toString('utf8');
      let parsed: any = text;
      try {
        parsed = text ? JSON.parse(text) : undefined;
      } catch {
        // non-json response
      }
      resolve({ status: res.statusCode, body: parsed });
    }) as any;

    expressApp(req, res);
  });
}

describe('API GV360 — Requisições e Respostas HTTP', () => {
  let app: INestApplication;

  const usuarios = new Map<number, any>();
  let nextUserId = 1;

  const mockPrisma: any = {
    $connect: jest.fn(),
    $disconnect: jest.fn(),
    usuario: {
      findUnique: jest.fn(async ({ where }: any) => {
        if (where.id) return usuarios.get(where.id) ?? null;
        if (where.email) {
          return Array.from(usuarios.values()).find((u) => u.email === where.email) ?? null;
        }
        return null;
      }),
      create: jest.fn(async ({ data }: any) => {
        const novo = {
          id: nextUserId++,
          nome: data.nome,
          email: data.email,
          senhaHash: data.senhaHash,
          perfil: data.perfil,
          ativo: true,
          senhaProvisoria: Boolean(data.senhaProvisoria),
          googleEmail: null,
          avatarUrl: null,
          clientePortal: data.perfil === Perfil.CLIENTE ? { id: 10 } : null,
        };
        usuarios.set(novo.id, novo);
        return novo;
      }),
    },
    tarefa: {
      findUnique: jest.fn(async ({ where }: any) => {
        if (where.id !== 99) return null;
        return {
          id: 99,
          titulo: 'Criativos de Dezembro',
          demandaId: 50,
          status: StatusTarefa.EM_APROVACAO,
          demanda: { cliente: { usuarioPortalId: 1 } },
          versoes: [{ id: 7, numero: 2 }],
        };
      }),
      update: jest.fn(async ({ data }: any) => ({ id: 99, ...data })),
      count: jest.fn(async () => 0),
    },
    aprovacaoEntrega: {
      create: jest.fn(async ({ data }: any) => ({ id: 1, ...data })),
    },
    ajusteEntrega: {
      count: jest.fn(async () => 3),
      create: jest.fn(async ({ data }: any) => ({ id: 4, ...data })),
    },
    historicoDemanda: {
      create: jest.fn(async ({ data }: any) => ({ id: 1, ...data })),
    },
    demanda: {
      findFirst: jest.fn(async () => null),
      create: jest.fn(async ({ data }: any) => ({ id: 60, ...data, anexos: [], historico: [] })),
      update: jest.fn(async ({ data }: any) => ({ id: 50, ...data })),
    },
    $transaction: jest.fn(async (cb: any) => cb(mockPrisma)),
  };

  beforeAll(async () => {
    const hash = await SenhaUtil.hash('Gv360@2026');
    usuarios.set(1, {
      id: 1,
      nome: 'Mariana Cliente',
      email: 'mariana@cliente.com.br',
      senhaHash: hash,
      perfil: Perfil.CLIENTE,
      ativo: true,
      senhaProvisoria: false,
      googleEmail: null,
      avatarUrl: null,
      clientePortal: { id: 10 },
    });
    usuarios.set(2, {
      id: 2,
      nome: 'Juliana Equipe',
      email: 'juliana@gv360.com.br',
      senhaHash: hash,
      perfil: Perfil.EQUIPE_OPERACIONAL,
      ativo: true,
      senhaProvisoria: false,
      googleEmail: null,
      avatarUrl: null,
      clientePortal: null,
    });
    nextUserId = 3;

    const moduleRef = await Test.createTestingModule({
      imports: [PrismaModule, AuthModule, EntregasModule, DemandasModule],
      providers: [
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrisma)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    setupSwagger(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('expõe especificação OpenAPI 3.0 pública em GET /api/docs-json (200)', async () => {
    const res = await dispatchHttp(app, 'GET', '/api/docs-json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.0');
    expect(res.body.info.title).toContain('GV360');
    expect(res.body.paths['/api/auth/login']).toBeDefined();
    expect(res.body.paths['/api/demandas']).toBeDefined();
  });

  it('rejeita requisição protegida sem token JWT (401)', async () => {
    const res = await dispatchHttp(app, 'GET', '/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('valida DTO no cadastro e retorna 400 para e-mail inválido', async () => {
    const res = await dispatchHttp(app, 'POST', '/api/auth/register', {
      body: { nome: 'Teste', email: 'email-invalido', senha: '123' },
    });
    expect(res.status).toBe(400);
  });

  it('cadastra nova conta e retorna JWT + usuário (201)', async () => {
    const res = await dispatchHttp(app, 'POST', '/api/auth/register', {
      body: {
        nome: 'Novo Usuário',
        email: 'novo@gv360.com.br',
        senha: 'Senha@123',
      },
    });
    expect(res.status).toBe(201);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.usuario.email).toBe('novo@gv360.com.br');
    expect(res.body.usuario.perfil).toBe(Perfil.CLIENTE);
  });

  it('bloqueia Equipe Operacional ao tentar aprovar entrega (403 RBAC)', async () => {
    const loginRes = await dispatchHttp(app, 'POST', '/api/auth/login', {
      body: { email: 'juliana@gv360.com.br', senha: 'Gv360@2026' },
    });
    const { accessToken } = loginRes.body;

    const res = await dispatchHttp(app, 'POST', '/api/entregas/99/aprovar', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(res.status).toBe(403);
  });

  it('permite Cliente aprovar entrega e conclui demanda automaticamente (201)', async () => {
    const loginRes = await dispatchHttp(app, 'POST', '/api/auth/login', {
      body: { email: 'mariana@cliente.com.br', senha: 'Gv360@2026' },
    });
    const { accessToken } = loginRes.body;

    const res = await dispatchHttp(app, 'POST', '/api/entregas/99/aprovar', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(res.status).toBe(201);
    expect(res.body.demandaConcluida).toBe(true);
    expect(mockPrisma.demanda.update).toHaveBeenCalledWith({
      where: { id: 50 },
      data: { status: StatusDemanda.CONCLUIDA },
    });
  });

  it('retorna alerta quando cliente solicita ajuste acima de 3 rodadas (201)', async () => {
    const loginRes = await dispatchHttp(app, 'POST', '/api/auth/login', {
      body: { email: 'mariana@cliente.com.br', senha: 'Gv360@2026' },
    });
    const { accessToken } = loginRes.body;

    const res = await dispatchHttp(app, 'POST', '/api/entregas/99/solicitar-ajuste', {
      headers: { Authorization: `Bearer ${accessToken}` },
      body: { comentario: 'Ajustar cor do botão.' },
    });
    expect(res.status).toBe(201);
    expect(res.body.limiteAtingido).toBe(true);
    expect(res.body.aviso).toContain('Limite de 3 rodadas');
  });

  it('aceita clienteId string (FormData) e data exata de 2 dias úteis em POST /demandas (201)', async () => {
    usuarios.set(9, {
      id: 9,
      nome: 'Gestora GV360',
      email: 'gestora@gv360.com.br',
      senhaHash: await SenhaUtil.hash('Gv360@2026'),
      perfil: Perfil.GESTAO,
      ativo: true,
      senhaProvisoria: false,
      googleEmail: null,
      avatarUrl: null,
      clientePortal: null,
    });

    const loginRes = await dispatchHttp(app, 'POST', '/api/auth/login', {
      body: { email: 'gestora@gv360.com.br', senha: 'Gv360@2026' },
    });
    const { accessToken } = loginRes.body;

    // Calcula exatamente +2 dias úteis (mesma regra do front-end)
    const d = new Date(`${new Date().toISOString().slice(0, 10)}T12:00:00Z`);
    let left = 2;
    while (left > 0) {
      d.setUTCDate(d.getUTCDate() + 1);
      if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) left--;
    }
    const minIso = d.toISOString().slice(0, 10);

    const res = await dispatchHttp(app, 'POST', '/api/demandas', {
      headers: { Authorization: `Bearer ${accessToken}` },
      body: {
        clienteId: '10',
        tipoServico: 'REDES_SOCIAIS',
        titulo: 'Post de lançamento',
        descricao: 'Carrossel institucional',
        prioridade: 'ALTA',
        dataDesejada: minIso,
      },
    });
    expect(res.status).toBe(201);
    expect(res.body.protocolo).toMatch(/^GV-\d{4}-00001$/);
  });
});
