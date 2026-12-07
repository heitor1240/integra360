# Agência GV360 — Plataforma Integrada de Gestão e Marketing (Integra360)

[![CI](https://github.com/heitor1240/integra360/actions/workflows/ci.yml/badge.svg)](https://github.com/heitor1240/integra360/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6.svg)](tsconfig.json)
[![NestJS](https://img.shields.io/badge/NestJS-11-e0234e.svg)](backend/package.json)
[![React](https://img.shields.io/badge/React-19-149eca.svg)](package.json)

Plataforma full-stack desenvolvida para centralizar a gestão operacional, o atendimento a clientes e o acompanhamento de campanhas de marketing digital da **Agência GV360**, implementando a especificação completa de Análise e Projeto de Software (`UC01–UC10`, `DC01–DC24` e `DCP`).

> 📐 **Documentação de Engenharia de Software (UML Completa):** [docs/Analise_e_Projeto_GV360_UML.pdf](docs/Analise_e_Projeto_GV360_UML.pdf) — inclui Casos de Uso Expandidos, Modelo Conceitual (16 entidades), Diagramas de Sequência do Sistema (DSS), Contratos de Operação, 24 Diagramas de Comunicação e Diagrama de Classes do Projeto.

---

## Telas da Plataforma

| Login e Cadastro (`/login`) | Dashboard de Desempenho (`/`) | Gestão de Demandas (`/demandas`) |
| :---: | :---: | :---: |
| ![Tela de Login](docs/screenshots/login.png) | ![Dashboard de Desempenho](docs/screenshots/dashboard.png) | ![Gestão de Demandas](docs/screenshots/demandas.png) |

---

## Arquitetura e Tecnologias Reais

A aplicação segue uma arquitetura **cliente-servidor em 4 camadas** em **TypeScript**, espelhando os **10 Controladores** e as **16 Entidades** do Diagrama de Classes do Projeto (`DCP`):

```mermaid
flowchart LR
    TELA["1. Tela (React + TanStack)"] -->|"REST + Bearer JWT"| SEG["2. Segurança (JwtAuthGuard + RolesGuard)"]
    SEG --> REGRA["3. Regras e Controladores (NestJS)"]
    REGRA --> BANCO["4. Banco Relacional (Prisma + PostgreSQL 16)"]
```

- **Camada de Apresentação:** exibe rotas e ações conforme o perfil logado e centraliza chamadas HTTP tipadas em `src/lib/gv360/api.ts`.
- **Camada de Segurança:** `JwtAuthGuard` e `RolesGuard` globais validam o token JWT e o perfil (`@Roles`) antes de qualquer operação, além do `ValidationPipe` nos DTOs.
- **Camada de Negócio:** os 10 módulos NestJS aplicam as regras do documento (ex.: CNPJ, prazo de 2 dias úteis, limite de 3 rodadas de ajuste) com transações atômicas (`$transaction`).
- **Camada de Dados:** Prisma ORM + PostgreSQL 16 persistindo as 16 entidades e 14 enumerações.

| Camada | Tecnologias | Responsabilidade |
| :--- | :--- | :--- |
| **Front-end** | **React 19**, **TypeScript**, **TanStack Start / Router**, **TanStack Query**, **TailwindCSS v4**, **shadcn/ui**, **Recharts**, **Zod** | Interface responsiva (desktop e mobile), controle de módulos por perfil e consumo da API REST via cliente tipado (`src/lib/gv360/api.ts`). |
| **Back-end** | **Node.js**, **NestJS 11**, **TypeScript**, **Passport JWT**, **bcryptjs**, **Multer**, **Nodemailer**, **@nestjs/schedule** | API RESTful (`/api`), autenticação JWT, cadastro de contas, OAuth 2.0 com Google, RBAC por perfil, upload de arquivos, envio de e-mails e rotinas agendadas. |
| **Banco de Dados** | **PostgreSQL 16** + **Prisma ORM** | Persistência relacional das 16 entidades do Modelo Conceitual e 14 enumerações (`backend/prisma/schema.prisma`). |
| **Integrações** | **Google Ads API v18**, **Meta Graph API v21**, **Google OAuth 2.0** | Importação de métricas de campanhas (`CTR`, `CPC`, `ROAS`) e login/vinculação de conta Google. |

> **Nota de infraestrutura:** O `docker-compose.yml` disponibiliza o serviço de **PostgreSQL 16** (porta `5433` no host para evitar conflito com instalações locais na `5432`) como banco principal utilizado pelo Prisma.

---

## Casos de Uso Cobertos (`UC01–UC10`)

- **UC01 — Gerenciar Clientes:** cadastro com validação real de dígitos verificadores do CNPJ (`ValidadorCNPJ`), geração automática de acesso ao Portal do Cliente com senha provisória e inativação bloqueada caso exista contrato `Vigente` ou `A vencer`.
- **UC02 — Gerenciar Projetos:** criação, filtros e visualizações em **Lista**, **Kanban** e **Calendário**; bloqueio de conclusão se houver tarefas pendentes.
- **UC03 — Gerenciar Contratos:** numeração automática (`AAAA-NNNN`), upload de PDF (até 10 MB), histórico de alterações de valor/vigência, controle de sigilo financeiro (Gerente de Contas não visualiza valores) e cálculo de horas consumidas no mês.
- **UC04 — Gerenciar Campanhas:** vínculo a projetos ativos/planejados e obrigatoriedade/unicidade de ID externo para Google Ads e Meta Ads.
- **UC05 — Solicitar Demanda:** protocolo único (`GV-AAAA-NNNNN`), serviços filtrados pelo contrato vigente (ou *Solicitação de orçamento* quando sem contrato), prazo mínimo de 2 dias úteis e anexos até 25 MB.
- **UC06 — Triar Demanda e Atribuir Tarefas:** aceite com vínculo a projeto do mesmo cliente, solicitação de informações ao cliente (`Aguardando cliente`), recusa com motivo e atribuição de tarefas à Equipe Operacional.
- **UC07 — Executar Tarefa:** controle de horas (máximo 24h/dia e alerta ao atingir 80%/100% do contrato), versionamento sequencial de entregas (`v1`, `v2`...) com upload até 100 MB e envio para aprovação.
- **UC08 — Avaliar Entrega:** aprovação pelo cliente (concluindo a demanda quando todas as tarefas terminam) ou solicitação de ajuste com controle do limite de **3 rodadas**.
- **UC09 — Importar Métricas de Campanhas:** validação de janela de até 90 dias, cálculo de `CTR`, `CPC` e `ROAS`, e rotina diária automática (`@Cron` às 6h).
- **UC10 — Consultar Dashboard de Desempenho:** cartões de resumo (`RN13`), gráfico diário *Investimento x Conversões*, tabela ordenada por ROAS, detalhes da campanha e exportação em CSV.

---

## Roteiro de Demo (Fluxo Completo em 3 Minutos)

Para demonstrar **autorização (RBAC)**, **transação no banco** e **regras de negócio** em uma apresentação:

1. **Login por Perfil (Gestão vs. Cliente):**
   - Acesse `/login` e entre com o usuário inicial do seed (`gessica@gv360.com.br` / `Gv360@2026`, perfil **Gestão**), ou cadastre um novo usuário/cliente na aba **Criar nova conta**.
   - Cadastre um **Cliente** em `/clientes` (o sistema valida o CNPJ, gera o usuário do Portal do Cliente com senha provisória e grava tudo em transação no PostgreSQL).
2. **Criar Demanda (Visão do Cliente):**
   - Entre com a conta do cliente (ou crie uma demanda vinculada a ele em `/demandas`) informando título, prioridade, data desejada (>= 2 dias úteis) e anexo opcional → o back-end gera o protocolo `GV-2026-00001`.
3. **Triagem e Execução (Gestão / Equipe Operacional):**
   - Na triagem da demanda, aceite vinculando a um projeto ativo e atribua uma tarefa à equipe operacional.
   - Em `/tarefas`, registre horas trabalhadas (validando <= 24h/dia), anexe uma versão de entrega (`v1`) e clique em **Enviar para aprovação**.
4. **Aprovação ou Ajuste (Portal do Cliente):**
   - Em `/aprovacoes`, como cliente, clique em **Aprovar entrega** (conclui a tarefa e automaticamente a demanda) ou em **Solicitar ajuste** (incrementa a rodada de revisão e alerta ao atingir 3 rodadas).

---

## Como Rodar Localmente

### 1. Subir o Banco de Dados (PostgreSQL)
```bash
docker compose up -d postgres
```

### 2. Configurar e Iniciar o Back-end (`backend/`)
```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npm run prisma:seed
npm run start:dev
```
- API disponível em: `http://localhost:3001/api`
- Documentação interativa Swagger / OpenAPI: `http://localhost:3001/api/docs` (JSON em `/api/docs-json`)
- Usuário inicial criado pelo seed: `gessica@gv360.com.br` | Senha provisória: `Gv360@2026`

### 3. Iniciar o Front-end (raiz do projeto)
```bash
npm install
npm run dev
```
- Aplicação disponível em: `http://localhost:8080` (login em `http://localhost:8080/login`).

### 4. Testes Automatizados
```bash
# Back-end (Jest)
cd backend && npm test

# Front-end (Vitest)
npm test
```

---

## Privacidade (LGPD) e Licença

- **Política de Privacidade e Uso de Dados (LGPD / Google OAuth & Ads):** consulte [PRIVACY.md](PRIVACY.md) ou acesse a rota pública `/privacidade` na aplicação.
- **Licença:** distribuído sob a licença **MIT** — veja [LICENSE](LICENSE).

