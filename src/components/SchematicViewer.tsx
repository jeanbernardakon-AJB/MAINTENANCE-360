import { useMemo, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Printer,
  Sun,
  Moon,
  Maximize2,
  X,
  Play,
  Square,
} from 'lucide-react';
import type { CustomSchematicData, TechDocument } from '../types/maintenance';
import { renderNormalizedSymbolSvg } from '../data/schematicSymbols';
import {
  DEFAULT_SIM_CONTROLS,
  solveCustomSchematicSimulation,
  type SimControls,
  type SimulationResult,
} from '../utils/schematicSimulator';

export interface SchematicLiveParams {
  voltageV?: number;
  currentA?: number;
  nominalCurrentA?: number;
  vfdModel?: string;
  vfdFreqHz?: number;
  breakerState?: string;
  thermalRelayOk?: boolean;
  insulationMohm?: number;
  powerKw?: number;
  cabinetCode?: string;
  // Hydraulic
  pressureBar?: number;
  maxPressureBar?: number;
  oilTempC?: number;
  tankLevelPercent?: number;
  filterDeltaPBar?: number;
  accuPrechargeBar?: number;
  accuDepressurized?: boolean;
  // Pneumatic
  linePressureBar?: number;
  flowNm3h?: number;
  dewPointC?: number;
  pneuPurgeTest?: boolean;
  // Automation
  plcModel?: string;
  ipAddress?: string;
  protocol?: string;
}

interface SchematicViewerProps {
  category: TechDocument['category'];
  title?: string;
  code?: string;
  equipmentCode?: string;
  version?: string;
  compact?: boolean;
  liveParams?: SchematicLiveParams;
  customData?: CustomSchematicData;
}

