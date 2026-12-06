import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  type Campaign,
  type Client,
  type Contract,
  type Demand,
  type Project,
  type Task,
} from '@/lib/gv360/data';
import { getAuthToken, gv360Api, setAuthToken, type AuthUser } from '@/lib/gv360/api';
import { type Role } from '@/lib/gv360/rules';

const PERFIL_TO_ROLE: Record<AuthUser['perfil'], Role> = {
  GESTAO: 'Gestão / Diretoria',
  GERENTE_CONTAS: 'Gerente de Contas',
  EQUIPE_OPERACIONAL: 'Equipe Operacional',
  CLIENTE: 'Cliente GV360',
};

const LABEL_MAP: Record<string, string> = {
  ATIVO: 'Ativo',
  INATIVO: 'Inativo',
  LOJA: 'Loja',
  CLINICA: 'Clínica',
  PRESTADOR_SERVICO: 'Prestador de serviço',
  OUTRO: 'Outro',
  PLANEJADO: 'Planejado',
  EM_ANDAMENTO: 'Em andamento',
  PAUSADO: 'Pausado',
  CONCLUIDO: 'Concluído',
  CANCELADO: 'Cancelado',
  VIGENTE: 'Vigente',
  A_VENCER: 'A vencer',
  ENCERRADO: 'Encerrado',
  GOOGLE_ADS: 'Google Ads',
  META_ADS: 'Meta Ads',
  OUTRA: 'Outra',
  ATIVA: 'Ativa',
  PAUSADA: 'Pausada',
  ENCERRADA: 'Encerrada',
  TRAFEGO: 'Tráfego',
  LEADS: 'Leads',
  CONVERSOES: 'Conversões',
  RECONHECIMENTO_MARCA: 'Reconhecimento de marca',
  BAIXA: 'Baixa',
  MEDIA: 'Média',
  ALTA: 'Alta',
  URGENTE: 'Urgente',
  AGUARDANDO_TRIAGEM: 'Aguardando triagem',
  AGUARDANDO_CLIENTE: 'Aguardando cliente',
  RECUSADA: 'Recusada',
  EM_EXECUCAO: 'Em execução',
  CONCLUIDA: 'Concluída',
  A_FAZER: 'A fazer',
  EM_APROVACAO: 'Em aprovação',
  AJUSTE_SOLICITADO: 'Ajuste solicitado',
  GOOGLE_MEU_NEGOCIO: 'Google Meu Negócio',
  SEO_LOCAL: 'SEO local',
  SITE_LANDING_PAGE: 'Site / Landing page',
  REDES_SOCIAIS: 'Redes sociais',
  TRAFEGO_PAGO: 'Tráfego pago',
  TOUR_VIRTUAL_360: 'Tour virtual 360°',
  QR_CODE_AVALIACOES: 'QR Code de avaliações',
  SOLICITACAO_ORCAMENTO: 'Solicitação de orçamento',
};

const label = (val?: string | null) => (val ? (LABEL_MAP[val] ?? val) : '');
const isoDate = (val?: string | null) => (val ? String(val).slice(0, 10) : '');

