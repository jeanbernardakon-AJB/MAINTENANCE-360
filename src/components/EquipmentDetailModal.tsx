import { useState } from 'react';
import { X, Wrench, Cpu, FileText, Package, Printer, CheckCircle2, AlertTriangle, OctagonAlert, Lock, Eye } from 'lucide-react';
import type { Equipment, SparePart, TechDocument, WorkOrder } from '../types/maintenance';
import { QrCodeSvg } from './QrCodeSvg';
import { SchematicViewer } from './SchematicViewer';

interface EquipmentDetailModalProps {
  equipment: Equipment | null;
  onClose: () => void;
  workOrders: WorkOrder[];
  spareParts: SparePart[];
  documents: TechDocument[];
  onCreateWorkOrder: (equipmentId: string) => void;
  onOpenAiDiagnostic: (equipmentId: string) => void;
}

export function EquipmentDetailModal({
  equipment,
  onClose,
  workOrders,
  spareParts,
  documents,
  onCreateWorkOrder,
  onOpenAiDiagnostic,
}: EquipmentDetailModalProps) {
  const [imgError, setImgError] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<TechDocument | null>(null);

  if (!equipment) return null;

  const eqOrders = workOrders.filter((w) => w.equipmentId === equipment.id);
  const eqParts = spareParts.filter((p) => p.compatibleEquipmentIds.includes(equipment.id));
  const eqDocs = documents.filter((d) => d.equipmentId === equipment.id);

  const renderStatus = (status: Equipment['status']) => {
    switch (status) {
      case 'En service':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" /> En service
          </span>
        );
      case 'Dégradé':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
            <AlertTriangle className="h-3.5 w-3.5" /> Dégradé
          </span>
        );
      case 'Arrêt panne':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400">
            <OctagonAlert className="h-3.5 w-3.5" /> Arrêt panne
          </span>
        );
      case 'Consigné':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <Lock className="h-3.5 w-3.5" /> Consigné LOTO
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div>
            <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">{equipment.code}</span>
              <span aria-hidden="true">·</span>
              <span>{equipment.category}</span>
              <span aria-hidden="true">·</span>
              <span>{equipment.zone}</span>
            </div>
            <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
              {equipment.name}
            </h2>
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

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-4">
              <div className="relative aspect-[4/3] max-h-64 w-full overflow-hidden rounded-md border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800">
                {!imgError ? (
                  <img
                    src={equipment.imageUrl}
                    alt={equipment.name}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center text-slate-500">
                    <Cpu className="h-10 w-10 mb-2" />
                    <span className="text-sm font-medium">{equipment.name}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-y border-slate-200 dark:border-slate-800 py-3">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Statut actuel</div>
                  <div className="mt-1">{renderStatus(equipment.status)}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">OEE / TRS</div>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {equipment.oeePercent.toFixed(1)} %
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">MTBF / MTTR</div>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {equipment.mtbfHours}h / {equipment.mttrHours}h
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Compteur marche</div>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {equipment.runningHours.toLocaleString('fr-FR')} h
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
              <div className="flex flex-col items-center text-center">
                <QrCodeSvg value={`M360:${equipment.code}`} size={128} />
                <div className="mt-3 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {equipment.code}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  S/N : {equipment.serialNumber}
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-slate-200 dark:border-slate-800 pt-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Constructeur</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">{equipment.manufacturer}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Modèle</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">{equipment.model}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Puissance</span>
                  <span className="font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">{equipment.powerKw} kW</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Prochaine révision</span>
                  <span className="font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">{equipment.nextRevisionDate}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Printer className="h-3.5 w-3.5" /> Imprimer étiquette QR
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
              Caractéristiques techniques
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 border-t border-slate-200 dark:border-slate-800 pt-3">
              {Object.entries(equipment.specs).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between py-1 text-sm border-b border-slate-100 dark:border-slate-800/70">
                  <span className="text-slate-500 dark:text-slate-400">{k}</span>
                  <span className="font-mono text-xs font-medium text-slate-900 dark:text-slate-100">{v}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
                <Wrench className="h-4 w-4 text-slate-500" /> Historique des interventions ({eqOrders.length})
              </h3>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
                {eqOrders.length === 0 ? (
                  <p className="p-3 text-xs text-slate-500">Aucun ordre de travail enregistré.</p>
                ) : (
                  eqOrders.map((wo) => (
                    <div key={wo.id} className="p-3 text-xs">
                      <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{wo.code}</span>
                        <span>{wo.type} · {wo.status}</span>
                      </div>
                      <p className="mt-1 font-medium text-slate-800 dark:text-slate-200">{wo.title}</p>
                      <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                        Intervenant : {wo.assignedTo} · Échéance : {wo.dueDate}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
                  <Package className="h-4 w-4 text-slate-500" /> Pièces compatibles ({eqParts.length})
                </h3>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
                  {eqParts.length === 0 ? (
                    <p className="p-3 text-xs text-slate-500">Aucune pièce référencée.</p>
                  ) : (
                    eqParts.map((part) => (
                      <div key={part.id} className="flex items-center justify-between p-2.5 text-xs">
                        <div>
                          <div className="font-medium text-slate-900 dark:text-slate-100">{part.name}</div>
                          <div className="font-mono text-slate-500 dark:text-slate-400">{part.sku} · {part.locationBin}</div>
                        </div>
                        <span
                          className={`font-mono font-semibold tabular-nums ${
                            part.quantity <= part.minThreshold
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          Stock : {part.quantity}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
                  <FileText className="h-4 w-4 text-slate-500" /> Schémas & documentation associée ({eqDocs.length})
                </h3>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
                  {eqDocs.length === 0 ? (
                    <p className="p-3 text-xs text-slate-500">Aucun document lié.</p>
                  ) : (
                    eqDocs.map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between gap-3 p-2.5 text-xs">
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 dark:text-slate-100 truncate">{doc.title}</div>
                          <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                            {doc.code} · {doc.category} · {doc.version}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedDoc(doc)}
                          className="inline-flex items-center gap-1 rounded border border-blue-200 dark:border-sky-800 bg-blue-50 dark:bg-sky-950/40 px-2.5 py-1 text-xs font-medium text-blue-700 dark:text-sky-400 hover:bg-blue-100 dark:hover:bg-sky-900/50 shrink-0"
                        >
                          <Eye className="h-3.5 w-3.5" /> Voir schéma
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {eqDocs.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Aperçu du schéma technique principal — {eqDocs[0].code}
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedDoc(eqDocs[0])}
                  className="text-xs font-medium text-blue-600 dark:text-sky-400 hover:underline"
                >
                  Ouvrir avec zoom CAO →
                </button>
              </div>
              <SchematicViewer
                category={eqDocs[0].category}
                title={eqDocs[0].title}
                code={eqDocs[0].code}
                equipmentCode={equipment.code}
                version={eqDocs[0].version}
                customData={eqDocs[0].schematicData}
                compact
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800 px-6 py-3.5 bg-slate-50 dark:bg-slate-950 rounded-b-lg">
          <button
            type="button"
            onClick={() => {
              onOpenAiDiagnostic(equipment.id);
              onClose();
            }}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Diagnostiquer avec IA
          </button>
          <button
            type="button"
            onClick={() => {
              onCreateWorkOrder(equipment.id);
              onClose();
            }}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
          >
            Créer un ordre de travail
          </button>
        </div>
      </div>

      {selectedDoc && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 p-4">
          <div className="flex max-h-[92vh] w-full max-w-5xl flex-col rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D192B] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <div>
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {selectedDoc.code} · {selectedDoc.version} · {equipment.code}
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {selectedDoc.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <SchematicViewer
                category={selectedDoc.category}
                title={selectedDoc.title}
                code={selectedDoc.code}
                equipmentCode={equipment.code}
                version={selectedDoc.version}
                customData={selectedDoc.schematicData}
              />
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedDoc.contentSummary}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
