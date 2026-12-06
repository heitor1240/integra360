# Política de Privacidade e Proteção de Dados — Plataforma Agência GV360

**Última atualização:** 06 de dezembro de 2026

Esta Política de Privacidade descreve como a plataforma **Agência GV360 (Integra360)** coleta, utiliza, armazena e protege dados pessoais e empresariais, em conformidade com a **Lei Geral de Proteção de Dados Pessoais — LGPD (Lei nº 13.709/2018)** e com os requisitos de segurança `RNF01`, `RNF02` e `RNF03` do projeto.

---

## 1. Dados Coletados

Coletamos apenas os dados estritamente necessários para a execução operacional e contratual dos serviços da agência:

- **Dados de Conta e Autenticação:** nome completo, endereço de e-mail, perfil de acesso (`GESTAO`, `GERENTE_CONTAS`, `EQUIPE_OPERACIONAL`, `CLIENTE`) e credencial de senha armazenada exclusivamente na forma de hash criptográfico (`bcrypt`).
- **Autenticação Social (Google OAuth 2.0):** quando o usuário opta por entrar ou vincular sua conta Google, armazenamos apenas o identificador único (`googleId`), e-mail (`googleEmail`) e URL pública do avatar (`avatarUrl`) fornecidos pelo escopo `openid email profile`.
- **Dados Cadastrais de Clientes:** razão social, nome fantasia, CNPJ, segmento, contato principal (nome, e-mail, telefone) e endereço comercial.
- **Dados Operacionais e de Campanhas:** demandas, anexos de briefing, entregas versionadas, registros de horas, contratos e métricas agregadas de campanhas (`impressões`, `cliques`, `conversões`, `investimento`, `CTR`, `CPC`, `ROAS`) obtidas via **Google Ads API** e **Meta Marketing API**.

---

## 2. Finalidade do Tratamento

Os dados são tratados exclusivamente para:

1. Autenticar usuários e aplicar controle de acesso baseado em funções (**RBAC**), garantindo que cada cliente acesse apenas seus próprios projetos, contratos, demandas e entregas;
2. Gerenciar o fluxo operacional entre clientes, gerentes de contas e equipe interna;
3. Consolidar indicadores de desempenho de campanhas publicitárias contratadas pelo cliente;
4. Enviar notificações transacionais sobre prazos, entregas pendentes de aprovação e vencimento de contratos.

---

## 3. Uso de Dados de APIs do Google e da Meta

- Os tokens e credenciais de integração com **Google OAuth 2.0**, **Google Ads API** e **Meta Graph API** são utilizados unicamente para autenticação do titular e leitura de métricas de campanhas autorizadas.
- A plataforma **não vende, não compartilha com terceiros para fins publicitários e não utiliza dados provenientes das APIs do Google ou da Meta para treinamento de modelos externos**, respeitando a *Google API Services User Data Policy* (incluindo os requisitos de *Limited Use*).
- O usuário pode desvincular sua conta Google a qualquer momento diretamente no painel lateral da plataforma (`DELETE /api/auth/google/desvincular`).

---

## 4. Segurança e Armazenamento (`RNF01–RNF03`)

- Senhas nunca são armazenadas em texto puro (`bcryptjs` com *salt*).
- Todas as rotas da API são protegidas por tokens **JWT** assinados e verificadas por `JwtAuthGuard` e `RolesGuard` no servidor.
- Dados financeiros de contratos possuem restrição de visibilidade por perfil (acessíveis apenas à Diretoria/Gestão).
- Uploads de arquivos passam por validação estrita de extensão e limite de tamanho antes do armazenamento.

---

## 5. Direitos do Titular (Art. 18 da LGPD)

O titular dos dados pode, a qualquer momento, solicitar:

- Confirmação da existência de tratamento e acesso aos seus dados;
- Correção de dados cadastrais incompletos ou desatualizados (disponível diretamente no módulo **Meu contato** para clientes);
- Revogação de vínculo OAuth com o Google e inativação/exclusão de conta, observadas as obrigações legais e contratuais vigentes.