function useStoreValue() {
  const [role, setRole] = useState<Role>('Gestão / Diretoria');
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [apiOnline, setApiOnline] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [demands, setDemands] = useState<Demand[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [synced, setSynced] = useState('Aguardando sincronização');
  const [notifications, setNotifications] = useState<{ id: number; tipo: string; mensagem: string; dataHora: string }[]>([]);
  const [notificationsRead, setNotificationsRead] = useState(false);
  const [search, setSearch] = useState('');

  const refreshFromApi = useCallback(async () => {
    const token = getAuthToken();
    if (!token) return;

    try {
      const me = await gv360Api.auth.me();
      setAuthUser(me);
      setRole(PERFIL_TO_ROLE[me.perfil]);
      setApiOnline(true);

      const [cliRes, projRes, contRes, campRes, demRes, tarRes, notifRes] = await Promise.allSettled([
        gv360Api.clientes.listar(),
        gv360Api.projetos.listar(),
        gv360Api.contratos.listar(),
        me.perfil === 'CLIENTE' ? Promise.resolve([]) : gv360Api.campanhas.listar(),
        gv360Api.demandas.listar(),
        me.perfil === 'CLIENTE' ? gv360Api.entregas.pendentes() : gv360Api.tarefas.minhas(),
        gv360Api.notificacoes.listar(),
      ]);

      if (notifRes.status === 'fulfilled' && Array.isArray(notifRes.value)) {
        setNotifications(notifRes.value);
      }

      if (cliRes.status === 'fulfilled' && Array.isArray(cliRes.value?.itens)) {
        const tones = ['mint', 'lavender', 'peach', 'rose', 'sky'];
        setClients(
          cliRes.value.itens.map((c: any, idx: number) => {
            const name = c.nomeFantasia || c.razaoSocial;
            const initials = name
              .split(/\s+/)
              .slice(0, 2)
              .map((w: string) => w[0]?.toUpperCase() ?? '')
              .join('');
            return {
              id: c.id,
              name,
              legal: c.razaoSocial,
              cnpj: c.cnpj,
              segment: label(c.segmento),
              contact: c.nomeContato,
              email: c.emailContato,
              phone: c.telefone,
              address: c.endereco ?? '',
              plan: c.planoContratado,
              manager: c.gerenteResponsavel?.nome ?? '',
              status: label(c.status),
              created: isoDate(c.dataCadastro),
              initials,
              tone: tones[idx % tones.length],
            };
          }),
        );
      }

      if (projRes.status === 'fulfilled' && Array.isArray(projRes.value)) {
        setProjects(
          projRes.value.map((p: any) => {
            const allTasks = (p.demandas ?? []).flatMap((d: any) => d.tarefas ?? []);
            const doneTasks = allTasks.filter((t: any) => t.status === 'CONCLUIDO').length;
            const progress = allTasks.length > 0 ? Math.round((doneTasks / allTasks.length) * 100) : 0;
            return {
              id: p.id,
              clientId: p.clienteId,
              name: p.nome,
              service: label(p.tipoServico),
              owner: p.responsavel?.nome ?? '',
              status: label(p.status),
              start: isoDate(p.dataInicio),
              end: isoDate(p.dataPrevistaTermino),
              budget: Number(p.orcamento ?? 0),
              progress,
            };
          }),
        );
      }

      if (contRes.status === 'fulfilled' && Array.isArray(contRes.value)) {
        setContracts(
          contRes.value.map((c: any) => ({
            id: c.id,
            clientId: c.clienteId,
            number: c.numero,
            status: label(c.status),
            services: (c.servicosContratados ?? []).map((s: string) => label(s)),
            value: Number(c.valorMensal ?? 0),
            hours: Number(c.horasMensais ?? 0),
            used: Number(c.horasConsumidasMes ?? 0),
            start: isoDate(c.dataInicio),
            end: isoDate(c.dataTermino),
            renewal: Boolean(c.renovacaoAutomatica),
            notice: Number(c.diasAvisoRenovacao ?? 30),
            history: (c.historico ?? []).map((h: any) => `${h.campo}: ${h.valorAnterior} → ${h.valorNovo}`),
            pdf: c.arquivoPdf ?? '',
          })),
        );
      }

      if (campRes.status === 'fulfilled' && Array.isArray(campRes.value)) {
        setCampaigns(
          campRes.value.map((c: any) => ({
            id: c.id,
            clientId: c.projeto?.cliente?.id ?? 0,
            projectId: c.projetoId,
            name: c.nome,
            platform: label(c.plataforma),
            externalId: c.idExterno ?? '',
            objective: label(c.objetivo),
            budget: Number(c.orcamentoPrevisto ?? 0),
            status: label(c.status),
            start: isoDate(c.dataInicio),
            end: isoDate(c.dataTermino),
            imported: Boolean(c.ultimaSincronizacao),
            impressions: 0,
            clicks: 0,
            conversions: 0,
            roas: 0,
            spend: 0,
          })),
        );
      }

      if (demRes.status === 'fulfilled' && Array.isArray(demRes.value)) {
        setDemands(
          demRes.value.map((d: any) => ({
            id: d.id,
            protocol: d.protocolo,
            clientId: d.clienteId,
            projectId: d.projetoId ?? 0,
            title: d.titulo,
            description: d.descricao,
            service: label(d.tipoServico),
            priority: label(d.prioridade),
            desired: isoDate(d.dataDesejada),
            due: isoDate(d.prazoFinal ?? d.dataDesejada),
            status: label(d.status),
            created: isoDate(d.dataSolicitacao),
            files: (d.anexos ?? []).map((a: any) => a.nomeArquivo),
            history: (d.historico ?? []).map((h: any) => h.evento),
          })),
        );
      }

      if (tarRes.status === 'fulfilled' && Array.isArray(tarRes.value)) {
        setTasks(
          tarRes.value.map((t: any) => ({
            id: t.id,
            demandId: t.demandaId,
            projectId: t.demanda?.projeto?.id ?? 0,
            title: t.titulo,
            owner: t.responsavel?.nome ?? '',
            status: label(t.status),
            due: isoDate(t.prazo),
            estimate: Number(t.estimativaHoras ?? 0),
            hours: (t.registrosHoras ?? []).reduce((s: number, r: any) => s + Number(r.horas ?? 0), 0),
            daily: 0,
            versions: (t.versoes ?? []).map((v: any) => ({
              name: v.arquivos?.[0]?.nomeArquivo ?? `versao_v${v.numero}`,
              version: v.numero,
              date: isoDate(v.dataEnvio).split('-').reverse().join('/'),
            })),
            rounds: (t.ajustes ?? []).length,
            comments: (t.ajustes ?? []).map((a: any) => a.comentario),
          })),
        );
      }

      const now = new Date();
      setSynced(
        `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
      );
    } catch {
      setApiOnline(false);
    }
  }, []);

  useEffect(() => {
    void refreshFromApi();
  }, [refreshFromApi]);

  const logout = useCallback(() => {
    setAuthToken(null);
    setAuthUser(null);
    setApiOnline(false);
    setClients([]);
    setProjects([]);
    setContracts([]);
    setCampaigns([]);
    setDemands([]);
    setTasks([]);
    setNotifications([]);
  }, []);

  return {
    role,
    setRole,
    authUser,
    apiOnline,
    refreshFromApi,
    logout,
    clients,
    setClients,
    projects,
    setProjects,
    contracts,
    setContracts,
    campaigns,
    setCampaigns,
    demands,
    setDemands,
    tasks,
    setTasks,
    notifications,
    synced,
    setSynced,
    notificationsRead,
    setNotificationsRead,
    search,
    setSearch,
  };
}

const StoreContext = createContext<ReturnType<typeof useStoreValue> | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue();
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error('GV360 store unavailable');
  return value;
}
