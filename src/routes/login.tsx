import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/gv360/shared";
import { Brand } from "@/components/gv360/shell";
import { gv360Api, setAuthToken, type AuthUser } from "@/lib/gv360/api";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Acesso | Agência GV360" }] }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register" | "changePassword">("login");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    const googleError = params.get("googleError");

    if (token) {
      setAuthToken(token);
      navigate({ to: "/" });
      return;
    }
    if (googleError) {
      setFeedback(googleError);
    }
  }, [navigate]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setFeedback("");
    setLoading(true);

    try {
      if (mode === "changePassword") {
        const temporaryPassword = String(form.get("temporaryPassword") ?? "");
        const newPassword = String(form.get("newPassword") ?? "");
        const confirmPassword = String(form.get("confirmPassword") ?? "");
        if (newPassword !== confirmPassword) {
          setFeedback("As senhas não conferem.");
          return;
        }
        await gv360Api.auth.trocarSenha(temporaryPassword, newPassword);
        setFeedback("Senha atualizada. Você já pode acessar a plataforma.");
        setMode("login");
        return;
      }

      if (mode === "register") {
        const nome = String(form.get("name") ?? "");
        const email = String(form.get("email") ?? "");
        const senha = String(form.get("password") ?? "");
        const confirm = String(form.get("confirmPassword") ?? "");
        const perfil = (String(form.get("perfil") ?? "CLIENTE") || "CLIENTE") as AuthUser["perfil"];
        if (senha !== confirm) {
          setFeedback("As senhas não conferem.");
          return;
        }
        const res = await gv360Api.auth.register({ nome, email, senha, perfil });
        setAuthToken(res.accessToken);
        navigate({ to: "/" });
        return;
      }

      const email = String(form.get("email") ?? "");
      const password = String(form.get("password") ?? "");
      const res = await gv360Api.auth.login(email, password);
      setAuthToken(res.accessToken);
      if (res.usuario.senhaProvisoria) {
        setMode("changePassword");
        setFeedback("Troque sua senha provisória para continuar.");
        return;
      }
      navigate({ to: "/" });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Não foi possível autenticar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <form className="login-form" onSubmit={submit}>
        <Brand />
        <h1>
          {mode === "register"
            ? "Criar nova conta"
            : mode === "changePassword"
              ? "Troque sua senha"
              : "Bem-vindo à GV360"}
        </h1>
        <p>
          {mode === "register"
            ? "Cadastre sua conta no banco de dados da plataforma."
            : mode === "changePassword"
              ? "No primeiro acesso, substitua a senha provisória por uma senha pessoal."
              : "Acesse sua plataforma integrada de gestão e marketing."}
        </p>

        {mode === "register" && (
          <>
            <Field label="Nome completo">
              <input name="name" type="text" required />
            </Field>
            <Field label="Perfil">
              <select name="perfil" defaultValue="CLIENTE">
                <option value="CLIENTE">Cliente GV360</option>
                <option value="EQUIPE_OPERACIONAL">Equipe Operacional</option>
                <option value="GERENTE_CONTAS">Gerente de Contas</option>
                <option value="GESTAO">Gestão / Diretoria</option>
              </select>
            </Field>
          </>
        )}

        {mode !== "changePassword" && (
          <>
            <Field label="E-mail">
              <input name="email" type="email" autoComplete="username" required />
            </Field>
            <Field label="Senha">
              <input
                name="password"
                type="password"
                minLength={6}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                required
              />
            </Field>
          </>
        )}

        {mode === "register" && (
          <Field label="Confirme a senha">
            <input name="confirmPassword" type="password" minLength={6} required />
          </Field>
        )}

        {mode === "changePassword" && (
          <>
            <Field label="Senha provisória">
              <input
                name="temporaryPassword"
                type="password"
                autoComplete="current-password"
                required
              />
            </Field>
            <Field label="Nova senha">
              <input
                name="newPassword"
                type="password"
                minLength={8}
                autoComplete="new-password"
                required
              />
            </Field>
            <Field label="Confirme a nova senha">
              <input
                name="confirmPassword"
                type="password"
                minLength={8}
                autoComplete="new-password"
                required
              />
            </Field>
          </>
        )}

        <Button className="login-submit" type="submit" disabled={loading}>
          {loading
            ? "Processando..."
            : mode === "register"
              ? "Criar conta"
              : mode === "changePassword"
                ? "Salvar nova senha"
                : "Entrar"}
        </Button>

        {mode !== "changePassword" && (
          <Button
            className="login-submit"
            variant="outline"
            type="button"
            onClick={() => {
              window.location.href = gv360Api.auth.googleLoginUrl();
            }}
          >
            Continuar com Google
          </Button>
        )}

        <Button
          className="login-submit"
          variant="link"
          type="button"
          onClick={() => {
            setMode(mode === "register" ? "login" : "register");
            setFeedback("");
          }}
        >
          {mode === "register" ? "Já tenho conta · Entrar" : "Não tem conta? Cadastre-se"}
        </Button>

        {mode !== "register" && (
          <Button
            className="login-submit"
            variant="link"
            type="button"
            onClick={() => {
              setMode(mode === "changePassword" ? "login" : "changePassword");
              setFeedback("");
            }}
          >
            {mode === "changePassword"
              ? "Voltar para o acesso"
              : "Primeiro acesso? Trocar senha provisória"}
          </Button>
        )}

        {feedback && (
          <p className="notice notice-info" role="status">
            {feedback}
          </p>
        )}

        <small className="login-demo-note" style={{ textAlign: "center", display: "block" }}>
          Ao continuar, você concorda com nossa{" "}
          <Link to="/privacidade" style={{ textDecoration: "underline" }}>
            Política de Privacidade (LGPD)
          </Link>
          .
        </small>
      </form>
    </main>
  );
}
