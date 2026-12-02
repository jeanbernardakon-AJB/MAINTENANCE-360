import { X, AlertTriangle, PackageX, CalendarClock, OctagonAlert, ArrowRight } from 'lucide-react';
import type { MenuSection, PlantState } from '../types/maintenance';

export interface SystemAlert {
  id: string;
  kind: 'panne' | 'retard' | 'stock' | 'revision' | 'alarme';
  title: string;
  detail: string;
  targetSection: MenuSection;
}

export function computeSystemAlerts(state: PlantState): SystemAlert[] {
  const alerts: SystemAlert[] = [];
  const today = new Date().toISOString().slice(0, 10);

  state.equipments
    .filter((e) => e.status === 'Arrêt panne')
    .forEach((e) => {
      alerts.push({
        id: `alt-eq-${e.id}`,
        kind: 'panne',
        title: `Arrêt panne : ${e.code}`,
        detail: `${e.name} (${e.zone}) est actuellement immobilisé.`,
        targetSection: 'gmao',
      });
    });

  state.scadaAlarms
    .filter((a) => !a.acknowledged)
    .forEach((a) => {
      alerts.push({
        id: `alt-scada-${a.id}`,
        kind: 'alarme',
        title: `Alarme SCADA ${a.tag}`,
        detail: a.message,
        targetSection: 'scada',
      });
    });

  state.workOrders
    .filter((w) => w.status !== 'Clôturé' && w.dueDate < today)
    .forEach((w) => {
      alerts.push({
        id: `alt-wo-${w.id}`,
        kind: 'retard',
        title: `Intervention en retard : ${w.code}`,
        detail: `${w.title} (échéance ${w.dueDate} · ${w.assignedTo})`,
        targetSection: 'gmao',
      });
    });

  state.spareParts
    .filter((p) => p.quantity <= p.minThreshold)
    .forEach((p) => {
      alerts.push({
        id: `alt-sp-${p.id}`,
        kind: 'stock',
        title: `Stock critique : ${p.sku}`,
        detail: `${p.name} — Quantité ${p.quantity} / seuil min ${p.minThreshold}`,
        targetSection: 'stocks',
      });
    });

  state.instrumentLoops
    .filter((l) => l.status !== 'Conforme')
    .forEach((l) => {
      alerts.push({
        id: `alt-inst-${l.id}`,
        kind: 'revision',
        title: `Étalonnage requis : ${l.tag}`,
        detail: `Dérive relevée de ${l.driftPercent} % (échéance ${l.nextCalibrationDate})`,
        targetSection: 'instrumentation',
      });
    });

  return alerts;
}

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  alerts: SystemAlert[];
  onNavigate: (section: MenuSection) => void;
}

export function NotificationsDrawer({
  isOpen,
  onClose,
  alerts,
  onNavigate,
}: NotificationsDrawerProps) {
  if (!isOpen) return null;

  const iconForKind = (kind: SystemAlert['kind']) => {
    switch (kind) {
      case 'panne':
        return <OctagonAlert className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" />;
      case 'alarme':
        return <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />;
      case 'stock':
        return <PackageX className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" />;
      default:
        return <CalendarClock className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50">
      <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Notifications automatiques
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {alerts.length} alerte{alerts.length > 1 ? 's' : ''} active{alerts.length > 1 ? 's' : ''} calculée{alerts.length > 1 ? 's' : ''} en temps réel
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
          {alerts.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Aucune alerte active. Toutes les installations sont nominales.
            </div>
          ) : (
            alerts.map((alert) => (
              <button
                key={alert.id}
                type="button"
                onClick={() => {
                  onNavigate(alert.targetSection);
                  onClose();
                }}
                className="flex w-full items-start gap-3 px-5 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
              >
                <div className="mt-0.5">{iconForKind(alert.kind)}</div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {alert.title}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {alert.detail}
                  </div>
                </div>
                <ArrowRight className="mt-1 h-4 w-4 text-slate-400 shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
