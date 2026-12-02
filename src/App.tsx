import { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Wrench,
  Cpu,
  Zap,
  Cog,
  Droplets,
  Gauge,
  Activity,
  TrendingUp,
  Package,
  FileText,
  Bot,
  BarChart3,
  Shield,
  QrCode,
  Bell,
  Wifi,
  WifiOff,
  RefreshCw,
  Sun,
  Moon,
  Search,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { initialPlantState } from './data/seedData';
import type {
  Equipment,
  MenuSection,
  OfflineOperation,
  PlantState,
  PurchaseRequest,
  Site,
  TechDocument,
  UserAccount,
  WorkOrder,
  WorkOrderStatus,
} from './types/maintenance';
import { DashboardView } from './components/DashboardView';
import { GmaoView } from './components/GmaoView';
import { AutomationView } from './components/AutomationView';
import { ElectricityView } from './components/ElectricityView';
import { MechanicsView } from './components/MechanicsView';
import { FluidSystemsView } from './components/FluidSystemsView';
import { InstrumentationView } from './components/InstrumentationView';
import { ScadaView } from './components/ScadaView';
import { PredictiveView } from './components/PredictiveView';
import { StocksView } from './components/StocksView';
import { DocumentsView } from './components/DocumentsView';
import { AiAssistantView } from './components/AiAssistantView';
import { ReportsView } from './components/ReportsView';
import { AdminView } from './components/AdminView';
import { QrScannerModal } from './components/QrScannerModal';
import { EquipmentDetailModal } from './components/EquipmentDetailModal';
import { NotificationsDrawer, computeSystemAlerts } from './components/NotificationsDrawer';
import { PwaInstallButton } from './components/PwaInstallButton';
import { AuthGate } from './components/AuthGate';

const QUEUE_KEY = 'm360_offline_queue_v1';

interface NavItem {
  id: MenuSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'Pilotage' | 'Ingénierie & Terrain' | 'Ressources & IA';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard, group: 'Pilotage' },
  { id: 'gmao', label: 'GMAO', icon: Wrench, group: 'Pilotage' },
  { id: 'automation', label: 'Automatisme', icon: Cpu, group: 'Ingénierie & Terrain' },
  { id: 'electricity', label: 'Électricité', icon: Zap, group: 'Ingénierie & Terrain' },
  { id: 'mechanics', label: 'Mécanique', icon: Cog, group: 'Ingénierie & Terrain' },
  { id: 'fluid_systems', label: 'Hydraulique & Pneumatique', icon: Droplets, group: 'Ingénierie & Terrain' },
  { id: 'instrumentation', label: 'Instrumentation', icon: Gauge, group: 'Ingénierie & Terrain' },
  { id: 'scada', label: 'Supervision', icon: Activity, group: 'Ingénierie & Terrain' },
  { id: 'predictive', label: 'Prédictif', icon: TrendingUp, group: 'Ingénierie & Terrain' },
  { id: 'stocks', label: 'Stocks', icon: Package, group: 'Ressources & IA' },
  { id: 'documents', label: 'Documents', icon: FileText, group: 'Ressources & IA' },
  { id: 'ai_assistant', label: 'IA Maintenance', icon: Bot, group: 'Ressources & IA' },
  { id: 'reports', label: 'Rapports', icon: BarChart3, group: 'Ressources & IA' },
  { id: 'admin', label: 'Administration', icon: Shield, group: 'Ressources & IA' },
];