export function SchematicViewer({
  category,
  title,
  code,
  equipmentCode,
  version,
  compact = false,
  liveParams,
  customData,
}: SchematicViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [paperMode, setPaperMode] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [simActive, setSimActive] = useState(false);
  const [simControls, setSimControls] = useState<SimControls>({
    ...DEFAULT_SIM_CONTROLS,
    q1Closed: liveParams?.breakerState ? liveParams.breakerState === 'Fermé' : true,
    thermalOk: liveParams?.thermalRelayOk ?? true,
    vfdHz: liveParams?.vfdFreqHz ?? 46.8,
    accuDepressurized: liveParams?.accuDepressurized ?? false,
    frlLeakTest: liveParams?.pneuPurgeTest ?? false,
  });

  const simDiscipline =
    customData?.discipline ??
    (category === 'Schéma électrique' ||
    category === 'Schéma hydraulique' ||
    category === 'Schéma pneumatique'
      ? category
      : null);

  const customSimResult = useMemo<SimulationResult | null>(() => {
    if (!simActive || !customData) return null;
    return solveCustomSchematicSimulation(customData, simControls);
  }, [simActive, customData, simControls]);

  const builtinSimDiagnostics = useMemo<string[]>(() => {
    if (!simActive || customData || !simDiscipline) return [];
    if (simDiscipline === 'Schéma électrique') {
      if (!simControls.emergencyOk) return ['Arrêt d’urgence (AU) enfoncé — Circuit commande 24V et puissance 400V coupés.'];
      if (!simControls.q1Closed) return ['Sectionneur Q1 ouvert (LOTO) — Alimentation moteur coupée (0 V).'];
      if (!simControls.thermalOk) return ['Relais thermique F1 déclenché (95-96 ouvert) — Bobine KM1 retombée.'];
      if (!simControls.startCmd) return ['24V armé — Appuyer sur S2 MARCHE pour enclencher KM1 et démarrer le moteur M3~.'];
      const rpm = Math.round((simControls.vfdHz / 50) * 1475);
      return [`Simulation active : KM1 enclenché · Variateur ${simControls.vfdHz.toFixed(1)} Hz · Moteur M3~ à ${rpm} tr/min · Voyant H1 allumé.`];
    }
    if (simDiscipline === 'Schéma hydraulique') {
      if (simControls.accuDepressurized) return ['Vanne décharge Accu N₂ ouverte — Circuit purgé à 0 bar par sécurité.'];
      if (!simControls.pumpRunning) return ['Pompe cylindrée variable arrêtée — Pression résiduelle 0 bar.'];
      if (simControls.hydValvePos === '0') return ['Distributeur 4/3 en centre fermé — Vérin bloqué hydrauliquement sous 160 bar.'];
      return [
        simControls.hydValvePos === 'Y1'
          ? 'Pompe en service (142 bar) · Solénoïde Y1 actif → Sortie de tige vérin (100 %).'
          : 'Pompe en service (142 bar) · Solénoïde Y2 actif → Rentrée de tige vérin (0 %).',
      ];
    }
    if (!simControls.airSupplyOpen) return ['Vanne LOTO 3/2 fermée — Réseau pneumatique purgé à 0.0 bar.'];
    const pBar = simControls.frlLeakTest ? 3.4 : 6.1;
    return [
      simControls.pneuValvePos === 'YV1'
        ? `Réseau ${pBar} bar · Distributeur YV1 actif → Vérin sorti (fin de course a1 = 1).`
        : `Réseau ${pBar} bar · Distributeur YV2 actif → Vérin rentré (fin de course a0 = 1).`,
    ];
  }, [simActive, customData, simDiscipline, simControls]);

  // Explicit high-contrast CAD palette (works on both dark blueprint and bright paper)
  const pal = paperMode
    ? {
        bg: '#FFFFFF',
        grid: '#E2E8F0',
        frame: '#1E293B',
        text: '#0F172A',
        muted: '#475569',
        wirePrimary: '#0284C7',
        wireSecondary: '#0F766E',
        wirePower: '#B45309',
        wireDanger: '#DC2626',
        wireSuccess: '#059669',
        wireNeutral: '#64748B',
        boxFill: '#F8FAFC',
        boxStroke: '#334155',
      }
    : {
        bg: '#081224',
        grid: '#132645',
        frame: '#3B82F6',
        text: '#F8FAFC',
        muted: '#94A3B8',
        wirePrimary: '#38BDF8',
        wireSecondary: '#2DD4BF',
        wirePower: '#F59E0B',
        wireDanger: '#F87171',
        wireSuccess: '#34D399',
        wireNeutral: '#64748B',
        boxFill: '#0E1C36',
        boxStroke: '#60A5FA',
      };

  const renderSvg = (isFullscreenOrFull: boolean) => {
    const gridId = `cad-grid-${paperMode ? 'light' : 'dark'}-${compact ? 'c' : 'f'}-${isFullscreenOrFull ? 'fs' : 'n'}`;
    const docLabel = code || 'SCH-TECH';
    const eqLabel = equipmentCode || 'ATELIER';
    const verLabel = version || 'Rev 1.0';

    return (
      <svg
        viewBox="0 0 920 420"
        className="w-full h-auto block select-none"
        style={
          !compact
            ? { transform: `scale(${zoom})`, transformOrigin: 'top left', width: `${100 * zoom}%` }
            : undefined
        }
      >
        <defs>
          <pattern id={gridId} width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke={pal.grid} strokeWidth="0.7" />
          </pattern>
        </defs>

        {/* CAD Sheet Background */}
        <rect x="0" y="0" width="920" height="420" fill={pal.bg} />
        <rect x="0" y="0" width="920" height="420" fill={`url(#${gridId})`} />

        {/* Outer Technical Drawing Frame */}
        <rect
          x="10"
          y="10"
          width="900"
          height="400"
          fill="none"
          stroke={pal.frame}
          strokeWidth="1.5"
          strokeOpacity="0.65"
        />

        {customData ? (
          renderCustomSchematic(customData, pal, simActive ? customSimResult : null)
        ) : (
          <>
            {category === 'Schéma électrique' &&
              renderElectricalSchematic(
                pal,
                liveParams,
                simActive ? simControls : undefined,
                simActive ? setSimControls : undefined
              )}
            {category === 'Schéma hydraulique' &&
              renderHydraulicSchematic(
                pal,
                liveParams,
                simActive ? simControls : undefined,
                simActive ? setSimControls : undefined
              )}
            {category === 'Schéma pneumatique' &&
              renderPneumaticSchematic(
                pal,
                liveParams,
                simActive ? simControls : undefined,
                simActive ? setSimControls : undefined
              )}
            {category === 'Programme automate' && renderAutomationSchematic(pal, liveParams)}
            {(category === 'Manuel constructeur' || category === 'Certificat & Rapport') &&
              renderCalibrationOrManualDiagram(pal, category)}
          </>
        )}

        {/* ISO 7200 Title Block (Cartouche) */}
        <g transform="translate(550, 355)">
          <rect
            x="0"
            y="0"
            width="350"
            height="48"
            fill={pal.boxFill}
            stroke={pal.frame}
            strokeWidth="1.2"
          />
          <line x1="0" y1="22" x2="350" y2="22" stroke={pal.frame} strokeWidth="0.9" />
          <line x1="120" y1="22" x2="120" y2="48" stroke={pal.frame} strokeWidth="0.9" />
          <line x1="255" y1="22" x2="255" y2="48" stroke={pal.frame} strokeWidth="0.9" />
          <text x="10" y="15" fill={pal.text} fontSize="10.5" fontFamily="monospace" fontWeight="700">
            {(title || `PLAN ${category.toUpperCase()}`).slice(0, 48)}
          </text>
          <text x="10" y="38" fill={pal.wirePrimary} fontSize="10" fontFamily="monospace" fontWeight="700">
            {docLabel}
          </text>
          <text x="130" y="38" fill={pal.muted} fontSize="9.5" fontFamily="monospace">
            EQ: {eqLabel} · ISO 7200
          </text>
          <text x="265" y="38" fill={pal.wireSuccess} fontSize="10" fontFamily="monospace" fontWeight="700">
            {verLabel}
          </text>
        </g>
      </svg>
    );
  };

  if (compact) {
    return (
      <div className="relative overflow-hidden rounded-md border border-slate-200 dark:border-slate-700/80 bg-[#081224]">
        {renderSvg(false)}
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081224] overflow-hidden">
        {/* CAD Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0C182E] px-3 py-2">
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="font-semibold text-blue-600 dark:text-sky-400">{code || category}</span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-600 dark:text-slate-300">Échelle {Math.round(zoom * 100)}%</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {simDiscipline && (
              <button
                type="button"
                onClick={() => setSimActive((s) => !s)}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                  simActive
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {simActive ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {simActive ? 'Arrêter simulation' : 'Simuler le câblage'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))}
              title="Dézoomer"
              className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              title="Réinitialiser zoom"
              className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-mono text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3 w-3" /> 100%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2, +(z + 0.25).toFixed(2)))}
              title="Zoomer"
              className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPaperMode((p) => !p)}
              className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {paperMode ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
              {paperMode ? 'Fond CAO sombre' : 'Fond papier clair'}
            </button>
            <button
              type="button"
              onClick={() => setFullscreen(true)}
              className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Maximize2 className="h-3.5 w-3.5" /> Plein écran
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Printer className="h-3.5 w-3.5" /> Imprimer
            </button>
          </div>
        </div>

        {simActive && simDiscipline && (
          <SimControlBar
            discipline={simDiscipline}
            controls={simControls}
            onChange={setSimControls}
            diagnostics={customSimResult ? customSimResult.diagnostics : builtinSimDiagnostics}
          />
        )}

        <div className="overflow-auto max-h-[540px] p-2 bg-[#081224]">{renderSvg(false)}</div>
      </div>

      {fullscreen && (
        <div className="fixed inset-0 z-[70] flex flex-col bg-slate-950/95 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-3">
            <div className="text-sm font-semibold text-white font-mono">
              {code} — {title || category}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {simDiscipline && (
                <button
                  type="button"
                  onClick={() => setSimActive((s) => !s)}
                  className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                    simActive
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  {simActive ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {simActive ? 'Arrêter simulation' : 'Simuler le câblage'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setPaperMode((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
              >
                {paperMode ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                {paperMode ? 'Fond CAO sombre' : 'Fond papier clair'}
              </button>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                className="inline-flex items-center gap-1.5 rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
              >
                <X className="h-4 w-4" /> Fermer plein écran
              </button>
            </div>
          </div>
          {simActive && simDiscipline && (
            <div className="mb-3 rounded-lg border border-slate-800 overflow-hidden">
              <SimControlBar
                discipline={simDiscipline}
                controls={simControls}
                onChange={setSimControls}
                diagnostics={customSimResult ? customSimResult.diagnostics : builtinSimDiagnostics}
              />
            </div>
          )}
          <div className="flex-1 overflow-auto rounded-lg border border-slate-800 bg-[#081224] p-2">
            {renderSvg(true)}
          </div>
        </div>
      )}
    </>
  );
}

interface Palette {
  bg: string;
  grid: string;
  frame: string;
  text: string;
  muted: string;
  wirePrimary: string;
  wireSecondary: string;
  wirePower: string;
  wireDanger: string;
  wireSuccess: string;
  wireNeutral: string;
  boxFill: string;
  boxStroke: string;
}

function renderElectricalSchematic(
  pal: Palette,
  live?: SchematicLiveParams,
  sim?: SimControls,
  onSimChange?: React.Dispatch<React.SetStateAction<SimControls>>
) {
  const q1Closed = sim ? sim.q1Closed : live?.breakerState ? live.breakerState === 'Fermé' : true;
  const thermalOk = sim ? sim.thermalOk : live?.thermalRelayOk ?? true;
  const emergencyOk = sim ? sim.emergencyOk : true;
  const startCmd = sim ? sim.startCmd : q1Closed;
  const km1Closed = q1Closed && emergencyOk && thermalOk && startCmd;
  const freq = sim ? sim.vfdHz : live?.vfdFreqHz ?? 46.8;
  const motorRunning = km1Closed && freq > 0;

  const voltage = q1Closed ? (live?.voltageV ?? 400) : 0;
  const current = motorRunning ? +(14.2 + (freq / 50) * 28.4).toFixed(1) : 0;
  const vfd = live?.vfdModel || 'ABB ACS580 / ATV930';
  const mohm = live?.insulationMohm ?? 280;
  const kw = live?.powerKw ?? 30;
  const cab = live?.cabinetCode || 'ARM-TGBT';

  const powerAfterQ1 = q1Closed ? pal.wirePower : pal.wireNeutral;
  const powerAfterKm1 = km1Closed ? pal.wirePower : pal.wireNeutral;
  const flowClass = (active: boolean) => (sim && active ? 'animate-cad-flow' : undefined);

  return (
    <g>
      {/* Zone headers */}
      <text x="26" y="34" fill={pal.wirePower} fontSize="12" fontFamily="monospace" fontWeight="700">
        1. CIRCUIT PUISSANCE TRIPHASÉ 400V 50Hz — {cab}
      </text>
      <text x="510" y="34" fill={pal.wirePrimary} fontSize="12" fontFamily="monospace" fontWeight="700">
        2. CIRCUIT COMMANDE & SÉCURITÉ 24V DC
      </text>
      <line x1="488" y1="22" x2="488" y2="395" stroke={pal.frame} strokeWidth="1" strokeDasharray="6 4" strokeOpacity="0.6" />

      {/* 3-phase vertical busbars */}
      {[0, 1, 2].map((i) => {
        const x = 95 + i * 32;
        return (
          <g key={i}>
            <text x={x} y="55" textAnchor="middle" fill={pal.wirePower} fontSize="11" fontFamily="monospace" fontWeight="700">
              L{i + 1}
            </text>
            <line x1={x} y1="62" x2={x} y2="105" stroke={pal.wirePower} strokeWidth="2.4" className={flowClass(true)} />
            {/* Q1 Breaker diagonal blade */}
            <circle cx={x} cy="105" r="3" fill={pal.wirePower} />
            <line
              x1={x}
              y1="105"
              x2={q1Closed ? x : x - 12}
              y2="130"
              stroke={q1Closed ? pal.wireSuccess : pal.wireDanger}
              strokeWidth="2.6"
            />
            <circle cx={x} cy="130" r="3" fill={powerAfterQ1} />
            <line x1={x} y1="130" x2={x} y2="165" stroke={powerAfterQ1} strokeWidth="2.4" className={flowClass(q1Closed)} />

            {/* KM1 Contactor */}
            <line
              x1={x}
              y1="165"
              x2={km1Closed ? x : x - 10}
              y2="190"
              stroke={km1Closed ? pal.wireSuccess : pal.wireNeutral}
              strokeWidth="2.6"
            />
            <line x1={x} y1="190" x2={x} y2="215" stroke={powerAfterKm1} strokeWidth="2.4" className={flowClass(km1Closed)} />

            {/* F1 Thermal relay bimetal */}
            <path
              d={`M ${x} 215 L ${x} 222 L ${x + 6} 226 L ${x - 6} 232 L ${x} 236 L ${x} 248`}
              fill="none"
              stroke={thermalOk ? (km1Closed ? pal.wirePower : pal.wirePrimary) : pal.wireDanger}
              strokeWidth="2"
            />
          </g>
        );
      })}

      {/* Clickable Q1 region during simulation */}
      <g
        className={sim ? 'cursor-pointer' : undefined}
        onClick={() => onSimChange?.((prev) => ({ ...prev, q1Closed: !prev.q1Closed }))}
      >
        <line x1="78" y1="118" x2="174" y2="118" stroke={pal.muted} strokeWidth="1.3" strokeDasharray="3 3" />
        <text x="195" y="114" fill={q1Closed ? pal.text : pal.wireDanger} fontSize="11" fontFamily="monospace" fontWeight="700">
          Q1 · Sectionneur {q1Closed ? 'FERMÉ' : 'OUVERT'}
        </text>
        <text x="195" y="128" fill={pal.muted} fontSize="10" fontFamily="monospace">
          {sim ? 'Cliquer pour basculer Q1' : 'Consignation LOTO cadenassable'}
        </text>
      </g>

      <line x1="78" y1="178" x2="174" y2="178" stroke={pal.muted} strokeWidth="1.3" strokeDasharray="3 3" />
      <text x="195" y="181" fill={km1Closed ? pal.wireSuccess : pal.text} fontSize="11" fontFamily="monospace" fontWeight="700">
        KM1 · {km1Closed ? 'ENCLENCHÉ' : 'OUVERT'}
      </text>
      <g
        className={sim ? 'cursor-pointer' : undefined}
        onClick={() => onSimChange?.((prev) => ({ ...prev, thermalOk: !prev.thermalOk }))}
      >
        <text x="195" y="232" fill={thermalOk ? pal.wirePrimary : pal.wireDanger} fontSize="11" fontFamily="monospace" fontWeight="700">
          F1 · Relais thermique {thermalOk ? 'OK' : 'DÉFAUT'}
        </text>
      </g>

      {/* VFD Drive Block */}
      <rect x="65" y="248" width="215" height="68" rx="4" fill={pal.boxFill} stroke={motorRunning ? pal.wireSuccess : pal.wirePrimary} strokeWidth="2.2" />
      <text x="172" y="268" textAnchor="middle" fill={pal.wirePrimary} fontSize="11.5" fontFamily="monospace" fontWeight="700">
        VARIATEUR VFD · {vfd.slice(0, 18)}
      </text>
      <text x="172" y="286" textAnchor="middle" fill={pal.text} fontSize="11" fontFamily="monospace">
        U={voltage}V · I={sim ? current : (live?.currentA ?? 94.5)}A · f={freq.toFixed(1)}Hz
      </text>
      <text x="172" y="303" textAnchor="middle" fill={motorRunning ? pal.wireSuccess : pal.muted} fontSize="10" fontFamily="monospace">
        {motorRunning ? 'STO SIL3 ACTIF · EN MARCHE' : 'STO SIL3 · SORTIE ARRÊTÉE'}
      </text>

      {/* Output leads U V W to Motor */}
      {[0, 1, 2].map((i) => {
        const x = 95 + i * 32;
        return <line key={i} x1={x} y1="316" x2={x} y2="345" stroke={motorRunning ? pal.wirePower : pal.wireNeutral} strokeWidth="2.4" className={flowClass(motorRunning)} />;
      })}
      <line x1="95" y1="345" x2="159" y2="345" stroke={motorRunning ? pal.wirePower : pal.wireNeutral} strokeWidth="2.4" />
      <line x1="127" y1="345" x2="127" y2="352" stroke={motorRunning ? pal.wirePower : pal.wireNeutral} strokeWidth="2.4" />

      {/* Motor M3~ */}
      <circle cx="127" cy="376" r="24" fill={pal.boxFill} stroke={motorRunning ? pal.wireSuccess : pal.text} strokeWidth="2.4" />
      {motorRunning && sim && (
        <circle cx="127" cy="376" r="29" fill="none" stroke={pal.wireSuccess} strokeWidth="1.6" strokeDasharray="6 4" />
      )}
      <text x="127" y="375" textAnchor="middle" fill={motorRunning ? pal.wireSuccess : pal.text} fontSize="12" fontFamily="monospace" fontWeight="700">
        M 3~
      </text>
      <text x="127" y="390" textAnchor="middle" fill={pal.wirePrimary} fontSize="9.5" fontFamily="monospace">
        {sim ? (motorRunning ? `${Math.round((freq / 50) * 1475)} rpm` : '0 rpm') : `${kw} kW`}
      </text>

      {/* PE Grounding */}
      <line x1="151" y1="376" x2="215" y2="376" stroke={pal.wireSuccess} strokeWidth="2" strokeDasharray="4 3" />
      <line x1="215" y1="362" x2="215" y2="390" stroke={pal.wireSuccess} strokeWidth="2.2" />
      <line x1="221" y1="366" x2="221" y2="386" stroke={pal.wireSuccess} strokeWidth="2" />
      <line x1="227" y1="370" x2="227" y2="382" stroke={pal.wireSuccess} strokeWidth="1.8" />
      <text x="240" y="380" fill={pal.wireSuccess} fontSize="10.5" fontFamily="monospace" fontWeight="700">
        PE · {mohm} MΩ
      </text>

      {/* Control Circuit 24V DC (Right side) */}
      <line x1="515" y1="62" x2="880" y2="62" stroke={pal.wireDanger} strokeWidth="2.4" />
      <text x="515" y="54" fill={pal.wireDanger} fontSize="10.5" fontFamily="monospace" fontWeight="700">
        +24V DC
      </text>
      <line x1="515" y1="322" x2="880" y2="322" stroke={pal.wirePrimary} strokeWidth="2.4" />
      <text x="515" y="338" fill={pal.wirePrimary} fontSize="10.5" fontFamily="monospace" fontWeight="700">
        0V DC
      </text>

      {/* Main vertical control branch */}
      <line x1="585" y1="62" x2="585" y2="85" stroke={pal.wirePrimary} strokeWidth="2" className={flowClass(true)} />
      {/* AU Emergency stop (NC) */}
      <g
        className={sim ? 'cursor-pointer' : undefined}
        onClick={() => onSimChange?.((prev) => ({ ...prev, emergencyOk: !prev.emergencyOk }))}
      >
        <rect x="558" y="85" width="54" height="26" rx="3" fill={pal.boxFill} stroke={emergencyOk ? pal.wireSuccess : pal.wireDanger} strokeWidth="1.8" />
        <text x="585" y="102" textAnchor="middle" fill={emergencyOk ? pal.wireSuccess : pal.wireDanger} fontSize="10" fontFamily="monospace" fontWeight="700">
          {emergencyOk ? 'AU NC' : 'AU OUV'}
        </text>
        <text x="622" y="101" fill={emergencyOk ? pal.muted : pal.wireDanger} fontSize="10" fontFamily="monospace">
          {emergencyOk ? 'Arrêt urgence armé' : 'AU ENFONCÉ'}
        </text>
      </g>

      <line x1="585" y1="111" x2="585" y2="135" stroke={emergencyOk ? pal.wirePrimary : pal.wireNeutral} strokeWidth="2" className={flowClass(emergencyOk)} />
      {/* F1 95-96 */}
      <rect x="558" y="135" width="54" height="24" rx="3" fill={pal.boxFill} stroke={thermalOk ? pal.wirePrimary : pal.wireDanger} strokeWidth="1.6" />
      <text x="585" y="151" textAnchor="middle" fill={thermalOk ? pal.text : pal.wireDanger} fontSize="10" fontFamily="monospace" fontWeight="700">
        F1 95-96
      </text>
      <text x="622" y="150" fill={thermalOk ? pal.muted : pal.wireDanger} fontSize="10" fontFamily="monospace">
        {thermalOk ? 'Sécurité thermique' : 'DÉFAUT F1'}
      </text>

      <line x1="585" y1="159" x2="585" y2="182" stroke={emergencyOk && thermalOk ? pal.wirePrimary : pal.wireNeutral} strokeWidth="2" className={flowClass(emergencyOk && thermalOk)} />
      {/* S1 Stop NC */}
      <g
        className={sim ? 'cursor-pointer' : undefined}
        onClick={() => onSimChange?.((prev) => ({ ...prev, startCmd: false }))}
      >
        <rect x="558" y="182" width="54" height="24" rx="3" fill={pal.boxFill} stroke={pal.wirePower} strokeWidth="1.6" />
        <text x="585" y="198" textAnchor="middle" fill={pal.text} fontSize="10" fontFamily="monospace" fontWeight="700">
          S1 ARRÊT
        </text>
      </g>

      <line x1="585" y1="206" x2="585" y2="226" stroke={emergencyOk && thermalOk ? pal.wirePrimary : pal.wireNeutral} strokeWidth="2" />
      {/* S2 Start NO + KM1 13-14 parallel */}
      <line x1="585" y1="216" x2="710" y2="216" stroke={emergencyOk && thermalOk ? pal.wirePrimary : pal.wireNeutral} strokeWidth="1.8" />
      <g
        className={sim ? 'cursor-pointer' : undefined}
        onClick={() => onSimChange?.((prev) => ({ ...prev, startCmd: !prev.startCmd }))}
      >
        <rect x="558" y="226" width="54" height="24" rx="3" fill={pal.boxFill} stroke={startCmd ? pal.wireSuccess : pal.wireNeutral} strokeWidth="1.8" />
        <text x="585" y="242" textAnchor="middle" fill={startCmd ? pal.wireSuccess : pal.muted} fontSize="10" fontFamily="monospace" fontWeight="700">
          S2 MARCHE
        </text>
      </g>

      <line x1="710" y1="216" x2="710" y2="226" stroke={km1Closed ? pal.wireSuccess : pal.wireNeutral} strokeWidth="1.8" />
      <rect x="678" y="226" width="64" height="24" rx="3" fill={pal.boxFill} stroke={km1Closed ? pal.wireSuccess : pal.wireNeutral} strokeWidth="1.6" />
      <text x="710" y="242" textAnchor="middle" fill={km1Closed ? pal.wireSuccess : pal.muted} fontSize="9.5" fontFamily="monospace" fontWeight="700">
        KM1 13-14
      </text>
      <line x1="710" y1="250" x2="710" y2="262" stroke={km1Closed ? pal.wireSuccess : pal.wireNeutral} strokeWidth="1.8" />
      <line x1="585" y1="262" x2="825" y2="262" stroke={km1Closed ? pal.wireSuccess : pal.wireNeutral} strokeWidth="1.8" className={flowClass(km1Closed)} />
      <line x1="585" y1="250" x2="585" y2="275" stroke={km1Closed ? pal.wireSuccess : pal.wireNeutral} strokeWidth="2" />

      {/* KM1 Coil A1-A2 */}
      <rect x="555" y="275" width="60" height="28" rx="3" fill={km1Closed ? pal.wireSuccess : pal.boxFill} fillOpacity={km1Closed ? 0.25 : 1} stroke={km1Closed ? pal.wireSuccess : pal.wirePower} strokeWidth="2" />
      <text x="585" y="293" textAnchor="middle" fill={km1Closed ? pal.wireSuccess : pal.wirePower} fontSize="10.5" fontFamily="monospace" fontWeight="700">
        KM1 A1/A2
      </text>
      <line x1="585" y1="303" x2="585" y2="322" stroke={km1Closed ? pal.wireSuccess : pal.wireNeutral} strokeWidth="2" />

      {/* H1 Lamp */}
      <line x1="825" y1="262" x2="825" y2="275" stroke={km1Closed ? pal.wireSuccess : pal.wireNeutral} strokeWidth="1.8" />
      <circle cx="825" cy="289" r="14" fill={km1Closed ? pal.wireSuccess : pal.boxFill} fillOpacity={km1Closed ? 0.35 : 1} stroke={km1Closed ? pal.wireSuccess : pal.wireNeutral} strokeWidth="2" />
      <line x1="815" y1="279" x2="835" y2="299" stroke={km1Closed ? pal.wireSuccess : pal.wireNeutral} strokeWidth="1.6" />
      <line x1="835" y1="279" x2="815" y2="299" stroke={km1Closed ? pal.wireSuccess : pal.wireNeutral} strokeWidth="1.6" />
      <line x1="825" y1="303" x2="825" y2="322" stroke={km1Closed ? pal.wireSuccess : pal.wireNeutral} strokeWidth="1.8" />
      <text x="846" y="293" fill={km1Closed ? pal.wireSuccess : pal.muted} fontSize="10" fontFamily="monospace" fontWeight="700">
        H1
      </text>
    </g>
  );
}

