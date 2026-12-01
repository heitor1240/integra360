import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { LayoutDashboard, Users, FolderKanban, Inbox, ListChecks, BadgeCheck, FileText, Megaphone, RefreshCw, Bell, Search, ChevronDown, ShieldCheck, Menu, MapPin, LogOut, Clock, MessageSquare, CircleHelp, Contact, ArrowUpRight, CheckCheck, Orbit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { allowedModules, roles, type Role } from '@/lib/gv360/rules';
import { gv360Api } from '@/lib/gv360/api';
import { useStore } from './store';
const navItems = [
 { id: 'dashboard', label: 'Dashboard', to: '/' as const, icon: LayoutDashboard },
 { id: 'clientes', label: 'Clientes', to: '/clientes' as const, icon: Users },
 { id: 'projetos', label: 'Projetos', to: '/projetos' as const, icon: FolderKanban },
 { id: 'demandas', label: 'Demandas', to: '/demandas' as const, icon: Inbox },
 { id: 'tarefas', label: 'Tarefas', to: '/tarefas' as const, icon: ListChecks },
 { id: 'aprovacoes', label: 'Aprovações', to: '/aprovacoes' as const, icon: BadgeCheck },
 { id: 'contratos', label: 'Contratos', to: '/contratos' as const, icon: FileText },
 { id: 'campanhas', label: 'Campanhas', to: '/campanhas' as const, icon: Megaphone },
 { id: 'importacao', label: 'Importar métricas', to: '/importacao' as const, icon: RefreshCw },
 { id: 'contato', label: 'Meu contato', to: '/contato' as const, icon: Contact },
];
function isSyncStale(value: string) {
 const match = /^(\d{2})\/(\d{2})\/(\d{4})[ ,]+(\d{2}):(\d{2})$/.exec(value);
 if (!match) return false;
 const [, day, month, year, hour, minute] = match;
 const timestamp = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute)).getTime();
 return Number.isFinite(timestamp) && Date.now() - timestamp > 24 * 60 * 60 * 1000;
}
export function Brand() { return <div className="brand"><span className="brand-symbol"><Orbit size={36} strokeWidth={1.6} /></span><div><div className="brand-name">gv<strong>360</strong></div><div className="brand-caption">GESTÃO & MARKETING</div></div></div>; }
export function Shell({ module, children }: { module: string; children: ReactNode }) {
 const store = useStore(); const navigate = useNavigate();
 const [menu, setMenu] = useState(false); const [notifications, setNotifications] = useState(false);
 const allowed = allowedModules(store.role);
 const client = store.role === 'Cliente GV360';
 const name = store.authUser?.nome ?? (client ? 'Cliente GV360' : 'Agência GV360');
 const initials = name.split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('') || 'GV';
 useEffect(() => { if (!allowedModules(store.role).includes(module)) { navigate({ to: store.role === 'Equipe Operacional' ? '/tarefas' : store.role === 'Cliente GV360' ? '/projetos' : '/' }); } }, [module, store.role, navigate]);
 useEffect(() => { const listener = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMenu(false); setNotifications(false); } }; window.addEventListener('keydown', listener); return () => window.removeEventListener('keydown', listener); }, []);
 const pending = store.tasks.filter(t => t.status === 'Em aprovação' && (!client || store.projects.find(p => p.id === t.projectId)?.clientId === 1)).length;
 const syncStale = isSyncStale(store.synced);
 return <div className="workspace">{menu && <div className="mobile-backdrop" onClick={() => setMenu(false)} />}<aside className={`sidebar ${menu ? 'is-open' : ''}`}><Brand /><div className="workspace-label">{client ? 'PORTAL DO CLIENTE' : 'ESPAÇO DE TRABALHO'}</div><nav>{navItems.filter(item => allowed.includes(item.id)).map(item => <Link key={item.id} to={item.to} onClick={() => setMenu(false)} className={`nav-item ${module === item.id ? 'active' : ''}`}><item.icon /><span>{item.label}</span>{item.id === 'demandas' && <span className="nav-count">{store.demands.filter(d => d.status === 'Aguardando triagem' && (!client || d.clientId === 1)).length}</span>}{item.id === 'aprovacoes' && pending > 0 && <span className="nav-count">{pending}</span>}</Link>)}</nav><div className="sidebar-bottom"><div className="sidebar-tip"><strong>Seu próximo resultado começa aqui.</strong><br />Campo Mourão, conectada ao futuro.</div><div className="sidebar-divider" /><Button variant="ghost" className="nav-item w-full justify-start" onClick={() => { setNotifications(true); setMenu(false); }}><CircleHelp /><span>Central de relacionamento</span><ArrowUpRight size={14} className="ml-auto" /></Button>{store.apiOnline && <Button variant="ghost" className="nav-item w-full justify-start" onClick={async () => { if (store.authUser?.googleEmail) { await gv360Api.auth.desvincularGoogle(); await store.refreshFromApi(); } else { window.location.href = gv360Api.auth.googleLinkUrl(); } }}><ShieldCheck /><span>{store.authUser?.googleEmail ? 'Google vinculado' : 'Vincular Google'}</span></Button>}<Link to="/login" onClick={() => store.logout()} className="nav-item"><LogOut /><span>Sair da plataforma</span></Link><div className="agency-location"><MapPin size={12} />Campo Mourão · Paraná</div></div></aside><div className="main-shell"><header className="topbar"><Button variant="ghost" size="icon" className="mobile-menu" aria-label="Abrir menu" onClick={() => setMenu(!menu)}><Menu /></Button><div className="topbar-search"><Search size={17} /><input aria-label="Buscar na plataforma" placeholder="Buscar clientes, projetos e demandas..." value={store.search} onChange={e => store.setSearch(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && allowed.includes('clientes')) navigate({ to: '/clientes' }); }} /></div><div className="topbar-tools"><div className="profile-select"><span className="profile-icon"><ShieldCheck size={16} /></span><div><label htmlFor="active-profile">PERFIL ATIVO</label><select id="active-profile" value={store.role} onChange={e => store.setRole(e.target.value as Role)}>{roles.map(role => <option key={role}>{role}</option>)}</select></div></div><Button variant="ghost" size="icon" aria-label="Notificações" className="notification-button" onClick={() => setNotifications(!notifications)}><Bell size={18} />{!store.notificationsRead && <span className="notification-dot" />}</Button><div className="user-info"><div className="user-avatar">{initials}</div><div><strong>{name}</strong><small>{client ? 'Clínica Vida Plena' : 'Agência GV360'}</small></div><ChevronDown size={12} /></div></div></header>{notifications && <div className="notification-panel"><header><strong>Notificações <span className="count-badge">5</span></strong><Button variant="ghost" size="icon" aria-label="Marcar notificações como lidas" onClick={() => store.setNotificationsRead(true)}><CheckCheck /></Button></header>{[
 [BadgeCheck, 'Entregas aguardando aprovação', `${pending} entregas prontas para avaliação.`, '/aprovacoes' as const],
 [Clock, 'Prazos próximos', 'Configurar campanha vence em 2 dias.', '/tarefas' as const],
 [MessageSquare, 'Nova mensagem de Mariana', 'Criativos para campanha de dezembro.', '/demandas' as const],
 [FileText, 'Contrato próximo do vencimento', 'Ótica Visão · renovação em 18/12.', '/contratos' as const],
 [Clock, 'Atenção ao consumo de horas', 'Ótica Visão: 87% · Casa & Jardim: 100%.', '/contratos' as const],
 ].filter(n => { const target = String(n[3]).slice(1); return allowed.includes(target); }).map(([Icon, title, text, to]) => { const NotificationIcon = Icon as typeof Bell; return <Link key={String(title)} to={to as '/aprovacoes' | '/tarefas' | '/demandas' | '/contratos'} className="notification-item" onClick={() => setNotifications(false)}><NotificationIcon size={18} /><div><strong>{String(title)}</strong><p>{String(text)}</p></div></Link>; })}<footer>{store.notificationsRead ? 'Todas as notificações foram lidas' : 'Atualizado agora'}</footer></div>}<main className="content">{allowed.includes(module) ? children : null}{syncStale && <div className="notice" role="status">Os dados podem estar desatualizados <Button variant="link" className="text-action" onClick={() => store.setSynced(new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }))}>Sincronizar</Button></div>}<footer className="page-footer"><span className="sync-label"><span className="sync-dot" />Última sincronização: {store.synced}</span><span>GV360 · Gestão que conecta.</span></footer></main></div></div>;
}
