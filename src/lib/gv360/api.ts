const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001/api';
const TOKEN_KEY = 'gv360_token';

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(Array.isArray(err.message) ? err.message.join(', ') : err.message);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export interface AuthUser {
  id: number;
  nome: string;
  email: string;
  perfil: 'GESTAO' | 'GERENTE_CONTAS' | 'EQUIPE_OPERACIONAL' | 'CLIENTE';
  senhaProvisoria: boolean;
  clienteId?: number | null;
  googleEmail?: string | null;
  avatarUrl?: string | null;
}

export const gv360Api = {
  auth: {
    register: (body: {
      nome: string;
      email: string;
      senha: string;
      perfil?: AuthUser['perfil'];
    }) =>
      apiRequest<{ accessToken: string; usuario: AuthUser }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    login: (email: string, senha: string) =>
      apiRequest<{ accessToken: string; usuario: AuthUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, senha }),
      }),
    me: () => apiRequest<AuthUser>('/auth/me'),
    trocarSenha: (senhaAtual: string, novaSenha: string) =>
      apiRequest<{ mensagem: string }>('/auth/trocar-senha', {
        method: 'POST',
        body: JSON.stringify({ senhaAtual, novaSenha }),
      }),
    googleLoginUrl: () => `${API_BASE}/auth/google`,
    googleLinkUrl: () => {
      const token = getAuthToken();
      return `${API_BASE}/auth/google${token ? `?linkToken=${encodeURIComponent(token)}` : ''}`;
    },
    desvincularGoogle: () =>
      apiRequest<{ mensagem: string }>('/auth/google/desvincular', { method: 'DELETE' }),
  },
  clientes: {
    listar: (params = '') => apiRequest<{ itens: any[]; total: number }>(`/clientes${params}`),
    criar: (body: unknown) =>
      apiRequest('/clientes', { method: 'POST', body: JSON.stringify(body) }),
    alterar: (id: number, body: unknown) =>
      apiRequest(`/clientes/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    inativar: (id: number) => apiRequest(`/clientes/${id}`, { method: 'DELETE' }),
  },
  projetos: {
    listar: (params = '') => apiRequest<any>(`/projetos${params}`),
    criar: (body: unknown) =>
      apiRequest('/projetos', { method: 'POST', body: JSON.stringify(body) }),
    alterar: (id: number, body: unknown) =>
      apiRequest(`/projetos/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    excluir: (id: number) => apiRequest(`/projetos/${id}`, { method: 'DELETE' }),
  },
  contratos: {
    listar: (params = '') => apiRequest<any[]>(`/contratos${params}`),
    criar: (formData: FormData) =>
      apiRequest('/contratos', { method: 'POST', body: formData }),
  },
  campanhas: {
    listar: (params = '') => apiRequest<any[]>(`/campanhas${params}`),
    criar: (body: unknown) =>
      apiRequest('/campanhas', { method: 'POST', body: JSON.stringify(body) }),
    alterar: (id: number, body: unknown) =>
      apiRequest(`/campanhas/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  },
  demandas: {
    listar: () => apiRequest<any[]>('/demandas'),
    equipe: () => apiRequest<{ id: number; nome: string; email: string; perfil: string }[]>('/demandas/equipe'),
    servicosDisponiveis: () =>
      apiRequest<{ temContratoVigente: boolean; servicos: string[] }>(
        '/demandas/servicos-disponiveis',
      ),
    solicitar: (formData: FormData) =>
      apiRequest('/demandas', { method: 'POST', body: formData }),
    aceitar: (id: number, body: unknown) =>
      apiRequest(`/demandas/${id}/aceitar`, { method: 'POST', body: JSON.stringify(body) }),
    aguardarCliente: (id: number, informacoesFaltantes: string) =>
      apiRequest(`/demandas/${id}/aguardar-cliente`, {
        method: 'POST',
        body: JSON.stringify({ informacoesFaltantes }),
      }),
    atribuirTarefa: (id: number, body: unknown) =>
      apiRequest(`/demandas/${id}/tarefas`, { method: 'POST', body: JSON.stringify(body) }),
    concluirTriagem: (id: number) =>
      apiRequest(`/demandas/${id}/concluir-triagem`, { method: 'POST' }),
  },
  tarefas: {
    minhas: () => apiRequest<any[]>('/tarefas/minhas'),
    iniciar: (id: number) => apiRequest(`/tarefas/${id}/iniciar`, { method: 'POST' }),
    anexarEntrega: (id: number, formData: FormData) =>
      apiRequest(`/tarefas/${id}/entregas`, { method: 'POST', body: formData }),
    registrarHoras: (id: number, body: { horas: number; descricao?: string }) =>
      apiRequest(`/tarefas/${id}/horas`, { method: 'POST', body: JSON.stringify(body) }),
    enviarParaAprovacao: (id: number) =>
      apiRequest(`/tarefas/${id}/enviar-aprovacao`, { method: 'POST' }),
  },
  entregas: {
    pendentes: () => apiRequest<any[]>('/entregas/pendentes'),
    aprovar: (idTarefa: number) =>
      apiRequest(`/entregas/${idTarefa}/aprovar`, { method: 'POST' }),
    solicitarAjuste: (idTarefa: number, formData: FormData) =>
      apiRequest(`/entregas/${idTarefa}/solicitar-ajuste`, {
        method: 'POST',
        body: formData,
      }),
  },
  metricas: {
    importar: (body: { idsClientes: number[]; inicio: string; fim: string }) =>
      apiRequest('/metricas/importar', { method: 'POST', body: JSON.stringify(body) }),
  },
  dashboard: {
    consultar: (params = '') => apiRequest<any>(`/dashboard${params}`),
    detalharCampanha: (id: number, params = '') =>
      apiRequest<any>(`/dashboard/campanhas/${id}${params}`),
  },
  notificacoes: {
    listar: () => apiRequest<any[]>('/notificacoes'),
  },
};
