import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RolesGuard } from './auth/guards/roles.guard';
import { AgendadorService } from './jobs/agendador.service';
import { CampanhasModule } from './modules/campanhas/campanhas.module';
import { ClientesModule } from './modules/clientes/clientes.module';
import { ContratosModule } from './modules/contratos/contratos.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { DemandasModule } from './modules/demandas/demandas.module';
import { EntregasModule } from './modules/entregas/entregas.module';
import { MetricasModule } from './modules/metricas/metricas.module';
import { NotificacoesModule } from './modules/notificacoes/notificacoes.module';
import { ProjetosModule } from './modules/projetos/projetos.module';
import { TarefasModule } from './modules/tarefas/tarefas.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    NotificacoesModule,
    ClientesModule,
    ProjetosModule,
    ContratosModule,
    CampanhasModule,
    DemandasModule,
    TarefasModule,
    EntregasModule,
    MetricasModule,
    DashboardModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    AgendadorService,
  ],
})
export class AppModule {}
