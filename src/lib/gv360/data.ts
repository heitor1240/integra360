export const TODAY = new Date().toISOString().slice(0, 10);

export const services = [
  'Google Meu Negócio',
  'SEO local',
  'Site / Landing page',
  'Redes sociais',
  'Tráfego pago',
  'Tour virtual 360°',
  'QR Code de avaliações',
];

export type Client = {
  id: number;
  name: string;
  legal: string;
  cnpj: string;
  segment: string;
  contact: string;
  email: string;
  phone: string;
  address: string;
  plan: string;
  manager: string;
  status: string;
  created: string;
  initials: string;
  tone: string;
};

export type Project = {
  id: number;
  clientId: number;
  name: string;
  service: string;
  owner: string;
  status: string;
  start: string;
  end: string;
  budget: number;
  progress: number;
};

export type Contract = {
  id: number;
  clientId: number;
  number: string;
  status: string;
  services: string[];
  value: number;
  hours: number;
  used: number;
  start: string;
  end: string;
  renewal: boolean;
  notice: number;
  history: string[];
  pdf: string;
};

export type Campaign = {
  id: number;
  clientId: number;
  projectId: number;
  name: string;
  platform: string;
  externalId: string;
  objective: string;
  budget: number;
  status: string;
  start: string;
  end: string;
  imported: boolean;
  impressions: number;
  clicks: number;
  conversions: number;
  roas: number;
  spend: number;
};

export type Demand = {
  id: number;
  protocol: string;
  clientId: number;
  projectId: number;
  title: string;
  description: string;
  service: string;
  priority: string;
  desired: string;
  due: string;
  status: string;
  created: string;
  files: string[];
  history: string[];
};

export type Task = {
  id: number;
  demandId: number;
  projectId: number;
  title: string;
  owner: string;
  status: string;
  due: string;
  estimate: number;
  hours: number;
  daily: number;
  versions: { name: string; version: number; date: string }[];
  rounds: number;
  comments: string[];
};

export const money = (value: number) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(value);

export const number = (value: number) => new Intl.NumberFormat('pt-BR').format(value);

export const dateLabel = (date: string) => date.split('-').reverse().join('/');

export function metricDays(campaigns: Campaign[], from: string, to: string) {
  const start = new Date(from + 'T12:00:00');
  const end = new Date(to + 'T12:00:00');
  const result: {
    date: string;
    day: string;
    investment: number;
    conversions: number;
    clicks: number;
  }[] = [];

  for (let i = 0; start <= end && i <= 365; i++, start.setDate(start.getDate() + 1)) {
    const iso = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
    const active = campaigns.filter((c) => c.imported && iso >= c.start && iso <= c.end);
    const wave = 0.77 + Math.sin(i * 0.83) * 0.18 + Math.cos(i * 1.73) * 0.13 + i * 0.012;
    result.push({
      date: iso,
      day: `${String(start.getDate()).padStart(2, '0')}/${String(start.getMonth() + 1).padStart(2, '0')}`,
      investment: Math.round(active.reduce((s, c) => s + (c.spend / 30) * wave, 0)),
      conversions: Math.round(
        active.reduce((s, c) => s + (c.conversions / 30) * (wave + Math.sin(i * 0.55) * 0.15), 0),
      ),
      clicks: Math.round(active.reduce((s, c) => s + (c.clicks / 30) * wave, 0)),
    });
  }
  return result;
}

export function exportCsv(name: string, rows: Record<string, string | number>[]) {
  const first = rows[0];
  if (!first) return;
  const keys = Object.keys(first);
  const csv =
    '\uFEFF' +
    [
      keys.join(';'),
      ...rows.map((row) => keys.map((k) => `"${String(row[k] ?? '').replaceAll('"', '""')}"`).join(';')),
    ].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
