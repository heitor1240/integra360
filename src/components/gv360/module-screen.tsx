import { useMemo, useState, type FormEvent } from "react";
import { Check, Clock3, FilePlus2, Plus, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  addBusinessDays,
  canDeactivate,
  canSubmitApproval,
  canSeeFinance,
  hoursTone,
  isManagement,
  requestServices,
  validateFile,
  validateHours,
} from "@/lib/gv360/rules";
import {
  TODAY,
  dateLabel,
  money,
  services,
  type Client,
  type Demand,
  type Project,
  type Task,
} from "@/lib/gv360/data";
import { gv360Api } from "@/lib/gv360/api";

const SEGMENTO_ENUM: Record<string, string> = {
  Loja: "LOJA",
  Clínica: "CLINICA",
  "Prestador de serviço": "PRESTADOR_SERVICO",
  Outro: "OUTRO",
};
const SERVICO_ENUM: Record<string, string> = {
  "Google Meu Negócio": "GOOGLE_MEU_NEGOCIO",
  "SEO local": "SEO_LOCAL",
  "Site / Landing page": "SITE_LANDING_PAGE",
  "Redes sociais": "REDES_SOCIAIS",
  "Tráfego pago": "TRAFEGO_PAGO",
  "Tour virtual 360°": "TOUR_VIRTUAL_360",
  "QR Code de avaliações": "QR_CODE_AVALIACOES",
  "Solicitação de orçamento": "SOLICITACAO_ORCAMENTO",
};
const PRIORIDADE_ENUM: Record<string, string> = {
  Baixa: "BAIXA",
  Média: "MEDIA",
  Alta: "ALTA",
  Urgente: "URGENTE",
};
import { useStore } from "./store";
import { Field, SearchField, SectionHeading, Select, Status } from "./shared";
import { Shell } from "./shell";

type ModuleId =
  | "clientes"
  | "projetos"
  | "demandas"
  | "tarefas"
  | "aprovacoes"
  | "contratos"
  | "campanhas"
  | "importacao"
  | "contato";

const headings: Record<ModuleId, { title: string; subtitle: string }> = {
  clientes: {
    title: "Clientes",
    subtitle: "Relacionamento e cadastro das empresas atendidas pela GV360.",
  },
  projetos: {
    title: "Projetos",
    subtitle: "Acompanhe etapas, responsáveis e prazos dos projetos.",
  },
  demandas: { title: "Demandas", subtitle: "Solicitações, triagem e histórico de atendimento." },
  tarefas: { title: "Tarefas", subtitle: "Execução operacional, entregas e apontamento de horas." },
  aprovacoes: {
    title: "Aprovações",
    subtitle: "Revise as entregas enviadas pela equipe operacional.",
  },
  contratos: { title: "Contratos", subtitle: "Serviços, vigência e utilização do contrato." },
  campanhas: { title: "Campanhas", subtitle: "Campanhas vinculadas aos projetos dos clientes." },
  importacao: {
    title: "Importar métricas",
    subtitle: "Atualize os resultados das plataformas de mídia.",
  },
  contato: {
    title: "Meu contato",
    subtitle: "Atualize os dados do contato principal da sua empresa.",
  },
};

function ClientCard({ client, onSelect }: { client: Client; onSelect: () => void }) {
  return (
    <article className="module-card">
      <header>
        <div>
          <h3>{client.name}</h3>
          <p>{client.legal}</p>
        </div>
        <Status value={client.status} />
      </header>
      <div className="card-metrics">
        <div>
          <small>CNPJ</small>
          <strong>{client.cnpj}</strong>
        </div>
        <div>
          <small>Gerente</small>
          <strong>{client.manager}</strong>
        </div>
      </div>
      <p>
        {client.contact} · {client.email}
      </p>
      <footer>
        <span>
          {client.plan} · {client.segment}
        </span>
        <Button variant="outline" onClick={onSelect}>
          Ver cadastro
        </Button>
      </footer>
    </article>
  );
}

function ProjectCard({ project }: { project: Project }) {
  const store = useStore();
  const client = store.clients.find((item) => item.id === project.clientId);
  return (
    <article className="project-card">
      <Status value={project.status} />
      <h3>{project.name}</h3>
      <p>
        {client?.name} · {project.service}
      </p>
      <div className="progress-track">
        <progress
          value={project.progress}
          max={100}
          aria-label={`Progresso ${project.progress}%`}
        />
      </div>
      <footer>
        <span>{project.owner}</span>
        <span>Prazo {dateLabel(project.end)}</span>
      </footer>
    </article>
  );
}