export default function App() {
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authenticatedUser, setAuthenticatedUser] = useState<UserAccount | null>(null);
  const [isTrialSession, setIsTrialSession] = useState<boolean>(false);
  const [authGateMode, setAuthGateMode] = useState<'login' | 'register' | undefined>(undefined);
  const [authNotice, setAuthNotice] = useState<string>('');

  const [state, setState] = useState<PlantState>(() => structuredClone(initialPlantState));

  const [offlineQueue, setOfflineQueue] = useState<OfflineOperation[]>(() => {
    try {
      const saved = localStorage.getItem(QUEUE_KEY);
      if (saved) return JSON.parse(saved) as OfflineOperation[];
    } catch {
      // ignore queue parse errors
    }
    return [];
  });

  const [activeSection, setActiveSection] = useState<MenuSection>('dashboard');
  const [activeSiteId, setActiveSiteId] = useState<string>('all');
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const [browserOnline, setBrowserOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulatedOffline, setSimulatedOffline] = useState<boolean>(false);
  const [syncing, setSyncing] = useState<boolean>(false);

  const [qrModalOpen, setQrModalOpen] = useState<boolean>(false);
  const [notificationsOpen, setNotificationsOpen] = useState<boolean>(false);
  const [inspectedEquipment, setInspectedEquipment] = useState<Equipment | null>(null);
  const [preselectedEqForWo, setPreselectedEqForWo] = useState<string | null>(null);
  const [preselectedEqForAi, setPreselectedEqForAi] = useState<string | null>(null);

  const isOffline = !browserOnline || simulatedOffline;

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Listen to browser online/offline events
  useEffect(() => {
    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(offlineQueue));
    } catch {
      // ignore storage quota errors
    }
  }, [offlineQueue]);

  const handleSessionExpired = () => {
    setAuthToken(null);
    setAuthenticatedUser(null);
    setIsTrialSession(false);
    setAuthGateMode(undefined);
    setAuthNotice('Votre session a expiré. Veuillez vous reconnecter.');
  };

  const handleAuthenticated = ({
    token,
    user,
    state: serverState,
    isTrial,
  }: {
    token: string;
    user: UserAccount;
    state: PlantState;
    isTrial?: boolean;
  }) => {
    setAuthToken(token);
    setAuthenticatedUser(user);
    setIsTrialSession(Boolean(isTrial));
    setAuthGateMode(undefined);
    setState(serverState);
    setAuthNotice('');
    setActiveSection('dashboard');
  };

  const handleLogout = (nextMode?: 'login' | 'register') => {
    if (authToken) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }
    setAuthToken(null);
    setAuthenticatedUser(null);
    setIsTrialSession(false);
    setAuthGateMode(nextMode);
    setAuthNotice('');
  };

  const currentUser = useMemo(
    () =>
      (authenticatedUser && state.users.find((u) => u.id === authenticatedUser.id)) ||
      authenticatedUser ||
      state.users[0],
    [state.users, authenticatedUser]
  );

  const alerts = useMemo(() => computeSystemAlerts(state), [state]);

  const persistToServer = (nextState: PlantState, offlineOp?: OfflineOperation) => {
    setState(nextState);
    if (isOffline || !authToken) {
      if (offlineOp) {
        setOfflineQueue((prev) => [...prev, offlineOp]);
      }
      return;
    }
    fetch('/api/state', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(nextState),
    })
      .then((res) => {
        if (res.status === 401) {
          handleSessionExpired();
        }
      })
      .catch(() => {
        if (offlineOp) {
          setOfflineQueue((prev) => [...prev, offlineOp]);
        }
      });
  };

  const handleSyncOfflineQueue = async () => {
    if (isOffline || !authToken || offlineQueue.length === 0 || syncing) return;
    setSyncing(true);
    try {
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ operations: offlineQueue }),
      });
      if (res.status === 401) {
        handleSessionExpired();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data.state) {
          setState(data.state);
        }
        setOfflineQueue([]);
      }
    } catch (err) {
      console.error('Sync failed:', err);
    } finally {
      setSyncing(false);
    }
  };

  // Auto-sync when returning online with queued operations while authenticated
  useEffect(() => {
    if (authToken && !isOffline && offlineQueue.length > 0) {
      handleSyncOfflineQueue();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOffline, authToken]);

  const handleCreateWorkOrder = (wo: WorkOrder) => {
    const nextState: PlantState = {
      ...state,
      workOrders: [wo, ...state.workOrders],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
          userName: currentUser.name,
          action: 'Création OT',
          module: 'GMAO',
          detail: `${wo.code} — ${wo.title}`,
        },
        ...state.auditLogs,
      ],
    };
    persistToServer(nextState, {
      id: `op-${Date.now()}`,
      queuedAt: new Date().toLocaleTimeString('fr-FR'),
      type: 'CREATE_WO',
      label: `Création ${wo.code} (${wo.title})`,
      payload: { workOrder: wo, userName: currentUser.name },
    });
  };

  const handleUpdateWorkOrderStatus = (id: string, status: WorkOrderStatus) => {
    const target = state.workOrders.find((w) => w.id === id);
    const nextState: PlantState = {
      ...state,
      workOrders: state.workOrders.map((w) =>
        w.id === id
          ? {
              ...w,
              status,
              closedAt: status === 'Clôturé' ? new Date().toISOString().slice(0, 10) : w.closedAt,
            }
          : w
      ),
    };
    persistToServer(nextState, {
      id: `op-${Date.now()}`,
      queuedAt: new Date().toLocaleTimeString('fr-FR'),
      type: 'UPDATE_WO_STATUS',
      label: `Statut ${target?.code ?? id} -> ${status}`,
      payload: { id, status, userName: currentUser.name },
    });
  };

  const handleUpdateEquipmentStatus = (id: string, status: Equipment['status']) => {
    const nextState: PlantState = {
      ...state,
      equipments: state.equipments.map((e) => (e.id === id ? { ...e, status } : e)),
    };
    persistToServer(nextState);
  };

  const handleAdjustStock = (partId: string, delta: number) => {
    const part = state.spareParts.find((p) => p.id === partId);
    const nextState: PlantState = {
      ...state,
      spareParts: state.spareParts.map((p) =>
        p.id === partId ? { ...p, quantity: Math.max(0, p.quantity + delta) } : p
      ),
    };
    persistToServer(nextState, {
      id: `op-${Date.now()}`,
      queuedAt: new Date().toLocaleTimeString('fr-FR'),
      type: 'ADJUST_PART_STOCK',
      label: `Stock ${part?.sku ?? partId} (${delta > 0 ? `+${delta}` : delta})`,
      payload: { id: partId, delta, userName: currentUser.name },
    });
  };

  const handleCreatePurchaseRequest = (pr: PurchaseRequest) => {
    const nextState: PlantState = {
      ...state,
      purchaseRequests: [pr, ...state.purchaseRequests],
    };
    persistToServer(nextState);
  };

  const handleAdvancePurchaseStatus = (prId: string, status: PurchaseRequest['status']) => {
    const nextState: PlantState = {
      ...state,
      purchaseRequests: state.purchaseRequests.map((pr) =>
        pr.id === prId ? { ...pr, status } : pr
      ),
    };
    persistToServer(nextState);
  };

  const handleRecordGreasing = (mechId: string, bearingRef: string) => {
    const nextState: PlantState = {
      ...state,
      mechanicalAssemblies: state.mechanicalAssemblies.map((m) => {
        if (m.id !== mechId) return m;
        const eq = state.equipments.find((e) => e.id === m.equipmentId);
        const currentHours = eq?.runningHours ?? 0;
        return {
          ...m,
          bearings: m.bearings.map((b) =>
            b.ref === bearingRef ? { ...b, lastGreasedHours: currentHours } : b
          ),
        };
      }),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
          userName: currentUser.name,
          action: 'Graissage palier',
          module: 'Mécanique',
          detail: `Appoint lubrifiant enregistré sur roulement ${bearingRef}`,
        },
        ...state.auditLogs,
      ],
    };
    persistToServer(nextState);
  };

  const handleCalibrateLoop = (loopId: string) => {
    const target = state.instrumentLoops.find((l) => l.id === loopId);
    const nextState: PlantState = {
      ...state,
      instrumentLoops: state.instrumentLoops.map((l) =>
        l.id === loopId
          ? {
              ...l,
              driftPercent: 0.05,
              status: 'Conforme',
              lastCalibrationDate: new Date().toISOString().slice(0, 10),
            }
          : l
      ),
    };
    persistToServer(nextState, {
      id: `op-${Date.now()}`,
      queuedAt: new Date().toLocaleTimeString('fr-FR'),
      type: 'CALIBRATE_LOOP',
      label: `Étalonnage validé ${target?.tag ?? loopId}`,
      payload: { id: loopId, userName: currentUser.name },
    });
  };

  const handleAcknowledgeAlarm = (alarmId: string) => {
    const target = state.scadaAlarms.find((a) => a.id === alarmId);
    const nextState: PlantState = {
      ...state,
      scadaAlarms: state.scadaAlarms.map((a) =>
        a.id === alarmId ? { ...a, acknowledged: true, acknowledgedBy: currentUser.name } : a
      ),
    };
    persistToServer(nextState, {
      id: `op-${Date.now()}`,
      queuedAt: new Date().toLocaleTimeString('fr-FR'),
      type: 'ACK_ALARM',
      label: `Acquittement alarme ${target?.tag ?? alarmId}`,
      payload: { id: alarmId, userName: currentUser.name },
    });
  };

  const handleAddDocument = (doc: TechDocument) => {
    const nextState: PlantState = {
      ...state,
      documents: [doc, ...state.documents],
    };
    persistToServer(nextState);
  };

  const handleUpdateDocument = (doc: TechDocument) => {
    const nextState: PlantState = {
      ...state,
      documents: state.documents.map((d) => (d.id === doc.id ? doc : d)),
    };
    persistToServer(nextState);
  };

  const handleAddSite = (site: Site) => {
    const nextState: PlantState = {
      ...state,
      sites: [...state.sites, site],
    };
    persistToServer(nextState);
  };

  const handleAddUser = (user: UserAccount) => {
    const nextState: PlantState = {
      ...state,
      users: [...state.users, user],
    };
    persistToServer(nextState);
  };

  const handleResetState = async () => {
    if (!authToken) return;
    try {
      const res = await fetch('/api/state/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        handleSessionExpired();
        return;
      }
      if (res.ok) {
        const fresh = (await res.json()) as PlantState;
        setState(fresh);
        setOfflineQueue([]);
      }
    } catch {
      setState(initialPlantState);
      setOfflineQueue([]);
    }
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-5">
        <div className="px-4 pt-5 pb-4 border-b border-slate-200 dark:border-slate-800/80 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-white shrink-0">
            <Cog className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              MAINTENANCE <span className="text-sky-500">360</span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              Piloter · Diagnostiquer · Optimiser
            </div>
          </div>
        </div>

        <nav className="px-3 space-y-5 overflow-y-auto">
          {(['Pilotage', 'Ingénierie & Terrain', 'Ressources & IA'] as const).map((group) => (
            <div key={group}>
              <div className="px-2.5 pb-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                {group}
              </div>
              <div className="space-y-0.5">
                {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveSection(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-slate-200 dark:border-slate-800 p-4 text-xs space-y-3">
        <div>
          <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
            {currentUser.name}
          </div>
          <div className="text-slate-500 dark:text-slate-400 truncate">
            {currentUser.role}
            {currentUser.company ? ` · ${currentUser.company}` : ''}
          </div>
        </div>
        <PwaInstallButton />
        <button
          type="button"
          onClick={() => handleLogout()}
          className="flex w-full items-center justify-center gap-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Déconnexion
        </button>
      </div>
    </div>
  );

  const globalSearchMatches = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    return state.equipments
      .filter(
        (e) =>
          e.code.toLowerCase().includes(q) ||
          e.name.toLowerCase().includes(q) ||
          e.zone.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [globalSearch, state.equipments]);

  if (!authToken || !authenticatedUser) {
    return (
      <AuthGate
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onAuthenticated={handleAuthenticated}
        sessionNotice={authNotice}
        initialMode={authGateMode}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#070E1A] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0A1322] sticky top-0 h-screen overflow-y-auto">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-white dark:bg-[#0A1322] border-r border-slate-200 dark:border-slate-800/80 h-full overflow-y-auto">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-4 rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Fermer menu"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#091220] px-4 sm:px-6 py-3">
          <div className="flex items-center gap-3 min-w-0 flex-1 max-w-xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-md p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Rechercher un équipement, une intervention..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-800 bg-slate-50 dark:bg-[#0D192B] pl-9 pr-3 py-1.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
              {globalSearchMatches.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D192B] shadow-xl z-50 divide-y divide-slate-200 dark:divide-slate-800">
                  {globalSearchMatches.map((eq) => (
                    <button
                      key={eq.id}
                      type="button"
                      onClick={() => {
                        setInspectedEquipment(eq);
                        setGlobalSearch('');
                      }}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    >
                      <span>
                        <span className="font-mono font-semibold text-blue-600 dark:text-blue-400 mr-2">
                          {eq.code}
                        </span>
                        <span className="text-slate-900 dark:text-slate-100">{eq.name}</span>
                      </span>
                      <span className="text-slate-400">{eq.zone}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <select
              value={activeSiteId}
              onChange={(e) => setActiveSiteId(e.target.value)}
              aria-label="Filtrer par site industriel"
              className="hidden md:block rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D192B] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 max-w-[165px]"
            >
              <option value="all">Tous les sites ({state.sites.length})</option>
              {state.sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} · {s.city}
                </option>
              ))}
            </select>

            {/* Offline Terrain Mode & Sync */}
            <button
              type="button"
              onClick={() => setSimulatedOffline((v) => !v)}
              title="Basculer le mode terrain hors connexion"
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isOffline
                  ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D192B] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {isOffline ? <WifiOff className="h-3.5 w-3.5" /> : <Wifi className="h-3.5 w-3.5 text-emerald-500" />}
              <span className="hidden sm:inline">{isOffline ? 'Hors ligne' : 'Connecté'}</span>
              {offlineQueue.length > 0 && (
                <span className="font-mono font-semibold text-amber-700 dark:text-amber-400">
                  ({offlineQueue.length})
                </span>
              )}
            </button>

            {offlineQueue.length > 0 && !isOffline && (
              <button
                type="button"
                onClick={handleSyncOfflineQueue}
                disabled={syncing}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                Synchroniser ({offlineQueue.length})
              </button>
            )}

            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D192B] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <QrCode className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">QR</span>
            </button>

            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              aria-label="Notifications"
              className="relative inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D192B] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
            >
              <Bell className="h-3.5 w-3.5 text-amber-500" />
              {alerts.length > 0 && (
                <span className="font-mono font-semibold text-red-600 dark:text-red-400 tabular-nums">
                  {alerts.length}
                </span>
              )}
            </button>

            <div className="hidden xl:flex items-center gap-2 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D192B] px-2.5 py-1.5 text-xs">
              <span className="font-medium text-slate-900 dark:text-slate-100 max-w-[140px] truncate">
                {currentUser.name}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-500 dark:text-slate-400 max-w-[130px] truncate">
                {currentUser.role}
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleLogout()}
              title="Se déconnecter"
              aria-label="Se déconnecter"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D192B] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Déconnexion</span>
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Basculer thème clair/sombre"
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D192B] p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Trial Mode Banner */}
        {isTrialSession && (
          <div className="border-b border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/30 px-6 py-2 text-xs text-emerald-900 dark:text-emerald-200 flex flex-wrap items-center justify-between gap-3">
            <span>
              Mode Essai actif (version d’évaluation 14 jours) — Vous pouvez tester librement tous les modules et schémas simulés sans modifier la base de production.
            </span>
            <button
              type="button"
              onClick={() => handleLogout('register')}
              className="font-semibold text-emerald-700 dark:text-emerald-300 hover:underline whitespace-nowrap shrink-0"
            >
              Créer un compte nominatif →
            </button>
          </div>
        )}

        {/* Active Offline Queue Notice */}
        {isOffline && (
          <div className="border-b border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-6 py-2 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between gap-4">
            <span>
              Mode terrain hors connexion actif — Les ordres de travail, mouvements de stock et étalonnages sont enregistrés localement et seront synchronisés au retour réseau.
            </span>
            <span className="font-mono font-semibold whitespace-nowrap">
              File locale : {offlineQueue.length} opération{offlineQueue.length > 1 ? 's' : ''}
            </span>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardView
              state={state}
              activeSiteId={activeSiteId}
              onNavigate={setActiveSection}
              onInspectEquipment={setInspectedEquipment}
              onOpenQrScanner={() => setQrModalOpen(true)}
              onQuickCreateOt={() => {
                setPreselectedEqForWo(state.equipments[0]?.id ?? null);
                setActiveSection('gmao');
              }}
            />
          )}

          {activeSection === 'gmao' && (
            <GmaoView
              state={state}
              activeSiteId={activeSiteId}
              currentUserName={currentUser.name}
              preselectedEquipmentId={preselectedEqForWo}
              onClearPreselectedEquipment={() => setPreselectedEqForWo(null)}
              onInspectEquipment={setInspectedEquipment}
              onCreateWorkOrder={handleCreateWorkOrder}
              onCreatePurchaseRequest={handleCreatePurchaseRequest}
              onUpdateWorkOrderStatus={handleUpdateWorkOrderStatus}
              onUpdateEquipmentStatus={handleUpdateEquipmentStatus}
            />
          )}

          {activeSection === 'automation' && <AutomationView state={state} />}
          {activeSection === 'electricity' && (
            <ElectricityView
              state={state}
              currentUserName={currentUser.name}
              onAddDocument={handleAddDocument}
            />
          )}
          {activeSection === 'mechanics' && (
            <MechanicsView state={state} onRecordGreasing={handleRecordGreasing} />
          )}
          {activeSection === 'fluid_systems' && (
            <FluidSystemsView
              state={state}
              currentUserName={currentUser.name}
              onCreateWorkOrder={handleCreateWorkOrder}
              onAddDocument={handleAddDocument}
            />
          )}
          {activeSection === 'instrumentation' && (
            <InstrumentationView state={state} onCalibrateLoop={handleCalibrateLoop} />
          )}
          {activeSection === 'scada' && (
            <ScadaView
              state={state}
              currentUserName={currentUser.name}
              onAcknowledgeAlarm={handleAcknowledgeAlarm}
              onInspectEquipment={setInspectedEquipment}
            />
          )}
          {activeSection === 'predictive' && (
            <PredictiveView
              state={state}
              currentUserName={currentUser.name}
              onCreateWorkOrder={handleCreateWorkOrder}
            />
          )}
          {activeSection === 'stocks' && (
            <StocksView
              state={state}
              activeSiteId={activeSiteId}
              currentUserName={currentUser.name}
              onAdjustStock={handleAdjustStock}
              onCreatePurchaseRequest={handleCreatePurchaseRequest}
              onAdvancePurchaseStatus={handleAdvancePurchaseStatus}
            />
          )}
          {activeSection === 'documents' && (
            <DocumentsView
              state={state}
              currentUserName={currentUser.name}
              onAddDocument={handleAddDocument}
              onUpdateDocument={handleUpdateDocument}
            />
          )}
          {activeSection === 'ai_assistant' && (
            <AiAssistantView
              state={state}
              currentUserName={currentUser.name}
              authToken={authToken}
              onUnauthorized={handleSessionExpired}
              preselectedEquipmentId={preselectedEqForAi}
              onCreateWorkOrder={handleCreateWorkOrder}
            />
          )}
          {activeSection === 'reports' && (
            <ReportsView state={state} activeSiteId={activeSiteId} />
          )}
          {activeSection === 'admin' && (
            <AdminView
              state={state}
              currentUser={currentUser}
              onSwitchUser={() => {}}
              onAddSite={handleAddSite}
              onAddUser={handleAddUser}
              onResetState={handleResetState}
            />
          )}
        </main>
      </div>

      <QrScannerModal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        equipments={state.equipments}
        onSelectEquipment={setInspectedEquipment}
      />

      <EquipmentDetailModal
        equipment={inspectedEquipment}
        onClose={() => setInspectedEquipment(null)}
        workOrders={state.workOrders}
        spareParts={state.spareParts}
        documents={state.documents}
        onCreateWorkOrder={(eqId) => {
          setPreselectedEqForWo(eqId);
          setActiveSection('gmao');
        }}
        onOpenAiDiagnostic={(eqId) => {
          setPreselectedEqForAi(eqId);
          setActiveSection('ai_assistant');
        }}
      />

      <NotificationsDrawer
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        alerts={alerts}
        onNavigate={setActiveSection}
      />
    </div>
  );
}
