import { useMemo, useState } from 'react';
import { Gauge, CheckCircle2, AlertTriangle, Sliders } from 'lucide-react';
import type { PlantState } from '../types/maintenance';

interface InstrumentationViewProps {
  state: PlantState;
  onCalibrateLoop: (loopId: string) => void;
}

export function InstrumentationView({ state, onCalibrateLoop }: InstrumentationViewProps) {
  const [selectedLoopId, setSelectedLoopId] = useState(state.instrumentLoops[0]?.id || '');
  const selectedLoop =
    state.instrumentLoops.find((l) => l.id === selectedLoopId) || state.instrumentLoops[0];

  const [kp, setKp] = useState(selectedLoop?.pid.kp ?? 2.0);
  const [ki, setKi] = useState(selectedLoop?.pid.ki ?? 0.4);
  const [kd, setKd] = useState(selectedLoop?.pid.kd ?? 0.08);

  const handleSelectLoop = (id: string) => {
    setSelectedLoopId(id);
    const loop = state.instrumentLoops.find((l) => l.id === id);
    if (loop) {
      setKp(loop.pid.kp);
      setKi(loop.pid.ki);
      setKd(loop.pid.kd);
    }
  };

  // Compute simulated PID step response curve (0..30s)
  const pidPoints = useMemo(() => {
    const pts: { t: number; pv: number }[] = [];
    let pv = 0.2;
    let integral = 0;
    let prevErr = 0.8;
    const sp = 1.0;
    const dt = 0.5;
    for (let i = 0; i <= 60; i++) {
      const t = i * dt;
      const err = sp - pv;
      integral += err * dt;
      const deriv = (err - prevErr) / dt;
      const output = Math.max(0, Math.min(2.0, kp * err + ki * integral + kd * deriv));
      pv = pv + (output - pv * 0.85) * 0.14;
      prevErr = err;
      pts.push({ t, pv: Math.max(0, Math.min(1.45, pv)) });
    }
    return pts;
  }, [kp, ki, kd]);

  const svgPath = useMemo(() => {
    return pidPoints
      .map((p, idx) => {
        const x = 40 + (p.t / 30) * 520;
        const y = 160 - (p.pv / 1.4) * 130;
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [pidPoints]);

  if (!selectedLoop) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Instrumentation, capteurs & régulation PID
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Transmetteurs 4-20 mA / HART, simulation de réponse PID et carnet d’étalonnage métrologique.
        </p>
      </div>

      {/* Calibration Table */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <div className="border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Boucles de mesure & étalonnage
          </h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
              <th className="px-5 py-2.5">Repère TAG</th>
              <th className="px-4 py-2.5">Grandeur</th>
              <th className="px-4 py-2.5 text-right">Consigne / Mesure</th>
              <th className="px-4 py-2.5 text-right">Sortie vanne</th>
              <th className="px-4 py-2.5 text-right">Dérive</th>
              <th className="px-4 py-2.5">Statut métrologie</th>
              <th className="px-5 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {state.instrumentLoops.map((loop) => (
              <tr
                key={loop.id}
                onClick={() => handleSelectLoop(loop.id)}
                className={`cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                  loop.id === selectedLoop.id ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
                }`}
              >
                <td className="px-5 py-3 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                  {loop.tag}
                </td>
                <td className="px-4 py-3 text-xs text-slate-800 dark:text-slate-200">
                  {loop.variable} ({loop.rangeMin}–{loop.rangeMax} {loop.unit})
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100">
                  {loop.setpoint} / {loop.processValue} {loop.unit}
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                  {loop.outputPercent.toFixed(1)} %
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100">
                  ±{loop.driftPercent.toFixed(2)} %
                </td>
                <td className="px-4 py-3 text-xs">
                  {loop.status === 'Conforme' ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Conforme
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                      <AlertTriangle className="h-3.5 w-3.5" /> {loop.status}
                    </span>
                  )}
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCalibrateLoop(loop.id);
                    }}
                    className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    Valider étalonnage
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Interactive PID Simulator */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Simulateur de réponse indicielle PID — Boucle {selectedLoop.tag}
              </h2>
            </div>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              Consigne normalisée (SP = 1.0)
            </span>
          </div>

          <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3">
            <svg viewBox="0 0 580 185" className="w-full h-52">
              {/* Grid lines */}
              <line x1="40" y1="160" x2="560" y2="160" stroke="currentColor" className="text-slate-300 dark:text-slate-700" strokeWidth="1" />
              <line x1="40" y1="30" x2="40" y2="160" stroke="currentColor" className="text-slate-300 dark:text-slate-700" strokeWidth="1" />
              {/* Setpoint dashed line (pv = 1.0 -> y = 160 - (1.0/1.4)*130 = 67.1) */}
              <line x1="40" y1="67.1" x2="560" y2="67.1" stroke="#16A34A" strokeWidth="1.5" strokeDasharray="5 4" />
              <text x="46" y="61" className="fill-emerald-700 dark:fill-emerald-400 text-[10px] font-mono">
                Consigne SP ({selectedLoop.setpoint} {selectedLoop.unit})
              </text>
              {/* Response curve */}
              <path d={svgPath} fill="none" stroke="#2563EB" strokeWidth="2.5" />
              <text x="520" y="176" className="fill-slate-500 text-[10px] font-mono">
                Temps (30 s)
              </text>
            </svg>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Réglage des gains PID
            </h2>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-700 dark:text-slate-300">Gain Proportionnel (Kp)</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">{kp.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.2"
                max="5.0"
                step="0.1"
                value={kp}
                onChange={(e) => setKp(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-700 dark:text-slate-300">Action Intégrale (Ki)</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">{ki.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="1.5"
                step="0.05"
                value={ki}
                onChange={(e) => setKi(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-700 dark:text-slate-300">Action Dérivée (Kd)</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">{kd.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="0.5"
                step="0.02"
                value={kd}
                onChange={(e) => setKd(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-3 text-xs text-slate-500 dark:text-slate-400">
            Dernier certificat : <span className="font-mono">{selectedLoop.lastCalibrationDate}</span> · Prochain :{' '}
            <span className="font-mono">{selectedLoop.nextCalibrationDate}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
