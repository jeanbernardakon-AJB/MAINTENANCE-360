export type MenuSection =
  | 'dashboard'
  | 'gmao'
  | 'automation'
  | 'electricity'
  | 'mechanics'
  | 'fluid_systems'
  | 'instrumentation'
  | 'scada'
  | 'predictive'
  | 'stocks'
  | 'documents'
  | 'ai_assistant'
  | 'reports'
  | 'admin';

export type UserRole =
  | 'Administrateur'
  | 'Responsable Maintenance'
  | 'Automaticien'
  | 'Technicien'
  | 'Opérateur';

export type EquipmentStatus = 'En service' | 'Dégradé' | 'Arrêt panne' | 'Consigné';

export type WorkOrderType = 'Préventif' | 'Correctif' | 'Prédictif' | 'Amélioratif';
export type WorkOrderPriority = 'Critique' | 'Haute' | 'Normale' | 'Basse';
export type WorkOrderStatus = 'Ouvert' | 'En cours' | 'En attente pièce' | 'Clôturé';

export interface Site {
  id: string;
  code: string;
  name: string;
  city: string;
  linesCount: number;
}

export interface UserAccount {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  siteId: string;
  active: boolean;
  certifications: string[];
  company?: string;
  department?: string;
  phone?: string;
  registeredAt?: string;
}

export interface Equipment {
  id: string;
  code: string;
  name: string;
  siteId: string;
  zone: string;
  category: 'Mécanique' | 'Électrique' | 'Automatisme' | 'Instrumentation' | 'Utilitaire';
  manufacturer: string;
  model: string;
  serialNumber: string;
  powerKw: number;
  status: EquipmentStatus;
  oeePercent: number;
  mtbfHours: number;
  mttrHours: number;
  runningHours: number;
  installDate: string;
  nextRevisionDate: string;
  imageUrl: string;
  specs: Record<string, string>;
}

export interface WorkOrderPartUsage {
  partId: string;
  qty: number;
}

export interface WorkOrder {
  id: string;
  code: string;
  title: string;
  equipmentId: string;
  siteId: string;
  type: WorkOrderType;
  priority: WorkOrderPriority;
  status: WorkOrderStatus;
  assignedTo: string;
  dueDate: string;
  createdAt: string;
  closedAt?: string;
  durationHours: number;
  costLaborEur: number;
  costPartsEur: number;
  notes: string;
  lotoRequired: boolean;
  lotoVerified: boolean;
  partsUsed: WorkOrderPartUsage[];
}

export interface SparePart {
  id: string;
  sku: string;
  name: string;
  category: string;
  siteId: string;
  quantity: number;
  minThreshold: number;
  unitCostEur: number;
  supplier: string;
  locationBin: string;
  compatibleEquipmentIds: string[];
}

export interface PurchaseRequest {
  id: string;
  code: string;
  partId: string;
  partName: string;
  quantity: number;
  estimatedCostEur: number;
  supplier: string;
  status: 'Demandée' | 'Approuvée' | 'Commandée' | 'Reçue';
  requestedBy: string;
  createdAt: string;
}

export interface PlcIoPoint {
  addr: string;
  tag: string;
  value: boolean | number;
  desc: string;
  forced?: boolean;
}

export interface GrafcetStep {
  step: number;
  label: string;
  active: boolean;
  transition: string;
  fault?: string;
}

export interface LadderRung {
  id: string;
  title: string;
  contacts: { label: string; nc?: boolean; closed: boolean }[];
  coil: string;
  energized: boolean;
}

export interface PlcSystem {
  id: string;
  equipmentId: string;
  name: string;
  plcModel: string;
  protocol: 'Profinet' | 'Modbus TCP' | 'EtherNet/IP';
  ipAddress: string;
  cpuLoadPercent: number;
  cycleTimeMs: number;
  inputs: PlcIoPoint[];
  outputs: PlcIoPoint[];
  grafcetSteps: GrafcetStep[];
  ladderRungs: LadderRung[];
}

