import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RolesGuard } from './auth/guards/roles.guard';
import { CampanhasModule } from './modules/campanhas/campanhas.module';
import { ClientesModule } from './modules/clientes/clientes.module';
import { ContratosModule } from './modules/contratos/contratos.module';
import { DemandasModule } from './modules/demandas/demandas.module';
import { EntregasModule } from './modules/entregas/entregas.module';
import { ProjetosModule } from './modules/projetos/projetos.module';
import { TarefasModule } from './modules/tarefas/tarefas.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    ClientesModule,
    ProjetosModule,
    ContratosModule,
    CampanhasModule,
    DemandasModule,
    TarefasModule,
    EntregasModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