function renderHydraulicSchematic(
  pal: Palette,
  live?: SchematicLiveParams,
  sim?: SimControls,
  onSimChange?: React.Dispatch<React.SetStateAction<SimControls>>
) {
  const depurged = sim ? sim.accuDepressurized : Boolean(live?.accuDepressurized);
  const pumpOn = sim ? sim.pumpRunning && !depurged : !depurged;
  const valvePos = sim ? sim.hydValvePos : 'Y1';
  const dp = sim ? (sim.filterClogged ? 2.9 : 1.1) : (live?.filterDeltaPBar ?? 1.1);
  const p = depurged ? 0 : !pumpOn ? 0 : valvePos === '0' ? 160 : (live?.pressureBar ?? 142);
  const maxP = live?.maxPressureBar ?? 160;
  const temp = live?.oilTempC ?? 41.5;
  const level = live?.tankLevelPercent ?? 86;
  const precharge = live?.accuPrechargeBar ?? 90;

  const hpLine = pumpOn ? pal.wirePower : pal.wireNeutral;
  const flowClass = (active: boolean) => (sim && active ? 'animate-cad-flow' : undefined);
  const pistonX = sim
    ? valvePos === 'Y1' && pumpOn
      ? 784
      : valvePos === 'Y2' && pumpOn
      ? 718
      : 748
    : 748;

  return (
    <g>
      <text x="26" y="34" fill={pal.wirePrimary} fontSize="12" fontFamily="monospace" fontWeight="700">
        SCHÉMA HYDRAULIQUE NORMALISÉ ISO 1219-1 — CENTRALE HAUTE PRESSION
      </text>

      {/* Tank / Bâche */}
      <path d="M 45 270 L 45 340 L 175 340 L 175 270" fill="none" stroke={pal.text} strokeWidth="2.4" />
      <rect x="47" y="292" width="126" height="46" fill={pal.wirePrimary} fillOpacity="0.18" />
      <text x="110" y="314" textAnchor="middle" fill={pal.text} fontSize="11" fontFamily="monospace" fontWeight="700">
        BÂCHE {level}%
      </text>
      <text x="110" y="330" textAnchor="middle" fill={pal.wirePrimary} fontSize="10" fontFamily="monospace">
        Huile VG46 · {temp}°C
      </text>

      {/* Suction strainer (diamond) & line to pump */}
      <line x1="85" y1="305" x2="85" y2="215" stroke={pal.wirePrimary} strokeWidth="2.4" className={flowClass(pumpOn)} />
      <polygon points="85,280 96,292 85,304 74,292" fill={pal.boxFill} stroke={pal.wirePrimary} strokeWidth="1.8" />
      <line x1="85" y1="215" x2="155" y2="215" stroke={pal.wirePrimary} strokeWidth="2.4" className={flowClass(pumpOn)} />

      {/* Motor M + Variable Pump (clickable during sim) */}
      <g
        className={sim ? 'cursor-pointer' : undefined}
        onClick={() => onSimChange?.((prev) => ({ ...prev, pumpRunning: !prev.pumpRunning }))}
      >
        <circle cx="115" cy="160" r="20" fill={pal.boxFill} stroke={pumpOn ? pal.wireSuccess : pal.text} strokeWidth="2" />
        <text x="115" y="164" textAnchor="middle" fill={pumpOn ? pal.wireSuccess : pal.text} fontSize="12" fontFamily="monospace" fontWeight="700">
          M
        </text>
        <line x1="135" y1="160" x2="158" y2="160" stroke={pal.text} strokeWidth="2" />
        <line x1="135" y1="165" x2="158" y2="165" stroke={pal.text} strokeWidth="2" />

        <circle cx="185" cy="185" r="28" fill={pal.boxFill} stroke={pumpOn ? pal.wireSuccess : pal.wireNeutral} strokeWidth="2.4" />
        <polygon points="185,159 177,173 193,173" fill={pumpOn ? pal.wireSuccess : pal.wireNeutral} />
        <line x1="158" y1="212" x2="214" y2="156" stroke={hpLine} strokeWidth="2" />
        <polygon points="214,156 204,158 212,166" fill={hpLine} />
        <text x="185" y="232" textAnchor="middle" fill={pumpOn ? pal.text : pal.muted} fontSize="10.5" fontFamily="monospace" fontWeight="700">
          POMPE {pumpOn ? 'MARCHE' : 'ARRÊT'}
        </text>
      </g>

      {/* Pressure line P */}
      <line x1="185" y1="157" x2="185" y2="115" stroke={hpLine} strokeWidth="2.6" className={flowClass(pumpOn)} />
      <line x1="185" y1="115" x2="495" y2="115" stroke={hpLine} strokeWidth="2.6" className={flowClass(pumpOn)} />

      {/* Check valve */}
      <circle cx="255" cy="115" r="9" fill={pal.boxFill} stroke={hpLine} strokeWidth="2" />
      <path d="M 244 106 L 255 115 L 244 124" fill="none" stroke={hpLine} strokeWidth="2" />
      <text x="255" y="96" textAnchor="middle" fill={pal.muted} fontSize="9.5" fontFamily="monospace">
        Clapet
      </text>

      {/* Pressure Relief Valve */}
      <line x1="315" y1="115" x2="315" y2="175" stroke={hpLine} strokeWidth="2" />
      <rect x="295" y="175" width="40" height="36" fill={pal.boxFill} stroke={pal.wireDanger} strokeWidth="2" />
      <line x1="315" y1="178" x2="315" y2="208" stroke={pal.wireDanger} strokeWidth="1.8" />
      <polygon points="315,208 310,198 320,198" fill={pal.wireDanger} />
      <line x1="315" y1="211" x2="315" y2="255" stroke={pal.wireSecondary} strokeWidth="2" />
      <text x="342" y="190" fill={pal.wireDanger} fontSize="10" fontFamily="monospace" fontWeight="700">
        Limiteur {maxP} bar
      </text>

      {/* Pressure Gauge */}
      <line x1="385" y1="115" x2="385" y2="85" stroke={hpLine} strokeWidth="2" />
      <circle cx="385" cy="68" r="17" fill={pal.boxFill} stroke={hpLine} strokeWidth="2" />
      <line x1="385" y1="68" x2={pumpOn ? 395 : 375} y2={pumpOn ? 59 : 76} stroke={pal.wirePower} strokeWidth="2" />
      <text x="410" y="72" fill={pal.text} fontSize="11" fontFamily="monospace" fontWeight="700">
        {p} bar
      </text>

      {/* Accumulator N2 */}
      <g
        className={sim ? 'cursor-pointer' : undefined}
        onClick={() => onSimChange?.((prev) => ({ ...prev, accuDepressurized: !prev.accuDepressurized }))}
      >
        <line x1="435" y1="115" x2="435" y2="165" stroke={hpLine} strokeWidth="2" />
        <rect x="415" y="165" width="40" height="62" rx="18" fill={pal.boxFill} stroke={hpLine} strokeWidth="2.2" />
        <path d="M 417 195 Q 435 186 453 195" fill="none" stroke={pal.wirePrimary} strokeWidth="1.8" />
        <text x="435" y="184" textAnchor="middle" fill={pal.text} fontSize="9.5" fontFamily="monospace" fontWeight="700">
          N₂
        </text>
        <text x="435" y="213" textAnchor="middle" fill={depurged ? pal.wireDanger : pal.wirePower} fontSize="9.5" fontFamily="monospace" fontWeight="700">
          {depurged ? '0 bar' : `${precharge}b`}
        </text>
        <text x="435" y="242" textAnchor="middle" fill={pal.muted} fontSize="9.5" fontFamily="monospace">
          Accu azote
        </text>
      </g>

      {/* 4/3 Directional Valve */}
      <g transform="translate(495, 92)">
        <g
          className={sim ? 'cursor-pointer' : undefined}
          onClick={() => onSimChange?.((prev) => ({ ...prev, hydValvePos: 'Y1' }))}
        >
          <rect
            x="-26"
            y="11"
            width="26"
            height="22"
            fill={valvePos === 'Y1' && pumpOn ? pal.wireSuccess : pal.boxFill}
            fillOpacity={valvePos === 'Y1' && pumpOn ? 0.35 : 1}
            stroke={valvePos === 'Y1' ? pal.wireSuccess : pal.wirePrimary}
            strokeWidth="1.8"
          />
          <text x="-13" y="26" textAnchor="middle" fill={pal.wirePrimary} fontSize="9.5" fontFamily="monospace" fontWeight="700">
            Y1
          </text>
        </g>
        <g
          className={sim ? 'cursor-pointer' : undefined}
          onClick={() => onSimChange?.((prev) => ({ ...prev, hydValvePos: 'Y2' }))}
        >
          <rect
            x="132"
            y="11"
            width="26"
            height="22"
            fill={valvePos === 'Y2' && pumpOn ? pal.wirePower : pal.boxFill}
            fillOpacity={valvePos === 'Y2' && pumpOn ? 0.35 : 1}
            stroke={valvePos === 'Y2' ? pal.wirePower : pal.wirePrimary}
            strokeWidth="1.8"
          />
          <text x="145" y="26" textAnchor="middle" fill={pal.wirePrimary} fontSize="9.5" fontFamily="monospace" fontWeight="700">
            Y2
          </text>
        </g>

        <rect x="0" y="0" width="44" height="44" fill={pal.boxFill} stroke={valvePos === 'Y1' ? pal.wireSuccess : pal.wirePrimary} strokeWidth="2" />
        <rect
          x="44"
          y="0"
          width="44"
          height="44"
          fill={pal.boxFill}
          stroke={valvePos === '0' ? pal.wirePower : pal.wirePrimary}
          strokeWidth="2"
          className={sim ? 'cursor-pointer' : undefined}
          onClick={() => onSimChange?.((prev) => ({ ...prev, hydValvePos: '0' }))}
        />
        <rect x="88" y="0" width="44" height="44" fill={pal.boxFill} stroke={valvePos === 'Y2' ? pal.wirePower : pal.wirePrimary} strokeWidth="2" />

        <line x1="12" y1="36" x2="12" y2="8" stroke={pal.wireSuccess} strokeWidth="1.8" />
        <line x1="32" y1="8" x2="32" y2="36" stroke={pal.wireSuccess} strokeWidth="1.8" />
        <line x1="56" y1="40" x2="56" y2="30" stroke={pal.muted} strokeWidth="2" />
        <line x1="50" y1="30" x2="62" y2="30" stroke={pal.muted} strokeWidth="2" />
        <line x1="76" y1="4" x2="76" y2="14" stroke={pal.muted} strokeWidth="2" />
        <line x1="70" y1="14" x2="82" y2="14" stroke={pal.muted} strokeWidth="2" />
        <line x1="98" y1="36" x2="122" y2="8" stroke={pal.wirePower} strokeWidth="1.8" />
        <line x1="122" y1="36" x2="98" y2="8" stroke={pal.wirePower} strokeWidth="1.8" />
      </g>
      <text x="561" y="152" textAnchor="middle" fill={pal.text} fontSize="10.5" fontFamily="monospace" fontWeight="700">
        DISTRIBUTEUR 4/3 ({valvePos})
      </text>

      {/* Return line T with Return Filter ΔP */}
      <line x1="585" y1="136" x2="585" y2="255" stroke={pal.wireSecondary} strokeWidth="2.4" className={flowClass(pumpOn && valvePos !== '0')} />
      <line x1="155" y1="255" x2="585" y2="255" stroke={pal.wireSecondary} strokeWidth="2.4" className={flowClass(pumpOn && valvePos !== '0')} />
      <line x1="155" y1="255" x2="155" y2="295" stroke={pal.wireSecondary} strokeWidth="2.4" />
      <polygon points="355,255 375,237 395,255 375,273" fill={pal.boxFill} stroke={dp >= 2.5 ? pal.wireDanger : pal.wireSecondary} strokeWidth="2" />
      <line x1="375" y1="237" x2="375" y2="273" stroke={dp >= 2.5 ? pal.wireDanger : pal.wireSecondary} strokeWidth="1.6" strokeDasharray="3 2" />
      <text x="375" y="290" textAnchor="middle" fill={dp >= 2.5 ? pal.wireDanger : pal.wireSecondary} fontSize="10" fontFamily="monospace" fontWeight="700">
        Filtre retour ΔP={dp} bar
      </text>

      {/* A & B lines to Double-acting Cylinder */}
      <polyline
        points="548,92 548,60 715,60 715,92"
        fill="none"
        stroke={pumpOn && valvePos === 'Y1' ? pal.wirePower : pal.wireSecondary}
        strokeWidth="2.4"
        className={flowClass(pumpOn && valvePos !== '0')}
      />
      <polyline
        points="574,92 574,74 820,74 820,92"
        fill="none"
        stroke={pumpOn && valvePos === 'Y2' ? pal.wirePower : pal.wireSecondary}
        strokeWidth="2.4"
        className={flowClass(pumpOn && valvePos !== '0')}
      />

      {/* Cylinder */}
      <rect x="705" y="92" width="128" height="48" fill={pal.boxFill} stroke={pal.text} strokeWidth="2.2" />
      <rect x={pistonX} y="94" width="12" height="44" fill={pumpOn ? pal.wireSuccess : pal.wirePrimary} />
      <rect x={pistonX + 12} y="110" width="90" height="12" fill={pal.text} />
      <text x="769" y="158" textAnchor="middle" fill={pal.text} fontSize="11" fontFamily="monospace" fontWeight="700">
        VÉRIN DOUBLE EFFET
      </text>
      <text x="769" y="174" textAnchor="middle" fill={pal.wirePrimary} fontSize="10" fontFamily="monospace">
        {sim ? (valvePos === 'Y1' ? 'Sorti 100%' : valvePos === 'Y2' ? 'Rentré 0%' : 'Maintenu') : 'Bridage & Effort axial'}
      </text>
    </g>
  );
}

