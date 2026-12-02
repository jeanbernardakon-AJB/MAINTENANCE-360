import { useState } from 'react';
import {
  Droplets,
  Wind,
  AlertTriangle,
  CheckCircle2,
  Wrench,
  ShieldAlert,
  Gauge,
  PencilRuler,
} from 'lucide-react';
import type { PlantState, TechDocument, WorkOrder } from '../types/maintenance';
import { SchematicViewer } from './SchematicViewer';
import { SchematicEditorModal } from './SchematicEditorModal';

interface FluidSystemsViewProps {
  state: PlantState;
  currentUserName: string;
  onCreateWorkOrder: (wo: WorkOrder) => void;
  onAddDocument: (doc: TechDocument) => void;
}

interface HydraulicUnit {
  id: string;
  code: string;
  name: string;
  equipmentId: string;
  pressureBar: number;
  maxPressureBar: number;
  oilTempC: number;
  tankLevelPercent: number;
  isoCleanliness: string;
  filterDeltaPBar: number;
  accuPrechargeBar: number;
  oilGrade: string;
  status: 'Nominal' | 'À surveiller';
}

interface PneumaticZone {
  id: string;
  code: string;
  name: string;
  equipmentId: string;
  linePressureBar: number;
  flowNm3h: number;
  dewPointC: number;
  frlFilterStatus: 'Conforme' | 'À purger';
  leakPoints: {
    id: string;
    location: string;
    flowLMin: number;
    annualCostEur: number;
    severity: 'Critique' | 'Modérée';
  }[];
}

const HYDRAULIC_UNITS: HydraulicUnit[] = [
  {
    id: 'hyd-1',
    code: 'HYD-L4-01',
    name: 'Centrale hydraulique Rexroth — Serrage & Refroidissement broche L4',
    equipmentId: 'eq-cnc-02',
    pressureBar: 142,
    maxPressureBar: 160,
    oilTempC: 41.5,
    tankLevelPercent: 86,
    isoCleanliness: '17/15/12 (ISO 4406)',
    filterDeltaPBar: 1.1,
    accuPrechargeBar: 90,
    oilGrade: 'ISO VG 46 Anti-usure',
    status: 'Nominal',
  },
  {
    id: 'hyd-2',
    code: 'HYD-PR-02',
    name: 'Groupe haute pression Parker — Vérin transfert & bridage lourd',
    equipmentId: 'eq-pump-03',
    pressureBar: 196,
    maxPressureBar: 210,
    oilTempC: 58.2,
    tankLevelPercent: 64,
    isoCleanliness: '20/18/15 (Colmatage filtre)',
    filterDeltaPBar: 2.9,
    accuPrechargeBar: 110,
    oilGrade: 'ISO VG 46 HLP',
    status: 'À surveiller',
  },
];

const PNEUMATIC_ZONES: PneumaticZone[] = [
  {
    id: 'pneu-1',
    code: 'AIR-L4-FRL',
    name: 'Réseau air comprimé Ligne 4 — Îlot Festo CPX-MPA & bridage',
    equipmentId: 'eq-cnc-02',
    linePressureBar: 6.1,
    flowNm3h: 148,
    dewPointC: 3.2,
    frlFilterStatus: 'Conforme',
    leakPoints: [
      {
        id: 'lk-1',
        location: 'Raccord rapide Ø10 mm — Distributeur YV14 bridage poste B',
        flowLMin: 14.5,
        annualCostEur: 490,
        severity: 'Critique',
      },
      {
        id: 'lk-2',
        location: 'Joint tige vérin éjection C04 — Convoyeur sortie',
        flowLMin: 5.2,
        annualCostEur: 175,
        severity: 'Modérée',
      },
    ],
  },
  {
    id: 'pneu-2',
    code: 'AIR-UT-01',
    name: 'Collecteur principal Utilités Nord — Sortie sécheur GA55+',
    equipmentId: 'eq-comp-01',
    linePressureBar: 8.2,
    flowNm3h: 412,
    dewPointC: 2.8,
    frlFilterStatus: 'À purger',
    leakPoints: [
      {
        id: 'lk-3',
        location: 'Purgeur automatique condensats cuve tampon 1000 L',
        flowLMin: 9.0,
        annualCostEur: 305,
        severity: 'Modérée',
      },
    ],
  },
];

