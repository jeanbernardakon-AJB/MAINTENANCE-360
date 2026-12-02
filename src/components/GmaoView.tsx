import { useState } from 'react';
import {
  Plus,
  Search,
  QrCode,
  CheckCircle2,
  Clock,
  AlertTriangle,
  OctagonAlert,
  ShieldCheck,
  Users,
  Zap,
  Play,
  X,
} from 'lucide-react';
import type {
  Equipment,
  PlantState,
  PurchaseRequest,
  WorkOrder,
  WorkOrderPriority,
  WorkOrderStatus,
  WorkOrderType,
} from '../types/maintenance';
import { QrCodeSvg } from './QrCodeSvg';

interface GmaoViewProps {
  state: PlantState;
  activeSiteId: string;
  currentUserName: string;
  preselectedEquipmentId?: string | null;
  onClearPreselectedEquipment: () => void;
  onInspectEquipment: (eq: Equipment) => void;
  onCreateWorkOrder: (wo: WorkOrder) => void;
  onCreatePurchaseRequest: (pr: PurchaseRequest) => void;
  onUpdateWorkOrderStatus: (id: string, status: WorkOrderStatus) => void;
  onUpdateEquipmentStatus: (id: string, status: Equipment['status']) => void;
}

export function GmaoView({
  state,
  activeSiteId,
  currentUserName,
  preselectedEquipmentId,
  onClearPreselectedEquipment,
  onInspectEquipment,
  onCreateWorkOrder,
  onCreatePurchaseRequest,
  onUpdateWorkOrderStatus,
  onUpdateEquipmentStatus,
}: GmaoViewProps) {
  const [tab, setTab] = useState<'orders' | 'equipments' | 'planning' | 'technicians' | 'automations'>('orders');
  const [rulesEnabled, setRulesEnabled] = useState<Record<string, boolean>>({
    'rule-vib': true,
    'rule-stock': true,
    'rule-cal': true,
  });
  const [automationReport, setAutomationReport] = useState<string>('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Tous' | WorkOrderStatus>('Tous');
  const [typeFilter, setTypeFilter] = useState<'Tous' | WorkOrderType>('Tous');
  const [isNewModalOpen, setIsNewModalOpen] = useState(Boolean(preselectedEquipmentId));

  const [newTitle, setNewTitle] = useState('');
  const [newEqId, setNewEqId] = useState(preselectedEquipmentId || state.equipments[0]?.id || '');
  const [newType, setNewType] = useState<WorkOrderType>('Correctif');
  const [newPriority, setNewPriority] = useState<WorkOrderPriority>('Haute');
  const [newAssignee, setNewAssignee] = useState(currentUserName);
  const [newDueDate, setNewDueDate] = useState('2026-12-07');
  const [newNotes, setNewNotes] = useState('');
  const [newLoto, setNewLoto] = useState(true);

  const siteEquipments =
    activeSiteId === 'all'
      ? state.equipments
      : state.equipments.filter((e) => e.siteId === activeSiteId);

  const siteOrders =
    activeSiteId === 'all'
      ? state.workOrders
      : state.workOrders.filter((w) => w.siteId === activeSiteId);

  const filteredOrders = siteOrders.filter((wo) => {
    const eq = state.equipments.find((e) => e.id === wo.equipmentId);
    const matchesSearch =
      !search.trim() ||
      wo.code.toLowerCase().includes(search.toLowerCase()) ||
      wo.title.toLowerCase().includes(search.toLowerCase()) ||
      (eq?.name.toLowerCase().includes(search.toLowerCase()) ?? false);
    const matchesStatus = statusFilter === 'Tous' || wo.status === statusFilter;
    const matchesType = typeFilter === 'Tous' || wo.type === typeFilter;
    return matchesSearch && matchesStatus && matchesType;
  });

  const handleOpenNewModal = () => {
    setNewEqId(preselectedEquipmentId || siteEquipments[0]?.id || state.equipments[0]?.id || '');
    setIsNewModalOpen(true);
  };

  const handleSubmitNewWo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newEqId) return;
    const eq = state.equipments.find((item) => item.id === newEqId);
    const nextNum = 107 + state.workOrders.length;
    const created: WorkOrder = {
      id: `wo-${Date.now()}`,
      code: `OT-2026-${nextNum}`,
      title: newTitle.trim(),
      equipmentId: newEqId,
      siteId: eq?.siteId ?? 'site-lyon',
      type: newType,
      priority: newPriority,
      status: 'Ouvert',
      assignedTo: newAssignee,
      dueDate: newDueDate,
      createdAt: new Date().toISOString().slice(0, 10),
      durationHours: 2.0,
      costLaborEur: 140,
      costPartsEur: 0,
      notes: newNotes.trim() || 'Créé depuis GMAO Maintenance 360.',
      lotoRequired: newLoto,
      lotoVerified: false,
      partsUsed: [],
    };
    onCreateWorkOrder(created);
    setNewTitle('');
    setNewNotes('');
    setIsNewModalOpen(false);
    onClearPreselectedEquipment();
  };

  const renderPriorityText = (p: WorkOrderPriority) => {
    if (p === 'Critique') return <span className="font-medium text-red-600 dark:text-red-400">Critique</span>;
    if (p === 'Haute') return <span className="font-medium text-amber-600 dark:text-amber-400">Haute</span>;
    return <span className="text-slate-600 dark:text-slate-400">{p}</span>;
  };

  const renderWoStatusIcon = (s: WorkOrderStatus) => {
    switch (s) {
      case 'Clôturé':
        return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />;
      case 'En cours':
        return <Clock className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />;
      case 'En attente pièce':
        return <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />;
      default:
        return <OctagonAlert className="h-3.5 w-3.5 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            GMAO — Gestion de maintenance
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Ordres de travail préventifs et correctifs, parc équipements QR et planification des interventions.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenNewModal}
          className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" /> Nouvel ordre de travail
        </button>
      </div>

      {/* Segmented Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'orders'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Ordres de travail ({siteOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('equipments')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'equipments'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Parc machines & QR ({siteEquipments.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('planning')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'planning'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Planning préventif
          </button>
          <button
            type="button"
            onClick={() => setTab('technicians')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'technicians'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Techniciens
          </button>
          <button
            type="button"
            onClick={() => setTab('automations')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'automations'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Automatisations
          </button>
        </div>

        {tab === 'orders' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher OT ou machine..."
                className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'Tous' | WorkOrderType)}
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
            >
              <option value="Tous">Tous types</option>
              <option value="Correctif">Correctif</option>
              <option value="Préventif">Préventif</option>
              <option value="Prédictif">Prédictif</option>
              <option value="Amélioratif">Amélioratif</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'Tous' | WorkOrderStatus)}
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
            >
              <option value="Tous">Tous statuts</option>
              <option value="Ouvert">Ouvert</option>
              <option value="En cours">En cours</option>
              <option value="En attente pièce">En attente pièce</option>
              <option value="Clôturé">Clôturé</option>
            </select>
          </div>
        )}
      </div>

      {tab === 'orders' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="px-5 py-3">OT / Intervention</th>
                <th className="px-4 py-3">Équipement</th>
                <th className="px-4 py-3">Type · Priorité</th>
                <th className="px-4 py-3">Technicien</th>
                <th className="px-4 py-3">Échéance</th>
                <th className="px-4 py-3 text-right">Coût total</th>
                <th className="px-5 py-3">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                    Aucun ordre de travail ne correspond aux filtres sélectionnés.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((wo) => {
                  const eq = state.equipments.find((e) => e.id === wo.equipmentId);
                  const totalCost = wo.costLaborEur + wo.costPartsEur;
                  return (
                    <tr key={wo.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3.5 max-w-sm">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                            {wo.code}
                          </span>
                          {wo.lotoRequired && (
                            <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              {wo.lotoVerified ? 'LOTO validé' : 'LOTO requis'}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                          {wo.title}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                          {wo.notes}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        {eq ? (
                          <button
                            type="button"
                            onClick={() => onInspectEquipment(eq)}
                            className="text-left hover:underline"
                          >
                            <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                              {eq.code}
                            </div>
                            <div className="text-slate-500 dark:text-slate-400">{eq.zone}</div>
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="text-slate-800 dark:text-slate-200">{wo.type}</div>
                        <div>{renderPriorityText(wo.priority)}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700 dark:text-slate-300">
                        {wo.assignedTo}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                        {wo.dueDate}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100">
                        {totalCost.toLocaleString('fr-FR')} €
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5">
                          {renderWoStatusIcon(wo.status)}
                          <select
                            value={wo.status}
                            onChange={(e) =>
                              onUpdateWorkOrderStatus(wo.id, e.target.value as WorkOrderStatus)
                            }
                            aria-label={`Changer statut ${wo.code}`}
                            className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs font-medium text-slate-800 dark:text-slate-200"
                          >
                            <option value="Ouvert">Ouvert</option>
                            <option value="En cours">En cours</option>
                            <option value="En attente pièce">En attente pièce</option>
                            <option value="Clôturé">Clôturé</option>
                          </select>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'equipments' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {siteEquipments.map((eq) => (
            <div
              key={eq.id}
              className="flex flex-col justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                      {eq.code}
                    </span>
                    {' · '}
                    <span>{eq.category}</span>
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {eq.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {eq.manufacturer} {eq.model} · {eq.zone}
                  </p>
                </div>
                <QrCodeSvg value={`M360:${eq.code}`} size={64} className="shrink-0" />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 border-y border-slate-200 dark:border-slate-800 py-3 text-xs">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">OEE</div>
                  <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {eq.oeePercent.toFixed(1)} %
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">MTBF</div>
                  <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {eq.mtbfHours} h
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Révision</div>
                  <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {eq.nextRevisionDate}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3">
                <select
                  value={eq.status}
                  onChange={(e) =>
                    onUpdateEquipmentStatus(eq.id, e.target.value as Equipment['status'])
                  }
                  aria-label={`Statut ${eq.code}`}
                  className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200"
                >
                  <option value="En service">En service</option>
                  <option value="Dégradé">Dégradé</option>
                  <option value="Arrêt panne">Arrêt panne</option>
                  <option value="Consigné">Consigné</option>
                </select>

                <button
                  type="button"
                  onClick={() => onInspectEquipment(eq)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  <QrCode className="h-3.5 w-3.5" /> Fiche 360°
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'planning' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Échéancier des révisions préventives & visites réglementaires
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Classé par prochaine échéance
            </span>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {[...siteEquipments]
              .sort((a, b) => a.nextRevisionDate.localeCompare(b.nextRevisionDate))
              .map((eq) => (
                <div
                  key={eq.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                        {eq.code}
                      </span>
                      <span>·</span>
                      <span>{eq.zone}</span>
                    </div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                      {eq.name}
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <div className="text-xs text-slate-500 dark:text-slate-400">Prochaine révision</div>
                      <div className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {eq.nextRevisionDate}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setNewEqId(eq.id);
                        setNewType('Préventif');
                        setNewTitle(`Révision préventive planifiée — ${eq.name}`);
                        setIsNewModalOpen(true);
                      }}
                      className="rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      Planifier OT
                    </button>
                  </div>
                </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'technicians' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Suivi des techniciens & charge d’intervention
              </h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {state.users.length} intervenants actifs
            </span>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {state.users.map((user) => {
              const userOrders = state.workOrders.filter((w) => w.assignedTo === user.name);
              const openCount = userOrders.filter((w) => w.status !== 'Clôturé').length;
              const closedCount = userOrders.filter((w) => w.status === 'Clôturé').length;
              const totalHours = userOrders.reduce((s, w) => s + w.durationHours, 0);
              const site = state.sites.find((s) => s.id === user.siteId);

              return (
                <div
                  key={user.id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-5 py-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {user.name}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        · {user.role} · {site?.city ?? 'Multi-sites'}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Habilitations : {user.certifications.join(' · ')}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-6 text-xs">
                    <div>
                      <div className="text-slate-500 dark:text-slate-400">OT actifs</div>
                      <div className="font-mono text-sm font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                        {openCount}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 dark:text-slate-400">Clôturés</div>
                      <div className="font-mono text-sm font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {closedCount}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 dark:text-slate-400">Heures planifiées</div>
                      <div className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {totalHours.toFixed(1)} h
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setNewAssignee(user.name);
                        setIsNewModalOpen(true);
                      }}
                      className="rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      Affecter un OT
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'automations' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="flex items-start gap-2.5">
              <Zap className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Moteur d’automatisation des tâches de maintenance
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Déclenchement automatique des ordres de travail et demandes d’achat selon les seuils capteurs, stocks et métrologie.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                let actions = 0;
                const today = new Date().toISOString().slice(0, 10);

                if (rulesEnabled['rule-vib']) {
                  state.predictiveReadings
                    .filter((r) => r.vibrationRmsMmS >= 7.1)
                    .forEach((r) => {
                      const alreadyOpen = state.workOrders.some(
                        (w) =>
                          w.equipmentId === r.equipmentId &&
                          w.status !== 'Clôturé' &&
                          w.type === 'Prédictif'
                      );
                      if (!alreadyOpen) {
                        const eq = state.equipments.find((e) => e.id === r.equipmentId);
                        onCreateWorkOrder({
                          id: `wo-auto-vib-${Date.now()}-${r.equipmentId}`,
                          code: `OT-2026-${107 + state.workOrders.length + actions}`,
                          title: `Auto-règle vibration (${r.vibrationRmsMmS} mm/s) — ${eq?.code ?? r.equipmentId}`,
                          equipmentId: r.equipmentId,
                          siteId: eq?.siteId ?? 'site-lyon',
                          type: 'Prédictif',
                          priority: 'Critique',
                          status: 'Ouvert',
                          assignedTo: currentUserName,
                          dueDate: today,
                          createdAt: today,
                          durationHours: 3.0,
                          costLaborEur: 210,
                          costPartsEur: 0,
                          notes: r.diagnosisSummary,
                          lotoRequired: true,
                          lotoVerified: false,
                          partsUsed: [],
                        });
                        actions += 1;
                      }
                    });
                }

                if (rulesEnabled['rule-stock']) {
                  state.spareParts
                    .filter((p) => p.quantity <= p.minThreshold)
                    .forEach((p) => {
                      const hasPr = state.purchaseRequests.some(
                        (pr) => pr.partId === p.id && pr.status !== 'Reçue'
                      );
                      if (!hasPr) {
                        const qty = Math.max(2, p.minThreshold * 2 - p.quantity);
                        onCreatePurchaseRequest({
                          id: `pr-auto-${Date.now()}-${p.id}`,
                          code: `DA-2026-${52 + state.purchaseRequests.length + actions}`,
                          partId: p.id,
                          partName: p.name,
                          quantity: qty,
                          estimatedCostEur: qty * p.unitCostEur,
                          supplier: p.supplier,
                          status: 'Demandée',
                          requestedBy: 'Moteur Automatisation',
                          createdAt: today,
                        });
                        actions += 1;
                      }
                    });
                }

                if (rulesEnabled['rule-cal']) {
                  state.instrumentLoops
                    .filter((l) => l.status !== 'Conforme')
                    .forEach((l) => {
                      const alreadyOpen = state.workOrders.some(
                        (w) =>
                          w.equipmentId === l.equipmentId &&
                          w.status !== 'Clôturé' &&
                          w.title.includes(l.tag)
                      );
                      if (!alreadyOpen) {
                        const eq = state.equipments.find((e) => e.id === l.equipmentId);
                        onCreateWorkOrder({
                          id: `wo-auto-cal-${Date.now()}-${l.id}`,
                          code: `OT-2026-${107 + state.workOrders.length + actions}`,
                          title: `Auto-règle métrologie ${l.tag} (dérive ${l.driftPercent}%)`,
                          equipmentId: l.equipmentId,
                          siteId: eq?.siteId ?? 'site-nantes',
                          type: 'Préventif',
                          priority: 'Haute',
                          status: 'Ouvert',
                          assignedTo: currentUserName,
                          dueDate: today,
                          createdAt: today,
                          durationHours: 2.0,
                          costLaborEur: 140,
                          costPartsEur: 0,
                          notes: `Dérive détectée sur boucle ${l.tag}. Étalonnage COFRAC requis.`,
                          lotoRequired: true,
                          lotoVerified: false,
                          partsUsed: [],
                        });
                        actions += 1;
                      }
                    });
                }

                setAutomationReport(
                  actions > 0
                    ? `${actions} tâche${actions > 1 ? 's' : ''} générée${actions > 1 ? 's' : ''} automatiquement dans GMAO / Achats.`
                    : 'Contrôle terminé : toutes les anomalies actives disposent déjà d’un OT ou d’une DA en cours.'
                );
              }}
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
            >
              <Play className="h-3.5 w-3.5" /> Exécuter les règles maintenant
            </button>
          </div>

          {automationReport && (
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {automationReport}
            </p>
          )}

          <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
            {[
              {
                id: 'rule-vib',
                title: 'Règle 01 · Seuil vibratoire critique ISO 10816 (> 7.1 mm/s RMS)',
                action: 'Crée automatiquement un OT Prédictif priorité Critique avec exigence LOTO.',
              },
              {
                id: 'rule-stock',
                title: 'Règle 02 · Rupture ou seuil stock critique pièce de rechange',
                action: 'Génère une Demande d’Achat (DA) vers le fournisseur référencé pour réapprovisionner à 2x le seuil.',
              },
              {
                id: 'rule-cal',
                title: 'Règle 03 · Dérive capteur ou échéance étalonnage métrologie dépassée',
                action: 'Planifie un OT Préventif de recalibration boucle 4-20 mA / HART.',
              },
            ].map((rule) => (
              <div key={rule.id} className="flex items-center justify-between gap-4 p-4">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {rule.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {rule.action}
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={Boolean(rulesEnabled[rule.id])}
                    onChange={() =>
                      setRulesEnabled((prev) => ({ ...prev, [rule.id]: !prev[rule.id] }))
                    }
                    className="rounded border-slate-300 text-blue-600"
                  />
                  {rulesEnabled[rule.id] ? 'Active' : 'Désactivée'}
                </label>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal Création OT */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Créer un ordre de travail (OT)
              </h2>
              <button
                type="button"
                onClick={() => {
                  setIsNewModalOpen(false);
                  onClearPreselectedEquipment();
                }}
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitNewWo} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Équipement concerné
                </label>
                <select
                  value={newEqId}
                  onChange={(e) => setNewEqId(e.target.value)}
                  className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                >
                  {state.equipments.map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.code} — {eq.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Intitulé de l’intervention
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ex. Remplacement capteur fin de course ou contrôle variateur..."
                  className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Type
                  </label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as WorkOrderType)}
                    className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="Correctif">Correctif</option>
                    <option value="Préventif">Préventif</option>
                    <option value="Prédictif">Prédictif</option>
                    <option value="Amélioratif">Amélioratif</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Priorité
                  </label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as WorkOrderPriority)}
                    className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="Critique">Critique</option>
                    <option value="Haute">Haute</option>
                    <option value="Normale">Normale</option>
                    <option value="Basse">Basse</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Intervenant affecté
                  </label>
                  <select
                    value={newAssignee}
                    onChange={(e) => setNewAssignee(e.target.value)}
                    className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  >
                    {state.users.map((u) => (
                      <option key={u.id} value={u.name}>
                        {u.name} ({u.role})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Échéance
                  </label>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Instructions / Constat terrain
                </label>
                <textarea
                  rows={3}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Détails techniques, outillage ou mesures préalables..."
                  className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={newLoto}
                  onChange={(e) => setNewLoto(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                Consignation sécurité LOTO requise avant intervention
              </label>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsNewModalOpen(false);
                    onClearPreselectedEquipment();
                  }}
                  className="rounded-md border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Enregistrer OT
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
