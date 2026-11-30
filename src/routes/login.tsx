import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/gv360/shared";
import { Brand } from "@/components/gv360/shell";
import { gv360Api, setAuthToken } from "@/lib/gv360/api";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Acesso | Agência GV360" }] }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [changePassword, setChangePassword] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setFeedback("");
    setLoading(true);

    try {
      if (changePassword) {
        const temporaryPassword = String(form.get("temporaryPassword") ?? "");
        const newPassword = String(form.get("newPassword") ?? "");
        const confirmPassword = String(form.get("confirmPassword") ?? "");
        if (newPassword !== confirmPassword) {
          setFeedback("As senhas não conferem.");
          return;
        }
        await gv360Api.auth.trocarSenha(temporaryPassword, newPassword);
        setFeedback("Senha atualizada. Você já pode acessar a plataforma.");
        setChangePassword(false);
        return;
      }

      const email = String(form.get("email") ?? "");
      const password = String(form.get("password") ?? "");
      const res = await gv360Api.auth.login(email, password);
      setAuthToken(res.accessToken);
      if (res.usuario.senhaProvisoria) {
        setChangePassword(true);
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
        <h1>{changePassword ? "Troque sua senha" : "Bem-vindo à GV360"}</h1>
        <p>
          {changePassword
            ? "No primeiro acesso, substitua a senha provisória por uma senha pessoal."
            : "Acesse sua plataforma integrada de gestão e marketing."}
        </p>
        {!changePassword && (
          <>
            <Field label="E-mail">
              <input name="email" type="email" autoComplete="username" required />
            </Field>
            <Field label="Senha">
              <input name="password" type="password" autoComplete="current-password" required />
            </Field>
          </>
        )}
        {changePassword && (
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
          {loading ? "Processando..." : changePassword ? "Salvar nova senha" : "Entrar"}
        </Button>
        <Button
          className="login-submit"
          variant="link"
          type="button"
          onClick={() => {
            setChangePassword(!changePassword);
            setFeedback("");
          }}
        >
          {changePassword ? "Voltar para o acesso" : "Primeiro acesso? Trocar senha provisória"}
        </Button>
        {feedback && (
          <p className="notice notice-info" role="status">
            {feedback}
          </p>
        )}
      </form>
    </main>
  );
}
