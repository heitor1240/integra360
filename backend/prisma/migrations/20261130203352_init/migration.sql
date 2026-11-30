-- CreateEnum
CREATE TYPE "Perfil" AS ENUM ('GESTAO', 'GERENTE_CONTAS', 'EQUIPE_OPERACIONAL', 'CLIENTE');

-- CreateEnum
CREATE TYPE "Segmento" AS ENUM ('LOJA', 'CLINICA', 'PRESTADOR_SERVICO', 'OUTRO');

-- CreateEnum
CREATE TYPE "StatusCliente" AS ENUM ('ATIVO', 'INATIVO');

-- CreateEnum
CREATE TYPE "TipoServico" AS ENUM ('GOOGLE_MEU_NEGOCIO', 'SEO_LOCAL', 'SITE_LANDING_PAGE', 'REDES_SOCIAIS', 'TRAFEGO_PAGO', 'TOUR_VIRTUAL_360', 'QR_CODE_AVALIACOES', 'SOLICITACAO_ORCAMENTO');

-- CreateEnum
CREATE TYPE "StatusProjeto" AS ENUM ('PLANEJADO', 'EM_ANDAMENTO', 'PAUSADO', 'CONCLUIDO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "StatusContrato" AS ENUM ('VIGENTE', 'A_VENCER', 'ENCERRADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "Plataforma" AS ENUM ('GOOGLE_ADS', 'META_ADS', 'OUTRA');

-- CreateEnum
CREATE TYPE "Objetivo" AS ENUM ('TRAFEGO', 'LEADS', 'CONVERSOES', 'RECONHECIMENTO_MARCA');

-- CreateEnum
CREATE TYPE "StatusCampanha" AS ENUM ('ATIVA', 'PAUSADA', 'ENCERRADA');

-- CreateEnum
CREATE TYPE "Prioridade" AS ENUM ('BAIXA', 'MEDIA', 'ALTA', 'URGENTE');

-- CreateEnum
CREATE TYPE "StatusDemanda" AS ENUM ('AGUARDANDO_TRIAGEM', 'AGUARDANDO_CLIENTE', 'RECUSADA', 'EM_EXECUCAO', 'CONCLUIDA');

-- CreateEnum
CREATE TYPE "StatusTarefa" AS ENUM ('A_FAZER', 'EM_ANDAMENTO', 'EM_APROVACAO', 'AJUSTE_SOLICITADO', 'CONCLUIDO');

-- CreateEnum
CREATE TYPE "TipoNotificacao" AS ENUM ('PRAZO', 'APROVACAO_PENDENTE', 'NOVA_MENSAGEM', 'CONTRATO_A_VENCER', 'HORAS_CONTRATO', 'DEMANDA', 'ENTREGA', 'METRICAS');

-- CreateEnum
CREATE TYPE "StatusNotificacao" AS ENUM ('PENDENTE', 'ENVIADA');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" SERIAL NOT NULL,
    "nome" VARCHAR(120) NOT NULL,
    "email" VARCHAR(120) NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "perfil" "Perfil" NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "senhaProvisoria" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clientes" (
    "id" SERIAL NOT NULL,
    "razaoSocial" VARCHAR(150) NOT NULL,
    "nomeFantasia" VARCHAR(150),
    "cnpj" VARCHAR(14) NOT NULL,
    "segmento" "Segmento" NOT NULL,
    "emailContato" VARCHAR(120) NOT NULL,
    "nomeContato" VARCHAR(100) NOT NULL,
    "telefone" VARCHAR(15) NOT NULL,
    "endereco" VARCHAR(200),
    "planoContratado" VARCHAR(60) NOT NULL,
    "status" "StatusCliente" NOT NULL DEFAULT 'ATIVO',
    "dataCadastro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "gerenteResponsavelId" INTEGER NOT NULL,
    "usuarioPortalId" INTEGER,

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contratos" (
    "id" SERIAL NOT NULL,
    "numero" VARCHAR(20) NOT NULL,
    "servicosContratados" "TipoServico"[],
    "valorMensal" DECIMAL(12,2) NOT NULL,
    "horasMensais" INTEGER NOT NULL DEFAULT 0,
    "dataInicio" DATE NOT NULL,
    "dataTermino" DATE NOT NULL,
    "renovacaoAutomatica" BOOLEAN NOT NULL DEFAULT false,
    "diasAvisoRenovacao" INTEGER NOT NULL DEFAULT 30,
    "arquivoPdf" VARCHAR(500),
    "status" "StatusContrato" NOT NULL DEFAULT 'VIGENTE',
    "motivoCancelamento" TEXT,
    "clienteId" INTEGER NOT NULL,

    CONSTRAINT "contratos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "historicos_contrato" (
    "id" SERIAL NOT NULL,
    "campo" VARCHAR(80) NOT NULL,
    "valorAnterior" TEXT NOT NULL,
    "valorNovo" TEXT NOT NULL,
    "dataHora" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "contratoId" INTEGER NOT NULL,
    "usuarioId" INTEGER NOT NULL,

    CONSTRAINT "historicos_contrato_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "projetos" (
    "id" SERIAL NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "tipoServico" "TipoServico" NOT NULL,
    "descricao" TEXT,
    "dataInicio" DATE NOT NULL,
    "dataPrevistaTermino" DATE NOT NULL,
    "orcamento" DECIMAL(12,2),
    "status" "StatusProjeto" NOT NULL DEFAULT 'PLANEJADO',
    "clienteId" INTEGER NOT NULL,
    "responsavelId" INTEGER NOT NULL,

    CONSTRAINT "projetos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campanhas" (
    "id" SERIAL NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "plataforma" "Plataforma" NOT NULL,
    "idExterno" VARCHAR(50),
    "objetivo" "Objetivo" NOT NULL,
    "orcamentoPrevisto" DECIMAL(12,2) NOT NULL,
    "dataInicio" DATE NOT NULL,
    "dataTermino" DATE,
    "status" "StatusCampanha" NOT NULL DEFAULT 'ATIVA',
    "pendencia" BOOLEAN NOT NULL DEFAULT false,
    "ultimaSincronizacao" TIMESTAMP(3),
    "projetoId" INTEGER NOT NULL,

    CONSTRAINT "campanhas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "metricas_campanha" (
    "id" SERIAL NOT NULL,
    "data" DATE NOT NULL,
    "impressoes" INTEGER NOT NULL DEFAULT 0,
    "cliques" INTEGER NOT NULL DEFAULT 0,
    "conversoes" INTEGER NOT NULL DEFAULT 0,
    "investimento" DECIMAL(12,2) NOT NULL,
    "receita" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "ctr" DECIMAL(8,4) NOT NULL DEFAULT 0,
    "cpc" DECIMAL(10,4) NOT NULL DEFAULT 0,
    "roas" DECIMAL(10,4) NOT NULL DEFAULT 0,
    "desatualizada" BOOLEAN NOT NULL DEFAULT false,
    "campanhaId" INTEGER NOT NULL,

    CONSTRAINT "metricas_campanha_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "demandas" (
    "id" SERIAL NOT NULL,
    "protocolo" VARCHAR(20) NOT NULL,
    "tipoServico" "TipoServico" NOT NULL,
    "titulo" VARCHAR(150) NOT NULL,
    "descricao" TEXT NOT NULL,
    "prioridade" "Prioridade" NOT NULL,
    "dataDesejada" DATE NOT NULL,
    "prazoFinal" DATE,
    "status" "StatusDemanda" NOT NULL DEFAULT 'AGUARDANDO_TRIAGEM',
    "dataSolicitacao" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "motivoRecusa" TEXT,
    "justificativaPrazo" TEXT,
    "informacoesFaltantes" TEXT,
    "clienteId" INTEGER NOT NULL,
    "projetoId" INTEGER,

    CONSTRAINT "demandas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "historicos_demanda" (
    "id" SERIAL NOT NULL,
    "evento" TEXT NOT NULL,
    "dataHora" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "demandaId" INTEGER NOT NULL,
    "usuarioId" INTEGER NOT NULL,

    CONSTRAINT "historicos_demanda_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "anexos" (
    "id" SERIAL NOT NULL,
    "nomeArquivo" VARCHAR(255) NOT NULL,
    "formato" VARCHAR(20) NOT NULL,
    "tamanhoBytes" INTEGER NOT NULL,
    "caminho" VARCHAR(500) NOT NULL,
    "demandaId" INTEGER,
    "versaoEntregaId" INTEGER,

    CONSTRAINT "anexos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tarefas" (
    "id" SERIAL NOT NULL,
    "titulo" VARCHAR(150) NOT NULL,
    "descricao" TEXT NOT NULL,
    "prazo" DATE NOT NULL,
    "estimativaHoras" DECIMAL(6,2) NOT NULL,
    "status" "StatusTarefa" NOT NULL DEFAULT 'A_FAZER',
    "dataInicio" TIMESTAMP(3),
    "demandaId" INTEGER NOT NULL,
    "responsavelId" INTEGER NOT NULL,

    CONSTRAINT "tarefas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registros_horas" (
    "id" SERIAL NOT NULL,
    "horas" DECIMAL(5,2) NOT NULL,
    "descricao" TEXT NOT NULL,
    "data" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tarefaId" INTEGER NOT NULL,
    "usuarioId" INTEGER NOT NULL,

    CONSTRAINT "registros_horas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "versoes_entrega" (
    "id" SERIAL NOT NULL,
    "numero" INTEGER NOT NULL,
    "descricao" TEXT NOT NULL,
    "dataEnvio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tarefaId" INTEGER NOT NULL,

    CONSTRAINT "versoes_entrega_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ajustes_entrega" (
    "id" SERIAL NOT NULL,
    "comentario" TEXT NOT NULL,
    "rodada" INTEGER NOT NULL,
    "referenciaCaminho" VARCHAR(500),
    "dataHora" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tarefaId" INTEGER NOT NULL,
    "versaoId" INTEGER NOT NULL,

    CONSTRAINT "ajustes_entrega_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aprovacoes_entrega" (
    "id" SERIAL NOT NULL,
    "dataHora" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "versaoId" INTEGER NOT NULL,
    "usuarioId" INTEGER NOT NULL,

    CONSTRAINT "aprovacoes_entrega_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notificacoes" (
    "id" SERIAL NOT NULL,
    "tipo" "TipoNotificacao" NOT NULL,
    "mensagem" TEXT NOT NULL,
    "dataHora" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "StatusNotificacao" NOT NULL DEFAULT 'PENDENTE',
    "destinatarioId" INTEGER NOT NULL,

    CONSTRAINT "notificacoes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE UNIQUE INDEX "clientes_cnpj_key" ON "clientes"("cnpj");

-- CreateIndex
CREATE UNIQUE INDEX "clientes_usuarioPortalId_key" ON "clientes"("usuarioPortalId");

-- CreateIndex
CREATE UNIQUE INDEX "contratos_numero_key" ON "contratos"("numero");

-- CreateIndex
CREATE UNIQUE INDEX "projetos_clienteId_nome_key" ON "projetos"("clienteId", "nome");

-- CreateIndex
CREATE UNIQUE INDEX "campanhas_plataforma_idExterno_key" ON "campanhas"("plataforma", "idExterno");

-- CreateIndex
CREATE UNIQUE INDEX "metricas_campanha_campanhaId_data_key" ON "metricas_campanha"("campanhaId", "data");

-- CreateIndex
CREATE UNIQUE INDEX "demandas_protocolo_key" ON "demandas"("protocolo");

-- CreateIndex
CREATE UNIQUE INDEX "versoes_entrega_tarefaId_numero_key" ON "versoes_entrega"("tarefaId", "numero");

-- CreateIndex
CREATE UNIQUE INDEX "aprovacoes_entrega_versaoId_key" ON "aprovacoes_entrega"("versaoId");

-- AddForeignKey
ALTER TABLE "clientes" ADD CONSTRAINT "clientes_gerenteResponsavelId_fkey" FOREIGN KEY ("gerenteResponsavelId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clientes" ADD CONSTRAINT "clientes_usuarioPortalId_fkey" FOREIGN KEY ("usuarioPortalId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contratos" ADD CONSTRAINT "contratos_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historicos_contrato" ADD CONSTRAINT "historicos_contrato_contratoId_fkey" FOREIGN KEY ("contratoId") REFERENCES "contratos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historicos_contrato" ADD CONSTRAINT "historicos_contrato_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projetos" ADD CONSTRAINT "projetos_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projetos" ADD CONSTRAINT "projetos_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campanhas" ADD CONSTRAINT "campanhas_projetoId_fkey" FOREIGN KEY ("projetoId") REFERENCES "projetos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "metricas_campanha" ADD CONSTRAINT "metricas_campanha_campanhaId_fkey" FOREIGN KEY ("campanhaId") REFERENCES "campanhas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "demandas" ADD CONSTRAINT "demandas_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "demandas" ADD CONSTRAINT "demandas_projetoId_fkey" FOREIGN KEY ("projetoId") REFERENCES "projetos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historicos_demanda" ADD CONSTRAINT "historicos_demanda_demandaId_fkey" FOREIGN KEY ("demandaId") REFERENCES "demandas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historicos_demanda" ADD CONSTRAINT "historicos_demanda_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anexos" ADD CONSTRAINT "anexos_demandaId_fkey" FOREIGN KEY ("demandaId") REFERENCES "demandas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anexos" ADD CONSTRAINT "anexos_versaoEntregaId_fkey" FOREIGN KEY ("versaoEntregaId") REFERENCES "versoes_entrega"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tarefas" ADD CONSTRAINT "tarefas_demandaId_fkey" FOREIGN KEY ("demandaId") REFERENCES "demandas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tarefas" ADD CONSTRAINT "tarefas_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_horas" ADD CONSTRAINT "registros_horas_tarefaId_fkey" FOREIGN KEY ("tarefaId") REFERENCES "tarefas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_horas" ADD CONSTRAINT "registros_horas_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "versoes_entrega" ADD CONSTRAINT "versoes_entrega_tarefaId_fkey" FOREIGN KEY ("tarefaId") REFERENCES "tarefas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ajustes_entrega" ADD CONSTRAINT "ajustes_entrega_tarefaId_fkey" FOREIGN KEY ("tarefaId") REFERENCES "tarefas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ajustes_entrega" ADD CONSTRAINT "ajustes_entrega_versaoId_fkey" FOREIGN KEY ("versaoId") REFERENCES "versoes_entrega"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aprovacoes_entrega" ADD CONSTRAINT "aprovacoes_entrega_versaoId_fkey" FOREIGN KEY ("versaoId") REFERENCES "versoes_entrega"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aprovacoes_entrega" ADD CONSTRAINT "aprovacoes_entrega_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificacoes" ADD CONSTRAINT "notificacoes_destinatarioId_fkey" FOREIGN KEY ("destinatarioId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