function renderPneumaticSchematic(
  pal: Palette,
  live?: SchematicLiveParams,
  sim?: SimControls,
  onSimChange?: React.Dispatch<React.SetStateAction<SimControls>>
) {
  const supplyOpen = sim ? sim.airSupplyOpen : true;
  const leak = sim ? sim.frlLeakTest : Boolean(live?.pneuPurgeTest);
  const valvePos = sim ? sim.pneuValvePos : 'YV1';
  const p = !supplyOpen ? 0 : leak ? 3.4 : (live?.linePressureBar ?? 6.1);
  const flow = live?.flowNm3h ?? 148;
  const dew = live?.dewPointC ?? 3.2;
  const airLine = !supplyOpen ? pal.wireNeutral : leak ? pal.wirePower : pal.wirePrimary;
  const flowClass = (active: boolean) => (sim && active ? 'animate-cad-flow' : undefined);
  const pistonX = sim ? (supplyOpen && valvePos === 'YV1' ? 780 : 708) : 742;
  const a0Active = !supplyOpen || valvePos === 'YV2';
  const a1Active = supplyOpen && valvePos === 'YV1';

  return (
    <g>
      <text x="26" y="34" fill={pal.wirePrimary} fontSize="12" fontFamily="monospace" fontWeight="700">
        SCHÉMA PNEUMATIQUE ISO 1219-1 — TRAITEMENT AIR FRL & ÎLOT 5/2
      </text>

      {/* Compressed Air Source */}
      <circle cx="72" cy="145" r="24" fill={pal.boxFill} stroke={pal.wirePrimary} strokeWidth="2.2" />
      <polygon points="84,145 68,137 68,153" fill="none" stroke={pal.wirePrimary} strokeWidth="2" />
      <text x="72" y="188" textAnchor="middle" fill={pal.text} fontSize="10.5" fontFamily="monospace" fontWeight="700">
        SOURCE AIR
      </text>
      <text x="72" y="203" textAnchor="middle" fill={pal.wireSuccess} fontSize="10" fontFamily="monospace">
        Rosée +{dew}°C
      </text>

      {/* Main air line */}
      <line x1="96" y1="145" x2="338" y2="145" stroke={pal.wirePrimary} strokeWidth="2.6" className={flowClass(supplyOpen)} />
      <line x1="338" y1="145" x2="480" y2="145" stroke={airLine} strokeWidth="2.6" className={flowClass(supplyOpen)} />

      {/* FRL Group Dashed Enclosure */}
      <rect x="135" y="88" width="245" height="118" rx="4" fill="none" stroke={pal.frame} strokeWidth="1.5" strokeDasharray="6 4" />
      <text x="257" y="80" textAnchor="middle" fill={pal.wirePrimary} fontSize="10.5" fontFamily="monospace" fontWeight="700">
        ENSEMBLE FRL (FILTRE 5µm · RÉGULATEUR · PURGE)
      </text>

      {/* Filter 5um */}
      <polygon points="155,145 180,120 205,145 180,170" fill={pal.boxFill} stroke={pal.wirePrimary} strokeWidth="2" />
      <line x1="162" y1="145" x2="198" y2="145" stroke={pal.wirePrimary} strokeWidth="1.5" strokeDasharray="3 2" />
      <text x="180" y="190" textAnchor="middle" fill={pal.text} fontSize="10" fontFamily="monospace">
        Filtre 5µm
      </text>

      {/* Regulator + Gauge */}
      <rect x="235" y="122" width="48" height="46" fill={pal.boxFill} stroke={airLine} strokeWidth="2" />
      <line x1="235" y1="145" x2="283" y2="145" stroke={airLine} strokeWidth="2" />
      <circle cx="259" cy="106" r="14" fill={pal.boxFill} stroke={airLine} strokeWidth="1.8" />
      <line x1="259" y1="106" x2={supplyOpen ? 267 : 251} y2={supplyOpen ? 99 : 114} stroke={pal.wirePower} strokeWidth="1.8" />
      <text x="259" y="190" textAnchor="middle" fill={airLine} fontSize="10.5" fontFamily="monospace" fontWeight="700">
        {p.toFixed(1)} bar
      </text>

      {/* Soft start / Purge 3/2 (clickable) */}
      <g
        className={sim ? 'cursor-pointer' : undefined}
        onClick={() => onSimChange?.((prev) => ({ ...prev, airSupplyOpen: !prev.airSupplyOpen }))}
      >
        <rect x="315" y="124" width="46" height="42" fill={pal.boxFill} stroke={!supplyOpen || leak ? pal.wireDanger : pal.wireSuccess} strokeWidth="2" />
        <text x="338" y="149" textAnchor="middle" fill={pal.text} fontSize="10" fontFamily="monospace" fontWeight="700">
          {supplyOpen ? 'LOTO OK' : 'PURGÉ'}
        </text>
        <text x="338" y="190" textAnchor="middle" fill={!supplyOpen ? pal.wireDanger : pal.wireSuccess} fontSize="9.5" fontFamily="monospace">
          {supplyOpen ? 'Passant' : '0 bar'}
        </text>
      </g>

      {/* 5/2 Bistable Directional Valve */}
      <g transform="translate(480, 120)">
        <g
          className={sim ? 'cursor-pointer' : undefined}
          onClick={() => onSimChange?.((prev) => ({ ...prev, pneuValvePos: 'YV1' }))}
        >
          <rect
            x="-28"
            y="12"
            width="28"
            height="24"
            fill={valvePos === 'YV1' && supplyOpen ? pal.wireSuccess : pal.boxFill}
            fillOpacity={valvePos === 'YV1' && supplyOpen ? 0.3 : 1}
            stroke={valvePos === 'YV1' ? pal.wireSuccess : pal.wirePrimary}
            strokeWidth="1.8"
          />
          <text x="-14" y="28" textAnchor="middle" fill={pal.wirePrimary} fontSize="9.5" fontFamily="monospace" fontWeight="700">
            YV1
          </text>
        </g>
        <g
          className={sim ? 'cursor-pointer' : undefined}
          onClick={() => onSimChange?.((prev) => ({ ...prev, pneuValvePos: 'YV2' }))}
        >
          <rect
            x="96"
            y="12"
            width="28"
            height="24"
            fill={valvePos === 'YV2' && supplyOpen ? pal.wirePower : pal.boxFill}
            fillOpacity={valvePos === 'YV2' && supplyOpen ? 0.3 : 1}
            stroke={valvePos === 'YV2' ? pal.wirePower : pal.wirePrimary}
            strokeWidth="1.8"
          />
          <text x="110" y="28" textAnchor="middle" fill={pal.wirePrimary} fontSize="9.5" fontFamily="monospace" fontWeight="700">
            YV2
          </text>
        </g>

        <rect x="0" y="0" width="48" height="48" fill={pal.boxFill} stroke={valvePos === 'YV1' ? pal.wireSuccess : pal.wirePrimary} strokeWidth="2.2" />
        <rect x="48" y="0" width="48" height="48" fill={pal.boxFill} stroke={valvePos === 'YV2' ? pal.wirePower : pal.wirePrimary} strokeWidth="2.2" />
        <line x1="12" y1="42" x2="12" y2="6" stroke={pal.wireSuccess} strokeWidth="1.8" />
        <line x1="36" y1="6" x2="36" y2="42" stroke={pal.wireSuccess} strokeWidth="1.8" />
        <line x1="60" y1="42" x2="84" y2="6" stroke={pal.wirePower} strokeWidth="1.8" />
        <line x1="84" y1="42" x2="60" y2="6" stroke={pal.wirePower} strokeWidth="1.8" />
        <polygon points="10,58 18,58 14,66" fill={pal.muted} />
        <polygon points="34,58 42,58 38,66" fill={pal.muted} />
      </g>
      <text x="528" y="206" textAnchor="middle" fill={pal.text} fontSize="10.5" fontFamily="monospace" fontWeight="700">
        DISTRIBUTEUR 5/2 ({valvePos}) · {supplyOpen ? flow : 0} Nm³/h
      </text>

      {/* Lines to cylinder + Flow control */}
      <polyline
        points="502,120 502,82 700,82 700,118"
        fill="none"
        stroke={supplyOpen && valvePos === 'YV1' ? pal.wireSuccess : pal.wireSecondary}
        strokeWidth="2.4"
        className={flowClass(supplyOpen)}
      />
      <polyline
        points="544,120 544,98 815,98 815,118"
        fill="none"
        stroke={supplyOpen && valvePos === 'YV2' ? pal.wirePower : pal.wireSecondary}
        strokeWidth="2.4"
        className={flowClass(supplyOpen)}
      />

      <circle cx="620" cy="82" r="10" fill={pal.boxFill} stroke={pal.wirePower} strokeWidth="1.8" />
      <circle cx="660" cy="98" r="10" fill={pal.boxFill} stroke={pal.wirePower} strokeWidth="1.8" />
      <text x="640" y="65" textAnchor="middle" fill={pal.muted} fontSize="9.5" fontFamily="monospace">
        Limiteurs débit
      </text>

      {/* Pneumatic Double-Acting Cylinder + Magnetic Sensors */}
      <rect x="690" y="118" width="136" height="52" fill={pal.boxFill} stroke={pal.text} strokeWidth="2.2" />
      <rect x={pistonX} y="120" width="12" height="48" fill={supplyOpen ? pal.wireSuccess : pal.wirePrimary} />
      <rect x={pistonX + 12} y="138" width="90" height="12" fill={pal.text} />

      <rect
        x="696"
        y="176"
        width="28"
        height="15"
        rx="2"
        fill={sim && a0Active ? pal.wireSuccess : pal.boxFill}
        fillOpacity={sim && a0Active ? 0.3 : 1}
        stroke={sim && a0Active ? pal.wireSuccess : pal.muted}
        strokeWidth="1.5"
      />
      <text x="710" y="187" textAnchor="middle" fill={sim && a0Active ? pal.wireSuccess : pal.muted} fontSize="9" fontFamily="monospace" fontWeight="700">
        a0={sim ? (a0Active ? '1' : '0') : '0'}
      </text>
      <rect
        x="792"
        y="176"
        width="28"
        height="15"
        rx="2"
        fill={sim && a1Active ? pal.wireSuccess : pal.boxFill}
        fillOpacity={sim && a1Active ? 0.3 : 1}
        stroke={sim && a1Active ? pal.wireSuccess : pal.muted}
        strokeWidth="1.5"
      />
      <text x="806" y="187" textAnchor="middle" fill={sim && a1Active ? pal.wireSuccess : pal.muted} fontSize="9" fontFamily="monospace" fontWeight="700">
        a1={sim ? (a1Active ? '1' : '0') : '1'}
      </text>
      <text x="758" y="210" textAnchor="middle" fill={pal.text} fontSize="10.5" fontFamily="monospace" fontWeight="700">
        VÉRIN BRIDAGE PIÈCE
      </text>

      {/* Maintenance checklist banner */}
      <rect x="28" y="245" width="490" height="135" rx="4" fill={pal.boxFill} stroke={pal.frame} strokeWidth="1.2" />
      <text x="42" y="268" fill={pal.wirePrimary} fontSize="11" fontFamily="monospace" fontWeight="700">
        POINTS DE CONTRÔLE PNEUMATIQUE & SÉCURITÉ
      </text>
      <text x="42" y="292" fill={pal.text} fontSize="10.5" fontFamily="monospace">
        • Pression régulée nominale : 6.0 bar (alarme mini 5.5 bar)
      </text>
      <text x="42" y="314" fill={pal.text} fontSize="10.5" fontFamily="monospace">
        • Contrôle purge automatique condensats bol filtre FRL 5 µm
      </text>
      <text x="42" y="336" fill={pal.text} fontSize="10.5" fontFamily="monospace">
        • Vérification étanchéité raccords rapides par détecteur ultrasons
      </text>
      <text x="42" y="358" fill={pal.wireSuccess} fontSize="10.5" fontFamily="monospace">
        • Sectionneur pneumatique 3/2 cadenassable pour consignation LOTO
      </text>
    </g>
  );
}

