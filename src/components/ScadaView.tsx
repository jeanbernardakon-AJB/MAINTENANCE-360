import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, AlertTriangle, OctagonAlert, Pause, Play } from 'lucide-react';
import type { Equipment, PlantState } from '../types/maintenance';

interface ScadaViewProps {
  state: PlantState;
  currentUserName: string;
  onAcknowledgeAlarm: (alarmId: string) => void;
  onInspectEquipment: (eq: Equipment) => void;
}

export function ScadaView({
  state,
  currentUserName,
  onAcknowledgeAlarm,
  onInspectEquipment,
}: ScadaViewProps) {
  const [livePolling, setLivePolling] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!livePolling) return;
    const timer = setInterval(() => {
      setTick((t) => (t + 1) % 100);
    }, 2500);
    return () => clearInterval(timer);
  }, [livePolling]);

  // Subtle realistic process jitter around real nominal values
  const airPressure = (8.18 + Math.sin(tick * 0.4) * 0.06).toFixed(2);
  const spindleRpm = Math.round(9400 + Math.cos(tick * 0.5) * 140);
  const pasteurTemp = (74.4 + Math.sin(tick * 0.3) * 0.15).toFixed(1);
  const pumpFlow =
    state.equipments.find((e) => e.id === 'eq-pump-03')?.status === 'En service'
      ? (112.4 + Math.sin(tick * 0.6) * 1.1).toFixed(1)
      : '0.0';

  const findEq = (id: string) => state.equipments.find((e) => e.id === id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            SCADA & Supervision temps réel
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Synoptique procédé interactif, surveillance des bus industriels et acquittement des alarmes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setLivePolling((v) => !v)}
          className="inline-flex items-center gap-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          {livePolling ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {livePolling ? 'Mettre scrutation en pause' : 'Reprendre scrutation'}
        </button>
      </div>

      {/* Synoptic Plant Map */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Synoptique procédé — Utilités, Ligne CNC & Boucle Fluides
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Cliquer sur un bloc machine pour ouvrir sa fiche 360°
          </span>
        </div>

        <div className="overflow-x-auto rounded-md border border-slate-200 dark:border-slate-700 bg-[#081224] p-3">
          <svg viewBox="0 0 880 270" className="w-full min-w-[720px] h-64">
            <defs>
              <pattern id="scada-cad-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#132645" strokeWidth="0.7" />
              </pattern>
            </defs>
            <rect x="0" y="0" width="880" height="270" fill="#081224" />
            <rect x="0" y="0" width="880" height="270" fill="url(#scada-cad-grid)" />

            {/* Air distribution pipe */}
            <path d="M 190 78 L 330 78" stroke="#38BDF8" strokeWidth="3" fill="none" />
            <text x="260" y="68" textAnchor="middle" fill="#38BDF8" className="text-[10.5px] font-mono font-semibold">
              AIR {airPressure} bar
            </text>

            {/* Fluid distribution pipe */}
            <path d="M 190 198 L 330 198" stroke="#2DD4BF" strokeWidth="3" fill="none" />
            <text x="260" y="188" textAnchor="middle" fill="#2DD4BF" className="text-[10.5px] font-mono font-semibold">
              DÉBIT {pumpFlow} m³/h
            </text>

            {/* Power bus line */}
            <path d="M 520 78 L 650 78" stroke="#F59E0B" strokeWidth="2.5" strokeDasharray="5 3" fill="none" />
            <path d="M 520 198 L 650 198" stroke="#2DD4BF" strokeWidth="3" fill="none" />

            {/* Node 1: Compressor */}
            <g
              className="cursor-pointer"
              onClick={() => {
                const eq = findEq('eq-comp-01');
                if (eq) onInspectEquipment(eq);
              }}
            >
              <rect x="20" y="34" width="170" height="88" rx="6" fill="#0E1C36" stroke="#10B981" strokeWidth="2" />
              <text x="34" y="55" fill="#34D399" className="text-[10px] font-mono font-semibold">
                EQ-COMP-01 · EN SERVICE
              </text>
              <text x="34" y="75" fill="#F8FAFC" className="text-xs font-semibold">
                Compresseur GA55+
              </text>
              <text x="34" y="96" fill="#CBD5E1" className="text-[11px] font-mono">
                P: {airPressure} bar · 44.2 Hz
              </text>
              <text x="34" y="112" fill="#94A3B8" className="text-[10px] font-mono">
                T° huile : 67.4 °C
              </text>
            </g>

            {/* Node 2: CNC Line 4 */}
            <g
              className="cursor-pointer"
              onClick={() => {
                const eq = findEq('eq-cnc-02');
                if (eq) onInspectEquipment(eq);
              }}
            >
              <rect x="330" y="34" width="190" height="88" rx="6" fill="#0E1C36" stroke="#F59E0B" strokeWidth="2" />
              <text x="344" y="55" fill="#FBBF24" className="text-[10px] font-mono font-semibold">
                EQ-CNC-02 · DÉGRADÉ
              </text>
              <text x="344" y="75" fill="#F8FAFC" className="text-xs font-semibold">
                Îlot CNC & Robot L4
              </text>
              <text x="344" y="96" fill="#CBD5E1" className="text-[11px] font-mono">
                Broche : {spindleRpm} tr/min
              </text>
              <text x="344" y="112" fill="#FBBF24" className="text-[10px] font-mono">
                Alarme codeur %I0.4
              </text>
            </g>

            {/* Node 3: Electrical Cabinet */}
            <g
              className="cursor-pointer"
              onClick={() => {
                const eq = findEq('eq-elec-04');
                if (eq) onInspectEquipment(eq);
              }}
            >
              <rect x="650" y="34" width="205" height="88" rx="6" fill="#0E1C36" stroke="#10B981" strokeWidth="2" />
              <text x="664" y="55" fill="#34D399" className="text-[10px] font-mono font-semibold">
                EQ-ELEC-04 · EN SERVICE
              </text>
              <text x="664" y="75" fill="#F8FAFC" className="text-xs font-semibold">
                TGBT & Variateurs B2
              </text>
              <text x="664" y="96" fill="#CBD5E1" className="text-[11px] font-mono">
                402 V · 94.5 A · 50.0 Hz
              </text>
              <text x="664" y="112" fill="#94A3B8" className="text-[10px] font-mono">
                IR Max : 46.2 °C
              </text>
            </g>

            {/* Node 4: Pump Skid P-101 */}
            <g
              className="cursor-pointer"
              onClick={() => {
                const eq = findEq('eq-pump-03');
                if (eq) onInspectEquipment(eq);
              }}
            >
              <rect x="20" y="154" width="170" height="88" rx="6" fill="#0E1C36" stroke="#EF4444" strokeWidth="2" />
              <text x="34" y="175" fill="#F87171" className="text-[10px] font-mono font-semibold">
                EQ-PUMP-03 · ARRÊT PANNE
              </text>
              <text x="34" y="195" fill="#F8FAFC" className="text-xs font-semibold">
                Pompe Centrifuge P-101
              </text>
              <text x="34" y="216" fill="#CBD5E1" className="text-[11px] font-mono">
                Débit : {pumpFlow} m³/h
              </text>
              <text x="34" y="232" fill="#F87171" className="text-[10px] font-mono">
                Vib : 8.9 mm/s · Consignée
              </text>
            </g>

            {/* Node 5: Pasteurization Loop */}
            <g
              className="cursor-pointer"
              onClick={() => {
                const eq = findEq('eq-inst-05');
                if (eq) onInspectEquipment(eq);
              }}
            >
              <rect x="330" y="154" width="190" height="88" rx="6" fill="#0E1C36" stroke="#10B981" strokeWidth="2" />
              <text x="344" y="175" fill="#34D399" className="text-[10px] font-mono font-semibold">
                EQ-INST-05 · EN SERVICE
              </text>
              <text x="344" y="195" fill="#F8FAFC" className="text-xs font-semibold">
                Boucle Pasteurisation
              </text>
              <text x="344" y="216" fill="#CBD5E1" className="text-[11px] font-mono">
                TIC-302 : {pasteurTemp} °C
              </text>
              <text x="344" y="232" fill="#FBBF24" className="text-[10px] font-mono">
                PIC-201 : 4.58 bar (Dérive)
              </text>
            </g>

            {/* Node 6: Industrial Bus Status */}
            <g>
              <rect x="650" y="154" width="205" height="88" rx="6" fill="#0E1C36" stroke="#3B82F6" strokeWidth="1.5" />
              <text x="664" y="175" fill="#94A3B8" className="text-[10px] font-mono font-semibold">
                PASSERELLES INDUSTRIELLES
              </text>
              <text x="664" y="196" fill="#34D399" className="text-[11px] font-mono">
                Profinet IRT : OK (4.2 ms)
              </text>
              <text x="664" y="214" fill="#34D399" className="text-[11px] font-mono">
                Modbus TCP : OK (8.5 ms)
              </text>
              <text x="664" y="232" fill="#CBD5E1" className="text-[11px] font-mono">
                OPC UA Server : Connecté
              </text>
            </g>
          </svg>
        </div>
      </div>

      {/* Alarm Console */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Journal des alarmes SCADA ({state.scadaAlarms.length})
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Opérateur habilité : {currentUserName}
          </span>
        </div>
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {state.scadaAlarms.map((alarm) => (
            <div
              key={alarm.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5"
            >
              <div className="flex items-start gap-3">
                {alarm.severity === 'Critique' ? (
                  <OctagonAlert className="h-4 w-4 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                )}
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                      {alarm.tag}
                    </span>
                    <span>·</span>
                    <span className="font-mono">{alarm.timestamp}</span>
                    <span>·</span>
                    <span
                      className={
                        alarm.severity === 'Critique'
                          ? 'text-red-600 dark:text-red-400 font-medium'
                          : 'text-amber-700 dark:text-amber-400 font-medium'
                      }
                    >
                      {alarm.severity}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-slate-800 dark:text-slate-200">{alarm.message}</p>
                </div>
              </div>

              <div className="shrink-0">
                {alarm.acknowledged ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Acquittée ({alarm.acknowledgedBy})
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onAcknowledgeAlarm(alarm.id)}
                    className="rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                  >
                    Acquitter alarme
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
