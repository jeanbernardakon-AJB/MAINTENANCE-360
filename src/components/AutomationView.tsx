import { useState } from 'react';
import { ShieldAlert, Cpu, CheckCircle2, AlertTriangle, Play, Lock } from 'lucide-react';
import type { PlantState } from '../types/maintenance';
import { SchematicViewer } from './SchematicViewer';

interface AutomationViewProps {
  state: PlantState;
}

export function AutomationView({ state }: AutomationViewProps) {
  const [selectedPlcId, setSelectedPlcId] = useState(state.plcSystems[0]?.id || '');
  const [mode, setMode] = useState<'diagnostic' | 'simulation'>('diagnostic');
  const [humanValidated, setHumanValidated] = useState(false);
  const [simInputs, setSimInputs] = useState<Record<string, boolean>>({});
  const [activeTab, setActiveTab] = useState<'schematic' | 'io' | 'grafcet' | 'ladder'>('schematic');

  const plc = state.plcSystems.find((p) => p.id === selectedPlcId) || state.plcSystems[0];
  if (!plc) return null;

  const equipment = state.equipments.find((e) => e.id === plc.equipmentId);

  const getInputBool = (addr: string, original: boolean | number) => {
    if (typeof original !== 'boolean') return false;
    if (mode === 'simulation' && humanValidated && addr in simInputs) {
      return simInputs[addr];
    }
    return original;
  };

  const toggleSimInput = (addr: string, currentVal: boolean) => {
    if (mode !== 'simulation' || !humanValidated) return;
    setSimInputs((prev) => ({ ...prev, [addr]: !currentVal }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Automation Studio — PLC, Grafcet & Ladder
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Diagnostic des automates programmables, supervision des entrées/sorties et validation logique séquentielle.
          </p>
        </div>

        <select
          value={plc.id}
          onChange={(e) => {
            setSelectedPlcId(e.target.value);
            setSimInputs({});
          }}
          className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100"
        >
          {state.plcSystems.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} ({item.plcModel})
            </option>
          ))}
        </select>
      </div>

      {/* Industrial Safety Interlock Notice */}
      <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Protection industrielle active — Aucune commande directe machine
            </div>
            <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300">
              L’écriture directe sur les sorties automate (%Q) est verrouillée par sécurité SIL3. Le mode Simulation reste strictement isolé en banc virtuel et requiert une validation humaine.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="inline-flex rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 p-0.5">
            <button
              type="button"
              onClick={() => {
                setMode('diagnostic');
                setHumanValidated(false);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                mode === 'diagnostic'
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Lecture / Diagnostic
            </button>
            <button
              type="button"
              onClick={() => setMode('simulation')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                mode === 'simulation'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Simulation isolée
            </button>
          </div>

          {mode === 'simulation' && (
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={humanValidated}
                onChange={(e) => setHumanValidated(e.target.checked)}
                className="rounded border-slate-400 text-amber-600"
              />
              Validation humaine test isolé
            </label>
          )}
        </div>
      </div>

      {/* PLC Metadata Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Automate / Modèle</div>
          <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">{plc.plcModel}</div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Protocole / IP</div>
          <div className="mt-1 font-mono text-sm font-medium text-slate-900 dark:text-slate-100">
            {plc.protocol} · {plc.ipAddress}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Charge CPU</div>
          <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {plc.cpuLoadPercent} %
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Temps de cycle OB1</div>
          <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {plc.cycleTimeMs.toFixed(1)} ms
          </div>
        </div>
        <div className="p-4 col-span-2 lg:col-span-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">Machine rattachée</div>
          <div className="mt-1 font-mono text-sm font-semibold text-blue-600 dark:text-blue-400">
            {equipment?.code ?? '—'}
          </div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1 w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('schematic')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'schematic'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Schéma Grafcet & Ladder (CAO)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('io')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'io'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Entrées / Sorties (I/O)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('grafcet')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'grafcet'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Séquence Grafcet détaillée
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('ladder')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'ladder'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Réseaux Ladder
        </button>
      </div>

      {activeTab === 'schematic' && (
        <div className="space-y-4">
          <SchematicViewer
            category="Programme automate"
            title={`Grafcet & Ladder — ${plc.name}`}
            code={plc.id.toUpperCase()}
            equipmentCode={equipment?.code}
            version="CEI 61131-3"
            liveParams={{
              plcModel: plc.plcModel,
              ipAddress: plc.ipAddress,
              protocol: plc.protocol,
            }}
          />
        </div>
      )}

      {activeTab === 'io' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Entrées Automate (%I / %IW)
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {mode === 'simulation' && humanValidated ? 'Test virtuel actif' : 'Lecture seule'}
              </span>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {plc.inputs.map((pt) => {
                const isBool = typeof pt.value === 'boolean';
                const currentBool = getInputBool(pt.addr, pt.value);
                return (
                  <div key={pt.addr} className="flex items-center justify-between gap-4 px-5 py-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                          {pt.addr}
                        </span>
                        <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                          {pt.tag}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{pt.desc}</p>
                    </div>
                    {isBool ? (
                      <button
                        type="button"
                        disabled={mode !== 'simulation' || !humanValidated}
                        onClick={() => toggleSimInput(pt.addr, currentBool)}
                        className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-xs font-semibold shrink-0 ${
                          currentBool
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                        } ${mode === 'simulation' && humanValidated ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
                      >
                        {currentBool ? 'TRUE (1)' : 'FALSE (0)'}
                      </button>
                    ) : (
                      <span className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                        {pt.value}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Sorties Automate (%Q)
              </h2>
              <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <Lock className="h-3.5 w-3.5" /> Forçage bloqué sécurité
              </span>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {plc.outputs.map((pt) => (
                <div key={pt.addr} className="flex items-center justify-between gap-4 px-5 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                        {pt.addr}
                      </span>
                      <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                        {pt.tag}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{pt.desc}</p>
                  </div>
                  <span
                    className={`font-mono text-xs font-semibold px-2.5 py-1 rounded border shrink-0 ${
                      pt.value
                        ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {pt.value ? 'ACTIVE (1)' : 'INACTIVE (0)'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'grafcet' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex items-center gap-2 mb-5">
            <Cpu className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Graphe séquentiel Grafcet — {plc.name}
            </h2>
          </div>
          <div className="max-w-2xl mx-auto space-y-2">
            {plc.grafcetSteps.map((step, idx) => (
              <div key={step.step} className="flex flex-col items-center">
                <div
                  className={`w-full rounded-md border p-4 flex items-center justify-between gap-4 ${
                    step.fault
                      ? 'border-red-300 dark:border-red-800 bg-red-50/60 dark:bg-red-950/30'
                      : step.active
                      ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded border font-mono text-sm font-semibold ${
                        step.active
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {step.step}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {step.label}
                      </div>
                      {step.fault && (
                        <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                          <AlertTriangle className="h-3.5 w-3.5" /> {step.fault}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-xs font-medium">
                    {step.active ? (
                      <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400">
                        <Play className="h-3.5 w-3.5" /> Étape active
                      </span>
                    ) : (
                      <span className="text-slate-400">En attente</span>
                    )}
                  </div>
                </div>
                {idx < plc.grafcetSteps.length - 1 && (
                  <div className="flex flex-col items-center py-1">
                    <div className="h-3 w-px bg-slate-300 dark:bg-slate-700" />
                    <div className="flex items-center gap-2">
                      <div className="h-0.5 w-6 bg-slate-500 dark:bg-slate-400" />
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {step.transition}
                      </span>
                    </div>
                    <div className="h-3 w-px bg-slate-300 dark:bg-slate-700" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'ladder' && (
        <div className="space-y-4">
          {plc.ladderRungs.map((rung) => (
            <div
              key={rung.id}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {rung.title}
                </h3>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-medium ${
                    rung.energized
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {rung.energized ? 'Bobine alimentée' : 'Condition ouverte'}
                </span>
              </div>
              <div className="overflow-x-auto pb-2">
                <div className="flex items-center min-w-[640px] font-mono text-xs">
                  <div className="h-12 w-1 bg-slate-800 dark:bg-slate-200 shrink-0" />
                  {rung.contacts.map((c, idx) => (
                    <div key={idx} className="flex items-center flex-1">
                      <div
                        className={`h-0.5 flex-1 ${
                          c.closed ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      />
                      <div className="px-2 text-center">
                        <div className="mb-1 text-[11px] text-slate-700 dark:text-slate-300">
                          {c.label}
                        </div>
                        <div
                          className={`inline-block px-2 py-1 border rounded ${
                            c.closed
                              ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                              : 'border-red-400 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400'
                          }`}
                        >
                          {c.nc ? '—|/|—' : '—| |—'}
                        </div>
                      </div>
                    </div>
                  ))}
                  <div
                    className={`h-0.5 flex-1 ${
                      rung.energized ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  />
                  <div className="px-2 text-center">
                    <div className="mb-1 text-[11px] text-slate-700 dark:text-slate-300">
                      {rung.coil}
                    </div>
                    <div
                      className={`inline-block px-2.5 py-1 border rounded font-semibold ${
                        rung.energized
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      —( )—
                    </div>
                  </div>
                  <div className="h-0.5 w-6 bg-slate-300 dark:bg-slate-700" />
                  <div className="h-12 w-1 bg-slate-800 dark:bg-slate-200 shrink-0" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