function renderAutomationSchematic(pal: Palette, live?: SchematicLiveParams) {
  const plcModel = live?.plcModel || 'Siemens S7-1516F-3 PN/DP';
  const ip = live?.ipAddress || '10.42.14.10';
  const proto = live?.protocol || 'Profinet IRT';

  return (
    <g>
      <text x="26" y="34" fill={pal.wirePrimary} fontSize="12" fontFamily="monospace" fontWeight="700">
        GRAFCET SÉQUENTIEL (CEI 60848) — {plcModel}
      </text>
      <text x="455" y="34" fill={pal.wirePower} fontSize="12" fontFamily="monospace" fontWeight="700">
        SCHÉMA LADDER & BUS {proto} ({ip})
      </text>
      <line x1="430" y1="22" x2="430" y2="395" stroke={pal.frame} strokeWidth="1" strokeDasharray="6 4" strokeOpacity="0.6" />

      {/* Grafcet Steps 0, 10, 20, 30 */}
      {[
        { num: '0', init: true, active: false, fault: false, y: 55, action: 'Init SIL3 · Attente départ', trans: 'AU_OK · Porte · Air > 5.5b' },
        { num: '10', init: false, active: false, fault: false, y: 138, action: 'Chargement robot KUKA', trans: 'Fin course bras · Bridage OK' },
        { num: '20', init: false, active: true, fault: true, y: 221, action: 'Usinage & Contrôle codeur Z', trans: 'Codeur %I0.4 OK · Fin G-Code' },
        { num: '30', init: false, active: false, fault: false, y: 304, action: 'Débridage & Évacuation', trans: 'Pièce évacuée (%I0.5)' },
      ].map((s, idx) => (
        <g key={s.num}>
          {/* Step box */}
          <rect
            x="45"
            y={s.y}
            width="44"
            height="34"
            fill={s.active ? pal.wirePrimary : pal.boxFill}
            stroke={s.fault ? pal.wireDanger : pal.wirePrimary}
            strokeWidth="2.2"
          />
          {s.init && (
            <rect x="49" y={s.y + 4} width="36" height="26" fill="none" stroke={pal.wirePrimary} strokeWidth="1.4" />
          )}
          <text
            x="67"
            y={s.y + 22}
            textAnchor="middle"
            fill={s.active ? '#081224' : pal.text}
            fontSize="12"
            fontFamily="monospace"
            fontWeight="700"
          >
            {s.num}
          </text>

          {/* Action rectangle */}
          <line x1="89" y1={s.y + 17} x2="112" y2={s.y + 17} stroke={pal.text} strokeWidth="1.8" />
          <rect
            x="112"
            y={s.y + 2}
            width="285"
            height="30"
            rx="3"
            fill={pal.boxFill}
            stroke={s.fault ? pal.wireDanger : s.active ? pal.wirePrimary : pal.muted}
            strokeWidth="1.6"
          />
          <text x="122" y={s.y + 21} fill={s.fault ? pal.wireDanger : pal.text} fontSize="10.5" fontFamily="monospace" fontWeight="700">
            {s.action}
          </text>

          {/* Transition bar */}
          {idx < 3 && (
            <>
              <line x1="67" y1={s.y + 34} x2="67" y2={s.y + 83} stroke={pal.wirePrimary} strokeWidth="2" />
              <line x1="53" y1={s.y + 58} x2="81" y2={s.y + 58} stroke={pal.wirePower} strokeWidth="3" />
              <text x="90" y={s.y + 62} fill={pal.muted} fontSize="9.5" fontFamily="monospace">
                {s.trans}
              </text>
            </>
          )}
        </g>
      ))}

      {/* Ladder Rung 1 */}
      <text x="455" y="64" fill={pal.text} fontSize="10.5" fontFamily="monospace" fontWeight="700">
        RÉSEAU 1 — Chaîne sécurité & Contacteur KM1
      </text>
      <line x1="455" y1="78" x2="455" y2="145" stroke={pal.text} strokeWidth="3" />
      <line x1="885" y1="78" x2="885" y2="145" stroke={pal.text} strokeWidth="3" />
      <line x1="455" y1="112" x2="885" y2="112" stroke={pal.wireSuccess} strokeWidth="2.2" />

      {[
        { x: 495, sym: '| |', label: '%I0.0 AU_OK', ok: true },
        { x: 590, sym: '| |', label: '%I0.1 PORTE', ok: true },
        { x: 685, sym: '|/|', label: 'F1_THERM', ok: true },
      ].map((c) => (
        <g key={c.label}>
          <rect x={c.x} y="97" width="44" height="30" rx="3" fill={pal.boxFill} stroke={pal.wireSuccess} strokeWidth="2" />
          <text x={c.x + 22} y="116" textAnchor="middle" fill={pal.wireSuccess} fontSize="11" fontFamily="monospace" fontWeight="700">
            {c.sym}
          </text>
          <text x={c.x + 22} y="89" textAnchor="middle" fill={pal.text} fontSize="9.5" fontFamily="monospace">
            {c.label}
          </text>
        </g>
      ))}
      <rect x="800" y="95" width="56" height="34" rx="14" fill={pal.wireSuccess} />
      <text x="828" y="116" textAnchor="middle" fill="#081224" fontSize="11" fontFamily="monospace" fontWeight="700">
        ( ) KM1
      </text>
      <text x="828" y="89" textAnchor="middle" fill={pal.wireSuccess} fontSize="9.5" fontFamily="monospace" fontWeight="700">
        %Q0.0
      </text>

      {/* Ladder Rung 2 */}
      <text x="455" y="182" fill={pal.text} fontSize="10.5" fontFamily="monospace" fontWeight="700">
        RÉSEAU 2 — Autorisation cycle robot (%I0.4 en défaut)
      </text>
      <line x1="455" y1="196" x2="455" y2="262" stroke={pal.text} strokeWidth="3" />
      <line x1="885" y1="196" x2="885" y2="262" stroke={pal.text} strokeWidth="3" />
      <line x1="455" y1="230" x2="885" y2="230" stroke={pal.wireDanger} strokeWidth="2.2" />

      {[
        { x: 495, sym: '| |', label: '%Q0.0 KM1', ok: true },
        { x: 590, sym: '| |', label: '%I0.2 AIR_OK', ok: true },
        { x: 685, sym: '| |', label: '%I0.4 CODEUR', ok: false },
      ].map((c) => (
        <g key={c.label}>
          <rect
            x={c.x}
            y="215"
            width="44"
            height="30"
            rx="3"
            fill={pal.boxFill}
            stroke={c.ok ? pal.wireSuccess : pal.wireDanger}
            strokeWidth="2"
          />
          <text
            x={c.x + 22}
            y="234"
            textAnchor="middle"
            fill={c.ok ? pal.wireSuccess : pal.wireDanger}
            fontSize="11"
            fontFamily="monospace"
            fontWeight="700"
          >
            {c.sym}
          </text>
          <text x={c.x + 22} y="207" textAnchor="middle" fill={c.ok ? pal.text : pal.wireDanger} fontSize="9.5" fontFamily="monospace">
            {c.label}
          </text>
        </g>
      ))}
      <rect x="800" y="213" width="56" height="34" rx="14" fill={pal.boxFill} stroke={pal.wireDanger} strokeWidth="2" />
      <text x="828" y="234" textAnchor="middle" fill={pal.wireDanger} fontSize="11" fontFamily="monospace" fontWeight="700">
        ( ) CYC
      </text>
      <text x="828" y="207" textAnchor="middle" fill={pal.wireDanger} fontSize="9.5" fontFamily="monospace">
        %Q0.2 = 0
      </text>

      {/* Safety Notice Box */}
      <rect x="455" y="286" width="430" height="54" rx="4" fill={pal.boxFill} stroke={pal.wirePower} strokeWidth="1.5" />
      <text x="468" y="308" fill={pal.wirePower} fontSize="10.5" fontFamily="monospace" fontWeight="700">
        VERROUILLAGE SÉCURITÉ SIL3 — LECTURE SEULE / TEST ISOLÉ
      </text>
      <text x="468" y="326" fill={pal.text} fontSize="9.5" fontFamily="monospace">
        Interdiction de forçage sortie automate (%Q) en production.
      </text>
    </g>
  );
}

