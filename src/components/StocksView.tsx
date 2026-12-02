import { useState } from 'react';
import { Package, Plus, Minus, ShoppingCart, AlertTriangle, CheckCircle2, Search } from 'lucide-react';
import type { PlantState, PurchaseRequest, SparePart } from '../types/maintenance';

interface StocksViewProps {
  state: PlantState;
  activeSiteId: string;
  currentUserName: string;
  onAdjustStock: (partId: string, delta: number) => void;
  onCreatePurchaseRequest: (pr: PurchaseRequest) => void;
  onAdvancePurchaseStatus: (prId: string, status: PurchaseRequest['status']) => void;
}

export function StocksView({
  state,
  activeSiteId,
  currentUserName,
  onAdjustStock,
  onCreatePurchaseRequest,
  onAdvancePurchaseStatus,
}: StocksViewProps) {
  const [search, setSearch] = useState('');
  const [onlyCritical, setOnlyCritical] = useState(false);

  const siteParts =
    activeSiteId === 'all'
      ? state.spareParts
      : state.spareParts.filter((p) => p.siteId === activeSiteId);

  const filteredParts = siteParts.filter((p) => {
    const matchesSearch =
      !search.trim() ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.supplier.toLowerCase().includes(search.toLowerCase());
    const matchesCritical = !onlyCritical || p.quantity <= p.minThreshold;
    return matchesSearch && matchesCritical;
  });

  const totalInventoryValue = siteParts.reduce(
    (sum, p) => sum + p.quantity * p.unitCostEur,
    0
  );
  const criticalCount = siteParts.filter((p) => p.quantity <= p.minThreshold).length;

  const triggerPurchase = (part: SparePart) => {
    const qtyToOrder = Math.max(2, part.minThreshold * 2 - part.quantity);
    const pr: PurchaseRequest = {
      id: `pr-${Date.now()}`,
      code: `DA-2026-${52 + state.purchaseRequests.length}`,
      partId: part.id,
      partName: part.name,
      quantity: qtyToOrder,
      estimatedCostEur: qtyToOrder * part.unitCostEur,
      supplier: part.supplier,
      status: 'Demandée',
      requestedBy: currentUserName,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    onCreatePurchaseRequest(pr);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Gestion des pièces & achats
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Inventaire magasin, seuils d’alerte critique, traçabilité fournisseurs et demandes de réapprovisionnement.
          </p>
        </div>
        <div className="flex items-center gap-6 text-sm">
          <div>
            <span className="text-slate-500 dark:text-slate-400">Valeur stock : </span>
            <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {totalInventoryValue.toLocaleString('fr-FR')} €
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Références critiques : </span>
            <span className="font-mono font-semibold tabular-nums text-red-600 dark:text-red-400">
              {criticalCount}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Référence SKU, désignation ou fournisseur..."
              className="w-72 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setOnlyCritical((v) => !v)}
            className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              onlyCritical
                ? 'border-red-600 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            Seuils critiques uniquement ({criticalCount})
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
              <th className="px-5 py-3">Référence / Désignation</th>
              <th className="px-4 py-3">Fournisseur · Emplacement</th>
              <th className="px-4 py-3 text-right">Coût unitaire</th>
              <th className="px-4 py-3 text-right">Seuil min</th>
              <th className="px-4 py-3 text-center">Quantité</th>
              <th className="px-5 py-3 text-right">Réapprovisionnement</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredParts.map((part) => {
              const isLow = part.quantity <= part.minThreshold;
              return (
                <tr key={part.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                        {part.sku}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-500 dark:text-slate-400">{part.category}</span>
                    </div>
                    <div className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                      {part.name}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs">
                    <div className="text-slate-800 dark:text-slate-200">{part.supplier}</div>
                    <div className="font-mono text-slate-500 dark:text-slate-400">
                      {part.locationBin}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-800 dark:text-slate-200">
                    {part.unitCostEur.toLocaleString('fr-FR')} €
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {part.minThreshold}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => onAdjustStock(part.id, -1)}
                        disabled={part.quantity <= 0}
                        className="rounded border border-slate-300 dark:border-slate-700 p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                        aria-label={`Sortie stock ${part.sku}`}
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span
                        className={`w-10 text-center font-mono text-sm font-semibold tabular-nums ${
                          isLow
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {part.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onAdjustStock(part.id, 1)}
                        className="rounded border border-slate-300 dark:border-slate-700 p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        aria-label={`Entrée stock ${part.sku}`}
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="mt-1 flex items-center justify-center gap-1 text-[11px]">
                      {isLow ? (
                        <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400">
                          <AlertTriangle className="h-3 w-3" /> Sous seuil
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-3 w-3" /> Conforme
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => triggerPurchase(part)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" /> Demande achat
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Demandes d'achat */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Suivi des demandes d’achat ({state.purchaseRequests.length})
            </h2>
          </div>
        </div>
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {state.purchaseRequests.map((pr) => (
            <div
              key={pr.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 text-sm"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {pr.code}
                  </span>
                  <span>·</span>
                  <span>{pr.supplier}</span>
                  <span>·</span>
                  <span>Demandeur : {pr.requestedBy}</span>
                </div>
                <div className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                  {pr.partName} — Qté : <span className="font-mono">{pr.quantity}</span>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {pr.estimatedCostEur.toLocaleString('fr-FR')} €
                </span>
                <select
                  value={pr.status}
                  onChange={(e) =>
                    onAdvancePurchaseStatus(pr.id, e.target.value as PurchaseRequest['status'])
                  }
                  className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-medium text-slate-800 dark:text-slate-200"
                >
                  <option value="Demandée">Demandée</option>
                  <option value="Approuvée">Approuvée</option>
                  <option value="Commandée">Commandée</option>
                  <option value="Reçue">Reçue</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
