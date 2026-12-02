import { Download } from 'lucide-react';
import type { PlantState } from '../types/maintenance';

interface ReportsViewProps {
  state: PlantState;
  activeSiteId: string;
}

export function ReportsView({ state, activeSiteId }: ReportsViewProps) {
  const siteEquipments =
    activeSiteId === 'all'
      ? state.equipments
      : state.equipments.filter((e) => e.siteId === activeSiteId);

  const siteOrders =
    activeSiteId === 'all'
      ? state.workOrders
      : state.workOrders.filter((w) => w.siteId === activeSiteId);

  const totalLabor = siteOrders.reduce((s, w) => s + w.costLaborEur, 0);
  const totalParts = siteOrders.reduce((s, w) => s + w.costPartsEur, 0);
  const totalCost = totalLabor + totalParts;

  const preventiveCount = siteOrders.filter((w) => w.type === 'Préventif' || w.type === 'Prédictif').length;
  const correctiveCount = siteOrders.filter((w) => w.type === 'Correctif').length;
  const preventiveRatio =
    siteOrders.length > 0 ? Math.round((preventiveCount / siteOrders.length) * 100) : 0;

  const avgAvailability =
    siteEquipments.length > 0
      ? siteEquipments.reduce(
          (acc, e) => acc + (e.mtbfHours / (e.mtbfHours + e.mttrHours)) * 100,
          0
        ) / siteEquipments.length
      : 0;

  const exportCsv = () => {
    const header = [
      'Code_OT',
      'Equipement',
      'Type',
      'Priorite',
      'Statut',
      'Intervenant',
      'Duree_h',
      'Cout_MO_EUR',
      'Cout_Pieces_EUR',
      'Date_Creation',
    ].join(';');
    const rows = siteOrders.map((w) => {
      const eq = state.equipments.find((e) => e.id === w.equipmentId);
      return [
        w.code,
        eq?.code ?? w.equipmentId,
        w.type,
        w.priority,
        w.status,
        w.assignedTo,
        w.durationHours,
        w.costLaborEur,
        w.costPartsEur,
        w.createdAt,
      ].join(';');
    });
    const csvContent = [header, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maintenance360-rapport-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Gestion des performances & rapports
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Indicateurs MTBF, MTTR, disponibilité intrinsèque, OEE/TRS et analyse des coûts de maintenance.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" /> Exporter CSV
        </button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Disponibilité intrinsèque</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {avgAvailability.toFixed(2)} %
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">MTBF / (MTBF + MTTR)</div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Coût global interventions</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {totalCost.toLocaleString('fr-FR')} €
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            MO {totalLabor} € · Pièces {totalParts} €
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Part préventif / prédictif</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-blue-600 dark:text-blue-400">
            {preventiveRatio} %
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {preventiveCount} préventifs · {correctiveCount} correctifs
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Heures d’intervention</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {siteOrders.reduce((s, w) => s + w.durationHours, 0).toFixed(1)} h
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Sur {siteOrders.length} ordres de travail
          </div>
        </div>
      </div>

      {/* Equipment Reliability Table + OEE SVG Bars */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
            OEE / TRS & Disponibilité par équipement
          </h2>
          <div className="space-y-4">
            {siteEquipments.map((eq) => {
              const availability = (eq.mtbfHours / (eq.mtbfHours + eq.mttrHours)) * 100;
              return (
                <div key={eq.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      <span className="font-mono text-blue-600 dark:text-blue-400 mr-2">{eq.code}</span>
                      {eq.name}
                    </span>
                    <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      OEE {eq.oeePercent.toFixed(1)} % · Dispo {availability.toFixed(2)} %
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded ${
                        eq.oeePercent >= 90
                          ? 'bg-emerald-600'
                          : eq.oeePercent >= 75
                          ? 'bg-amber-500'
                          : 'bg-red-600'
                      }`}
                      style={{ width: `${Math.min(100, eq.oeePercent)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <div className="border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Tableau de fiabilité MTBF / MTTR
            </h2>
          </div>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="px-5 py-2.5">Équipement</th>
                <th className="px-4 py-2.5 text-right">MTBF</th>
                <th className="px-4 py-2.5 text-right">MTTR</th>
                <th className="px-5 py-2.5 text-right">Coût cumulé</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {siteEquipments.map((eq) => {
                const eqCost = state.workOrders
                  .filter((w) => w.equipmentId === eq.id)
                  .reduce((s, w) => s + w.costLaborEur + w.costPartsEur, 0);
                return (
                  <tr key={eq.id}>
                    <td className="px-5 py-3">
                      <div className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {eq.code}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{eq.name}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100">
                      {eq.mtbfHours} h
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100">
                      {eq.mttrHours.toFixed(1)} h
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {eqCost.toLocaleString('fr-FR')} €
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
