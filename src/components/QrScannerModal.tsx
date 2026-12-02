import { useState } from 'react';
import { QrCode, Search, X, ArrowRight } from 'lucide-react';
import type { Equipment } from '../types/maintenance';
import { QrCodeSvg } from './QrCodeSvg';

interface QrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  equipments: Equipment[];
  onSelectEquipment: (equipment: Equipment) => void;
}

export function QrScannerModal({
  isOpen,
  onClose,
  equipments,
  onSelectEquipment,
}: QrScannerModalProps) {
  const [scannedInput, setScannedInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = scannedInput.trim().toUpperCase();
    const found = equipments.find(
      (eq) =>
        eq.code.toUpperCase() === cleaned ||
        eq.id.toUpperCase() === cleaned ||
        eq.serialNumber.toUpperCase() === cleaned ||
        eq.name.toUpperCase().includes(cleaned)
    );
    if (!found) {
      setErrorMsg(`Aucun équipement reconnu pour le code « ${scannedInput} ».`);
      return;
    }
    setErrorMsg('');
    setScannedInput('');
    onSelectEquipment(found);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-xl rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <QrCode className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Scanner QR Équipement
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <form onSubmit={handleScanSubmit} className="space-y-3">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Saisir ou scanner l’identifiant QR machine (ex. EQ-PUMP-03)
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={scannedInput}
                  onChange={(e) => {
                    setScannedInput(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="EQ-COMP-01, EQ-CNC-02, EQ-PUMP-03..."
                  className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
                  autoFocus
                />
              </div>
              <button
                type="submit"
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                Ouvrir fiche
              </button>
            </div>
            {errorMsg && <p className="text-xs text-red-600 dark:text-red-400">{errorMsg}</p>}
          </form>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
              Étiquettes machines disponibles pour simulation de scan terrain
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-1">
              {equipments.map((eq) => (
                <button
                  key={eq.id}
                  type="button"
                  onClick={() => {
                    onSelectEquipment(eq);
                    onClose();
                  }}
                  className="flex items-center gap-3 rounded-md border border-slate-200 dark:border-slate-800 p-2.5 text-left hover:border-blue-500 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <QrCodeSvg value={`M360:${eq.code}`} size={48} className="shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                        {eq.code}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    </div>
                    <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                      {eq.name}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {eq.zone}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
