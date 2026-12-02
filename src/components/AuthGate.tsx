import { useEffect, useState } from 'react';
import {
  Cog,
  Lock,
  UserPlus,
  LogIn,
  Eye,
  EyeOff,
  Sun,
  Moon,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Loader2,
  Play,
} from 'lucide-react';
import type { PlantState, UserAccount, UserRole } from '../types/maintenance';

interface AuthGateProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onAuthenticated: (payload: {
    token: string;
    user: UserAccount;
    state: PlantState;
    isTrial?: boolean;
  }) => void;
  sessionNotice?: string;
  initialMode?: 'login' | 'register';
}

const ROLES: { value: UserRole; label: string; scope: string }[] = [
  { value: 'Responsable Maintenance', label: 'Responsable Maintenance', scope: 'GMAO, Validation OT, KPI, LOTO' },
  { value: 'Administrateur', label: 'Administrateur', scope: 'Multi-sites, Utilisateurs & Droits' },
  { value: 'Automaticien', label: 'Automaticien', scope: 'PLC, Grafcet, Ladder, PID, SCADA' },
  { value: 'Technicien', label: 'Technicien de maintenance', scope: 'Interventions terrain, Schémas, Stocks' },
  { value: 'Opérateur', label: 'Opérateur de production', scope: 'Fiches machines, Anomalies, SCADA' },
];

const DEPARTMENTS = [
  'Maintenance industrielle',
  'Automatisme & Informatique industrielle',
  'Électricité haute / basse tension',
  'Mécanique, Hydraulique & Pneumatique',
  'Instrumentation & Métrologie',
  'Production / Exploitation',
  'Direction Technique & QHSE',
];

