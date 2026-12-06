import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/gv360/shell";

export const Route = createFileRoute("/privacidade")({
  head: () => ({ meta: [{ title: "Política de Privacidade | Agência GV360" }] }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <main className="login-page" style={{ alignItems: "flex-start", padding: "3rem 1.25rem" }}>
      <article className="module-card" style={{ maxWidth: "780px", width: "100%", margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem", flexWrap: "wrap", gap: "0.75rem" }}>
          <Brand />
          <Link to="/login" className="nav-item" style={{ width: "auto" }}>
            <ArrowLeft size={15} />
            <span>Voltar ao acesso</span>
          </Link>
        </div>

        <header style={{ marginBottom: "1rem" }}>
          <div>
            <h1 style={{ fontSize: "1.35rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <ShieldCheck size={20} />
              Política de Privacidade e Proteção de Dados (LGPD)
            </h1>
            <p>Plataforma Integrada de Gestão e Marketing — Agência GV360</p>
          </div>
        </header>

        <div style={{ display: "grid", gap: "1rem", fontSize: "0.92rem", lineHeight: 1.6 }}>
          <section>
            <h2 style={{ fontWeight: 600, marginBottom: "0.25rem" }}>1. Dados Coletados</h2>
            <p>
              Coletamos apenas os dados necessários para autenticação e operação dos serviços contratados:
              nome, e-mail, perfil de acesso, hash criptográfico de senha (<code>bcrypt</code>), dados cadastrais de
              clientes (razão social, CNPJ e contato) e artefatos operacionais (demandas, entregas, horas e contratos).
            </p>
          </section>

          <section>
            <h2 style={{ fontWeight: 600, marginBottom: "0.25rem" }}>2. Login com Google e APIs de Mídia</h2>
            <p>
              Ao utilizar o login ou vinculação via <strong>Google OAuth 2.0</strong>, armazenamos apenas o identificador da
              conta, e-mail e foto de perfil públicos, podendo o vínculo ser removido a qualquer momento na barra lateral.
              As integrações com <strong>Google Ads API</strong> e <strong>Meta Marketing API</strong> limitam-se à leitura de
              métricas agregadas de campanhas autorizadas (<em>Limited Use</em>), sem compartilhamento com terceiros.
            </p>
          </section>

          <section>
            <h2 style={{ fontWeight: 600, marginBottom: "0.25rem" }}>3. Segurança e Controle de Acesso (RBAC)</h2>
            <p>
              Todas as requisições à API exigem autenticação JWT e validação de permissões por perfil no servidor,
              garantindo isolamento dos dados de cada cliente e restrição de informações financeiras de contratos.
            </p>
          </section>

          <section>
            <h2 style={{ fontWeight: 600, marginBottom: "0.25rem" }}>4. Direitos do Titular (LGPD — Lei nº 13.709/2018)</h2>
            <p>
              O titular pode consultar e atualizar seus dados de contato diretamente no portal, desvincular provedores OAuth
              e solicitar informações ou encerramento de acesso junto à administração da Agência GV360.
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}
