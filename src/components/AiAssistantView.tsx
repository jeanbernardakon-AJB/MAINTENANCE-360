import { useState } from 'react';
import { Bot, Send, ShieldCheck, Wrench, AlertTriangle, Loader2 } from 'lucide-react';
import type { PlantState, WorkOrder } from '../types/maintenance';

interface AiDiagnosticResult {
  summary: string;
  severityLevel: string;
  estimatedMttrHours: number;
  safetyChecks: string[];
  probableCauses: { cause: string; probabilityPercent: number; explanation: string }[];
  diagnosticSteps: string[];
  recommendedParts: string[];
}

interface AiAssistantViewProps {
  state: PlantState;
  currentUserName: string;
  authToken: string;
  onUnauthorized?: () => void;
  preselectedEquipmentId?: string | null;
  onCreateWorkOrder: (wo: WorkOrder) => void;
}

export function AiAssistantView({
  state,
  currentUserName,
  authToken,
  onUnauthorized,
  preselectedEquipmentId,
  onCreateWorkOrder,
}: AiAssistantViewProps) {
  const [mode, setMode] = useState<'diagnose' | 'chat'>('diagnose');
  const [equipmentId, setEquipmentId] = useState(
    preselectedEquipmentId || state.equipments[2]?.id || state.equipments[0]?.id || ''
  );
  const [faultCode, setFaultCode] = useState('VSH-P101 / 8.9 mm/s');
  const [symptoms, setSymptoms] = useState(
    'Bruit mécanique cyclique côté accouplement moteur et vibration élevée à 196 Hz avec échauffement palier à 84.5 °C.'
  );
  const [contextNotes, setContextNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<AiDiagnosticResult | null>(null);
  const [woCreatedMsg, setWoCreatedMsg] = useState('');

  // Chat state
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([
    {
      role: 'assistant',
      text: 'Bonjour. Je suis l’assistant IA de Maintenance 360. Décrivez une panne, un code défaut variateur/automate ou demandez une procédure de contrôle LOTO.',
    },
  ]);
  const [chatLoading, setChatLoading] = useState(false);

  const handleDiagnose = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setWoCreatedMsg('');
    try {
      const res = await fetch('/api/ai/diagnose', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ equipmentId, symptoms, faultCode, contextNotes }),
      });
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erreur serveur lors du diagnostic IA.');
      }
      setResult(data as AiDiagnosticResult);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Impossible de joindre le service IA.');
    } finally {
      setLoading(false);
    }
  };

  const handleConvertToWo = () => {
    if (!result) return;
    const eq = state.equipments.find((e) => e.id === equipmentId);
    const nextNum = 107 + state.workOrders.length;
    onCreateWorkOrder({
      id: `wo-ai-${Date.now()}`,
      code: `OT-2026-${nextNum}`,
      title: `Diagnostic IA — ${result.probableCauses?.[0]?.cause || symptoms.slice(0, 70)}`,
      equipmentId,
      siteId: eq?.siteId ?? 'site-lyon',
      type: 'Correctif',
      priority: 'Haute',
      status: 'Ouvert',
      assignedTo: currentUserName,
      dueDate: '2026-12-05',
      createdAt: new Date().toISOString().slice(0, 10),
      durationHours: result.estimatedMttrHours || 2.5,
      costLaborEur: Math.round((result.estimatedMttrHours || 2.5) * 70),
      costPartsEur: 0,
      notes: `${result.summary}\nÉtapes : ${(result.diagnosticSteps || []).slice(0, 3).join(' | ')}`,
      lotoRequired: true,
      lotoVerified: false,
      partsUsed: [],
    });
    setWoCreatedMsg(`Ordre de travail créé dans la GMAO pour ${eq?.code ?? equipmentId}.`);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;
    const nextHistory = [...chatMessages, { role: 'user' as const, text: chatInput.trim() }];
    setChatMessages(nextHistory);
    setChatInput('');
    setChatLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ messages: nextHistory, equipmentId }),
      });
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erreur lors de la réponse IA.');
      }
      setChatMessages([...nextHistory, { role: 'assistant', text: data.reply }]);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur réseau IA.');
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            IA Maintenance — Assistant de diagnostic
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Analyse des symptômes, exploitation de l’historique GMAO et recommandations de dépannage sécurisées.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1 shrink-0">
          <button
            type="button"
            onClick={() => setMode('diagnose')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'diagnose'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Diagnostic structuré
          </button>
          <button
            type="button"
            onClick={() => setMode('chat')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'chat'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Discussion technicien
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-md border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4 flex items-center gap-2.5 text-sm text-red-700 dark:text-red-400">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {mode === 'diagnose' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form
            onSubmit={handleDiagnose}
            className="xl:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 h-fit"
          >
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Décrire la panne terrain
              </h2>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Équipement concerné (contexte GMAO & capteurs injecté)
              </label>
              <select
                value={equipmentId}
                onChange={(e) => setEquipmentId(e.target.value)}
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {state.equipments.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.code} — {eq.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Code défaut / Alarme IHM ou Variateur
              </label>
              <input
                type="text"
                value={faultCode}
                onChange={(e) => setFaultCode(e.target.value)}
                placeholder="Ex. E402, OCF, VSH-P101..."
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Symptômes observés
              </label>
              <textarea
                rows={4}
                required
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="Bruit anormal, déclenchement thermique, dérive capteur, perte signal..."
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Contexte d’exploitation (optionnel)
              </label>
              <input
                type="text"
                value={contextNotes}
                onChange={(e) => setContextNotes(e.target.value)}
                placeholder="Ex. Apparu après redémarrage ou changement de cadence..."
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bot className="h-4 w-4" />}
              {loading ? 'Analyse en cours...' : 'Lancer le diagnostic IA'}
            </button>
          </form>

          <div className="xl:col-span-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            {!result && !loading && (
              <div className="py-12 text-center space-y-2">
                <Bot className="h-8 w-8 text-slate-400 mx-auto" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Prêt pour l’analyse de panne
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  Sélectionnez une machine et lancez le diagnostic pour obtenir les causes probables classées, les consignes LOTO et la gamme de contrôle.
                </p>
              </div>
            )}

            {loading && (
              <div className="py-12 text-center space-y-3">
                <Loader2 className="h-7 w-7 animate-spin text-blue-600 mx-auto" />
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Corrélation avec l’historique GMAO et les relevés capteurs...
                </p>
              </div>
            )}

            {result && !loading && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Gravité : <span className="font-semibold text-amber-700 dark:text-amber-400">{result.severityLevel}</span>
                      {' · '}
                      MTTR estimé : <span className="font-mono font-semibold">{result.estimatedMttrHours} h</span>
                    </div>
                    <h2 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                      {result.summary}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleConvertToWo}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    <Wrench className="h-3.5 w-3.5" /> Créer OT GMAO
                  </button>
                </div>

                {woCreatedMsg && (
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {woCreatedMsg}
                  </p>
                )}

                <div>
                  <h3 className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-400 mb-2">
                    <ShieldCheck className="h-4 w-4" /> Consignes sécurité & LOTO préalables
                  </h3>
                  <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc pl-5">
                    {(result.safetyChecks || []).map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                    Causes probables identifiées
                  </h3>
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
                    {(result.probableCauses || []).map((c, idx) => (
                      <div key={idx} className="p-3 text-xs">
                        <div className="flex items-center justify-between font-semibold text-slate-900 dark:text-slate-100">
                          <span>{c.cause}</span>
                          <span className="font-mono text-blue-600 dark:text-blue-400">
                            {c.probabilityPercent} %
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600 dark:text-slate-300">{c.explanation}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                      Étapes de contrôle terrain
                    </h3>
                    <ol className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-decimal pl-4">
                      {(result.diagnosticSteps || []).map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ol>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                      Pièces / outillage à prévoir
                    </h3>
                    <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                      {(result.recommendedParts || []).map((part, idx) => (
                        <li key={idx}>{part}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-[540px]">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Machine en contexte :
            </span>
            <select
              value={equipmentId}
              onChange={(e) => setEquipmentId(e.target.value)}
              className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs text-slate-900 dark:text-slate-100"
            >
              {state.equipments.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.code} — {eq.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-2xl rounded-lg px-4 py-2.5 text-sm whitespace-pre-wrap leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Rédaction en cours...
              </div>
            )}
          </div>

          <form
            onSubmit={handleSendChat}
            className="border-t border-slate-200 dark:border-slate-800 p-4 flex gap-2"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Posez une question technique (ex. procédure d'alignement, défaut codeur, réglage variateur)..."
              className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4" /> Envoyer
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