export function AuthGate({
  darkMode,
  onToggleDarkMode,
  onAuthenticated,
  sessionNotice,
  initialMode,
}: AuthGateProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode ?? 'login');
  const [hasRegisteredAccounts, setHasRegisteredAccounts] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [trialLoading, setTrialLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(sessionNotice || '');

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Registration / Information form state
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [companyOrSite, setCompanyOrSite] = useState('');
  const [city, setCity] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [role, setRole] = useState<UserRole>('Responsable Maintenance');
  const [certifications, setCertifications] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [acceptedSafetyTerms, setAcceptedSafetyTerms] = useState(false);

  useEffect(() => {
    fetch('/api/auth/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { hasRegisteredAccounts?: boolean } | null) => {
        if (data && typeof data.hasRegisteredAccounts === 'boolean') {
          setHasRegisteredAccounts(data.hasRegisteredAccounts);
          if (!initialMode && !data.hasRegisteredAccounts) {
            setMode('register');
          }
        }
      })
      .catch(() => {
        setHasRegisteredAccounts(false);
      });
  }, [initialMode]);

  useEffect(() => {
    if (initialMode) {
      setMode(initialMode);
    }
  }, [initialMode]);

  useEffect(() => {
    if (sessionNotice) {
      setErrorMsg(sessionNotice);
    }
  }, [sessionNotice]);

  const handleTrialAccess = async () => {
    setErrorMsg('');
    setTrialLoading(true);
    try {
      const res = await fetch('/api/auth/trial', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Impossible d’ouvrir la session d’essai.');
        return;
      }
      onAuthenticated({
        token: data.token,
        user: data.user,
        state: data.state,
        isTrial: true,
      });
    } catch {
      setErrorMsg('Impossible de joindre le serveur pour démarrer le mode essai.');
    } finally {
      setTrialLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!loginEmail.trim() || !loginPassword) {
      setErrorMsg('Veuillez saisir votre adresse e-mail et votre mot de passe.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Échec de connexion.');
        return;
      }
      onAuthenticated({ token: data.token, user: data.user, state: data.state });
    } catch {
      setErrorMsg('Impossible de joindre le serveur d’authentification.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (fullName.trim().length < 2) {
      setErrorMsg('Veuillez renseigner votre nom et prénom.');
      return;
    }
    if (!regEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setErrorMsg('Veuillez saisir une adresse e-mail professionnelle valide.');
      return;
    }
    if (!companyOrSite.trim()) {
      setErrorMsg('Veuillez indiquer le nom de votre entreprise ou usine.');
      return;
    }
    if (!city.trim()) {
      setErrorMsg('Veuillez indiquer la ville ou le site d’exploitation.');
      return;
    }
    if (regPassword.length < 8) {
      setErrorMsg('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (regPassword !== confirmPassword) {
      setErrorMsg('La confirmation du mot de passe ne correspond pas.');
      return;
    }
    if (!acceptedSafetyTerms) {
      setErrorMsg('Veuillez confirmer l’exactitude de vos renseignements et les consignes de sécurité.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fullName.trim(),
          email: regEmail.trim(),
          phone: phone.trim(),
          companyOrSite: companyOrSite.trim(),
          city: city.trim(),
          department,
          role,
          certifications: certifications.trim(),
          password: regPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Impossible de valider le formulaire.');
        return;
      }
      onAuthenticated({ token: data.token, user: data.user, state: data.state });
    } catch {
      setErrorMsg('Erreur réseau lors de l’enregistrement de votre compte.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070E1A] text-slate-900 dark:text-slate-100 flex flex-col justify-between">
      {/* Top Minimal Brand & Theme Bar */}
      <header className="border-b border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#091220]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shrink-0">
              <Cog className="h-5 w-5" />
            </div>
            <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white">
              MAINTENANCE <span className="text-sky-500">360</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label="Basculer thème clair/sombre"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D192B] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            <span>{darkMode ? 'Mode clair' : 'Mode sombre'}</span>
          </button>
        </div>
      </header>

      {/* Main Split Access Portal */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-8 lg:py-12 flex items-center">
        <div className="grid w-full grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Platform Overview */}
          <section className="lg:col-span-5 space-y-6 pt-2">
            <div className="space-y-3">
              <p className="text-xs font-medium text-blue-600 dark:text-sky-400">
                Version d’essai 14 jours · Portail d’accès sécurisé
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
                Connectez-vous, renseignez votre profil ou testez en mode essai
              </h1>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Chaque intervention GMAO, consignation LOTO, schéma câblé et commande de supervision est nominativement tracée dans le journal d’audit usine.
              </p>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
              <div className="py-4">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  01. GMAO, Stocks & Multi-sites
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Ordres de travail préventifs et correctifs, fiches QR équipements, suivi MTBF / MTTR / OEE et gestion des pièces de rechange.
                </p>
              </div>
              <div className="py-4">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  02. Ingénierie & Simulation de schémas câblés
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Création et simulation en direct des schémas électriques, hydrauliques et pneumatiques normalisés, plus diagnostic automate PLC.
                </p>
              </div>
              <div className="py-4">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  03. Supervision SCADA, Prédictif & Assistant IA
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Acquittement d’alarmes, analyse vibratoire, étalonnage PID, mode terrain hors ligne et aide au diagnostic assistée.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Les mots de passe sont chiffrés côté serveur et chaque session est vérifiée par jeton signé avant d’autoriser l’accès aux données usine.
              </span>
            </div>
          </section>

          {/* Right Column: Login / Information Form Card */}
          <section className="lg:col-span-7 space-y-4">
            {/* Trial Mode Quick Access Strip */}
            <div className="rounded-xl border border-emerald-300/70 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/20 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Évaluation immédiate en Mode Essai
                </h2>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  Découvrez tous les modules (GMAO, schémas câblés, simulation, SCADA, IA) sans créer de compte définitif.
                </p>
              </div>
              <button
                type="button"
                onClick={handleTrialAccess}
                disabled={trialLoading || loading}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                {trialLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                <span>{trialLoading ? 'Ouverture...' : 'Démarrer le Mode Essai'}</span>
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D192B] p-6 sm:p-8">
              {/* Segmented Mode Switch */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-6 border-b border-slate-200 dark:border-slate-800">
                <div
                  role="tablist"
                  aria-label="Mode d'accès à l'application"
                  className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'login'}
                    onClick={() => {
                      setMode('login');
                      setErrorMsg('');
                    }}
                    className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      mode === 'login'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Se connecter
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'register'}
                    onClick={() => {
                      setMode('register');
                      setErrorMsg('');
                    }}
                    className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      mode === 'register'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Formulaire de renseignement
                  </button>
                </div>

                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {mode === 'login' ? 'Compte existant' : 'Nouvel utilisateur / Premier accès'}
                </span>
              </div>

              {/* First-run / guidance notice */}
              {hasRegisteredAccounts === false && mode === 'register' && (
                <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/30 px-4 py-3 text-xs text-blue-900 dark:text-sky-200">
                  <CheckCircle2 className="h-4 w-4 text-blue-600 dark:text-sky-400 shrink-0 mt-0.5" />
                  <span>
                    Aucun compte avec mot de passe n’est encore enregistré sur cette installation. Complétez ce formulaire de renseignement pour créer votre accès administrateur ou technicien et ouvrir le logiciel.
                  </span>
                </div>
              )}

              {/* Error banner */}
              {errorMsg && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-xs text-red-800 dark:text-red-300"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {mode === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="mt-6 space-y-5">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      Connexion par compte
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Saisissez vos identifiants professionnels pour accéder à votre espace de maintenance.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="login-email"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                      >
                        Adresse e-mail professionnelle
                      </label>
                      <input
                        id="login-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="prenom.nom@entreprise.fr"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/30"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                      >
                        Mot de passe
                      </label>
                      <div className="relative">
                        <input
                          id="login-password"
                          type={showLoginPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="Votre mot de passe"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-3.5 pr-10 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/30"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPassword((s) => !s)}
                          aria-label={showLoginPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                    <span>{loading ? 'Vérification en cours...' : 'Se connecter à la plateforme'}</span>
                  </button>

                  <div className="border-t border-slate-200 dark:border-slate-800 pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>Première visite ou compte non activé ?</span>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setErrorMsg('');
                      }}
                      className="font-semibold text-blue-600 dark:text-sky-400 hover:underline text-left sm:text-right"
                    >
                      Remplir le formulaire de renseignement →
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="mt-6 space-y-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      Formulaire de renseignement & ouverture d’accès
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Renseignez vos informations professionnelles et votre site industriel pour créer votre compte et accéder immédiatement au logiciel.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="reg-name"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Nom et prénom *
                      </label>
                      <input
                        id="reg-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ex. Jean-Bernard Akon"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="reg-email"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        E-mail professionnel *
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="nom@usine.fr"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="reg-company"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Entreprise / Usine *
                      </label>
                      <input
                        id="reg-company"
                        type="text"
                        required
                        value={companyOrSite}
                        onChange={(e) => setCompanyOrSite(e.target.value)}
                        placeholder="Ex. Usine Lyon Nord"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="reg-city"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Ville / Localisation *
                      </label>
                      <input
                        id="reg-city"
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Ex. Lyon"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="reg-phone"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Téléphone professionnel
                      </label>
                      <input
                        id="reg-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+33 6 12 34 56 78"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="reg-dept"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Service / Département *
                      </label>
                      <select
                        id="reg-dept"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
                      >
                        {DEPARTMENTS.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-role"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Fonction / Profil d’accès *
                      </label>
                      <select
                        id="reg-role"
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
                      >
                        {ROLES.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-certs"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Habilitations / Certifications
                      </label>
                      <input
                        id="reg-certs"
                        type="text"
                        value={certifications}
                        onChange={(e) => setCertifications(e.target.value)}
                        placeholder="Ex. BR/BC, LOTO Niv. 2, TIA Portal"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="reg-password"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Mot de passe (min. 8 caractères) *
                      </label>
                      <div className="relative">
                        <input
                          id="reg-password"
                          type={showRegPassword ? 'text' : 'password'}
                          required
                          minLength={8}
                          autoComplete="new-password"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-3 pr-9 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((s) => !s)}
                          aria-label={showRegPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          {showRegPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-confirm"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Confirmer le mot de passe *
                      </label>
                      <input
                        id="reg-confirm"
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 pt-1 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={acceptedSafetyTerms}
                      onChange={(e) => setAcceptedSafetyTerms(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-600"
                    />
                    <span>
                      Je certifie l’exactitude de ces renseignements et m’engage à respecter les consignes de sécurité industrielle et de consignation LOTO.
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                    <span>
                      {loading
                        ? 'Enregistrement et ouverture de session...'
                        : 'Valider mes renseignements et accéder à l’application'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
