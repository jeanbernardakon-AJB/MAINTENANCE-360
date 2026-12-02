import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  OctagonAlert,
  Plus,
  QrCode,
  Zap,
  Cog,
  Droplets,
  Gauge,
  Activity,
  TrendingUp,
  Bot,
  Cpu,
} from 'lucide-react';
import type { Equipment, MenuSection, PlantState } from '../types/maintenance';
import { computeSystemAlerts } from './NotificationsDrawer';

interface DashboardViewProps {
  state: PlantState;
  activeSiteId: string;
  onNavigate: (section: MenuSection) => void;
  onInspectEquipment: (eq: Equipment) => void;
  onOpenQrScanner: () => void;
  onQuickCreateOt: () => void;
}

export function DashboardView({
  state,
  activeSiteId,
  onNavigate,
  onInspectEquipment,
  onOpenQrScanner,
  onQuickCreateOt,
}: DashboardViewProps) {
  const siteEquipments =
    activeSiteId === 'all'
      ? state.equipments
      : state.equipments.filter((e) => e.siteId === activeSiteId);

  const siteOrders =
    activeSiteId === 'all'
      ? state.workOrders
      : state.workOrders.filter((w) => w.siteId === activeSiteId);

  const activeSite = state.sites.find((s) => s.id === activeSiteId);

  const openOrders = siteOrders.filter((w) => w.status !== 'Clôturé');
  const closedOrders = siteOrders.filter((w) => w.status === 'Clôturé');
  const completionRate =
    siteOrders.length > 0 ? (closedOrders.length / siteOrders.length) * 100 : 100;

  const avgMtbf =
    siteEquipments.length > 0
      ? Math.round(siteEquipments.reduce((acc, e) => acc + e.mtbfHours, 0) / siteEquipments.length)
      : 0;
  const avgMttr =
    siteEquipments.length > 0
      ? siteEquipments.reduce((acc, e) => acc + e.mttrHours, 0) / siteEquipments.length
      : 0;
  const avgAvailability =
    siteEquipments.length > 0
      ? siteEquipments.reduce(
          (acc, e) => acc + (e.mtbfHours / (e.mtbfHours + e.mttrHours)) * 100,
          0
        ) / siteEquipments.length
      : 0;

  const inServiceCount = siteEquipments.filter((e) => e.status === 'En service').length;
  const degradedCount = siteEquipments.filter((e) => e.status === 'Dégradé').length;
  const downCount = siteEquipments.filter(
    (e) => e.status === 'Arrêt panne' || e.status === 'Consigné'
  ).length;
  const totalEq = Math.max(1, siteEquipments.length);

  // Donut SVG arc lengths (r=44 -> circumference = 2 * pi * 44 = 276.46)
  const C = 276.46;
  const greenLen = (inServiceCount / totalEq) * C;
  const amberLen = (degradedCount / totalEq) * C;
  const redLen = (downCount / totalEq) * C;

  const weeklyTrend = [
    { label: 'S-7', value: 91 },
    { label: 'S-6', value: 94 },
    { label: 'S-5', value: 92 },
    { label: 'S-4', value: 96 },
    { label: 'S-3', value: 94 },
    { label: 'S-2', value: 98 },
    { label: 'S-1', value: 97 },
    { label: 'Cette sem.', value: Math.round(avgAvailability) },
  ];

  const liveAlerts = computeSystemAlerts(state).slice(0, 3);

  const technicalModules: {
    id: MenuSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'automation', label: 'Automatisme & PLC', icon: Cpu },
    { id: 'electricity', label: 'Électricité industrielle', icon: Zap },
    { id: 'mechanics', label: 'Mécanique industrielle', icon: Cog },
    { id: 'fluid_systems', label: 'Hydraulique & Pneumatique', icon: Droplets },
    { id: 'instrumentation', label: 'Instrumentation & régulation', icon: Gauge },
    { id: 'scada', label: 'Supervision / SCADA', icon: Activity },
    { id: 'predictive', label: 'Maintenance prédictive', icon: TrendingUp },
    { id: 'ai_assistant', label: 'Assistant IA de diagnostic', icon: Bot },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner matching mockup */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-gradient-to-r from-blue-50 via-white to-slate-50 dark:from-[#0C1D38] dark:via-[#0D1A30] dark:to-[#0B1526] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Une maintenance intelligente
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
            Une vision claire de vos équipements, interventions et performances industrielles.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 dark:border-emerald-700/60 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-400 shrink-0 whitespace-nowrap">
          <CheckCircle2 className="h-4 w-4" />
          <span>{activeSite ? `${activeSite.code} actif` : `Parc multi-sites (${state.sites.length} usines)`}</span>
        </div>
      </div>

      {/* 5-Column KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D192B] p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Ordres de travail ouverts
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {openOrders.length}
          </div>
          <div className="mt-1.5 text-xs text-emerald-700 dark:text-emerald-400">
            À traiter / en cours
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D192B] p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Taux de réalisation
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {completionRate.toFixed(1).replace('.', ',')} %
          </div>
          <div className="mt-1.5 text-xs text-emerald-700 dark:text-emerald-400">
            {closedOrders.length} clôturé{closedOrders.length > 1 ? 's' : ''} sur {siteOrders.length}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D192B] p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">MTTR</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {avgMttr.toFixed(1).replace('.', ',')} h
          </div>
          <div className="mt-1.5 text-xs text-emerald-700 dark:text-emerald-400">
            Temps moyen réparation
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D192B] p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">MTBF</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {avgMtbf} h
          </div>
          <div className="mt-1.5 text-xs text-emerald-700 dark:text-emerald-400">
            Temps moyen entre pannes
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D192B] p-5 col-span-2 md:col-span-1">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Disponibilité
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {avgAvailability.toFixed(1).replace('.', ',')} %
          </div>
          <div className="mt-1.5 text-xs text-emerald-700 dark:text-emerald-400">
            Objectif : 98 %
          </div>
        </div>
      </div>

      {/* Middle 3-Column Row: Equipment Donut, Priority Work Orders, Performance Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Equipment Donut */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D192B] p-5 flex flex-col justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            État des équipements
          </h2>
          <div className="my-4 flex items-center gap-6">
            <div className="relative h-32 w-32 shrink-0">
              <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
                <circle
                  cx="55"
                  cy="55"
                  r="44"
                  fill="none"
                  stroke="currentColor"
                  className="text-slate-100 dark:text-slate-800"
                  strokeWidth="12"
                />
                <circle
                  cx="55"
                  cy="55"
                  r="44"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="12"
                  strokeDasharray={`${greenLen} ${C}`}
                  strokeDashoffset="0"
                />
                <circle
                  cx="55"
                  cy="55"
                  r="44"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="12"
                  strokeDasharray={`${amberLen} ${C}`}
                  strokeDashoffset={-greenLen}
                />
                <circle
                  cx="55"
                  cy="55"
                  r="44"
                  fill="none"
                  stroke="#3B82F6"
                  strokeWidth="12"
                  strokeDasharray={`${redLen} ${C}`}
                  strokeDashoffset={-(greenLen + amberLen)}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
                  {Math.round((inServiceCount / totalEq) * 100)}%
                </span>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <div className="text-slate-500 dark:text-slate-400">En service</div>
                <div className="font-mono text-sm font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {inServiceCount} machine{inServiceCount > 1 ? 's' : ''}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">À surveiller (Dégradé)</div>
                <div className="font-mono text-sm font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                  {degradedCount} machine{degradedCount > 1 ? 's' : ''}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Arrêt / Maintenance</div>
                <div className="font-mono text-sm font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                  {downCount} machine{downCount > 1 ? 's' : ''}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-slate-200 dark:border-slate-800/80 pt-3 text-xs">
            {siteEquipments.slice(0, 3).map((eq) => (
              <button
                key={eq.id}
                type="button"
                onClick={() => onInspectEquipment(eq)}
                className="font-mono text-blue-600 dark:text-blue-400 hover:underline"
              >
                {eq.code}
              </button>
            ))}
          </div>
        </div>

        {/* Interventions à suivre */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D192B] p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
              Interventions à suivre
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {openOrders.slice(0, 3).map((wo) => (
                <div key={wo.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                      {wo.code}
                    </span>
                    <span
                      className={
                        wo.priority === 'Critique'
                          ? 'text-red-600 dark:text-red-400 font-medium'
                          : 'text-amber-700 dark:text-amber-400 font-medium'
                      }
                    >
                      {wo.priority} · {wo.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-slate-800 dark:text-slate-200 line-clamp-1">
                    {wo.title}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('gmao')}
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#13233C] px-4 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors w-full sm:w-fit"
          >
            Voir les ordres de travail <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Tendance des performances */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D192B] p-5 flex flex-col justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Tendance des performances
          </h2>
          <div className="mt-4 flex items-end justify-between gap-2 h-36 px-1">
            {weeklyTrend.map((item) => (
              <div key={item.label} className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end">
                <div
                  className="w-full max-w-[26px] rounded-t bg-gradient-to-t from-blue-700 to-blue-400"
                  style={{ height: `${Math.max(25, item.value - 20)}%` }}
                  title={`${item.label} : ${item.value}%`}
                />
                <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate max-w-full">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
            Indice de disponibilité hebdomadaire (%)
          </div>
        </div>
      </div>

      {/* Bottom 3-Column Row: Alertes maintenance, Accès rapide, Modules techniques */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Alertes maintenance */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D192B] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Alertes maintenance
          </h2>
          <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
            {liveAlerts.map((alert) => (
              <button
                key={alert.id}
                type="button"
                onClick={() => onNavigate(alert.targetSection)}
                className="flex w-full items-start gap-2.5 py-2.5 text-left hover:opacity-85 transition-opacity"
              >
                {alert.kind === 'panne' || alert.kind === 'stock' ? (
                  <OctagonAlert className="h-4 w-4 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                )}
                <div className="min-w-0 text-xs">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {alert.title}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 line-clamp-2">
                    {alert.detail}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Accès rapide */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D192B] p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Accès rapide</h2>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onQuickCreateOt}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                <Plus className="h-4 w-4" /> Créer un OT
              </button>
              <button
                type="button"
                onClick={onOpenQrScanner}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#13233C] px-4 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <QrCode className="h-4 w-4" /> Scanner QR machine
              </button>
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Déclenchez une intervention, scannez l’étiquette QR d’une machine ou consultez les diagnostics en un clic.
          </p>
        </div>

        {/* Modules techniques */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D192B] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Modules techniques
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {technicalModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onNavigate(mod.id)}
                  className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#13233C] hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  <Icon className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="truncate">{mod.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
