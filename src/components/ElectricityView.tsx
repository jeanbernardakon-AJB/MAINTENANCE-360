import { useState } from 'react';
import { Zap, CheckCircle2, AlertTriangle, Lock, PencilRuler } from 'lucide-react';
import type { PlantState, TechDocument } from '../types/maintenance';
import { SchematicViewer } from './SchematicViewer';
import { SchematicEditorModal } from './SchematicEditorModal';

interface ElectricityViewProps {
  state: PlantState;
  currentUserName: string;
  onAddDocument: (doc: TechDocument) => void;
}

export function ElectricityView({
  state,
  currentUserName,
  onAddDocument,
}: ElectricityViewProps) {
  const [selectedId, setSelectedId] = useState(state.electricalCircuits[0]?.id || '');
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [editorOpen, setEditorOpen] = useState(false);

  const circuit =
    state.electricalCircuits.find((c) => c.id === selectedId) || state.electricalCircuits[0];
  if (!circuit) return null;

  const eq = state.equipments.find((e) => e.id === circuit.equipmentId);
  const loadRatio =
    circuit.nominalCurrentA > 0
      ? Math.round((circuit.actualCurrentA / circuit.nominalCurrentA) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Électricité industrielle & variateurs
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Schémas unifilaires, armoires TGBT, variateurs de fréquence, protections et dépannage guidé.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={circuit.id}
            onChange={(e) => setSelectedId(e.target.value)}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100"
          >
            {state.electricalCircuits.map((c) => {
              const machine = state.equipments.find((e) => e.id === c.equipmentId);
              return (
                <option key={c.id} value={c.id}>
                  {c.cabinetCode} — {machine?.name ?? c.equipmentId}
                </option>
              );
            })}
          </select>

          <button
            type="button"
            onClick={() => setEditorOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <PencilRuler className="h-3.5 w-3.5" /> Créer un schéma électrique
          </button>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Tension réseau</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {circuit.voltageV} V · {circuit.frequencyHz} Hz
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Intensité mesurée</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {circuit.actualCurrentA} / {circuit.nominalCurrentA} A ({loadRatio}%)
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Variateur VFD</div>
          <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {circuit.vfdFreqHz} Hz
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{circuit.vfdModel}</div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Isolement 500V DC</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {circuit.insulationMohm} MΩ
          </div>
        </div>
        <div className="p-4 col-span-2 lg:col-span-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">Point chaud IR</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {circuit.lastThermographyMaxC.toFixed(1)} °C
          </div>
        </div>
      </div>

      {/* Single-line SVG Schematic & Troubleshooting */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Schéma unifilaire départ moteur — {circuit.cabinetCode}
              </h2>
            </div>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {circuit.breakerState === 'Fermé' ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Sous tension
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                  <Lock className="h-3.5 w-3.5" /> Circuit ouvert / Consigné
                </span>
              )}
            </span>
          </div>

          <SchematicViewer
            category="Schéma électrique"
            title={`Schéma unifilaire & commande 24V — ${eq?.name ?? circuit.cabinetCode}`}
            code={circuit.cabinetCode}
            equipmentCode={eq?.code}
            version="IEC 60617"
            liveParams={{
              voltageV: circuit.voltageV,
              currentA: circuit.actualCurrentA,
              nominalCurrentA: circuit.nominalCurrentA,
              vfdModel: circuit.vfdModel,
              vfdFreqHz: circuit.vfdFreqHz,
              breakerState: circuit.breakerState,
              thermalRelayOk: circuit.thermalRelayOk,
              insulationMohm: circuit.insulationMohm,
              powerKw: eq?.powerKw,
              cabinetCode: circuit.cabinetCode,
            }}
          />
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Procédure de dépannage électrique
            </h2>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {circuit.troubleshootingSteps.map((step, i) => {
              const key = `${circuit.id}-${i}`;
              const done = Boolean(checkedSteps[key]);
              return (
                <label
                  key={key}
                  className="flex items-start gap-3 py-3 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => setCheckedSteps((prev) => ({ ...prev, [key]: !done }))}
                    className="mt-0.5 rounded border-slate-300 text-blue-600"
                  />
                  <span className={done ? 'line-through text-slate-400' : ''}>{step}</span>
                </label>
              );
            })}
          </div>
        </div>
      </div>

      {state.documents.some((d) => d.category === 'Schéma électrique' && d.schematicData) && (
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Schémas électriques créés dans l’éditeur CAO
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {state.documents
              .filter((d) => d.category === 'Schéma électrique' && d.schematicData)
              .map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D192B] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-sky-400">{doc.code}</span>
                    <span className="text-slate-500 dark:text-slate-400">{doc.title}</span>
                  </div>
                  <SchematicViewer
                    category={doc.category}
                    title={doc.title}
                    code={doc.code}
                    equipmentCode={state.equipments.find((e) => e.id === doc.equipmentId)?.code}
                    version={doc.version}
                    customData={doc.schematicData}
                  />
                </div>
              ))}
          </div>
        </div>
      )}

      {editorOpen && (
        <SchematicEditorModal
          isOpen={editorOpen}
          onClose={() => setEditorOpen(false)}
          equipments={state.equipments}
          currentUserName={currentUserName}
          initialDiscipline="Schéma électrique"
          onSaveDocument={(doc) => onAddDocument(doc)}
        />
      )}
    </div>
  );
}