export interface ElectricalCircuit {
  id: string;
  equipmentId: string;
  cabinetCode: string;
  voltageV: number;
  frequencyHz: number;
  nominalCurrentA: number;
  actualCurrentA: number;
  vfdModel: string;
  vfdFreqHz: number;
  insulationMohm: number;
  breakerState: 'Fermé' | 'Ouvert' | 'Déclenché';
  thermalRelayOk: boolean;
  lastThermographyMaxC: number;
  troubleshootingSteps: string[];
}

export interface BearingSpec {
  ref: string;
  position: string;
  tempC: number;
  lubricationIntervalH: number;
  lastGreasedHours: number;
}

export interface MechanicalAssembly {
  id: string;
  equipmentId: string;
  machineType: string;
  bearings: BearingSpec[];
  alignmentOffsetMm: number;
  beltTensionHz: number;
  oilLevelStatus: 'Nominal' | 'Bas' | 'À vidanger';
  couplingType: string;
  torqueSpecNm: number;
}

export interface InstrumentLoop {
  id: string;
  tag: string;
  equipmentId: string;
  variable: 'Débit' | 'Pression' | 'Température' | 'Niveau';
  unit: string;
  setpoint: number;
  processValue: number;
  outputPercent: number;
  rangeMin: number;
  rangeMax: number;
  pid: { kp: number; ki: number; kd: number };
  lastCalibrationDate: string;
  nextCalibrationDate: string;
  driftPercent: number;
  status: 'Conforme' | 'Dérive' | 'Hors tolérance';
}

export interface ScadaAlarm {
  id: string;
  timestamp: string;
  equipmentId: string;
  tag: string;
  message: string;
  severity: 'Critique' | 'Avertissement' | 'Info';
  acknowledged: boolean;
  acknowledgedBy?: string;
}

export interface PredictiveReading {
  id: string;
  equipmentId: string;
  timestamp: string;
  vibrationRmsMmS: number;
  vibrationPeakHz: number;
  bearingTempC: number;
  motorTempC: number;
  anomalyScorePercent: number;
  diagnosisSummary: string;
  spectrumBars: { freqHz: number; ampMmS: number }[];
}

export type SchematicDiscipline =
  | 'Schéma électrique'
  | 'Schéma hydraulique'
  | 'Schéma pneumatique';

export interface SchematicNode {
  id: string;
  symbolId: string;
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  rotation?: number;
}

export interface SchematicWire {
  id: string;
  fromId: string;
  toId: string;
  kind: 'power' | 'control' | 'return';
  label?: string;
}

export interface CustomSchematicData {
  discipline: SchematicDiscipline;
  nodes: SchematicNode[];
  wires: SchematicWire[];
}

export interface TechDocument {
  id: string;
  code: string;
  title: string;
  category:
    | 'Schéma électrique'
    | 'Schéma pneumatique'
    | 'Schéma hydraulique'
    | 'Programme automate'
    | 'Manuel constructeur'
    | 'Certificat & Rapport';
  equipmentId: string;
  version: string;
  updatedAt: string;
  author: string;
  fileSizeLabel: string;
  contentSummary: string;
  schematicData?: CustomSchematicData;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  userName: string;
  action: string;
  module: string;
  detail: string;
}

export interface PlantState {
  sites: Site[];
  users: UserAccount[];
  equipments: Equipment[];
  workOrders: WorkOrder[];
  spareParts: SparePart[];
  purchaseRequests: PurchaseRequest[];
  plcSystems: PlcSystem[];
  electricalCircuits: ElectricalCircuit[];
  mechanicalAssemblies: MechanicalAssembly[];
  instrumentLoops: InstrumentLoop[];
  scadaAlarms: ScadaAlarm[];
  predictiveReadings: PredictiveReading[];
  documents: TechDocument[];
  auditLogs: AuditEntry[];
}

export interface OfflineOperation {
  id: string;
  queuedAt: string;
  type: 'CREATE_WO' | 'UPDATE_WO_STATUS' | 'CALIBRATE_LOOP' | 'ADJUST_PART_STOCK' | 'ACK_ALARM';
  label: string;
  payload: Record<string, unknown>;
}
