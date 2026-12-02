import { useState } from 'react';
import { FileText, Search, Plus, Eye, X, PencilRuler } from 'lucide-react';
import type { PlantState, SchematicDiscipline, TechDocument } from '../types/maintenance';
import { SchematicViewer } from './SchematicViewer';
import { SchematicEditorModal } from './SchematicEditorModal';

interface DocumentsViewProps {
  state: PlantState;
  currentUserName: string;
  onAddDocument: (doc: TechDocument) => void;
  onUpdateDocument: (doc: TechDocument) => void;
}

const CATEGORIES: ('Tous' | TechDocument['category'])[] = [
  'Tous',
  'Schéma électrique',
  'Schéma pneumatique',
  'Schéma hydraulique',
  'Programme automate',
  'Manuel constructeur',
  'Certificat & Rapport',
];

export function DocumentsView({
  state,
  currentUserName,
  onAddDocument,
  onUpdateDocument,
}: DocumentsViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Tous' | TechDocument['category']>('Tous');
  const [selectedDoc, setSelectedDoc] = useState<TechDocument | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<TechDocument | null>(null);
  const [editorDiscipline, setEditorDiscipline] = useState<SchematicDiscipline>('Schéma hydraulique');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TechDocument['category']>('Schéma électrique');
  const [equipmentId, setEquipmentId] = useState(state.equipments[0]?.id || '');
  const [version, setVersion] = useState('Rev 1.0');
  const [summary, setSummary] = useState('');

  const filteredDocs = state.documents.filter((doc) => {
    const matchesCat = categoryFilter === 'Tous' || doc.category === categoryFilter;
    const matchesSearch =
      !search.trim() ||
      doc.code.toLowerCase().includes(search.toLowerCase()) ||
      doc.title.toLowerCase().includes(search.toLowerCase()) ||
      doc.contentSummary.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const doc: TechDocument = {
      id: `doc-${Date.now()}`,
      code: `DOC-${100 + state.documents.length}`,
      title: title.trim(),
      category,
      equipmentId,
      version: version.trim() || 'Rev 1.0',
      updatedAt: new Date().toISOString().slice(0, 10),
      author: currentUserName,
      fileSizeLabel: '1.2 Mo · PDF',
      contentSummary: summary.trim() || 'Document technique archivé dans Maintenance 360.',
    };
    onAddDocument(doc);
    setTitle('');
    setSummary('');
    setIsAddOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Bibliothèque technique & schémas
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Plans électriques, schémas pneumatiques et hydrauliques, programmes automates, manuels et certificats.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setEditingDoc(null);
              setEditorDiscipline(
                categoryFilter === 'Schéma électrique' ||
                  categoryFilter === 'Schéma hydraulique' ||
                  categoryFilter === 'Schéma pneumatique'
                  ? categoryFilter
                  : 'Schéma hydraulique'
              );
              setEditorOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <PencilRuler className="h-4 w-4" /> Créer un schéma
          </button>
          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" /> Archiver document
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher plan, notice ou code..."
            className="w-64 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filteredDocs.map((doc) => {
          const eq = state.equipments.find((e) => e.id === doc.equipmentId);
          return (
            <div
              key={doc.id}
              className="flex flex-col justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D192B] p-5 gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-semibold text-blue-600 dark:text-sky-400">
                    {doc.code}
                  </span>
                  <span>
                    {doc.category} · {doc.version}
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {doc.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {doc.contentSummary}
                  </p>
                </div>

                {/* Visible inline schematic preview */}
                <button
                  type="button"
                  onClick={() => setSelectedDoc(doc)}
                  className="block w-full text-left rounded-md overflow-hidden border border-slate-200 dark:border-slate-700 hover:border-blue-500 dark:hover:border-sky-400 transition-colors group"
                  title="Cliquer pour agrandir et zoomer le schéma"
                >
                  <SchematicViewer
                    category={doc.category}
                    title={doc.title}
                    code={doc.code}
                    equipmentCode={eq?.code}
                    version={doc.version}
                    customData={doc.schematicData}
                    compact
                  />
                </button>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 pt-3 text-xs text-slate-500 dark:text-slate-400">
                <div>
                  <span>{eq ? eq.code : 'Général'}</span>
                  <span> · </span>
                  <span>{doc.fileSizeLabel}</span>
                  <span> · </span>
                  <span className="font-mono">{doc.updatedAt}</span>
                </div>
                <div className="flex items-center gap-3">
                  {doc.schematicData && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDoc(doc);
                        setEditorDiscipline(doc.schematicData!.discipline);
                        setEditorOpen(true);
                      }}
                      className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap"
                    >
                      <PencilRuler className="h-3.5 w-3.5" /> Modifier
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedDoc(doc)}
                    className="inline-flex items-center gap-1.5 font-medium text-blue-600 dark:text-sky-400 hover:underline whitespace-nowrap"
                  >
                    <Eye className="h-3.5 w-3.5" /> Agrandir le schéma
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {selectedDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="flex max-h-[92vh] w-full max-w-5xl flex-col rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D192B] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <FileText className="h-5 w-5 text-blue-600 dark:text-sky-400" />
                <div>
                  <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {selectedDoc.code} · {selectedDoc.version}
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {selectedDoc.title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-sm">
              <SchematicViewer
                category={selectedDoc.category}
                title={selectedDoc.title}
                code={selectedDoc.code}
                equipmentCode={state.equipments.find((e) => e.id === selectedDoc.equipmentId)?.code}
                version={selectedDoc.version}
                customData={selectedDoc.schematicData}
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-y border-slate-200 dark:border-slate-800 py-3 text-xs">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Discipline</div>
                  <div className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">{selectedDoc.category}</div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Auteur</div>
                  <div className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">{selectedDoc.author}</div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Mise à jour</div>
                  <div className="font-mono text-slate-900 dark:text-slate-100 mt-0.5">{selectedDoc.updatedAt}</div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Format</div>
                  <div className="font-mono text-slate-900 dark:text-slate-100 mt-0.5">{selectedDoc.fileSizeLabel}</div>
                </div>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Notes techniques & révisions
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {selectedDoc.contentSummary}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Archiver un document technique
              </h2>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Titre du document
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex. Schéma câblage coffret sécurité presse..."
                  className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Catégorie
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as TechDocument['category'])}
                    className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  >
                    {CATEGORIES.filter((c) => c !== 'Tous').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Version
                  </label>
                  <input
                    type="text"
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Machine rattachée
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
                  Résumé technique
                </label>
                <textarea
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="rounded-md border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editorOpen && (
        <SchematicEditorModal
          key={editingDoc?.id ?? editorDiscipline}
          isOpen={editorOpen}
          onClose={() => {
            setEditorOpen(false);
            setEditingDoc(null);
          }}
          equipments={state.equipments}
          currentUserName={currentUserName}
          initialDiscipline={editorDiscipline}
          editingDoc={editingDoc}
          onSaveDocument={(doc, isEdit) => {
            if (isEdit) {
              onUpdateDocument(doc);
            } else {
              onAddDocument(doc);
            }
          }}
        />
      )}
    </div>
  );
}
