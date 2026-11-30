import { createContext, useContext, useState, type ReactNode } from 'react';
import { initialClients, initialProjects, initialContracts, initialCampaigns, initialDemands, initialTasks } from '@/lib/gv360/data';
import { type Role } from '@/lib/gv360/rules';
function useStoreValue() {
  const [role, setRole] = useState<Role>('Gestão / Diretoria');
  const [clients, setClients] = useState(initialClients);
  const [projects, setProjects] = useState(initialProjects);
  const [contracts, setContracts] = useState(initialContracts);
  const [campaigns, setCampaigns] = useState(initialCampaigns);
  const [demands, setDemands] = useState(initialDemands);
  const [tasks, setTasks] = useState(initialTasks);
  const [synced, setSynced] = useState('30/11/2026 09:42');
  const [notificationsRead, setNotificationsRead] = useState(false);
  const [search, setSearch] = useState('');
  return { role, setRole, clients, setClients, projects, setProjects, contracts, setContracts, campaigns, setCampaigns, demands, setDemands, tasks, setTasks, synced, setSynced, notificationsRead, setNotificationsRead, search, setSearch };
}
const StoreContext = createContext<ReturnType<typeof useStoreValue> | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) { const value = useStoreValue(); return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>; }
export function useStore() { const value = useContext(StoreContext); if (!value) throw new Error('GV360 store unavailable'); return value; }
