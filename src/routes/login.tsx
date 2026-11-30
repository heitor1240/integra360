import { useState, type FormEvent } from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Brand } from '@/components/gv360/shell';
import { gv360Api, setAuthToken } from '@/lib/gv360/api';

export const Route = createFileRoute('/login')({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('gessica@gv360.com.br');
  const [senha, setSenha] = useState('Gv360@2026');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro('');
    setCarregando(true);
    try {
      const res = await gv360Api.auth.login(email, senha);
      setAuthToken(res.accessToken);
      navigate({ to: '/' });
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Falha ao autenticar.');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#fcfbf8] p-4">
      <div className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-sm">
        <div className="mb-6 flex justify-center">
          <Brand />
        </div>
        <h1 className="mb-1 text-xl font-semibold text-slate-900">Entrar na plataforma</h1>
        <p className="mb-6 text-sm text-slate-500">
          Acesse com seu e-mail corporativo ou do Portal do Cliente.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="senha">Senha</Label>
            <Input
              id="senha"
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
            />
          </div>

          {erro && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{erro}</p>
          )}

          <Button type="submit" className="w-full" disabled={carregando}>
            {carregando ? 'Entrando...' : 'Entrar'}
          </Button>
        </form>

        <div className="mt-6 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          <strong>Contas de demonstração (senha: Gv360@2026):</strong>
          <ul className="mt-1 space-y-0.5">
            <li>Gestão: gessica@gv360.com.br</li>
            <li>Gerente de Contas: ana@gv360.com.br</li>
            <li>Equipe Operacional: juliana@gv360.com.br</li>
            <li>Cliente: mariana@vidaplena.com.br</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