function DemandCard({
  demand,
  onAction,
  onAccept,
}: {
  demand: Demand;
  onAction?: (() => void) | undefined;
  onAccept?: (() => void) | undefined;
}) {
  const store = useStore();
  const client = store.clients.find((item) => item.id === demand.clientId);
  return (
    <article className="module-card">
      <header>
        <div>
          <h3>{demand.title}</h3>
          <p>
            {demand.protocol} · {client?.name}
          </p>
        </div>
        <Status value={demand.status} />
      </header>
      <p>{demand.description}</p>
      <div className="card-metrics">
        <div>
          <small>Prioridade</small>
          <strong>{demand.priority}</strong>
        </div>
        <div>
          <small>Data desejada</small>
          <strong>{dateLabel(demand.desired)}</strong>
        </div>
      </div>
      <ol className="history">
        {demand.history.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>
      {(onAction || onAccept) && (
        <footer>
          {onAccept && <Button onClick={onAccept}>Aceitar demanda</Button>}
          {onAction && (
            <Button variant="outline" onClick={onAction}>
              Solicitar informações
            </Button>
          )}
        </footer>
      )}
    </article>
  );
}

function TaskCard({ task }: { task: Task }) {
  const store = useStore();
  const [hours, setHours] = useState("");
  const [message, setMessage] = useState("");
  const demand = store.demands.find((item) => item.id === task.demandId);
  const dueInDays =
    (new Date(task.due + "T12:00:00").getTime() - new Date(TODAY + "T12:00:00").getTime()) /
    86_400_000;
  const update = (patch: Partial<Task>) =>
    store.setTasks((items) =>
      items.map((item) => (item.id === task.id ? { ...item, ...patch } : item)),
    );
  const attach = async (file?: File) => {
    if (!file) return;
    const error = validateFile(file, "delivery");
    if (error) {
      setMessage(error);
      return;
    }
    if (task.versions.length >= 100) {
      setMessage("Limite de 100 versões atingido.");
      return;
    }
    if (store.apiOnline) {
      try {
        const fd = new FormData();
        fd.append("descricao", `Entrega ${file.name}`);
        fd.append("arquivos", file);
        await gv360Api.tarefas.anexarEntrega(task.id, fd);
        await store.refreshFromApi();
        setMessage("Nova versão enviada para o servidor.");
        return;
      } catch (err) {
        setMessage(err instanceof Error ? err.message : "Erro ao anexar entrega.");
        return;
      }
    }
    const version = task.versions.length + 1;
    update({
      versions: [
        ...task.versions,
        { name: file.name, version, date: new Date().toLocaleDateString("pt-BR") },
      ],
    });
    setMessage(`Versão v${version} anexada.`);
  };
  const registerHours = async () => {
    const value = Number(hours);
    const error = validateHours(value, task.daily);
    if (error) {
      setMessage(error);
      return;
    }
    if (store.apiOnline) {
      try {
        await gv360Api.tarefas.registrarHoras(task.id, { horas: value, descricao: "Registro de horas" });
        await store.refreshFromApi();
        setHours("");
        setMessage("Horas registradas no servidor.");
        return;
      } catch (err) {
        setMessage(err instanceof Error ? err.message : "Erro ao registrar horas.");
        return;
      }
    }
    update({ hours: task.hours + value, daily: task.daily + value });
    setHours("");
    setMessage("Horas registradas.");
  };
  const submitForApproval = async () => {
    if (!canSubmitApproval(task.versions.length)) {
      setMessage("Anexe ao menos um arquivo antes de enviar.");
      return;
    }
    if (store.apiOnline) {
      try {
        await gv360Api.tarefas.enviarParaAprovacao(task.id);
        await store.refreshFromApi();
        setMessage("Entrega enviada para aprovação.");
        return;
      } catch (err) {
        setMessage(err instanceof Error ? err.message : "Erro ao enviar para aprovação.");
        return;
      }
    }
    update({ status: "Em aprovação" });
    setMessage("Entrega enviada para aprovação.");
  };
  return (
    <article className="module-card">
      <header>
        <div>
          <h3>{task.title}</h3>
          <p>
            {demand?.protocol} · {task.owner}
          </p>
        </div>
        <Status value={task.status} />
      </header>
      <div className="card-metrics">
        <div>
          <small>Prazo</small>
          <strong>{dateLabel(task.due)}</strong>
        </div>
        <div>
          <small>Horas</small>
          <strong>
            {task.hours}h / {task.estimate}h
          </strong>
        </div>
      </div>
      <div className="service-tags">
        {task.versions.map((version) => (
          <span key={version.version}>
            v{version.version} · {version.name}
          </span>
        ))}
      </div>
      <div className="module-toolbar">
        {task.status === "A fazer" && (
          <Button onClick={() => update({ status: "Em andamento" })}>Iniciar execução</Button>
        )}
        <label className="button-like">
          <Upload size={14} />
          Anexar versão
          <input
            type="file"
            className="visually-hidden"
            onChange={(event) => attach(event.target.files?.[0])}
          />
        </label>
        <input
          aria-label="Horas trabalhadas"
          type="number"
          min="0.1"
          max="24"
          step="0.25"
          value={hours}
          onChange={(event) => setHours(event.target.value)}
          placeholder="Horas"
        />
        <Button variant="outline" onClick={registerHours}>
          Registrar horas
        </Button>
        <Button variant="outline" onClick={submitForApproval}>
          Enviar aprovação
        </Button>
      </div>
      {message && (
        <p className="notice notice-info" role="status">
          {message}
        </p>
      )}
      {dueInDays >= 0 && dueInDays <= 2 && (
        <p className="notice" role="status">
          Prazo próximo: esta tarefa vence nos próximos 2 dias.
        </p>
      )}
    </article>
  );
}

export function ModuleScreen({
  module,
  initialStatus,
}: {
  module: ModuleId;
  initialStatus?: string | undefined;
}) {
  const store = useStore();
  const { title, subtitle } = headings[module];
  const [search, setSearch] = useState("");
  const [view, setView] = useState("Kanban");
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [filterStatus, setFilterStatus] = useState(initialStatus ?? "Todos");
  const clientPortal = store.role === "Cliente GV360";
  const visibleClientId = clientPortal
    ? (store.authUser?.clienteId ?? store.clients[0]?.id)
    : undefined;
  const matchedClients = useMemo(
    () =>
      store.clients.filter(
        (client) =>
          (!visibleClientId || client.id === visibleClientId) &&
          `${client.name} ${client.legal} ${client.cnpj}`
            .toLowerCase()
            .includes(search.toLowerCase()) &&
          (filterStatus === "Todos" || client.status === filterStatus),
      ),
    [store.clients, search, filterStatus, visibleClientId],
  );
  const visibleProjects = store.projects.filter(
    (project) => !visibleClientId || project.clientId === visibleClientId,
  );
  const visibleDemands = store.demands
    .filter((demand) => {
      if (visibleClientId) return demand.clientId === visibleClientId;
      if (store.role === "Equipe Operacional") {
        return store.tasks.some(
          (task) =>
            task.demandId === demand.id &&
            (!store.authUser || task.owner === store.authUser.nome),
        );
      }
      return true;
    })
    .sort((a, b) => {
      const priority = { Urgente: 0, Alta: 1, Média: 2, Baixa: 3 } as Record<string, number>;
      return (
        (priority[a.priority] ?? 4) - (priority[b.priority] ?? 4) ||
        a.created.localeCompare(b.created)
      );
    });
  const visibleContracts = store.contracts.filter(
    (contract) => !visibleClientId || contract.clientId === visibleClientId,
  );
  const visibleCampaigns = store.campaigns.filter(
    (campaign) => !visibleClientId || campaign.clientId === visibleClientId,
  );

  const createDemand = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const client = store.clients.find(
      (item) => item.id === (visibleClientId ?? Number(form.get("clientId"))),
    );
    if (!client) {
      setFeedback("Selecione um cliente.");
      return;
    }
    const desiredDate = String(form.get("desired"));
    if (desiredDate < addBusinessDays(TODAY, 2)) {
      setFeedback("A data desejada deve respeitar o prazo mínimo de 2 dias úteis.");
      return;
    }
    const attachments = form
      .getAll("files")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);
    if (attachments.reduce((total, file) => total + file.size, 0) > 25 * 1024 * 1024) {
      setFeedback("O total dos anexos não pode ultrapassar 25 MB.");
      return;
    }
    const invalidAttachment = attachments
      .map((file) => validateFile(file, "request"))
      .find(Boolean);
    if (invalidAttachment) {
      setFeedback(invalidAttachment);
      return;
    }
    if (store.apiOnline) {
      try {
        const fd = new FormData();
        fd.append("clienteId", String(client.id));
        fd.append("titulo", String(form.get("title")));
        fd.append("descricao", String(form.get("description")));
        fd.append(
          "tipoServico",
          SERVICO_ENUM[String(form.get("service"))] ?? "SOLICITACAO_ORCAMENTO",
        );
        fd.append(
          "prioridade",
          PRIORIDADE_ENUM[String(form.get("priority"))] ?? "MEDIA",
        );
        fd.append("dataDesejada", desiredDate);
        for (const file of attachments) fd.append("arquivos", file);
        const created = (await gv360Api.demandas.solicitar(fd)) as { protocolo: string };
        await store.refreshFromApi();
        setShowForm(false);
        setFeedback(`Solicitação registrada. Protocolo ${created.protocolo}.`);
        return;
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : "Erro ao registrar demanda.");
        return;
      }
    }
    const protocol = `GV-${TODAY.slice(0, 4)}-${String(store.demands.length + 1).padStart(5, "0")}`;
    const demand: Demand = {
      id: Date.now(),
      protocol,
      clientId: client.id,
      projectId: visibleProjects[0]?.id ?? 0,
      title: String(form.get("title")),
      description: String(form.get("description")),
      service: String(form.get("service")),
      priority: String(form.get("priority")),
      desired: desiredDate,
      due: desiredDate,
      status: "Aguardando triagem",
      created: TODAY,
      files: attachments.map((file) => file.name),
      history: [`${dateLabel(TODAY)} · ${client.contact} solicitou a demanda`],
    };
    store.setDemands((items) => [demand, ...items]);
    setShowForm(false);
    setFeedback(`Solicitação registrada. Protocolo ${protocol}.`);
  };

  const updateTask = (taskId: number, patch: Partial<Task>) =>
    store.setTasks((items) =>
      items.map((task) => (task.id === taskId ? { ...task, ...patch } : task)),
    );

  const renderBody = () => {
    if (module === "clientes")
      return (
        <>
          <div className="module-toolbar">
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder="Razão social, nome fantasia ou CNPJ"
            />
            <Select
              label="Status do cliente"
              value={filterStatus}
              onChange={setFilterStatus}
              options={["Todos", "Ativo", "Inativo"]}
            />
            {!clientPortal && (
              <Button onClick={() => setShowForm(!showForm)}>
                <Plus size={14} />
                Novo cliente
              </Button>
            )}
          </div>
          {showForm && (
            <form
              className="module-card form-grid"
              onSubmit={async (event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                if (store.apiOnline) {
                  try {
                    const res = (await gv360Api.clientes.criar({
                      razaoSocial: String(form.get("legal")),
                      nomeFantasia: String(form.get("name")),
                      cnpj: String(form.get("cnpj")).replace(/\D/g, ""),
                      segmento: SEGMENTO_ENUM[String(form.get("segment"))] ?? "OUTRO",
                      emailContato: String(form.get("email")),
                      nomeContato: String(form.get("contact")),
                      telefone: String(form.get("phone")).replace(/\D/g, ""),
                      endereco: String(form.get("address")),
                      planoContratado: String(form.get("plan")),
                      gerenteResponsavelId: store.authUser?.id ?? 2,
                    })) as { acessoPortal?: { senhaProvisoria: string } };
                    await store.refreshFromApi();
                    setShowForm(false);
                    setFeedback(
                      `Cliente criado. Senha provisória do portal: ${res.acessoPortal?.senhaProvisoria ?? "enviada ao e-mail"}.`,
                    );
                    return;
                  } catch (err) {
                    setFeedback(err instanceof Error ? err.message : "Erro ao cadastrar cliente.");
                    return;
                  }
                }
                const client: Client = {
                  id: Date.now(),
                  name: String(form.get("name")),
                  legal: String(form.get("legal")),
                  cnpj: String(form.get("cnpj")),
                  segment: String(form.get("segment")),
                  contact: String(form.get("contact")),
                  email: String(form.get("email")),
                  phone: String(form.get("phone")),
                  address: String(form.get("address")),
                  plan: String(form.get("plan")),
                  manager: String(form.get("manager")),
                  status: "Ativo",
                  created: TODAY,
                  initials: String(form.get("name")).slice(0, 2).toUpperCase(),
                  tone: "mint",
                };
                store.setClients((items) => [client, ...items]);
                setShowForm(false);
                setFeedback(
                  "Cliente criado. Acesso ao portal gerado e senha provisória enviada ao e-mail de contato.",
                );
              }}
            >
              <Field label="Nome fantasia">
                <input name="name" required />
              </Field>
              <Field label="Razão social">
                <input name="legal" required />
              </Field>
              <Field label="CNPJ">
                <input name="cnpj" required />
              </Field>
              <Field label="Segmento">
                <select name="segment">
                  <option>LOJA</option>
                  <option>CLINICA</option>
                  <option>PRESTADOR_SERVICO</option>
                  <option>OUTRO</option>
                </select>
              </Field>
              <Field label="Contato principal">
                <input name="contact" required />
              </Field>
              <Field label="E-mail">
                <input name="email" type="email" required />
              </Field>
              <Field label="Telefone">
                <input name="phone" required />
              </Field>
              <Field label="Endereço">
                <input name="address" required />
              </Field>
              <Field label="Plano contratado">
                <input name="plan" required />
              </Field>
              <Field label="Gerente responsável">
                <input name="manager" required />
              </Field>
              <div className="form-actions full-span">
                <Button type="submit">Criar cliente</Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancelar
                </Button>
              </div>
            </form>
          )}
          <div className="module-card-grid">
            {matchedClients.map((client) => (
              <ClientCard
                key={client.id}
                client={client}
                onSelect={() => setSelectedClient(client)}
              />
            ))}
          </div>
          {selectedClient && (
            <section className="module-card client-detail">
              <header>
                <div>
                  <h2>{selectedClient.name}</h2>
                  <p>
                    {selectedClient.legal} · {selectedClient.cnpj}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Fechar cadastro"
                  onClick={() => setSelectedClient(null)}
                >
                  <X />
                </Button>
              </header>
              <div className="card-metrics">
                <div>
                  <small>Contato</small>
                  <strong>{selectedClient.contact}</strong>
                </div>
                <div>
                  <small>Cadastro</small>
                  <strong>{dateLabel(selectedClient.created)}</strong>
                </div>
                <div>
                  <small>Projetos</small>
                  <strong>
                    {visibleProjects.filter((item) => item.clientId === selectedClient.id).length}
                  </strong>
                </div>
                <div>
                  <small>Demandas abertas</small>
                  <strong>
                    {
                      store.demands.filter(
                        (item) =>
                          item.clientId === selectedClient.id && item.status !== "Concluída",
                      ).length
                    }
                  </strong>
                </div>
              </div>
              {!clientPortal && selectedClient.status === "Ativo" && (
                <Button
                  variant="outline"
                  disabled={
                    !canDeactivate(
                      store.contracts
                        .filter((item) => item.clientId === selectedClient.id)
                        .map((item) => item.status),
                    )
                  }
                  onClick={async () => {
                    if (store.apiOnline) {
                      try {
                        await gv360Api.clientes.inativar(selectedClient.id);
                        await store.refreshFromApi();
                        setFeedback("Cliente inativado.");
                      } catch (err) {
                        setFeedback(err instanceof Error ? err.message : "Erro ao inativar.");
                      }
                      return;
                    }
                    store.setClients((items) =>
                      items.map((item) =>
                        item.id === selectedClient.id ? { ...item, status: "Inativo" } : item,
                      ),
                    );
                  }}
                >
                  Inativar cliente
                </Button>
              )}
              {!clientPortal &&
                !canDeactivate(
                  store.contracts
                    .filter((item) => item.clientId === selectedClient.id)
                    .map((item) => item.status),
                ) && (
                  <p className="error-text">
                    Não é possível inativar enquanto houver contrato vigente ou a vencer.
                  </p>
                )}
            </section>
          )}
        </>
      );

    if (module === "projetos")
      return (
        <>
          <div className="module-toolbar">
            <Select
              label="Filtrar por status"
              value={filterStatus}
              onChange={setFilterStatus}
              options={["Todos", "Planejado", "Em andamento", "Pausado", "Concluído", "Cancelado"]}
            />
            <div className="segmented">
              {["Kanban", "Lista", "Calendário"].map((item) => (
                <Button
                  key={item}
                  variant={view === item ? "secondary" : "ghost"}
                  className={view === item ? "selected" : ""}
                  onClick={() => setView(item)}
                >
                  {item}
                </Button>
              ))}
            </div>
            {!clientPortal && (
              <Button onClick={() => setShowForm(!showForm)}>
                <Plus size={14} />
                Novo projeto
              </Button>
            )}
          </div>
          {showForm && !clientPortal && (
            <form
              className="module-card form-grid"
              onSubmit={async (event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                const cId = Number(form.get("clientId"));
                const nome = String(form.get("name"));
                const serv = String(form.get("service"));
                const start = String(form.get("start"));
                const end = String(form.get("end"));
                const budget = Number(form.get("budget") ?? 0);
                if (end < start) {
                  setFeedback("A data prevista de término deve ser igual ou posterior ao início.");
                  return;
                }
                if (store.apiOnline) {
                  try {
                    await gv360Api.projetos.criar({
                      nome,
                      clienteId: cId,
                      tipoServico: SERVICO_ENUM[serv] ?? "REDES_SOCIAIS",
                      dataInicio: start,
                      dataPrevistaTermino: end,
                      orcamento: budget,
                      responsavelId: store.authUser?.id ?? 1,
                    });
                    await store.refreshFromApi();
                    setShowForm(false);
                    setFeedback("Projeto criado com sucesso.");
                    return;
                  } catch (err) {
                    setFeedback(err instanceof Error ? err.message : "Erro ao criar projeto.");
                    return;
                  }
                }
                const novo: Project = {
                  id: Date.now(),
                  clientId: cId,
                  name: nome,
                  service: serv,
                  owner: store.authUser?.nome ?? "Gestão",
                  status: "Planejado",
                  start,
                  end,
                  budget,
                  progress: 0,
                };
                store.setProjects((items) => [novo, ...items]);
                setShowForm(false);
                setFeedback("Projeto criado.");
              }}
            >
              <Field label="Nome do projeto">
                <input name="name" required />
              </Field>
              <Field label="Cliente">
                <select name="clientId" required>
                  {store.clients
                    .filter((item) => item.status === "Ativo")
                    .map((item) => (
                      <option value={item.id} key={item.id}>
                        {item.name}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="Tipo de serviço">
                <select name="service">
                  {services.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <Field label="Orçamento (R$)">
                <input name="budget" type="number" min="0" step="100" defaultValue="3000" />
              </Field>
              <Field label="Data de início">
                <input name="start" type="date" defaultValue={TODAY} required />
              </Field>
              <Field label="Previsão de término">
                <input
                  name="end"
                  type="date"
                  defaultValue={addBusinessDays(TODAY, 15)}
                  required
                />
              </Field>
              <div className="form-actions full-span">
                <Button type="submit">Salvar projeto</Button>
              </div>
            </form>
          )}
          {feedback && (
            <p className="notice notice-info" role="status">
              {feedback}
            </p>
          )}
          {view === "Kanban" ? (
            <div className="kanban">
              {["Planejado", "Em andamento", "Pausado", "Concluído", "Cancelado"].map((status) => (
                <section className="kanban-column" key={status}>
                  <header>
                    {status}
                    <span>
                      {
                        visibleProjects.filter(
                          (project) =>
                            project.status === status &&
                            (filterStatus === "Todos" || project.status === filterStatus),
                        ).length
                      }
                    </span>
                  </header>
                  {visibleProjects
                    .filter(
                      (project) =>
                        project.status === status &&
                        (filterStatus === "Todos" || project.status === filterStatus),
                    )
                    .map((project) => (
                      <ProjectCard key={project.id} project={project} />
                    ))}
                </section>
              ))}
            </div>
          ) : view === "Lista" ? (
            <div className="module-card-grid">
              {visibleProjects
                .filter((project) => filterStatus === "Todos" || project.status === filterStatus)
                .map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
            </div>
          ) : (
            <div className="calendar-grid">
              {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((day) => (
                <div className="calendar-weekday" key={day}>
                  {day}
                </div>
              ))}
              {Array.from({ length: 35 }, (_, index) => (
                <div className="calendar-day" key={index}>
                  <span>{index < 30 ? index + 1 : ""}</span>
                    {visibleProjects
                      .filter(
                        (project) =>
                          project.end.startsWith(TODAY.slice(0, 7)) &&
                          Number(project.end.slice(-2)) === index + 1,
                      )
                    .map((project) => (
                      <p key={project.id}>{project.name}</p>
                    ))}
                </div>
              ))}
            </div>
          )}
        </>
      );

    if (module === "demandas")
      return (
        <>
          <div className="module-toolbar">
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder="Buscar por protocolo ou título"
            />
            <Button onClick={() => setShowForm(!showForm)}>
              <Plus size={14} />
              Solicitar demanda
            </Button>
          </div>
          {showForm && (
            <form className="module-card form-grid" onSubmit={createDemand}>
              {!clientPortal && (
                <Field label="Cliente">
                  <select name="clientId">
                    {store.clients
                      .filter((item) => item.status === "Ativo")
                      .map((item) => (
                        <option value={item.id} key={item.id}>
                          {item.name}
                        </option>
                      ))}
                  </select>
                </Field>
              )}
              <Field label="Tipo de serviço">
                <select name="service">
                  {requestServices(
                    visibleContracts.some((item) => item.status === "Vigente"),
                    visibleContracts.flatMap((item) => item.services),
                  ).map((service) => (
                    <option key={service}>{service}</option>
                  ))}
                </select>
              </Field>
              <Field label="Título">
                <input name="title" required />
              </Field>
              <Field label="Prioridade">
                <select name="priority">
                  <option>Baixa</option>
                  <option>Média</option>
                  <option>Alta</option>
                  <option>Urgente</option>
                </select>
              </Field>
              <Field
                label="Data desejada"
                hint="A data deve respeitar o prazo mínimo de 2 dias úteis."
              >
                <input name="desired" type="date" min={addBusinessDays(TODAY, 2)} required />
              </Field>
              <Field label="Descrição">
                <textarea name="description" required />
              </Field>
              <Field label="Anexos (PDF, JPG, PNG, DOCX ou ZIP; total até 25 MB)">
                <input name="files" type="file" accept=".pdf,.jpg,.png,.docx,.zip" multiple />
              </Field>
              <div className="form-actions full-span">
                <Button type="submit">Enviar solicitação</Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancelar
                </Button>
              </div>
            </form>
          )}
          {feedback && (
            <p className="notice notice-success" role="status">
              {feedback}
            </p>
          )}
          <div className="module-card-grid">
            {visibleDemands
              .filter((item) =>
                `${item.protocol} ${item.title}`.toLowerCase().includes(search.toLowerCase()),
              )
              .map((demand) => (
                <DemandCard
                  key={demand.id}
                  demand={demand}
                  onAction={
                    isManagement(store.role) && demand.status === "Aguardando triagem"
                      ? async () => {
                          if (store.apiOnline) {
                            try {
                              await gv360Api.demandas.aguardarCliente(
                                demand.id,
                                "Gerente solicitou informações complementares.",
                              );
                              await store.refreshFromApi();
                              setFeedback("Status atualizado para Aguardando cliente.");
                            } catch (err) {
                              setFeedback(
                                err instanceof Error ? err.message : "Erro ao atualizar demanda.",
                              );
                            }
                            return;
                          }
                          store.setDemands((items) =>
                            items.map((item) =>
                              item.id === demand.id
                                ? {
                                    ...item,
                                    status: "Aguardando cliente",
                                    history: [
                                      ...item.history,
                                      `${dateLabel(TODAY)} · Gerente solicitou informações`,
                                    ],
                                  }
                                : item,
                            ),
                          );
                        }
                      : undefined
                  }
                  onAccept={
                    isManagement(store.role) && demand.status === "Aguardando triagem"
                      ? async () => {
                          const project = store.projects.find(
                            (item) =>
                              item.clientId === demand.clientId &&
                              (item.status === "Em andamento" || item.status === "Planejado"),
                          );
                          if (!project) {
                            setFeedback("Não há projeto ativo/planejado para vincular esta demanda.");
                            return;
                          }
                          if (store.apiOnline) {
                            try {
                              const equipe = await gv360Api.demandas.equipe();
                              const responsavelId = equipe[0]?.id ?? store.authUser?.id ?? 1;
                              await gv360Api.demandas.aceitar(demand.id, {
                                projetoId: project.id,
                                prazoFinal: demand.due,
                              });
                              await gv360Api.demandas.atribuirTarefa(demand.id, {
                                titulo: demand.title,
                                descricao: demand.description,
                                responsavelId,
                                prazo: demand.due,
                                estimativaHoras: 2,
                              });
                              await gv360Api.demandas.concluirTriagem(demand.id);
                              await store.refreshFromApi();
                              setFeedback("Demanda aceita e tarefa criada para a equipe operacional.");
                            } catch (err) {
                              setFeedback(
                                err instanceof Error ? err.message : "Erro ao aceitar demanda.",
                              );
                            }
                            return;
                          }
                          const task: Task = {
                            id: Date.now(),
                            demandId: demand.id,
                            projectId: project.id,
                            title: demand.title,
                            owner: "Juliana Ribeiro",
                            status: "A fazer",
                            due: demand.due,
                            estimate: 2,
                            hours: 0,
                            daily: 0,
                            versions: [],
                            rounds: 0,
                            comments: [],
                          };
                          store.setTasks((items) => [...items, task]);
                          store.setDemands((items) =>
                            items.map((item) =>
                              item.id === demand.id
                                ? {
                                    ...item,
                                    projectId: project.id,
                                    status: "Em execução",
                                    history: [
                                      ...item.history,
                                      `${dateLabel(TODAY)} · Gerente aceitou e vinculou ao projeto ${project.name}`,
                                    ],
                                  }
                                : item,
                            ),
                          );
                          setFeedback("Demanda aceita e tarefa criada para a equipe operacional.");
                        }
                      : undefined
                  }
                />
              ))}
          </div>
        </>
      );

    if (module === "tarefas") {
      const tasks = store.tasks.filter(
        (task) =>
          task.status !== "Concluído" &&
          (store.role !== "Equipe Operacional" ||
            !store.authUser ||
            task.owner === store.authUser.nome),
      );
      return (
        <>
          <div className="notice">
            <Clock3 size={16} />
            Prazos próximos: tarefas com vencimento nos próximos 2 dias ficam destacadas.
          </div>
          <div className="module-card-grid">
            {tasks.map((task) => (
              <TaskCard task={task} key={task.id} />
            ))}
          </div>
        </>
      );
    }

    if (module === "aprovacoes")
      return (
        <div className="module-card-grid">
          {store.tasks
            .filter(
              (task) =>
                task.status === "Em aprovação" &&
                (!visibleClientId ||
                  store.projects.find((project) => project.id === task.projectId)?.clientId ===
                    visibleClientId),
            )
            .map((task) => (
              <article className="module-card" key={task.id}>
                <header>
                  <div>
                    <h3>{task.title}</h3>
                    <p>{store.projects.find((project) => project.id === task.projectId)?.name}</p>
                  </div>
                  <Status value={task.status} />
                </header>
                <p>
                  Enviada em {task.versions.at(-1)?.date ?? "—"} · prazo de análise: 3 dias úteis.
                </p>
                <div className="service-tags">
                  {task.versions.map((version) => (
                    <span key={version.version}>
                      v{version.version} · {version.name}
                    </span>
                  ))}
                </div>
                {clientPortal && (
                  <div className="drawer-actions">
                    <Button
                      onClick={async () => {
                        if (store.apiOnline) {
                          try {
                            await gv360Api.entregas.aprovar(task.id);
                            await store.refreshFromApi();
                            setFeedback("Entrega aprovada com sucesso.");
                          } catch (err) {
                            setFeedback(err instanceof Error ? err.message : "Erro ao aprovar.");
                          }
                          return;
                        }
                        const demand = store.demands.find((item) => item.id === task.demandId);
                        const allDone = store.tasks
                          .filter((item) => item.demandId === task.demandId && item.id !== task.id)
                          .every((item) => item.status === "Concluído");
                        updateTask(task.id, { status: "Concluído" });
                        if (allDone && demand)
                          store.setDemands((items) =>
                            items.map((item) =>
                              item.id === demand.id
                                ? {
                                    ...item,
                                    status: "Concluída",
                                    history: [
                                      ...item.history,
                                      `${dateLabel(TODAY)} · Cliente aprovou a entrega`,
                                    ],
                                  }
                                : item,
                            ),
                          );
                      }}
                    >
                      <Check size={14} />
                      Aprovar entrega
                    </Button>
                    <Button
                      variant="outline"
                      onClick={async () => {
                        const comment = window.prompt("Descreva o ajuste solicitado:");
                        if (comment?.trim()) {
                          if (store.apiOnline) {
                            try {
                              const fd = new FormData();
                              fd.append("comentario", comment);
                              const res = (await gv360Api.entregas.solicitarAjuste(task.id, fd)) as {
                                aviso?: string;
                              };
                              await store.refreshFromApi();
                              setFeedback(res.aviso ?? "Solicitação de ajuste registrada.");
                            } catch (err) {
                              setFeedback(
                                err instanceof Error ? err.message : "Erro ao solicitar ajuste.",
                              );
                            }
                            return;
                          }
                          updateTask(task.id, {
                            status: "Ajuste solicitado",
                            rounds: task.rounds + 1,
                            comments: [...task.comments, comment],
                          });
                          setFeedback(
                            task.rounds >= 2
                              ? "A entrega já atingiu 3 rodadas. O gerente avaliará possível custo adicional."
                              : "Ajuste solicitado. O gerente analisará o pedido.",
                          );
                        }
                      }}
                    >
                      Solicitar ajuste
                    </Button>
                  </div>
                )}
              </article>
            ))}
        </div>
      );

    if (module === "contratos")
      return (
        <>
          <div className="module-toolbar">
            <Select
              label="Filtrar contratos por status"
              value={filterStatus}
              onChange={setFilterStatus}
              options={["Todos", "Vigente", "A vencer", "Encerrado", "Cancelado"]}
            />
          </div>
          <div className="module-card-grid">
            {visibleContracts
              .filter((contract) => filterStatus === "Todos" || contract.status === filterStatus)
              .map((contract) => {
                const client = store.clients.find((item) => item.id === contract.clientId);
                const tone = hoursTone(contract.used, contract.hours);
                return (
                  <article className="module-card" key={contract.id}>
                    <header>
                      <div>
                        <h3>
                          {contract.number} · {client?.name}
                        </h3>
                        <p>
                          {dateLabel(contract.start)} — {dateLabel(contract.end)}
                        </p>
                      </div>
                      <Status value={contract.status} />
                    </header>
                    <div className="service-tags">
                      {contract.services.map((service) => (
                        <span key={service}>{service}</span>
                      ))}
                    </div>
                    <div className="card-metrics">
                      <div>
                        <small>Horas consumidas</small>
                        <strong>
                          {contract.used}h / {contract.hours}h
                        </strong>
                      </div>
                      <div>
                        <small>Renovação</small>
                        <strong>{contract.renewal ? "Automática" : "Manual"}</strong>
                      </div>
                      {canSeeFinance(store.role) && (
                        <div>
                          <small>Valor mensal</small>
                          <strong>{money(contract.value)}</strong>
                        </div>
                      )}
                    </div>
                    <div className="progress-track">
                      <progress
                        className={tone}
                        value={contract.used}
                        max={contract.hours}
                        aria-label={`Consumo de horas ${Math.round((contract.used / contract.hours) * 100)}%`}
                      />
                    </div>
                    {contract.used >= contract.hours * 0.8 && (
                      <p
                        className={
                          contract.used >= contract.hours ? "notice" : "notice notice-info"
                        }
                      >
                        {contract.used >= contract.hours
                          ? "Limite mensal de horas atingido."
                          : "Atenção: consumo de horas acima de 80%."}
                      </p>
                    )}
                    <footer>
                      <span>Aviso de renovação: {contract.notice} dias</span>
                      <span>{contract.pdf}</span>
                    </footer>
                  </article>
                );
              })}
          </div>
        </>
      );

    if (module === "campanhas")
      return (
        <div className="module-card-grid">
          {visibleCampaigns.map((campaign) => (
            <article className="module-card" key={campaign.id}>
              <header>
                <div>
                  <h3>{campaign.name}</h3>
                  <p>
                    {store.clients.find((item) => item.id === campaign.clientId)?.name} ·{" "}
                    {campaign.platform}
                  </p>
                </div>
                <Status value={campaign.status} />
              </header>
              <div className="card-metrics">
                <div>
                  <small>Objetivo</small>
                  <strong>{campaign.objective}</strong>
                </div>
                <div>
                  <small>ROAS</small>
                  <strong
                    className={
                      campaign.roas < 1 ? "text-danger" : campaign.roas >= 3 ? "text-success" : ""
                    }
                  >
                    {campaign.roas.toFixed(2)}x
                  </strong>
                </div>
                <div>
                  <small>Orçamento</small>
                  <strong>{money(campaign.budget)}</strong>
                </div>
                <div>
                  <small>Última importação</small>
                  <strong>{campaign.imported ? "30/11/2026" : "Pendente"}</strong>
                </div>
              </div>
              <footer>
                <span>ID externo: {campaign.externalId}</span>
                <Button
                  variant="outline"
                  onClick={async () => {
                    if (store.apiOnline) {
                      try {
                        await gv360Api.campanhas.alterar(campaign.id, {
                          status: campaign.status === "Ativa" ? "PAUSADA" : "ATIVA",
                        });
                        await store.refreshFromApi();
                      } catch (err) {
                        setFeedback(err instanceof Error ? err.message : "Erro ao atualizar campanha.");
                      }
                      return;
                    }
                    store.setCampaigns((items) =>
                      items.map((item) =>
                        item.id === campaign.id
                          ? { ...item, status: item.status === "Ativa" ? "Pausada" : "Ativa" }
                          : item,
                      ),
                    );
                  }}
                >
                  {campaign.status === "Ativa" ? "Pausar" : "Ativar"}
                </Button>
              </footer>
            </article>
          ))}
        </div>
      );

    if (module === "importacao") return <ImportMetrics onComplete={(text) => setFeedback(text)} />;

    const ownClient = store.clients.find(
      (client) => client.id === (store.authUser?.clienteId ?? store.clients[0]?.id),
    );
    return ownClient ? (
      <form
        className="module-card form-grid"
        onSubmit={async (event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          if (store.apiOnline) {
            try {
              await gv360Api.clientes.alterar(ownClient.id, {
                nomeContato: String(form.get("contact")),
                emailContato: String(form.get("email")),
                telefone: String(form.get("phone")).replace(/\D/g, ""),
              });
              await store.refreshFromApi();
              setFeedback("Dados do contato atualizados no servidor.");
              return;
            } catch (err) {
              setFeedback(err instanceof Error ? err.message : "Erro ao atualizar contato.");
              return;
            }
          }
          store.setClients((items) =>
            items.map((client) =>
              client.id === ownClient.id
                ? {
                    ...client,
                    contact: String(form.get("contact")),
                    email: String(form.get("email")),
                    phone: String(form.get("phone")),
                  }
                : client,
            ),
          );
          setFeedback("Dados do contato atualizados.");
        }}
      >
        <Field label="Nome do contato principal">
          <input name="contact" defaultValue={ownClient.contact} required />
        </Field>
        <Field label="E-mail">
          <input name="email" type="email" defaultValue={ownClient.email} required />
        </Field>
        <Field label="Telefone">
          <input name="phone" defaultValue={ownClient.phone} required />
        </Field>
        <p className="notice notice-info full-span">
          Razão social, CNPJ, endereço e plano são gerenciados pela Agência GV360.
        </p>
        <div className="form-actions full-span">
          <Button type="submit">Salvar contato</Button>
        </div>
      </form>
    ) : null;
  };

  return (
    <Shell module={module}>
      <SectionHeading
        title={title}
        subtitle={subtitle}
        actions={
          module === "clientes" ? (
            <span className="count-badge">{matchedClients.length} registros</span>
          ) : undefined
        }
      />
      {feedback && module !== "demandas" && (
        <p className="notice notice-success" role="status">
          {feedback}
        </p>
      )}
      {renderBody()}
    </Shell>
  );
}

function ImportMetrics({ onComplete }: { onComplete: (message: string) => void }) {
  const store = useStore();
  const [clientId, setClientId] = useState(String(store.clients[0]?.id ?? ""));
  const [from, setFrom] = useState("2026-11-01");
  const [to, setTo] = useState(TODAY);
  const [error, setError] = useState("");
  const clientsWithActiveCampaigns = store.clients.filter((client) =>
    store.campaigns.some(
      (campaign) => campaign.clientId === client.id && campaign.status === "Ativa",
    ),
  );
  return (
    <div className="import-layout">
      <section className="module-card">
        <h2>Parâmetros da importação</h2>
        <div className="form-grid">
          <Field label="Cliente">
            <select value={clientId} onChange={(event) => setClientId(event.target.value)}>
              {clientsWithActiveCampaigns.map((client) => (
                <option value={client.id} key={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="De">
            <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
          </Field>
          <Field label="Até">
            <input
              type="date"
              max={TODAY}
              value={to}
              onChange={(event) => setTo(event.target.value)}
            />
          </Field>
          <div className="form-actions full-span">
            <Button
              onClick={async () => {
                const start = new Date(from + "T12:00:00");
                const end = new Date(to + "T12:00:00");
                const days = (end.getTime() - start.getTime()) / 86400000;
                if (!from || !to || !Number.isFinite(days) || days < 0 || days > 90 || to > TODAY) {
                  setError(
                    "Informe um período válido de até 90 dias, sem ultrapassar a data atual.",
                  );
                  return;
                }
                const selected = store.campaigns.filter(
                  (campaign) =>
                    campaign.clientId === Number(clientId) && campaign.status === "Ativa",
                );
                if (!selected.length) {
                  setError("O cliente não possui campanhas ativas para importar.");
                  return;
                }
                if (store.apiOnline) {
                  try {
                    const res = (await gv360Api.metricas.importar({
                      idsClientes: [Number(clientId)],
                      inicio: from,
                      fim: to,
                    })) as { campanhasAtualizadas: number; registrosImportados: number };
                    await store.refreshFromApi();
                    setError("");
                    onComplete(
                      `${res.campanhasAtualizadas} campanhas atualizadas (${res.registrosImportados} registros importados).`,
                    );
                    return;
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "Erro ao importar métricas.");
                    return;
                  }
                }
                store.setCampaigns((items) =>
                  items.map((campaign) =>
                    campaign.clientId === Number(clientId) && campaign.status === "Ativa"
                      ? { ...campaign, imported: true }
                      : campaign,
                  ),
                );
                store.setSynced(
                  new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }),
                );
                setError("");
                onComplete(
                  `${selected.length} campanhas atualizadas. Registros importados para ${dateLabel(from)} a ${dateLabel(to)}.`,
                );
              }}
            >
              Importar métricas
            </Button>
          </div>
          {error && (
            <p className="error-text full-span" role="alert">
              {error}
            </p>
          )}
        </div>
        {store.campaigns
          .filter(
            (campaign) => campaign.clientId === Number(clientId) && campaign.status === "Ativa",
          )
          .map((campaign) => (
            <div className="connection-row" key={campaign.id}>
              <div>
                <strong>{campaign.name}</strong>
                <small>
                  {campaign.platform} · ID {campaign.externalId}
                </small>
              </div>
              <Status value={campaign.imported ? "Conectada" : "Reautorizar"} />
            </div>
          ))}
      </section>
      <section>
        <h2>Conexões de plataforma</h2>
        <div className="connection-row">
          <div>
            <strong>Google Ads</strong>
            <small>Conexão de demonstração</small>
          </div>
          <Status value="Ativa" />
        </div>
        <div className="connection-row">
          <div>
            <strong>Meta Ads</strong>
            <small>Conexão de demonstração</small>
          </div>
          <Status value="Ativa" />
        </div>
        <p className="notice notice-info">
          <FilePlus2 size={15} />A importação é simulada nesta demonstração; não há conexão externa
          ativa.
        </p>
      </section>
    </div>
  );
}
