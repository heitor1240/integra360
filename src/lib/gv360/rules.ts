export type Role =
  "Gestão / Diretoria" | "Gerente de Contas" | "Equipe Operacional" | "Cliente GV360";
export const roles: Role[] = [
  "Gestão / Diretoria",
  "Gerente de Contas",
  "Equipe Operacional",
  "Cliente GV360",
];
export const isManagement = (role: Role) =>
  role === "Gestão / Diretoria" || role === "Gerente de Contas";
export const canSeeFinance = (role: Role) => role === "Gestão / Diretoria";
export function allowedModules(role: Role) {
  if (role === "Equipe Operacional") return ["tarefas", "demandas"];
  if (role === "Cliente GV360")
    return ["projetos", "demandas", "aprovacoes", "contratos", "contato"];
  return [
    "dashboard",
    "clientes",
    "projetos",
    "demandas",
    "tarefas",
    "aprovacoes",
    "contratos",
    "campanhas",
    ...(role === "Gestão / Diretoria" ? ["importacao"] : []),
  ];
}
export const roasTone = (roas: number) => (roas < 1 ? "danger" : roas >= 3 ? "success" : "neutral");
export const canDeactivate = (contracts: string[]) =>
  !contracts.some((s) => s === "Vigente" || s === "A vencer");
export const hoursTone = (used: number, total: number) =>
  used >= total ? "danger" : used >= total * 0.8 ? "warning" : "success";
const daysBetween = (from: string, to: string) =>
  (new Date(to).getTime() - new Date(from).getTime()) / 86400000;
export function validatePeriod(from: string, to: string, maxDays = 365, today?: string) {
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  if (!datePattern.test(from) || !datePattern.test(to)) return "Informe datas válidas.";
  const start = new Date(from + "T12:00:00");
  const end = new Date(to + "T12:00:00");
  if (
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    start.toISOString().slice(0, 10) !== from ||
    end.toISOString().slice(0, 10) !== to
  )
    return "Informe datas válidas.";
  const days = daysBetween(from, to);
  if (!Number.isFinite(days)) return "Informe datas válidas.";
  if (days < 0) return "A data inicial deve ser anterior ou igual à final.";
  if (days > maxDays) return `O intervalo máximo é de ${maxDays} dias.`;
  if (today && to > today) return "O período não pode ultrapassar a data atual.";
  return "";
}
export const validatePlatforms = (platforms: string[]) =>
  platforms.length > 0 ? "" : "Selecione ao menos uma plataforma.";
export function addBusinessDays(date: string, amount: number) {
  const d = new Date(date + "T12:00:00");
  let left = amount;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) left--;
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function validateFile(
  file: { name: string; size: number },
  kind: "request" | "delivery" | "contract",
) {
  const limit = kind === "request" ? 25 : kind === "delivery" ? 100 : 10;
  if (file.size > limit * 1024 * 1024) return `O arquivo excede ${limit} MB.`;
  const extension = file.name.split(".").at(-1)?.toLowerCase() ?? "";
  if (kind === "contract" && extension !== "pdf") return "Anexe um PDF.";
  if (kind === "request" && !["pdf", "jpg", "png", "docx", "zip"].includes(extension))
    return "Formato não permitido. Use PDF, JPG, PNG, DOCX ou ZIP.";
  return "";
}
export function validateProject(
  start: string,
  end: string,
  budget: number,
  status: string,
  unfinished: number,
) {
  if (end < start) return "O término deve ser igual ou posterior ao início.";
  if (budget < 0) return "O orçamento não pode ser negativo.";
  if (status === "Concluído" && unfinished > 0)
    return "Conclua todas as tarefas antes de concluir o projeto.";
  return "";
}
export function validateHours(hours: number, daily: number) {
  if (!Number.isFinite(hours) || hours <= 0)
    return "Informe uma quantidade de horas maior que zero.";
  if (hours + daily > 24) return "O total registrado não pode ultrapassar 24 horas por dia.";
  return "";
}
export function validateTask(estimate: number, due: string, requestDue: string) {
  if (estimate <= 0) return "A estimativa de horas deve ser maior que zero.";
  if (due > requestDue) return "O prazo da tarefa não pode ultrapassar o prazo da demanda.";
  return "";
}
export function validateCampaign(
  platform: string,
  externalId: string,
  others: { platform: string; externalId: string }[],
) {
  if (["Google Ads", "Meta Ads"].includes(platform)) {
    if (!externalId.trim()) return "O ID externo é obrigatório para Google Ads e Meta Ads.";
    if (others.some((c) => c.platform === platform && c.externalId === externalId))
      return "Este ID externo já está em uso nesta plataforma.";
  }
  return "";
}
export const requestServices = (active: boolean, services: string[]) =>
  active ? services : ["Solicitação de orçamento"];
export const canChangeProjectClient = (taskCount: number) => taskCount === 0;
export const canEditCampaignIdentity = (hasMetrics: boolean) => !hasMetrics;
export const needsAdjustmentWarning = (rounds: number) => rounds >= 3;
export const canSubmitApproval = (files: number) => files > 0;
