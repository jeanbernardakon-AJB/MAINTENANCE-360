import { useState } from 'react';
import { Shield, Building2, UserCheck, RotateCcw, Plus } from 'lucide-react';
import type { PlantState, Site, UserAccount, UserRole } from '../types/maintenance';

interface AdminViewProps {
  state: PlantState;
  currentUser: UserAccount;
  onSwitchUser: (userId: string) => void;
  onAddSite: (site: Site) => void;
  onAddUser: (user: UserAccount) => void;
  onResetState: () => void;
}

const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  Administrateur: ['Gestion multi-sites', 'Gestion utilisateurs & rôles', 'GMAO complète', 'Automation diagnostic', 'Achats & Stocks'],
  'Responsable Maintenance': ['Validation OT & Achats', 'Planification préventive', 'Rapports KPI', 'Consignation LOTO'],
  Automaticien: ['Diagnostic PLC / Grafcet / Ladder', 'Simulation isolée I/O', 'Instrumentation PID', 'SCADA Acquittement'],
  Technicien: ['Exécution OT terrain', 'Mode hors ligne & Sync', 'Mouvements stock pièces', 'Scanner QR machine'],
  Opérateur: ['Signalement anomalie', 'Consultation fiches machines', 'Lecture SCADA'],
};

export function AdminView({
  state,
  currentUser,
  onSwitchUser,
  onAddSite,
  onAddUser,
  onResetState,
}: AdminViewProps) {
  const [newSiteName, setNewSiteName] = useState('');
  const [newSiteCity, setNewSiteCity] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('Technicien');

  const handleCreateSite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSiteName.trim() || !newSiteCity.trim()) return;
    onAddSite({
      id: `site-${Date.now()}`,
      code: `${newSiteCity.slice(0, 3).toUpperCase()}-0${state.sites.length + 1}`,
      name: newSiteName.trim(),
      city: newSiteCity.trim(),
      linesCount: 2,
    });
    setNewSiteName('');
    setNewSiteCity('');
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) return;
    onAddUser({
      id: `usr-${Date.now()}`,
      name: newUserName.trim(),
      email: newUserEmail.trim(),
      role: newUserRole,
      siteId: state.sites[0]?.id ?? 'site-lyon',
      active: true,
      certifications: ['Accueil sécurité site'],
    });
    setNewUserName('');
    setNewUserEmail('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Administration — Utilisateurs, rôles & multi-sites
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Contrôle d’accès par rôle (RBAC), gestion des usines et journal de traçabilité des opérations.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetState}
          className="inline-flex items-center gap-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Réinitialiser base usine
        </button>
      </div>

      {/* Users & Session Switch */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Comptes & habilitations ({state.users.length})
              </h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Session active : {currentUser.name}
            </span>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {state.users.map((u) => {
              const isCurrent = u.id === currentUser.id;
              return (
                <div
                  key={u.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {u.name}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        · {u.role}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {u.email}
                      {u.phone ? ` · ${u.phone}` : ''}
                      {u.company ? ` · ${u.company}` : ''}
                      {u.department ? ` · ${u.department}` : ''}
                      {` · ${u.certifications.join(' · ')}`}
                    </div>
                  </div>
                  <span
                    className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                      isCurrent
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                        : 'border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {isCurrent ? 'Session connectée' : u.active ? 'Compte actif' : 'Inactif'}
                  </span>
                </div>
              );
            })}
          </div>
          <form
            onSubmit={handleCreateUser}
            className="border-t border-slate-200 dark:border-slate-800 p-4 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              value={newUserName}
              onChange={(e) => setNewUserName(e.target.value)}
              placeholder="Nom complet"
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
            <input
              type="email"
              value={newUserEmail}
              onChange={(e) => setNewUserEmail(e.target.value)}
              placeholder="Email professionnel"
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
            <select
              value={newUserRole}
              onChange={(e) => setNewUserRole(e.target.value as UserRole)}
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="Technicien">Technicien</option>
              <option value="Automaticien">Automaticien</option>
              <option value="Responsable Maintenance">Responsable Maintenance</option>
              <option value="Opérateur">Opérateur</option>
              <option value="Administrateur">Administrateur</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" /> Ajouter utilisateur
            </button>
          </form>
        </div>

        {/* Permissions Matrix */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Matrice des permissions par rôle
            </h2>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {(Object.entries(ROLE_PERMISSIONS) as [UserRole, string[]][]).map(([role, perms]) => (
              <div key={role} className="py-3 first:pt-0 last:pb-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{role}</div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {perms.join(' · ')}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Multi-Sites & Audit Trail */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
            <Building2 className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Sites industriels gérés ({state.sites.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {state.sites.map((site) => (
              <div key={site.id} className="flex items-center justify-between px-5 py-3 text-sm">
                <div>
                  <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 mr-2">
                    {site.code}
                  </span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">{site.name}</span>
                </div>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {site.linesCount} lignes
                </span>
              </div>
            ))}
          </div>
          <form
            onSubmit={handleCreateSite}
            className="border-t border-slate-200 dark:border-slate-800 p-4 bg-slate-50 dark:bg-slate-950 flex flex-wrap gap-2"
          >
            <input
              type="text"
              value={newSiteName}
              onChange={(e) => setNewSiteName(e.target.value)}
              placeholder="Nom de l'usine"
              className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              value={newSiteCity}
              onChange={(e) => setNewSiteCity(e.target.value)}
              placeholder="Ville"
              className="w-32 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" /> Ajouter site
            </button>
          </form>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Journal d’audit & traçabilité
            </h2>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-72 overflow-y-auto">
            {state.auditLogs.map((log) => (
              <div key={log.id} className="px-5 py-3 text-xs">
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {log.action} · {log.module}
                  </span>
                  <span className="font-mono">{log.timestamp}</span>
                </div>
                <p className="mt-0.5 text-slate-600 dark:text-slate-300">{log.detail}</p>
                <p className="mt-0.5 text-slate-400">Par : {log.userName}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
