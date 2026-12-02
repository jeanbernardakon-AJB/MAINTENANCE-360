import { useState } from 'react';
import { Activity, Thermometer, Wrench, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { PlantState, WorkOrder } from '../types/maintenance';

interface PredictiveViewProps {
  state: PlantState;
  currentUserName: string;
  onCreateWorkOrder: (wo: WorkOrder) => void;
}

export function PredictiveView({
  state,
  currentUserName,
  onCreateWorkOrder,
}: PredictiveViewProps) {
  const [selectedId, setSelectedId] = useState(state.predictiveReadings[0]?.id || '');
  const [createdNotice, setCreatedNotice] = useState('');

  const reading =
    state.predictiveReadings.find((r) => r.id === selectedId) || state.predictiveReadings[0];
  if (!reading) return null;

  const eq = state.equipments.find((e) => e.id === reading.equipmentId);
  const maxAmp = Math.max(8, ...reading.spectrumBars.map((b) => b.ampMmS));

  const handleGeneratePredictiveOt = () => {
    if (!eq) return;
    const nextNum = 107 + state.workOrders.length;
    onCreateWorkOrder({
      id: `wo-pred-${Date.now()}`,
      code: `OT-2026-${nextNum}`,
      title: `Intervention prédictive — Anomalie vibratoire (${reading.vibrationRmsMmS} mm/s) sur ${eq.code}`,
      equipmentId: eq.id,
      siteId: eq.siteId,
      type: 'Prédictif',
      priority: reading.anomalyScorePercent >= 75 ? 'Critique' : 'Haute',
      status: 'Ouvert',
      assignedTo: currentUserName,
      dueDate: '2026-12-05',
      createdAt: new Date().toISOString().slice(0, 10),
      durationHours: 3.0,
      costLaborEur: 210,
      costPartsEur: 0,
      notes: reading.diagnosisSummary,
      lotoRequired: true,
      lotoVerified: false,
      partsUsed: [],
    });
    setCreatedNotice(`Ordre de travail prédictif créé pour ${eq.code}.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Maintenance prédictive — Vibrations & Thermographie
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Spectre fréquentiel FFT (ISO 10816-3), suivi thermique des paliers et détection précoce d’anomalies.
          </p>
        </div>

        <select
          value={reading.id}
          onChange={(e) => {
            setSelectedId(e.target.value);
            setCreatedNotice('');
          }}
          className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100"
        >
          {state.predictiveReadings.map((r) => {
            const machine = state.equipments.find((e) => e.id === r.equipmentId);
            return (
              <option key={r.id} value={r.id}>
                {machine?.code} — {machine?.name} (Anomalie {r.anomalyScorePercent}%)
              </option>
            );
          })}
        </select>
      </div>

      {/* Machine Health Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {state.predictiveReadings.map((r) => {
          const machine = state.equipments.find((e) => e.id === r.equipmentId);
          const isSelected = r.id === reading.id;
          const critical = r.anomalyScorePercent >= 70;
          const warning = r.anomalyScorePercent >= 40 && r.anomalyScorePercent < 70;

          return (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setSelectedId(r.id);
                setCreatedNotice('');
              }}
              className={`rounded-lg border p-4 text-left transition-colors ${
                isSelected
                  ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                  {machine?.code}
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    critical
                      ? 'text-red-600 dark:text-red-400'
                      : warning
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {critical || warning ? (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  Indice {r.anomalyScorePercent} %
                </span>
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {machine?.name}
              </div>
              <div className="mt-2 flex items-center gap-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                <span>Vib : {r.vibrationRmsMmS} mm/s</span>
                <span>Palier : {r.bearingTempC} °C</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* FFT Spectrum & Thermography Details */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Spectre vibratoire FFT — {eq?.code} (Relevé {reading.timestamp})
              </h2>
            </div>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              Seuil critique ISO 10816 : 4.5 mm/s
            </span>
          </div>

          <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
            <svg viewBox="0 0 600 200" className="w-full h-52">
              {/* Threshold line at 4.5 mm/s */}
              {(() => {
                const yThresh = 165 - (4.5 / maxAmp) * 130;
                return (
                  <>
                    <line
                      x1="40"
                      y1={yThresh}
                      x2="570"
                      y2={yThresh}
                      stroke="#DC2626"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                    />
                    <text x="45" y={yThresh - 5} className="fill-red-600 dark:fill-red-400 text-[10px] font-mono">
                      Seuil alarme 4.5 mm/s
                    </text>
                  </>
                );
              })()}

              {/* Baseline */}
              <line x1="40" y1="165" x2="570" y2="165" stroke="currentColor" className="text-slate-300 dark:text-slate-700" />

              {reading.spectrumBars.map((bar, idx) => {
                const barH = (bar.ampMmS / maxAmp) * 130;
                const x = 75 + idx * 80;
                const y = 165 - barH;
                const over = bar.ampMmS >= 4.5;
                return (
                  <g key={bar.freqHz}>
                    <rect
                      x={x}
                      y={y}
                      width="36"
                      height={barH}
                      rx="3"
                      className={over ? 'fill-red-600' : 'fill-blue-600'}
                    />
                    <text
                      x={x + 18}
                      y={y - 6}
                      textAnchor="middle"
                      className="fill-slate-800 dark:fill-slate-200 text-[10px] font-mono font-semibold"
                    >
                      {bar.ampMmS.toFixed(1)}
                    </text>
                    <text
                      x={x + 18}
                      y="182"
                      textAnchor="middle"
                      className="fill-slate-500 text-[10px] font-mono"
                    >
                      {bar.freqHz} Hz
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Thermometer className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Thermographie & diagnostic
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 border-y border-slate-200 dark:border-slate-800 py-3">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">T° Palier</div>
                <div
                  className={`font-mono text-lg font-semibold tabular-nums ${
                    reading.bearingTempC >= 75
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {reading.bearingTempC.toFixed(1)} °C
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">T° Carcasse moteur</div>
                <div className="font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {reading.motorTempC.toFixed(1)} °C
                </div>
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Interprétation signature vibratoire
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {reading.diagnosisSummary}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {createdNotice && (
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {createdNotice}
              </p>
            )}
            <button
              type="button"
              onClick={handleGeneratePredictiveOt}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
            >
              <Wrench className="h-4 w-4" /> Générer OT prédictif
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