export function FluidSystemsView({
  state,
  currentUserName,
  onCreateWorkOrder,
  onAddDocument,
}: FluidSystemsViewProps) {
  const [discipline, setDiscipline] = useState<'hydraulic' | 'pneumatic'>('hydraulic');
  const [selectedHydId, setSelectedHydId] = useState(HYDRAULIC_UNITS[0].id);
  const [selectedPneuId, setSelectedPneuId] = useState(PNEUMATIC_ZONES[0].id);

  // Interactive isolated test toggles
  const [accuDepressurized, setAccuDepressurized] = useState(false);
  const [pneuPurgeTest, setPneuPurgeTest] = useState(false);
  const [otNotice, setOtNotice] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);

  const hyd = HYDRAULIC_UNITS.find((u) => u.id === selectedHydId) || HYDRAULIC_UNITS[0];
  const pneu = PNEUMATIC_ZONES.find((z) => z.id === selectedPneuId) || PNEUMATIC_ZONES[0];

  const handleCreateFluidOt = (title: string, equipmentId: string, notes: string) => {
    const eq = state.equipments.find((e) => e.id === equipmentId);
    const nextNum = 107 + state.workOrders.length;
    onCreateWorkOrder({
      id: `wo-fluid-${Date.now()}`,
      code: `OT-2026-${nextNum}`,
      title,
      equipmentId,
      siteId: eq?.siteId ?? 'site-lyon',
      type: 'Correctif',
      priority: 'Haute',
      status: 'Ouvert',
      assignedTo: currentUserName,
      dueDate: new Date().toISOString().slice(0, 10),
      createdAt: new Date().toISOString().slice(0, 10),
      durationHours: 2.0,
      costLaborEur: 140,
      costPartsEur: 0,
      notes,
      lotoRequired: true,
      lotoVerified: false,
      partsUsed: [],
    });
    setOtNotice(`Ordre de travail créé dans la GMAO : ${title}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Hydraulique & Pneumatique industrielle
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Centrales hydrauliques haute pression, filtration ISO 4406, réseaux air comprimé FRL et détection de fuites.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              setDiscipline('hydraulic');
              setOtNotice('');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              discipline === 'hydraulic'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Droplets className="h-3.5 w-3.5" /> Hydraulique ({HYDRAULIC_UNITS.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setDiscipline('pneumatic');
              setOtNotice('');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              discipline === 'pneumatic'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Wind className="h-3.5 w-3.5" /> Pneumatique ({PNEUMATIC_ZONES.length})
          </button>
        </div>
      </div>

      {otNotice && (
        <div className="rounded-md border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          {otNotice}
        </div>
      )}

      {discipline === 'hydraulic' ? (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <select
              value={hyd.id}
              onChange={(e) => setSelectedHydId(e.target.value)}
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100"
            >
              {HYDRAULIC_UNITS.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code} — {u.name}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditorOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <PencilRuler className="h-3.5 w-3.5 text-sky-400" /> Créer un schéma hydraulique
              </button>
              <button
                type="button"
                onClick={() =>
                  handleCreateFluidOt(
                    `Maintenance hydraulique — Contrôle filtre & huile ${hyd.code}`,
                    hyd.equipmentId,
                    `ΔP filtre : ${hyd.filterDeltaPBar} bar · Propreté ${hyd.isoCleanliness} · Température ${hyd.oilTempC} °C.`
                  )
                }
                className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                <Wrench className="h-3.5 w-3.5" /> Créer OT Hydraulique
              </button>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Pression circuit</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {accuDepressurized ? 0 : hyd.pressureBar} bar
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Limiteur : {hyd.maxPressureBar} bar
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Température huile</div>
              <div
                className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
                  hyd.oilTempC > 55
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {hyd.oilTempC.toFixed(1)} °C
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{hyd.oilGrade}</div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Niveau bâche</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {hyd.tankLevelPercent} %
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Seuil min : 60 %</div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">ΔP Filtre retour</div>
              <div
                className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
                  hyd.filterDeltaPBar >= 2.5
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {hyd.filterDeltaPBar.toFixed(1)} bar
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Alarme colmatage : 2.5 bar</div>
            </div>
            <div className="p-4 col-span-2 lg:col-span-1">
              <div className="text-xs text-slate-500 dark:text-slate-400">Propreté ISO 4406</div>
              <div className="mt-1 font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                {hyd.isoCleanliness}
              </div>
              <div className="mt-0.5 text-xs">
                {hyd.status === 'Nominal' ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Nominal
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="h-3.5 w-3.5" /> À surveiller
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Hydraulic Schematic + Safety */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Schéma synoptique hydraulique — {hyd.code}
                </h2>
                <button
                  type="button"
                  onClick={() => setAccuDepressurized((v) => !v)}
                  className="rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {accuDepressurized ? 'Remettre en pression' : 'Simuler décharge accumulateur N₂'}
                </button>
              </div>

              <SchematicViewer
                category="Schéma hydraulique"
                title={hyd.name}
                code={hyd.code}
                equipmentCode={state.equipments.find((e) => e.id === hyd.equipmentId)?.code}
                version="ISO 1219-1"
                liveParams={{
                  pressureBar: hyd.pressureBar,
                  maxPressureBar: hyd.maxPressureBar,
                  oilTempC: hyd.oilTempC,
                  tankLevelPercent: hyd.tankLevelPercent,
                  filterDeltaPBar: hyd.filterDeltaPBar,
                  accuPrechargeBar: hyd.accuPrechargeBar,
                  accuDepressurized,
                }}
              />
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Consignes sécurité haute pression
                </h2>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4 leading-relaxed">
                <li>Toujours consigner le moteur pompe (LOTO) et ouvrir la vanne de décharge accumulateur avant toute intervention.</li>
                <li>Vérifier le manomètre physique à <strong>0 bar</strong> avant de desserrer un raccord JIC/BSPP.</li>
                <li>Ne jamais rechercher une fuite hydraulique à la main (risque d’injection sous-cutanée à {hyd.pressureBar} bar).</li>
                <li>Remplacer la cartouche filtrante dès que ΔP atteint 2.5 bar à température nominale.</li>
              </ul>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <select
              value={pneu.id}
              onChange={(e) => setSelectedPneuId(e.target.value)}
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100"
            >
              {PNEUMATIC_ZONES.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.code} — {z.name}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditorOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                <PencilRuler className="h-3.5 w-3.5" /> Créer un schéma pneumatique
              </button>
              <button
                type="button"
                onClick={() => setPneuPurgeTest((v) => !v)}
                className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                {pneuPurgeTest ? 'Fermer purge FRL' : 'Tester purge condensats FRL'}
              </button>
            </div>
          </div>

          {/* Pneumatic Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Pression ligne</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {pneuPurgeTest ? '3.4' : pneu.linePressureBar.toFixed(1)} bar
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Seuil mini : 5.5 bar</div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Débit instantané</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {pneu.flowNm3h} Nm³/h
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Réseau air traité</div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Point de rosée</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                +{pneu.dewPointC.toFixed(1)} °C
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Classe ISO 8573-1 : 4</div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">État groupe FRL</div>
              <div className="mt-1 text-sm font-semibold">
                {pneu.frlFilterStatus === 'Conforme' ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" /> Conforme
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="h-4 w-4" /> Purge requise
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Pneumatic Circuit SVG */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="flex items-center gap-2 mb-4">
              <Gauge className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Chaîne de traitement et distribution pneumatique — {pneu.code}
              </h2>
            </div>
            <SchematicViewer
              category="Schéma pneumatique"
              title={pneu.name}
              code={pneu.code}
              equipmentCode={state.equipments.find((e) => e.id === pneu.equipmentId)?.code}
              version="ISO 1219-1"
              liveParams={{
                linePressureBar: pneu.linePressureBar,
                flowNm3h: pneu.flowNm3h,
                dewPointC: pneu.dewPointC,
                pneuPurgeTest,
              }}
            />
          </div>

          {/* Ultrasonic Leak Detection Table */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <div className="border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Campagne de détection de fuites par ultrasons ({pneu.leakPoints.length})
              </h2>
            </div>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="px-5 py-2.5">Localisation de la fuite</th>
                  <th className="px-4 py-2.5 text-right">Débit estimé</th>
                  <th className="px-4 py-2.5 text-right">Coût annuel</th>
                  <th className="px-4 py-2.5">Gravité</th>
                  <th className="px-5 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {pneu.leakPoints.map((leak) => (
                  <tr key={leak.id}>
                    <td className="px-5 py-3 text-xs font-medium text-slate-900 dark:text-slate-100">
                      {leak.location}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100">
                      {leak.flowLMin.toFixed(1)} L/min
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-amber-700 dark:text-amber-400 font-semibold">
                      {leak.annualCostEur} €/an
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={
                          leak.severity === 'Critique'
                            ? 'text-red-600 dark:text-red-400 font-medium'
                            : 'text-amber-700 dark:text-amber-400 font-medium'
                        }
                      >
                        {leak.severity}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          handleCreateFluidOt(
                            `Correction fuite air comprimé — ${leak.location.slice(0, 45)}`,
                            pneu.equipmentId,
                            `Fuite détectée par ultrasons (${leak.flowLMin} L/min, perte estimée ${leak.annualCostEur} €/an). Remplacer raccord/joint.`
                          )
                        }
                        className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        Créer OT fuite
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {state.documents.some(
        (d) =>
          (d.category === 'Schéma hydraulique' || d.category === 'Schéma pneumatique') &&
          d.schematicData
      ) && (
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Schémas hydrauliques & pneumatiques créés dans l’éditeur CAO
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {state.documents
              .filter(
                (d) =>
                  (d.category === 'Schéma hydraulique' || d.category === 'Schéma pneumatique') &&
                  d.schematicData
              )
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
          key={discipline}
          isOpen={editorOpen}
          onClose={() => setEditorOpen(false)}
          equipments={state.equipments}
          currentUserName={currentUserName}
          initialDiscipline={
            discipline === 'hydraulic' ? 'Schéma hydraulique' : 'Schéma pneumatique'
          }
          onSaveDocument={(doc) => onAddDocument(doc)}
        />
      )}
    </div>
  );
}