function renderCalibrationOrManualDiagram(
  pal: Palette,
  category: 'Manuel constructeur' | 'Certificat & Rapport'
) {
  if (category === 'Certificat & Rapport') {
    return (
      <g>
        <text x="26" y="34" fill={pal.wirePrimary} fontSize="12" fontFamily="monospace" fontWeight="700">
          COURBE D’ÉTALONNAGE COFRAC 5 POINTS (4–20 mA) & INCERTITUDE k=2
        </text>
        {/* Axes */}
        <line x1="90" y1="320" x2="520" y2="320" stroke={pal.text} strokeWidth="2" />
        <line x1="90" y1="70" x2="90" y2="320" stroke={pal.text} strokeWidth="2" />
        <text x="305" y="345" textAnchor="middle" fill={pal.muted} fontSize="10.5" fontFamily="monospace">
          Étendue de mesure (%) : 0% · 25% · 50% · 75% · 100%
        </text>
        <text x="44" y="195" textAnchor="middle" fill={pal.muted} fontSize="10.5" fontFamily="monospace" transform="rotate(-90 44 195)">
          Signal 4 - 20 mA
        </text>
        {/* Ideal curve */}
        <line x1="90" y1="300" x2="500" y2="90" stroke={pal.wirePrimary} strokeWidth="2.5" />
        {/* Tolerance band */}
        <line x1="90" y1="290" x2="500" y2="80" stroke={pal.wireSuccess} strokeWidth="1.2" strokeDasharray="4 4" />
        <line x1="90" y1="310" x2="500" y2="100" stroke={pal.wireSuccess} strokeWidth="1.2" strokeDasharray="4 4" />
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const cx = 90 + t * 410;
          const cy = 300 - t * 210;
          return (
            <g key={i}>
              <circle cx={cx} cy={cy} r="5.5" fill={pal.wirePower} stroke={pal.bg} strokeWidth="1.5" />
              <text x={cx + 8} y={cy + 14} fill={pal.text} fontSize="9.5" fontFamily="monospace">
                {(4 + t * 16).toFixed(0)} mA
              </text>
            </g>
          );
        })}

        {/* Summary panel */}
        <rect x="550" y="75" width="330" height="245" rx="4" fill={pal.boxFill} stroke={pal.frame} strokeWidth="1.5" />
        <text x="570" y="102" fill={pal.wirePrimary} fontSize="11" fontFamily="monospace" fontWeight="700">
          RELEVÉ MÉTROLOGIQUE CERTIFIÉ
        </text>
        <text x="570" y="134" fill={pal.text} fontSize="10.5" fontFamily="monospace">
          • TIC-302 : Écart max +0.12 % (Conforme)
        </text>
        <text x="570" y="162" fill={pal.wirePower} fontSize="10.5" fontFamily="monospace">
          • PIC-201 : Dérive zéro +1.8 % (À ajuster)
        </text>
        <text x="570" y="190" fill={pal.text} fontSize="10.5" fontFamily="monospace">
          • Étalon : Calibrateur Fluke 754 #C-08
        </text>
        <text x="570" y="218" fill={pal.wireSuccess} fontSize="10.5" fontFamily="monospace">
          • Périodicité réglementaire : 6 mois
        </text>
      </g>
    );
  }

  // Constructeur Manual / Maintenance Diagram
  return (
    <g>
      <text x="26" y="34" fill={pal.wirePrimary} fontSize="12" fontFamily="monospace" fontWeight="700">
        PLAN D’IMPLANTATION & POINTS DE MAINTENANCE PRÉVENTIVE CONSTRUCTEUR
      </text>
      {/* Machine envelope */}
      <rect x="65" y="75" width="440" height="245" rx="6" fill={pal.boxFill} stroke={pal.wirePrimary} strokeWidth="2.2" />
      <rect x="95" y="110" width="160" height="170" rx="4" fill="none" stroke={pal.wirePower} strokeWidth="2" />
      <text x="175" y="195" textAnchor="middle" fill={pal.text} fontSize="11.5" fontFamily="monospace" fontWeight="700">
        BLOC COMPRESSION
      </text>
      <text x="175" y="215" textAnchor="middle" fill={pal.wirePower} fontSize="10" fontFamily="monospace">
        Vidange huile 4000h
      </text>

      <circle cx="370" cy="195" r="65" fill="none" stroke={pal.wireSuccess} strokeWidth="2.2" />
      <text x="370" y="192" textAnchor="middle" fill={pal.text} fontSize="11.5" fontFamily="monospace" fontWeight="700">
        SÉPARATEUR
      </text>
      <text x="370" y="210" textAnchor="middle" fill={pal.wireSuccess} fontSize="10" fontFamily="monospace">
        Couple bride 120 Nm
      </text>

      {/* Callouts */}
      <rect x="545" y="75" width="335" height="245" rx="4" fill={pal.boxFill} stroke={pal.frame} strokeWidth="1.5" />
      <text x="565" y="102" fill={pal.wirePrimary} fontSize="11" fontFamily="monospace" fontWeight="700">
        GAMME D’ENTRETIEN CONSTRUCTEUR
      </text>
      <text x="565" y="135" fill={pal.text} fontSize="10.5" fontFamily="monospace">
        1. Remplacement filtre air & huile : 2 000 h
      </text>
      <text x="565" y="165" fill={pal.text} fontSize="10.5" fontFamily="monospace">
        2. Vidange fluide synthétique : 4 000 h
      </text>
      <text x="565" y="195" fill={pal.text} fontSize="10.5" fontFamily="monospace">
        3. Contrôle jeu paliers & sécheur : 8 000 h
      </text>
      <text x="565" y="225" fill={pal.wireSuccess} fontSize="10.5" fontFamily="monospace">
        4. Consignation LOTO obligatoire avant capot
      </text>
    </g>
  );
}

