import { useRef, useState } from 'react';
import {
  X,
  Plus,
  Cable,
  MousePointer2,
  Trash2,
  RotateCw,
  Save,
  Sparkles,
  FilePlus2,
  Zap,
  Droplets,
  Wind,
  Play,
  Square,
} from 'lucide-react';
import type {
  Equipment,
  SchematicDiscipline,
  SchematicNode,
  SchematicWire,
  TechDocument,
} from '../types/maintenance';
import {
  SCHEMATIC_SYMBOLS,
  getTemplateForDiscipline,
  renderNormalizedSymbolSvg,
  type CadPalette,
} from '../data/schematicSymbols';
import { SimControlBar } from './SchematicViewer';
import {
  DEFAULT_SIM_CONTROLS,
  solveCustomSchematicSimulation,
  type SimControls,
} from '../utils/schematicSimulator';

interface SchematicEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  equipments: Equipment[];
  currentUserName: string;
  initialDiscipline?: SchematicDiscipline;
  editingDoc?: TechDocument | null;
  onSaveDocument: (doc: TechDocument, isEdit: boolean) => void;
}

const EDITOR_PALETTE: CadPalette = {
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

const snapToGrid = (val: number) => Math.round(val / 20) * 20;

export function SchematicEditorModal({
  isOpen,
  onClose,
  equipments,
  currentUserName,
  initialDiscipline = 'Schéma hydraulique',
  editingDoc,
  onSaveDocument,
}: SchematicEditorModalProps) {
  const initialTemplate = editingDoc?.schematicData
    ? editingDoc.schematicData
    : getTemplateForDiscipline(initialDiscipline);

  const [discipline, setDiscipline] = useState<SchematicDiscipline>(
    editingDoc?.schematicData?.discipline ?? initialDiscipline
  );
  const [title, setTitle] = useState(
    editingDoc?.title ?? `Nouveau ${initialDiscipline.toLowerCase()}`
  );
  const [code, setCode] = useState(
    editingDoc?.code ??
      (initialDiscipline === 'Schéma électrique'
        ? 'SCH-EL-NEW'
        : initialDiscipline === 'Schéma hydraulique'
        ? 'SCH-HYD-NEW'
        : 'SCH-PN-NEW')
  );
  const [equipmentId, setEquipmentId] = useState(
    editingDoc?.equipmentId ?? equipments[0]?.id ?? ''
  );
  const [version, setVersion] = useState(editingDoc?.version ?? 'Rev 1.0');
  const [summary, setSummary] = useState(editingDoc?.contentSummary ?? '');

  const [nodes, setNodes] = useState<SchematicNode[]>(initialTemplate.nodes);
  const [wires, setWires] = useState<SchematicWire[]>(initialTemplate.wires);

  const [tool, setTool] = useState<'select' | 'wire' | 'simulate'>('select');
  const [wireKind, setWireKind] = useState<SchematicWire['kind']>('power');
  const [wireStartId, setWireStartId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    initialTemplate.nodes[0]?.id ?? null
  );
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [simControls, setSimControls] = useState<SimControls>(DEFAULT_SIM_CONTROLS);

  const svgRef = useRef<SVGSVGElement | null>(null);

  if (!isOpen) return null;

  const symbolsForDiscipline = SCHEMATIC_SYMBOLS.filter((s) => s.discipline === discipline);
  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;
  const simResult =
    tool === 'simulate'
      ? solveCustomSchematicSimulation({ discipline, nodes, wires }, simControls)
      : null;

  const handleChangeDiscipline = (next: SchematicDiscipline) => {
    setDiscipline(next);
    const tpl = getTemplateForDiscipline(next);
    setNodes(tpl.nodes);
    setWires(tpl.wires);
    setSelectedNodeId(tpl.nodes[0]?.id ?? null);
    setWireStartId(null);
    setSimControls(DEFAULT_SIM_CONTROLS);
    if (!editingDoc) {
      setTitle(`Nouveau ${next.toLowerCase()}`);
      setCode(
        next === 'Schéma électrique'
          ? 'SCH-EL-NEW'
          : next === 'Schéma hydraulique'
          ? 'SCH-HYD-NEW'
          : 'SCH-PN-NEW'
      );
    }
  };

  const handleLoadTemplate = () => {
    const tpl = getTemplateForDiscipline(discipline);
    setNodes(tpl.nodes);
    setWires(tpl.wires);
    setSelectedNodeId(tpl.nodes[0]?.id ?? null);
    setWireStartId(null);
  };

  const handleClearCanvas = () => {
    setNodes([]);
    setWires([]);
    setSelectedNodeId(null);
    setWireStartId(null);
  };

  const handleAddSymbol = (symbolId: string) => {
    const def = SCHEMATIC_SYMBOLS.find((s) => s.id === symbolId);
    if (!def) return;
    const offset = (nodes.length % 5) * 40;
    const newNode: SchematicNode = {
      id: `n-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      symbolId: def.id,
      label: def.defaultLabel,
      sublabel: def.defaultSublabel,
      x: snapToGrid(160 + offset),
      y: snapToGrid(140 + ((nodes.length % 3) * 60)),
      rotation: 0,
    };
    setNodes((prev) => [...prev, newNode]);
    setSelectedNodeId(newNode.id);
    setTool('select');
  };

  const getSvgCoords = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return { x: 100, y: 100 };
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 920;
    const y = ((e.clientY - rect.top) / rect.height) * 420;
    return {
      x: Math.max(60, Math.min(860, snapToGrid(x))),
      y: Math.max(60, Math.min(340, snapToGrid(y))),
    };
  };

  const toggleNodeInSim = (symbolId: string) => {
    setSimControls((c) => {
      switch (symbolId) {
        case 'EL_SECTIONNEUR':
        case 'EL_DISJONCTEUR':
          return { ...c, q1Closed: !c.q1Closed };
        case 'EL_AU':
          return { ...c, emergencyOk: !c.emergencyOk };
        case 'EL_THERMIQUE':
          return { ...c, thermalOk: !c.thermalOk };
        case 'EL_BOUTON':
        case 'EL_CONTACTEUR':
          return { ...c, startCmd: !c.startCmd };
        case 'HYD_POMPE':
        case 'HYD_MOTEUR':
          return { ...c, pumpRunning: !c.pumpRunning };
        case 'HYD_ACCU':
          return { ...c, accuDepressurized: !c.accuDepressurized };
        case 'HYD_FILTRE':
          return { ...c, filterClogged: !c.filterClogged };
        case 'HYD_DISTRIB_43':
          return {
            ...c,
            hydValvePos: c.hydValvePos === 'Y1' ? '0' : c.hydValvePos === '0' ? 'Y2' : 'Y1',
          };
        case 'PN_PURGE':
          return { ...c, airSupplyOpen: !c.airSupplyOpen };
        case 'PN_FRL':
          return { ...c, frlLeakTest: !c.frlLeakTest };
        case 'PN_DISTRIB_52':
          return { ...c, pneuValvePos: c.pneuValvePos === 'YV1' ? 'YV2' : 'YV1' };
        default:
          return c;
      }
    });
  };

  const handleNodePointerDown = (e: React.PointerEvent, nodeId: string) => {
    e.stopPropagation();
    if (tool === 'simulate') {
      const clicked = nodes.find((n) => n.id === nodeId);
      if (clicked) {
        toggleNodeInSim(clicked.symbolId);
      }
      setSelectedNodeId(nodeId);
      return;
    }

    if (tool === 'wire') {
      if (!wireStartId) {
        setWireStartId(nodeId);
      } else if (wireStartId !== nodeId) {
        const exists = wires.some(
          (w) =>
            (w.fromId === wireStartId && w.toId === nodeId) ||
            (w.fromId === nodeId && w.toId === wireStartId)
        );
        if (!exists) {
          setWires((prev) => [
            ...prev,
            {
              id: `w-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              fromId: wireStartId,
              toId: nodeId,
              kind: wireKind,
            },
          ]);
        }
        setWireStartId(null);
      } else {
        setWireStartId(null);
      }
      return;
    }

    setSelectedNodeId(nodeId);
    setDraggingId(nodeId);
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId || tool !== 'select') return;
    const { x, y } = getSvgCoords(e);
    setNodes((prev) => prev.map((n) => (n.id === draggingId ? { ...n, x, y } : n)));
  };

  const handleSvgPointerUp = () => {
    setDraggingId(null);
  };

  const handleUpdateSelectedNode = (patch: Partial<SchematicNode>) => {
    if (!selectedNodeId) return;
    setNodes((prev) => prev.map((n) => (n.id === selectedNodeId ? { ...n, ...patch } : n)));
  };

  const handleDeleteSelectedNode = () => {
    if (!selectedNodeId) return;
    setNodes((prev) => prev.filter((n) => n.id !== selectedNodeId));
    setWires((prev) => prev.filter((w) => w.fromId !== selectedNodeId && w.toId !== selectedNodeId));
    setSelectedNodeId(null);
  };

  const handleRemoveWire = (wireId: string) => {
    if (tool === 'simulate') return;
    setWires((prev) => prev.filter((w) => w.id !== wireId));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const doc: TechDocument = {
      id: editingDoc?.id ?? `doc-sch-${Date.now()}`,
      code: code.trim() || 'SCH-CUSTOM',
      title: title.trim() || `${discipline} personnalisé`,
      category: discipline,
      equipmentId,
      version: version.trim() || 'Rev 1.0',
      updatedAt: new Date().toISOString().slice(0, 10),
      author: currentUserName,
      fileSizeLabel: `${nodes.length} sym. · CAO`,
      contentSummary:
        summary.trim() ||
        `${discipline} créé dans l'éditeur CAO (${nodes.length} composants, ${wires.length} liaisons).`,
      schematicData: {
        discipline,
        nodes,
        wires,
      },
    };
    onSaveDocument(doc, Boolean(editingDoc));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/80 p-3 sm:p-4">
      <div className="flex max-h-[95vh] w-full max-w-7xl flex-col rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D192B] shadow-2xl">
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Studio de création de schémas industriels (CAO)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Placez vos symboles normalisés IEC/ISO, tracez les liaisons puis enregistrez le plan dans la bibliothèque technique.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Discipline Tabs */}
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
              {(
                [
                  { id: 'Schéma hydraulique', label: 'Hydraulique', icon: Droplets },
                  { id: 'Schéma pneumatique', label: 'Pneumatique', icon: Wind },
                  { id: 'Schéma électrique', label: 'Électrique', icon: Zap },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = discipline === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleChangeDiscipline(item.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Fermer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Editor Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Metadata Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                Titre du schéma
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                Code plan
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                Équipement lié
              </label>
              <select
                value={equipmentId}
                onChange={(e) => setEquipmentId(e.target.value)}
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              >
                {equipments.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.code} — {eq.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                Version
              </label>
              <input
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* CAD Workspace Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left Symbol Palette */}
            <div className="lg:col-span-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-3 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  Symboles normalisés ({symbolsForDiscipline.length})
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Cliquez sur un composant pour l’ajouter sur la planche :
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5 max-h-[300px] overflow-y-auto pr-1">
                  {symbolsForDiscipline.map((sym) => (
                    <button
                      key={sym.id}
                      type="button"
                      onClick={() => handleAddSymbol(sym.id)}
                      className="flex items-center justify-between gap-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D192B] px-2.5 py-2 text-left text-xs hover:border-blue-500 dark:hover:border-sky-400 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-800 dark:text-slate-100 truncate">
                          {sym.name}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          {sym.category} · {sym.defaultLabel}
                        </div>
                      </div>
                      <Plus className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-2.5 flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={handleLoadTemplate}
                  className="inline-flex items-center justify-center gap-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Sparkles className="h-3.5 w-3.5 text-sky-400" /> Charger modèle de base
                </button>
                <button
                  type="button"
                  onClick={handleClearCanvas}
                  className="inline-flex items-center justify-center gap-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <FilePlus2 className="h-3.5 w-3.5" /> Feuille vierge
                </button>
              </div>
            </div>

            {/* Center Interactive CAD Canvas */}
            <div className="lg:col-span-9 space-y-3">
              {/* CAD Action Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-3 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTool('select');
                      setWireStartId(null);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium ${
                      tool === 'select'
                        ? 'bg-blue-600 text-white'
                        : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <MousePointer2 className="h-3.5 w-3.5" /> Déplacer / Éditer
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTool('wire');
                      setWireStartId(null);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium ${
                      tool === 'wire'
                        ? 'bg-amber-600 text-white'
                        : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Cable className="h-3.5 w-3.5" /> Relier (Fil / Conduite)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTool((t) => (t === 'simulate' ? 'select' : 'simulate'));
                      setWireStartId(null);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold ${
                      tool === 'simulate'
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'border border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
                    }`}
                  >
                    {tool === 'simulate' ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {tool === 'simulate' ? 'Arrêter simulation' : 'Simuler câblage'}
                  </button>

                  {tool === 'wire' && (
                    <select
                      value={wireKind}
                      onChange={(e) => setWireKind(e.target.value as SchematicWire['kind'])}
                      className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-800 dark:text-slate-100"
                    >
                      <option value="power">
                        {discipline === 'Schéma électrique'
                          ? 'Puissance 400V (Ambre)'
                          : 'Pression / Alimentation (Ambre)'}
                      </option>
                      <option value="control">
                        {discipline === 'Schéma électrique'
                          ? 'Commande 24V (Bleu)'
                          : 'Pilotage / Aspiration (Bleu)'}
                      </option>
                      <option value="return">
                        {discipline === 'Schéma électrique'
                          ? 'Terre PE (Vert/Cyan)'
                          : 'Retour / Échappement (Cyan)'}
                      </option>
                    </select>
                  )}
                </div>

                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  {tool === 'simulate'
                    ? 'Cliquez sur un appareil ou pilotez le banc de test ci-dessous'
                    : tool === 'wire'
                    ? wireStartId
                      ? 'Cliquez sur le composant cible pour tracer la liaison'
                      : 'Cliquez sur le composant de départ'
                    : 'Glissez les composants sur la grille · Cliquez sur un fil pour le supprimer'}
                </div>
              </div>

              {simResult && (
                <div className="rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden">
                  <SimControlBar
                    discipline={discipline}
                    controls={simControls}
                    onChange={setSimControls}
                    diagnostics={simResult.diagnostics}
                  />
                </div>
              )}

              {/* SVG CAD Board */}
              <div className="overflow-x-auto rounded-lg border border-slate-300 dark:border-slate-700 bg-[#081224]">
                <svg
                  ref={svgRef}
                  viewBox="0 0 920 420"
                  onPointerMove={handleSvgPointerMove}
                  onPointerUp={handleSvgPointerUp}
                  onPointerLeave={handleSvgPointerUp}
                  className={`w-full min-w-[680px] h-auto select-none ${
                    tool === 'wire' ? 'cursor-crosshair' : 'cursor-default'
                  }`}
                >
                  <defs>
                    <pattern id="editor-cad-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#132645" strokeWidth="0.7" />
                    </pattern>
                  </defs>
                  <rect x="0" y="0" width="920" height="420" fill="#081224" />
                  <rect x="0" y="0" width="920" height="420" fill="url(#editor-cad-grid)" />
                  <rect
                    x="10"
                    y="10"
                    width="900"
                    height="400"
                    fill="none"
                    stroke="#3B82F6"
                    strokeWidth="1.4"
                    strokeOpacity="0.6"
                  />

                  <text
                    x="26"
                    y="34"
                    fill={simResult ? '#34D399' : '#38BDF8'}
                    fontSize="11.5"
                    fontFamily="monospace"
                    fontWeight="700"
                  >
                    PLANCHE CAO — {discipline.toUpperCase()} ({code}){simResult ? ' · SIMULATION ACTIVE' : ''}
                  </text>

                  {/* Orthogonal Wires (click to remove in edit mode) */}
                  {wires.map((w) => {
                    const from = nodes.find((n) => n.id === w.fromId);
                    const to = nodes.find((n) => n.id === w.toId);
                    if (!from || !to) return null;
                    const midX = Math.round((from.x + to.x) / 2);
                    const baseColor =
                      w.kind === 'power'
                        ? EDITOR_PALETTE.wirePower
                        : w.kind === 'control'
                        ? EDITOR_PALETTE.wirePrimary
                        : EDITOR_PALETTE.wireSecondary;
                    const isEnergized = simResult ? simResult.energizedWires.has(w.id) : false;
                    const wireColor = simResult
                      ? isEnergized
                        ? baseColor
                        : EDITOR_PALETTE.wireNeutral
                      : baseColor;
                    const dash =
                      simResult && isEnergized
                        ? undefined
                        : w.kind === 'control'
                        ? '6 3'
                        : w.kind === 'return'
                        ? '4 2'
                        : undefined;
                    return (
                      <g
                        key={w.id}
                        className={tool === 'simulate' ? undefined : 'cursor-pointer group'}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveWire(w.id);
                        }}
                      >
                        <path
                          d={`M ${from.x} ${from.y} L ${midX} ${from.y} L ${midX} ${to.y} L ${to.x} ${to.y}`}
                          fill="none"
                          stroke="transparent"
                          strokeWidth="12"
                        />
                        <path
                          d={`M ${from.x} ${from.y} L ${midX} ${from.y} L ${midX} ${to.y} L ${to.x} ${to.y}`}
                          fill="none"
                          stroke={wireColor}
                          strokeWidth={simResult && isEnergized ? '3' : '2.5'}
                          strokeDasharray={dash}
                          className={simResult && isEnergized ? 'animate-cad-flow' : undefined}
                        />
                      </g>
                    );
                  })}

                  {/* Nodes */}
                  {nodes.map((node) => {
                    const isSelected = node.id === selectedNodeId || node.id === wireStartId;
                    return (
                      <g
                        key={node.id}
                        className={
                          tool === 'simulate'
                            ? 'cursor-pointer'
                            : tool === 'wire'
                            ? 'cursor-crosshair'
                            : 'cursor-grab active:cursor-grabbing'
                        }
                        onPointerDown={(e) => handleNodePointerDown(e, node.id)}
                      >
                        {renderNormalizedSymbolSvg(
                          node,
                          EDITOR_PALETTE,
                          isSelected,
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
                    );
                  })}

                  {/* ISO 7200 Mini Title Block */}
                  <g transform="translate(550, 355)">
                    <rect x="0" y="0" width="350" height="48" fill="#0E1C36" stroke="#3B82F6" strokeWidth="1.2" />
                    <line x1="0" y1="22" x2="350" y2="22" stroke="#3B82F6" strokeWidth="0.9" />
                    <text x="10" y="15" fill="#F8FAFC" fontSize="10.5" fontFamily="monospace" fontWeight="700">
                      {(title || discipline).slice(0, 46)}
                    </text>
                    <text x="10" y="38" fill="#38BDF8" fontSize="10" fontFamily="monospace" fontWeight="700">
                      {code} · {version} · ISO 7200
                    </text>
                  </g>
                </svg>
              </div>

              {/* Selected Component Inspector + Description */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-3">
                  {selectedNode ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          Propriétés du composant sélectionné
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateSelectedNode({
                                rotation: ((selectedNode.rotation ?? 0) + 90) % 360,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] text-slate-700 dark:text-slate-200"
                          >
                            <RotateCw className="h-3 w-3" /> Pivoter
                          </button>
                          <button
                            type="button"
                            onClick={handleDeleteSelectedNode}
                            className="inline-flex items-center gap-1 rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-2 py-1 text-[11px] text-red-700 dark:text-red-400"
                          >
                            <Trash2 className="h-3 w-3" /> Supprimer
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">
                            Repère / Tag
                          </label>
                          <input
                            type="text"
                            value={selectedNode.label}
                            onChange={(e) => handleUpdateSelectedNode({ label: e.target.value })}
                            className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs font-mono text-slate-900 dark:text-slate-100"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">
                            Valeur / Calibre
                          </label>
                          <input
                            type="text"
                            value={selectedNode.sublabel ?? ''}
                            onChange={(e) => handleUpdateSelectedNode({ sublabel: e.target.value })}
                            className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs font-mono text-slate-900 dark:text-slate-100"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 dark:text-slate-400 py-2">
                      Cliquez sur un symbole sur la planche pour modifier son repère, sa valeur ou le pivoter. Cliquez sur une liaison pour la supprimer.
                    </div>
                  )}
                </div>

                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-3">
                  <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1">
                    Notes techniques du schéma
                  </label>
                  <textarea
                    rows={2}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Ex. Circuit de puissance et commande départ moteur, tarage limiteur 160 bar..."
                    className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 pt-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {nodes.length} composant{nodes.length > 1 ? 's' : ''} · {wires.length} liaison{wires.length > 1 ? 's' : ''}
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={nodes.length === 0}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" /> Enregistrer le schéma
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
