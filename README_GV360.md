# Agência GV360 — Plataforma Integrada de Gestão e Marketing

Arquitetura full-stack baseada no documento de Análise e Projeto (`UC01–UC10`, `DC01–DC24`, `DCP`), com back-end em **NestJS + TypeScript + Prisma + PostgreSQL + Redis** e front-end em **React 19 + TypeScript + TanStack Start**.

## Como rodar localmente

### 1. Subir PostgreSQL e Redis
```bash
docker compose up -d
```

### 2. Configurar e iniciar o Back-end (`backend/`)
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run start:dev
```
A API ficará disponível em `http://localhost:3001/api`.

### 3. Iniciar o Front-end (raiz do repositório)
```bash
npm install
npm run dev
```
Acesse `http://localhost:3000` (e `/login` para autenticação real com JWT).

### Contas iniciais do seed (senha padrão: `Gv360@2026`)
- **Gestão / Diretoria:** `gessica@gv360.com.br`
- **Gerente de Contas:** `ana@gv360.com.br` / `lucas@gv360.com.br`
- **Equipe Operacional:** `juliana@gv360.com.br` / `felipe@gv360.com.br`
- **Portal do Cliente:** `mariana@vidaplena.com.br` (entre outros clientes do seed)
