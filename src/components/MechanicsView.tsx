import { useState } from 'react';
import { Cog, Droplets, CheckCircle2, AlertTriangle, Gauge } from 'lucide-react';
import type { PlantState } from '../types/maintenance';

interface MechanicsViewProps {
  state: PlantState;
  onRecordGreasing: (mechId: string, bearingRef: string) => void;
}

export function MechanicsView({ state, onRecordGreasing }: MechanicsViewProps) {
  const [subTab, setSubTab] = useState<'bearings' | 'fluids'>('bearings');
  const [pneuPurgeOpen, setPneuPurgeOpen] = useState(false);
  const [hydBypass, setHydBypass] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Mécanique, pneumatique & hydraulique
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Roulements, alignement laser, graissage, centrales hydrauliques 140 bar et réseaux d’air FRL 6 bar.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1 shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('bearings')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'bearings'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Organes & Roulements
          </button>
          <button
            type="button"
            onClick={() => setSubTab('fluids')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'fluids'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Pneumatique & Hydraulique
          </button>
        </div>
      </div>

      {subTab === 'bearings' ? (
        <div className="space-y-6">
          {state.mechanicalAssemblies.map((mech) => {
            const eq = state.equipments.find((e) => e.id === mech.equipmentId);
            const alignmentWarning = mech.alignmentOffsetMm > 0.05;

            return (
              <div
                key={mech.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <Cog className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                        {eq?.code ?? mech.equipmentId}
                      </span>
                      <span>·</span>
                      <span>{mech.machineType}</span>
                    </div>
                    <h2 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                      {eq?.name ?? 'Ensemble mécanique'}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-6 text-xs">
                    <div>
                      <div className="text-slate-500 dark:text-slate-400">Alignement laser</div>
                      <div
                        className={`font-mono font-semibold tabular-nums ${
                          alignmentWarning
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {mech.alignmentOffsetMm.toFixed(2)} mm {alignmentWarning ? '(Hors tolérance ≤ 0.05)' : '(Conforme)'}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 dark:text-slate-400">Lubrifiant / Huile</div>
                      <div
                        className={`font-medium ${
                          mech.oilLevelStatus === 'Nominal'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {mech.oilLevelStatus}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 dark:text-slate-400">Accouplement · Couple</div>
                      <div className="font-mono font-medium text-slate-900 dark:text-slate-100">
                        {mech.couplingType} · {mech.torqueSpecNm} N·m
                      </div>
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                        <th className="px-5 py-2.5">Référence roulement</th>
                        <th className="px-4 py-2.5">Position</th>
                        <th className="px-4 py-2.5 text-right">Température</th>
                        <th className="px-4 py-2.5 text-right">Heures depuis graissage</th>
                        <th className="px-5 py-2.5 text-right">Action lubrification</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {mech.bearings.map((b) => {
                        const running = eq?.runningHours ?? 0;
                        const hoursSince = Math.max(0, running - b.lastGreasedHours);
                        const overdue = hoursSince >= b.lubricationIntervalH;
                        const highTemp = b.tempC >= 75;

                        return (
                          <tr key={b.ref}>
                            <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {b.ref}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                              {b.position}
                            </td>
                            <td
                              className={`px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums ${
                                highTemp
                                  ? 'text-red-600 dark:text-red-400'
                                  : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {b.tempC.toFixed(1)} °C
                            </td>
                            <td className="px-4 py-3 text-right text-xs">
                              <span
                                className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                                  overdue
                                    ? 'text-amber-700 dark:text-amber-400 font-semibold'
                                    : 'text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {overdue ? (
                                  <AlertTriangle className="h-3.5 w-3.5" />
                                ) : (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                )}
                                {hoursSince} / {b.lubricationIntervalH} h
                              </span>
                            </td>
                            <td className="px-5 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => onRecordGreasing(mech.id, b.ref)}
                                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                              >
                                <Droplets className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                                Enregistrer graissage
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Pneumatic FRL Circuit */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Gauge className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Circuit pneumatique FRL — Cellule L4 (6.0 bar)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPneuPurgeOpen((v) => !v)}
                className="rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {pneuPurgeOpen ? 'Fermer purge manuelle' : 'Tester purge condensats'}
              </button>
            </div>

            <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
              <svg viewBox="0 0 540 160" className="w-full h-40">
                <line x1="20" y1="80" x2="520" y2="80" stroke={pneuPurgeOpen ? '#D97706' : '#2563EB'} strokeWidth="3" />
                <rect x="40" y="52" width="95" height="56" rx="4" className="fill-white dark:fill-slate-900 stroke-slate-400" strokeWidth="1.5" />
                <text x="87" y="75" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[10px] font-mono font-semibold">
                  FILTRE FRL
                </text>
                <text x="87" y="92" textAnchor="middle" className="fill-slate-500 text-[9px] font-mono">
                  {pneuPurgeOpen ? 'Purge ouverte' : '5 µm · Nominal'}
                </text>

                <rect x="195" y="52" width="110" height="56" rx="4" className="fill-white dark:fill-slate-900 stroke-blue-600" strokeWidth="1.5" />
                <text x="250" y="75" textAnchor="middle" className="fill-blue-600 dark:fill-blue-400 text-[10px] font-mono font-semibold">
                  MANO {pneuPurgeOpen ? '3.2' : '6.1'} bar
                </text>
                <text x="250" y="92" textAnchor="middle" className="fill-slate-500 text-[9px] font-mono">
                  Pressostat %I0.2
                </text>

                <rect x="370" y="52" width="125" height="56" rx="4" className="fill-white dark:fill-slate-900 stroke-slate-400" strokeWidth="1.5" />
                <text x="432" y="75" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[10px] font-mono font-semibold">
                  ÎLOT FESTO 5/2
                </text>
                <text x="432" y="92" textAnchor="middle" className="fill-slate-500 text-[9px] font-mono">
                  Bridage pièce %Q0.1
                </text>
              </svg>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Vérifier le point de rosée (+3 °C sécheur GA55+) et le seuil pressostat bas à 5.5 bar avant chaque prise de poste.
            </p>
          </div>

          {/* Hydraulic Power Unit */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Droplets className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Centrale hydraulique Rexroth — Broche (140 bar)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setHydBypass((v) => !v)}
                className="rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {hydBypass ? 'Remettre en pression' : 'Simuler décharge accu'}
              </button>
            </div>

            <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
              <svg viewBox="0 0 540 160" className="w-full h-40">
                <line x1="20" y1="80" x2="520" y2="80" stroke={hydBypass ? '#DC2626' : '#0891B2'} strokeWidth="3" />
                <rect x="40" y="52" width="105" height="56" rx="4" className="fill-white dark:fill-slate-900 stroke-slate-400" strokeWidth="1.5" />
                <text x="92" y="75" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[10px] font-mono font-semibold">
                  BÂCHE HUILE 60L
                </text>
                <text x="92" y="92" textAnchor="middle" className="fill-slate-500 text-[9px] font-mono">
                  ISO VG 46 · 41 °C
                </text>

                <rect x="200" y="52" width="120" height="56" rx="4" className="fill-white dark:fill-slate-900 stroke-cyan-600" strokeWidth="1.5" />
                <text x="260" y="75" textAnchor="middle" className="fill-cyan-700 dark:fill-cyan-400 text-[10px] font-mono font-semibold">
                  POMPE {hydBypass ? '12' : '142'} bar
                </text>
                <text x="260" y="92" textAnchor="middle" className="fill-slate-500 text-[9px] font-mono">
                  Limiteur 160 bar
                </text>

                <rect x="375" y="52" width="125" height="56" rx="4" className="fill-white dark:fill-slate-900 stroke-slate-400" strokeWidth="1.5" />
                <text x="437" y="75" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[10px] font-mono font-semibold">
                  ACCU AZOTE 4L
                </text>
                <text x="437" y="92" textAnchor="middle" className="fill-slate-500 text-[9px] font-mono">
                  {hydBypass ? 'Déchargé (0 bar)' : 'Prégonflage 90 bar'}
                </text>
              </svg>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Attention sécurité : toujours décharger l’accumulateur azote et vérifier manomètre à 0 bar avant ouverture raccord.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