function renderCustomSchematic(
  data: CustomSchematicData,
  pal: Palette,
  simResult: SimulationResult | null
) {
  return (
    <g>
      <text x="26" y="34" fill={simResult ? pal.wireSuccess : pal.wirePrimary} fontSize="12" fontFamily="monospace" fontWeight="700">
        {data.discipline.toUpperCase()} {simResult ? '— SIMULATION ACTIVE' : 'PERSONNALISÉ'} ({data.nodes.length} COMPOSANTS · {data.wires.length} LIAISONS)
      </text>

      {data.wires.map((w) => {
        const from = data.nodes.find((n) => n.id === w.fromId);
        const to = data.nodes.find((n) => n.id === w.toId);
        if (!from || !to) return null;
        const midX = Math.round((from.x + to.x) / 2);
        const isEnergized = simResult ? simResult.energizedWires.has(w.id) : false;
        const baseColor =
          w.kind === 'power'
            ? pal.wirePower
            : w.kind === 'control'
            ? pal.wirePrimary
            : pal.wireSecondary;
        const wireColor = simResult ? (isEnergized ? baseColor : pal.wireNeutral) : baseColor;
        const dash =
          simResult && isEnergized
            ? undefined
            : w.kind === 'control'
            ? '6 3'
            : w.kind === 'return'
            ? '4 2'
            : undefined;
        return (
          <g key={w.id}>
            <path
              d={`M ${from.x} ${from.y} L ${midX} ${from.y} L ${midX} ${to.y} L ${to.x} ${to.y}`}
              fill="none"
              stroke={wireColor}
              strokeWidth={simResult && isEnergized ? '3' : '2.4'}
              strokeDasharray={dash}
              className={simResult && isEnergized ? 'animate-cad-flow' : undefined}
            />
            {w.label && (
              <text
                x={midX}
                y={Math.round((from.y + to.y) / 2) - 6}
                textAnchor="middle"
                fill={wireColor}
                fontSize="9.5"
                fontFamily="monospace"
                fontWeight="700"
              >
                {w.label}
              </text>
            )}
          </g>
        );
      })}

      {data.nodes.map((node) => (
        <g key={node.id}>
          {renderNormalizedSymbolSvg(
            node,
            pal,
            false,
            simResult
              ? {
                  active: true,
                  energized: simResult.energizedNodes.has(node.id),
                  fault: simResult.faultNodes.has(node.id),
                  cylinderExt: simResult.cylinderExtension,
                  motorRunning: simResult.motorRunning,
                  motorRpm: simResult.motorRpm,
                }
              : undefined
          )}
        </g>
      ))}
    </g>
  );
}

