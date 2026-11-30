export const TODAY = '2026-11-30';
export const services = ['Google Meu Negócio', 'SEO local', 'Site / Landing page', 'Redes sociais', 'Tráfego pago', 'Tour virtual 360°', 'QR Code de avaliações'];
export type Client = { id: number; name: string; legal: string; cnpj: string; segment: string; contact: string; email: string; phone: string; address: string; plan: string; manager: string; status: string; created: string; initials: string; tone: string };
export const initialClients: Client[] = [
 { id: 1, name: 'Clínica Vida Plena', legal: 'Vida Plena Saúde Integrada Ltda.', cnpj: '18.624.593/0001-42', segment: 'Clínica', contact: 'Mariana Oliveira', email: 'mariana@vidaplena.com.br', phone: '(44) 99918-4200', address: 'Av. Capitão Índio Bandeira, 1240 · Centro', plan: 'Performance', manager: 'Ana Martins', status: 'Ativo', created: '2026-02-10', initials: 'VP', tone: 'mint' },
 { id: 2, name: 'Ótica Visão', legal: 'Ótica Visão Campo Mourão Ltda.', cnpj: '27.819.403/0001-18', segment: 'Loja', contact: 'Rafael Costa', email: 'rafael@oticavisao.com.br', phone: '(44) 99812-3040', address: 'Rua Brasil, 860 · Centro', plan: 'Crescimento', manager: 'Ana Martins', status: 'Ativo', created: '2026-03-18', initials: 'OV', tone: 'lavender' },
 { id: 3, name: 'Casa & Jardim', legal: 'Casa e Jardim Comércio Ltda.', cnpj: '09.372.615/0001-63', segment: 'Loja', contact: 'Beatriz Souza', email: 'bia@casaejardim.com.br', phone: '(44) 99942-1840', address: 'Av. Irmãos Pereira, 710 · Centro', plan: 'Performance', manager: 'Lucas Ferreira', status: 'Ativo', created: '2026-01-15', initials: 'CJ', tone: 'peach' },
 { id: 4, name: 'Studio Bella', legal: 'Bella Estética e Bem-estar Ltda.', cnpj: '34.620.815/0001-72', segment: 'Prestador de serviço', contact: 'Camila Santos', email: 'camila@studiobella.com.br', phone: '(44) 99870-4321', address: 'Rua São Paulo, 1450 · Centro', plan: 'Essencial', manager: 'Lucas Ferreira', status: 'Ativo', created: '2026-06-02', initials: 'SB', tone: 'rose' },
 { id: 5, name: 'Dental Prime', legal: 'Dental Prime Odontologia Ltda.', cnpj: '41.273.890/0001-50', segment: 'Clínica', contact: 'Pedro Lima', email: 'pedro@dentalprime.com.br', phone: '(44) 99930-6100', address: 'Av. Manoel Mendes de Camargo, 930', plan: 'Crescimento', manager: 'Ana Martins', status: 'Ativo', created: '2026-05-12', initials: 'DP', tone: 'sky' },
 { id: 6, name: 'Café do Pátio', legal: 'Café do Pátio Alimentos Ltda.', cnpj: '52.810.693/0001-20', segment: 'Outro', contact: 'João Alves', email: 'joao@cafedopatio.com.br', phone: '(44) 99814-9900', address: 'Rua Harrison José Borges, 1020', plan: 'Essencial', manager: 'Lucas Ferreira', status: 'Inativo', created: '2026-04-20', initials: 'CP', tone: 'peach' },
];
export type Project = { id: number; clientId: number; name: string; service: string; owner: string; status: string; start: string; end: string; budget: number; progress: number };
export const initialProjects: Project[] = [
 { id: 1, clientId: 1, name: 'Presença digital · Vida Plena', service: 'Tráfego pago', owner: 'Ana Martins', status: 'Em andamento', start: '2026-11-01', end: '2026-12-15', budget: 6000, progress: 68 },
 { id: 2, clientId: 2, name: 'Black November 2026', service: 'Redes sociais', owner: 'Ana Martins', status: 'Em andamento', start: '2026-11-01', end: '2026-12-04', budget: 4200, progress: 85 },
 { id: 3, clientId: 3, name: 'Nova loja, novas histórias', service: 'Site / Landing page', owner: 'Lucas Ferreira', status: 'Planejado', start: '2026-12-01', end: '2026-12-22', budget: 8500, progress: 0 },
 { id: 4, clientId: 4, name: 'Reposicionamento Studio Bella', service: 'Redes sociais', owner: 'Lucas Ferreira', status: 'Pausado', start: '2026-10-12', end: '2026-12-10', budget: 2200, progress: 40 },
 { id: 5, clientId: 5, name: 'Seu sorriso, nossa prioridade', service: 'SEO local', owner: 'Ana Martins', status: 'Concluído', start: '2026-09-01', end: '2026-11-25', budget: 3500, progress: 100 },
 { id: 6, clientId: 3, name: 'Campanha de Natal', service: 'Tráfego pago', owner: 'Lucas Ferreira', status: 'Em andamento', start: '2026-11-20', end: '2026-12-24', budget: 5000, progress: 25 },
];
export type Contract = { id: number; clientId: number; number: string; status: string; services: string[]; value: number; hours: number; used: number; start: string; end: string; renewal: boolean; notice: number; history: string[]; pdf: string };
export const initialContracts: Contract[] = [
 { id: 1, clientId: 1, number: '2026-0001', status: 'Vigente', services: ['Tráfego pago', 'Redes sociais', 'SEO local'], value: 3200, hours: 40, used: 28, start: '2026-02-10', end: '2027-02-10', renewal: true, notice: 30, history: ['10/02/2026 · Contrato criado e assinado'], pdf: 'contrato_vida_plena.pdf' },
 { id: 2, clientId: 2, number: '2026-0002', status: 'A vencer', services: ['Tráfego pago', 'Redes sociais'], value: 2400, hours: 30, used: 26, start: '2026-03-18', end: '2026-12-18', renewal: true, notice: 30, history: ['18/03/2026 · Contrato criado', '01/09/2026 · Valor atualizado de R$ 2.100 para R$ 2.400'], pdf: 'contrato_otica.pdf' },
 { id: 3, clientId: 3, number: '2026-0003', status: 'Vigente', services: ['Tráfego pago', 'Site / Landing page'], value: 3800, hours: 45, used: 45, start: '2026-01-15', end: '2027-01-15', renewal: true, notice: 30, history: ['15/01/2026 · Contrato criado'], pdf: 'contrato_casa_jardim.pdf' },
 { id: 4, clientId: 4, number: '2026-0004', status: 'A vencer', services: ['Redes sociais'], value: 1600, hours: 20, used: 12, start: '2026-06-02', end: '2026-12-12', renewal: false, notice: 30, history: ['02/06/2026 · Contrato criado'], pdf: 'contrato_bella.pdf' },
 { id: 5, clientId: 5, number: '2026-0005', status: 'Vigente', services: ['SEO local', 'Google Meu Negócio'], value: 2200, hours: 25, used: 18, start: '2026-05-12', end: '2027-05-12', renewal: true, notice: 30, history: ['12/05/2026 · Contrato criado'], pdf: 'contrato_dental.pdf' },
];
export type Campaign = { id: number; clientId: number; projectId: number; name: string; platform: string; externalId: string; objective: string; budget: number; status: string; start: string; end: string; imported: boolean; impressions: number; clicks: number; conversions: number; roas: number; spend: number };
export const initialCampaigns: Campaign[] = [
 { id: 1, clientId: 1, projectId: 1, name: 'Captação de pacientes', platform: 'Google Ads', externalId: '184920531', objective: 'Conversões', budget: 5000, status: 'Ativa', start: '2026-11-01', end: '2026-12-31', imported: true, impressions: 84250, clicks: 3248, conversions: 186, roas: 5.42, spend: 4280 },
 { id: 2, clientId: 3, projectId: 6, name: 'Natal Casa & Jardim', platform: 'Meta Ads', externalId: '23850193', objective: 'Conversões', budget: 5000, status: 'Ativa', start: '2026-11-01', end: '2026-12-24', imported: true, impressions: 128640, clicks: 4126, conversions: 245, roas: 4.87, spend: 3840 },
 { id: 3, clientId: 2, projectId: 2, name: 'Black November · Ótica', platform: 'Google Ads', externalId: '182094721', objective: 'Leads', budget: 4000, status: 'Ativa', start: '2026-11-01', end: '2026-12-04', imported: true, impressions: 67820, clicks: 2184, conversions: 112, roas: 3.65, spend: 3120 },
 { id: 4, clientId: 5, projectId: 5, name: 'Implantes e alinhadores', platform: 'Google Ads', externalId: '193182405', objective: 'Leads', budget: 3000, status: 'Ativa', start: '2026-11-01', end: '2026-12-31', imported: true, impressions: 52340, clicks: 1568, conversions: 74, roas: 2.18, spend: 2210 },
 { id: 5, clientId: 4, projectId: 4, name: 'Beleza que transforma', platform: 'Meta Ads', externalId: '23852081', objective: 'Tráfego', budget: 1800, status: 'Pausada', start: '2026-11-01', end: '2026-12-10', imported: true, impressions: 41960, clicks: 986, conversions: 28, roas: .76, spend: 1460 },
 { id: 6, clientId: 1, projectId: 1, name: 'Conheça a Vida Plena', platform: 'Meta Ads', externalId: '23861002', objective: 'Reconhecimento de marca', budget: 2500, status: 'Ativa', start: '2026-11-01', end: '2026-12-31', imported: true, impressions: 96480, clicks: 2745, conversions: 95, roas: 1.92, spend: 1890 },
];
export type Demand = { id: number; protocol: string; clientId: number; projectId: number; title: string; description: string; service: string; priority: string; desired: string; due: string; status: string; created: string; files: string[]; history: string[] };
export const initialDemands: Demand[] = [
 { id: 1, protocol: 'GV-2026-00001', clientId: 1, projectId: 1, title: 'Criativos para campanha de dezembro', description: 'Criar peças para a campanha de consultas preventivas. Usar fotos da equipe e comunicar atendimento humanizado.', service: 'Redes sociais', priority: 'Alta', desired: '2026-12-03', due: '2026-12-03', status: 'Em execução', created: '2026-11-26', files: ['briefing_dezembro.pdf'], history: ['26/11 · Mariana solicitou a demanda', '27/11 · Ana aceitou e vinculou ao projeto', '28/11 · Juliana iniciou a produção', '30/11 · Entrega v2 enviada para aprovação'] },
 { id: 2, protocol: 'GV-2026-00002', clientId: 2, projectId: 2, title: 'Atualização da oferta de Black November', description: 'Alterar o desconto das lentes para 30% nas peças da campanha.', service: 'Redes sociais', priority: 'Urgente', desired: '2026-12-02', due: '2026-12-02', status: 'Aguardando triagem', created: '2026-11-30', files: [], history: ['30/11 · Rafael enviou a solicitação'] },
 { id: 3, protocol: 'GV-2026-00003', clientId: 3, projectId: 6, title: 'Landing page da campanha de Natal', description: 'Página com os produtos de Natal e formulário para orçamento.', service: 'Site / Landing page', priority: 'Média', desired: '2026-12-08', due: '2026-12-08', status: 'Aguardando cliente', created: '2026-11-25', files: [], history: ['25/11 · Beatriz solicitou a demanda', '26/11 · Lucas solicitou fotos dos produtos'] },
 { id: 4, protocol: 'GV-2026-00004', clientId: 5, projectId: 5, title: 'Atualização do perfil Google', description: 'Atualizar horário de atendimento e adicionar novas fotos.', service: 'Google Meu Negócio', priority: 'Baixa', desired: '2026-11-27', due: '2026-11-27', status: 'Concluída', created: '2026-11-20', files: [], history: ['20/11 · Solicitação recebida', '24/11 · Entrega enviada', '25/11 · Pedro aprovou a entrega'] },
 { id: 5, protocol: 'GV-2026-00005', clientId: 1, projectId: 1, title: 'Relatório de resultados de novembro', description: 'Relatório de desempenho e recomendações para dezembro.', service: 'Tráfego pago', priority: 'Média', desired: '2026-12-04', due: '2026-12-04', status: 'Aguardando triagem', created: '2026-11-29', files: [], history: ['29/11 · Mariana solicitou o relatório'] },
];
export type Task = { id: number; demandId: number; projectId: number; title: string; owner: string; status: string; due: string; estimate: number; hours: number; daily: number; versions: { name: string; version: number; date: string }[]; rounds: number; comments: string[] };
export const initialTasks: Task[] = [
 { id: 1, demandId: 1, projectId: 1, title: 'Peças da campanha de dezembro', owner: 'Juliana Ribeiro', status: 'Em aprovação', due: '2026-12-03', estimate: 6, hours: 5, daily: 2, versions: [{ name: 'criativos_dezembro_v1.pdf', version: 1, date: '28/11/2026' }, { name: 'criativos_dezembro_v2.pdf', version: 2, date: '30/11/2026' }], rounds: 1, comments: ['Ajustado o título conforme retorno da cliente.'] },
 { id: 2, demandId: 1, projectId: 1, title: 'Configurar campanha no Google Ads', owner: 'Juliana Ribeiro', status: 'A fazer', due: '2026-12-02', estimate: 3, hours: 0, daily: 0, versions: [], rounds: 0, comments: [] },
 { id: 3, demandId: 3, projectId: 6, title: 'Layout da landing page de Natal', owner: 'Felipe Rocha', status: 'Em andamento', due: '2026-12-08', estimate: 8, hours: 4, daily: 1, versions: [{ name: 'landing_natal_v1.png', version: 1, date: '27/11/2026' }], rounds: 0, comments: [] },
 { id: 4, demandId: 4, projectId: 5, title: 'Atualizar Google Meu Negócio', owner: 'Juliana Ribeiro', status: 'Concluído', due: '2026-11-27', estimate: 2, hours: 2, daily: 0, versions: [{ name: 'perfil_google.pdf', version: 1, date: '24/11/2026' }], rounds: 0, comments: [] },
 { id: 5, demandId: 1, projectId: 1, title: 'Calendário editorial de dezembro', owner: 'Juliana Ribeiro', status: 'Em aprovação', due: '2026-12-04', estimate: 4, hours: 4, daily: 1, versions: [{ name: 'calendario_dezembro_v1.pdf', version: 1, date: '29/11/2026' }], rounds: 3, comments: [] },
];
export const money = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value);
export const number = (value: number) => new Intl.NumberFormat('pt-BR').format(value);
export const dateLabel = (date: string) => date.split('-').reverse().join('/');
export function metricDays(campaigns: Campaign[], from: string, to: string) {
  const start = new Date(from + 'T12:00:00');
  const end = new Date(to + 'T12:00:00');
  const result: { date: string; day: string; investment: number; conversions: number; clicks: number }[] = [];
  for (let i = 0; start <= end && i <= 365; i++, start.setDate(start.getDate() + 1)) {
    const iso = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
    const active = campaigns.filter(c => c.imported && iso >= c.start && iso <= c.end);
    const wave = .77 + Math.sin(i * .83) * .18 + Math.cos(i * 1.73) * .13 + i * .012;
    result.push({ date: iso, day: `${String(start.getDate()).padStart(2, '0')} ${start.getMonth() === 10 ? 'nov' : start.getMonth() === 11 ? 'dez' : String(start.getMonth() + 1).padStart(2, '0')}`, investment: Math.round(active.reduce((s, c) => s + c.spend / 30 * wave, 0)), conversions: Math.round(active.reduce((s, c) => s + c.conversions / 30 * (wave + Math.sin(i * .55) * .15), 0)), clicks: Math.round(active.reduce((s, c) => s + c.clicks / 30 * wave, 0)) });
  }
  return result;
}
export function exportCsv(name: string, rows: Record<string, string | number>[]) {
  const first = rows[0]; if (!first) return;
  const keys = Object.keys(first);
  const csv = '\uFEFF' + [keys.join(';'), ...rows.map(row => keys.map(k => `"${String(row[k] ?? '').replaceAll('"', '""')}"`).join(';'))].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = name; link.click(); URL.revokeObjectURL(url);
}