export function SimControlBar({
  discipline,
  controls,
  onChange,
  diagnostics,
}: {
  discipline: 'Schéma électrique' | 'Schéma hydraulique' | 'Schéma pneumatique';
  controls: SimControls;
  onChange: React.Dispatch<React.SetStateAction<SimControls>>;
  diagnostics: string[];
}) {
  return (
    <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-[#0B172B] px-3 py-2.5 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400 mr-1">
          BANC SIMULATION :
        </span>

        {discipline === 'Schéma électrique' && (
          <>
            <button
              type="button"
              onClick={() => onChange((c) => ({ ...c, q1Closed: !c.q1Closed }))}
              className={`rounded px-2.5 py-1 text-xs font-medium border ${
                controls.q1Closed
                  ? 'border-emerald-500 bg-emerald-600/20 text-emerald-700 dark:text-emerald-300'
                  : 'border-red-500 bg-red-600/20 text-red-700 dark:text-red-300'
              }`}
            >
              Q1 : {controls.q1Closed ? 'Fermé' : 'Ouvert'}
            </button>
            <button
              type="button"
              onClick={() => onChange((c) => ({ ...c, emergencyOk: !c.emergencyOk }))}
              className={`rounded px-2.5 py-1 text-xs font-medium border ${
                controls.emergencyOk
                  ? 'border-emerald-500 bg-emerald-600/20 text-emerald-700 dark:text-emerald-300'
                  : 'border-red-500 bg-red-600/20 text-red-700 dark:text-red-300'
              }`}
            >
              AU : {controls.emergencyOk ? 'Armé' : 'Enfoncé'}
            </button>
            <button
              type="button"
              onClick={() => onChange((c) => ({ ...c, startCmd: !c.startCmd }))}
              className={`rounded px-2.5 py-1 text-xs font-medium border ${
                controls.startCmd
                  ? 'border-blue-500 bg-blue-600 text-white'
                  : 'border-slate-400 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
              }`}
            >
              BP S2/S1 : {controls.startCmd ? 'Marche ON' : 'Arrêt OFF'}
            </button>
            <button
              type="button"
              onClick={() => onChange((c) => ({ ...c, thermalOk: !c.thermalOk }))}
              className={`rounded px-2.5 py-1 text-xs font-medium border ${
                controls.thermalOk
                  ? 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                  : 'border-red-500 bg-red-600/20 text-red-700 dark:text-red-300'
              }`}
            >
              F1 : {controls.thermalOk ? 'Normal' : 'Déclenché'}
            </button>
            <label className="inline-flex items-center gap-2 text-xs font-mono text-slate-700 dark:text-slate-200 ml-1">
              <span>VFD {controls.vfdHz.toFixed(0)} Hz</span>
              <input
                type="range"
                min={0}
                max={50}
                step={5}
                value={controls.vfdHz}
                onChange={(e) => onChange((c) => ({ ...c, vfdHz: Number(e.target.value) }))}
                className="w-20 accent-blue-500"
              />
            </label>
          </>
        )}

        {discipline === 'Schéma hydraulique' && (
          <>
            <button
              type="button"
              onClick={() => onChange((c) => ({ ...c, pumpRunning: !c.pumpRunning }))}
              className={`rounded px-2.5 py-1 text-xs font-medium border ${
                controls.pumpRunning
                  ? 'border-emerald-500 bg-emerald-600/20 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-400 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
              }`}
            >
              Pompe P1 : {controls.pumpRunning ? 'En marche' : 'Arrêtée'}
            </button>
            <div className="inline-flex rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
              {(['Y1', '0', 'Y2'] as const).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => onChange((c) => ({ ...c, hydValvePos: pos }))}
                  className={`px-2.5 py-0.5 text-xs font-mono rounded ${
                    controls.hydValvePos === pos
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {pos === 'Y1' ? 'Y1 Sortie' : pos === '0' ? '0 Centre' : 'Y2 Rentrée'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onChange((c) => ({ ...c, accuDepressurized: !c.accuDepressurized }))}
              className={`rounded px-2.5 py-1 text-xs font-medium border ${
                controls.accuDepressurized
                  ? 'border-amber-500 bg-amber-600/20 text-amber-700 dark:text-amber-300'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
              }`}
            >
              Décharge Accu N₂ : {controls.accuDepressurized ? 'Ouverte (0b)' : 'Fermée'}
            </button>
            <button
              type="button"
              onClick={() => onChange((c) => ({ ...c, filterClogged: !c.filterClogged }))}
              className={`rounded px-2.5 py-1 text-xs font-medium border ${
                controls.filterClogged
                  ? 'border-red-500 bg-red-600/20 text-red-700 dark:text-red-300'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
              }`}
            >
              Filtre ΔP : {controls.filterClogged ? 'Colmaté 2.9b' : 'Normal 1.1b'}
            </button>
          </>
        )}

        {discipline === 'Schéma pneumatique' && (
          <>
            <button
              type="button"
              onClick={() => onChange((c) => ({ ...c, airSupplyOpen: !c.airSupplyOpen }))}
              className={`rounded px-2.5 py-1 text-xs font-medium border ${
                controls.airSupplyOpen
                  ? 'border-emerald-500 bg-emerald-600/20 text-emerald-700 dark:text-emerald-300'
                  : 'border-red-500 bg-red-600/20 text-red-700 dark:text-red-300'
              }`}
            >
              Vanne LOTO 3/2 : {controls.airSupplyOpen ? 'Air ouvert' : 'Purgé (0 bar)'}
            </button>
            <div className="inline-flex rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
              {(['YV1', 'YV2'] as const).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => onChange((c) => ({ ...c, pneuValvePos: pos }))}
                  className={`px-2.5 py-0.5 text-xs font-mono rounded ${
                    controls.pneuValvePos === pos
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {pos === 'YV1' ? 'YV1 Sortie (a1)' : 'YV2 Rentrée (a0)'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onChange((c) => ({ ...c, frlLeakTest: !c.frlLeakTest }))}
              className={`rounded px-2.5 py-1 text-xs font-medium border ${
                controls.frlLeakTest
                  ? 'border-amber-500 bg-amber-600/20 text-amber-700 dark:text-amber-300'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
              }`}
            >
              Fuite FRL : {controls.frlLeakTest ? 'Chute 3.4b' : 'Nominal 6.1b'}
            </button>
          </>
        )}
      </div>

      {diagnostics.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-700 dark:text-sky-300">
          {diagnostics.map((d, i) => (
            <span key={i}>• {d}</span>
          ))}
        </div>
      )}
    </div>
  );
}


