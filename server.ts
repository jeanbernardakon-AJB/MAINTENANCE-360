import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { initialPlantState } from './src/data/seedData.ts';
import type {
  OfflineOperation,
  PlantState,
  Site,
  UserAccount,
  UserRole,
  WorkOrder,
} from './src/types/maintenance.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '.data');
const STATE_FILE = path.join(DATA_DIR, 'plant-state.json');
const CREDENTIALS_FILE = path.join(DATA_DIR, 'auth-credentials.json');

interface StoredCredential {
  userId: string;
  email: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

interface SessionPayload {
  userId: string;
  email: string;
  role: UserRole;
  exp: number;
  isTrial?: boolean;
}

interface AuthenticatedRequest extends Request {
  authUser?: UserAccount;
  isTrial?: boolean;
}

const TRIAL_USER_PROFILE: UserAccount = {
  id: 'usr-trial',
  name: 'Visiteur Mode Essai',
  role: 'Technicien',
  email: 'essai@maintenance360.fr',
  siteId: 'site-lyon',
  active: true,
  certifications: ['Évaluation Mode Essai 14 jours'],
  company: 'Environnement d’essai',
  department: 'Découverte plateforme',
};

const VALID_ROLES: UserRole[] = [
  'Administrateur',
  'Responsable Maintenance',
  'Automaticien',
  'Technicien',
  'Opérateur',
];

// Session signing key from env or ephemeral in-memory random fallback
const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadPlantState(): PlantState {
  try {
    ensureDataDir();
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      return JSON.parse(raw) as PlantState;
    }
    fs.writeFileSync(STATE_FILE, JSON.stringify(initialPlantState, null, 2), 'utf-8');
    return structuredClone(initialPlantState);
  } catch (err) {
    console.error('Failed to load plant state, falling back to seed:', err);
    return structuredClone(initialPlantState);
  }
}

function savePlantState(state: PlantState): void {
  ensureDataDir();
  const tmpFile = `${STATE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpFile, STATE_FILE);
}

function loadCredentials(): StoredCredential[] {
  try {
    ensureDataDir();
    if (fs.existsSync(CREDENTIALS_FILE)) {
      const raw = fs.readFileSync(CREDENTIALS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as StoredCredential[]) : [];
    }
    return [];
  } catch {
    return [];
  }
}

function saveCredentials(creds: StoredCredential[]): void {
  ensureDataDir();
  const tmpFile = `${CREDENTIALS_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(creds, null, 2), 'utf-8');
  fs.renameSync(tmpFile, CREDENTIALS_FILE);
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function signSessionToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf-8');
  const expBuf = Buffer.from(expectedSig, 'utf-8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as SessionPayload;
    if (!parsed || typeof parsed.userId !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY manquante sur le serveur.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  let plantState: PlantState = loadPlantState();
  let credentials: StoredCredential[] = loadCredentials();

  const extractSession = (req: Request): { user: UserAccount; isTrial: boolean } | null => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    const payload = verifySessionToken(token);
    if (!payload) return null;
    if (payload.isTrial) {
      return { user: TRIAL_USER_PROFILE, isTrial: true };
    }
    const user = plantState.users.find((u) => u.id === payload.userId && u.active);
    return user ? { user, isTrial: false } : null;
  };

  const requireAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const session = extractSession(req);
    if (!session) {
      res.status(401).json({ error: 'Authentification requise. Veuillez vous connecter.' });
      return;
    }
    req.authUser = session.user;
    req.isTrial = session.isTrial;
    next();
  };

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'MAINTENANCE 360', timestamp: new Date().toISOString() });
  });

  // Public auth status check (returns only boolean, no user details)
  app.get('/api/auth/status', (_req, res) => {
    res.json({ hasRegisteredAccounts: credentials.length > 0 });
  });

  // Registration & Information Form endpoint
  app.post('/api/auth/register', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const companyOrSite = typeof body.companyOrSite === 'string' ? body.companyOrSite.trim() : '';
    const city = typeof body.city === 'string' ? body.city.trim() : '';
    const department = typeof body.department === 'string' ? body.department.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const existingSiteId = typeof body.existingSiteId === 'string' ? body.existingSiteId.trim() : '';
    const rawRole = typeof body.role === 'string' ? body.role.trim() : 'Technicien';
    const role: UserRole = VALID_ROLES.includes(rawRole as UserRole)
      ? (rawRole as UserRole)
      : 'Technicien';

    const rawCerts = body.certifications;
    const certifications: string[] = Array.isArray(rawCerts)
      ? rawCerts.map((c) => String(c).trim()).filter(Boolean)
      : typeof rawCerts === 'string'
      ? rawCerts
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean)
      : [];

    if (name.length < 2) {
      res.status(400).json({ error: 'Veuillez renseigner votre nom complet.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Adresse e-mail professionnelle invalide.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Le mot de passe doit contenir au moins 8 caractères.' });
      return;
    }
    if (!companyOrSite && (!existingSiteId || existingSiteId === 'new')) {
      res.status(400).json({ error: 'Veuillez indiquer votre entreprise ou site industriel.' });
      return;
    }

    if (credentials.some((c) => c.email.toLowerCase() === email)) {
      res.status(409).json({
        error: 'Un compte existe déjà avec cet e-mail. Utilisez l’onglet Connexion.',
      });
      return;
    }

    // Resolve or create site
    let targetSiteId = plantState.sites[0]?.id ?? 'site-lyon';
    if (existingSiteId && existingSiteId !== 'new') {
      const matchedSite = plantState.sites.find((s) => s.id === existingSiteId);
      if (matchedSite) {
        targetSiteId = matchedSite.id;
      }
    } else if (companyOrSite) {
      const existingByName = plantState.sites.find(
        (s) => s.name.toLowerCase() === companyOrSite.toLowerCase()
      );
      if (existingByName) {
        targetSiteId = existingByName.id;
      } else {
        const prefix = (city || companyOrSite).replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase() || 'SIT';
        const newSite: Site = {
          id: `site-${Date.now()}`,
          code: `${prefix}-0${plantState.sites.length + 1}`,
          name: companyOrSite,
          city: city || 'France',
          linesCount: 2,
        };
        plantState.sites.push(newSite);
        targetSiteId = newSite.id;
      }
    }

    const nowDate = new Date().toISOString().slice(0, 10);
    const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const finalCerts =
      certifications.length > 0 ? certifications : ['Accueil sécurité site', 'Consignes LOTO'];

    // If email matches a directory profile without credentials, activate it; else create new user
    let user = plantState.users.find((u) => u.email.toLowerCase() === email);
    if (user) {
      user = {
        ...user,
        name,
        role,
        siteId: targetSiteId,
        active: true,
        certifications: finalCerts,
        company: companyOrSite || user.company,
        department: department || user.department,
        phone: phone || user.phone,
        registeredAt: user.registeredAt ?? nowDate,
      };
      plantState.users = plantState.users.map((u) => (u.id === user!.id ? user! : u));
    } else {
      user = {
        id: `usr-${Date.now()}`,
        name,
        role,
        email,
        siteId: targetSiteId,
        active: true,
        certifications: finalCerts,
        company: companyOrSite || undefined,
        department: department || undefined,
        phone: phone || undefined,
        registeredAt: nowDate,
      };
      plantState.users.push(user);
    }

    const { salt, hash } = hashPassword(password);
    credentials.push({
      userId: user.id,
      email,
      salt,
      passwordHash: hash,
      createdAt: nowStamp,
    });
    saveCredentials(credentials);

    plantState.auditLogs.unshift({
      id: `aud-reg-${Date.now()}`,
      timestamp: nowStamp,
      userName: user.name,
      action: 'Inscription & accès plateforme',
      module: 'Sécurité / Accès',
      detail: `Compte créé (${user.role}) — ${companyOrSite || targetSiteId}${department ? ` · ${department}` : ''}`,
    });
    savePlantState(plantState);

    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      exp: Date.now() + SESSION_TTL_MS,
    });

    res.status(201).json({ token, user, state: plantState });
  });

  // Account Login endpoint
  app.post('/api/auth/login', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Veuillez saisir votre e-mail et votre mot de passe.' });
      return;
    }

    const cred = credentials.find((c) => c.email.toLowerCase() === email);
    if (!cred) {
      const directoryMatch = plantState.users.some((u) => u.email.toLowerCase() === email);
      res.status(401).json({
        error: directoryMatch
          ? 'Ce profil annuaire n’est pas encore activé. Remplissez le formulaire de renseignement avec cet e-mail pour définir votre mot de passe.'
          : 'Identifiants invalides. Vérifiez votre e-mail ou remplissez le formulaire de renseignement pour créer un compte.',
      });
      return;
    }

    if (!verifyPassword(password, cred.salt, cred.passwordHash)) {
      res.status(401).json({ error: 'E-mail ou mot de passe incorrect.' });
      return;
    }

    const user = plantState.users.find((u) => u.id === cred.userId);
    if (!user || !user.active) {
      res.status(403).json({ error: 'Ce compte utilisateur est désactivé.' });
      return;
    }

    const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    plantState.auditLogs.unshift({
      id: `aud-login-${Date.now()}`,
      timestamp: nowStamp,
      userName: user.name,
      action: 'Connexion utilisateur',
      module: 'Sécurité / Accès',
      detail: `Ouverture de session (${user.role})`,
    });
    savePlantState(plantState);

    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      exp: Date.now() + SESSION_TTL_MS,
    });

    res.json({ token, user, state: plantState });
  });

  app.post('/api/auth/trial', (_req, res) => {
    const token = signSessionToken({
      userId: TRIAL_USER_PROFILE.id,
      email: TRIAL_USER_PROFILE.email,
      role: TRIAL_USER_PROFILE.role,
      exp: Date.now() + 4 * 60 * 60 * 1000,
      isTrial: true,
    });
    res.json({
      token,
      user: TRIAL_USER_PROFILE,
      isTrial: true,
      state: plantState,
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.authUser, isTrial: Boolean(req.isTrial) });
  });

  app.post('/api/auth/logout', (req, res) => {
    const session = extractSession(req);
    if (session && !session.isTrial) {
      plantState.auditLogs.unshift({
        id: `aud-logout-${Date.now()}`,
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
        userName: session.user.name,
        action: 'Déconnexion',
        module: 'Sécurité / Accès',
        detail: 'Fermeture de session utilisateur',
      });
      savePlantState(plantState);
    }
    res.json({ ok: true });
  });

  app.get('/api/state', requireAuth, (_req, res) => {
    res.json(plantState);
  });

  app.put('/api/state', requireAuth, (req: AuthenticatedRequest, res) => {
    const nextState = req.body as PlantState;
    if (!nextState || !Array.isArray(nextState.equipments) || !Array.isArray(nextState.workOrders)) {
      res.status(400).json({ error: 'Format de données PlantState invalide.' });
      return;
    }
    if (req.isTrial) {
      res.json({
        ...nextState,
        users: plantState.users,
        sites: plantState.sites,
      });
      return;
    }
    const isPrivileged =
      req.authUser?.role === 'Administrateur' || req.authUser?.role === 'Responsable Maintenance';
    plantState = isPrivileged
      ? nextState
      : {
          ...nextState,
          users: plantState.users,
          sites: plantState.sites,
        };
    savePlantState(plantState);
    res.json(plantState);
  });

  app.post('/api/state/reset', requireAuth, (req: AuthenticatedRequest, res) => {
    if (
      req.isTrial ||
      (req.authUser?.role !== 'Administrateur' &&
        req.authUser?.role !== 'Responsable Maintenance')
    ) {
      res.status(403).json({
        error: 'Seuls les profils Administrateur ou Responsable Maintenance peuvent réinitialiser la base.',
      });
      return;
    }
    plantState = structuredClone(initialPlantState);
    savePlantState(plantState);
    res.json(plantState);
  });

  app.post('/api/sync', requireAuth, (req: AuthenticatedRequest, res) => {
    const operations = (req.body?.operations ?? []) as OfflineOperation[];
    if (!Array.isArray(operations)) {
      res.status(400).json({ error: 'Liste d’opérations hors ligne invalide.' });
      return;
    }

    const targetState = req.isTrial ? structuredClone(plantState) : plantState;
    const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');

    for (const op of operations) {
      if (op.type === 'CREATE_WO' && op.payload?.workOrder) {
        const wo = op.payload.workOrder as WorkOrder;
        if (!targetState.workOrders.some((w) => w.id === wo.id)) {
          targetState.workOrders.unshift(wo);
        }
      } else if (op.type === 'UPDATE_WO_STATUS' && typeof op.payload?.id === 'string') {
        targetState.workOrders = targetState.workOrders.map((wo) =>
          wo.id === op.payload.id
            ? {
                ...wo,
                status: op.payload.status as WorkOrder['status'],
                closedAt:
                  op.payload.status === 'Clôturé'
                    ? new Date().toISOString().slice(0, 10)
                    : wo.closedAt,
              }
            : wo
        );
      } else if (op.type === 'ADJUST_PART_STOCK' && typeof op.payload?.id === 'string') {
        const delta = Number(op.payload.delta ?? 0);
        targetState.spareParts = targetState.spareParts.map((sp) =>
          sp.id === op.payload.id ? { ...sp, quantity: Math.max(0, sp.quantity + delta) } : sp
        );
      } else if (op.type === 'ACK_ALARM' && typeof op.payload?.id === 'string') {
        targetState.scadaAlarms = targetState.scadaAlarms.map((al) =>
          al.id === op.payload.id
            ? { ...al, acknowledged: true, acknowledgedBy: String(op.payload.userName ?? 'Terrain') }
            : al
        );
      } else if (op.type === 'CALIBRATE_LOOP' && typeof op.payload?.id === 'string') {
        targetState.instrumentLoops = targetState.instrumentLoops.map((loop) =>
          loop.id === op.payload.id
            ? {
                ...loop,
                driftPercent: 0.05,
                status: 'Conforme',
                lastCalibrationDate: new Date().toISOString().slice(0, 10),
              }
            : loop
        );
      }

      targetState.auditLogs.unshift({
        id: `aud-sync-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: nowStamp,
        userName: String(op.payload?.userName ?? 'Technicien Terrain'),
        action: 'Synchronisation hors ligne',
        module: 'Terrain / Sync',
        detail: `${op.label} (créée hors connexion à ${op.queuedAt})`,
      });
    }

    if (!req.isTrial) {
      savePlantState(targetState);
    }
    res.json({ syncedCount: operations.length, state: targetState });
  });

  app.post('/api/ai/diagnose', requireAuth, async (req, res) => {
    try {
      const { equipmentId, symptoms, faultCode, contextNotes } = req.body as {
        equipmentId?: string;
        symptoms?: string;
        faultCode?: string;
        contextNotes?: string;
      };

      if (!symptoms || !symptoms.trim()) {
        res.status(400).json({ error: 'Veuillez décrire les symptômes observés.' });
        return;
      }

      const eq = plantState.equipments.find((e) => e.id === equipmentId);
      const history = plantState.workOrders
        .filter((w) => w.equipmentId === equipmentId)
        .slice(0, 5)
        .map((w) => `- ${w.code} [${w.type} / ${w.status}] : ${w.title} (${w.notes})`)
        .join('\n');

      const pred = plantState.predictiveReadings.find((p) => p.equipmentId === equipmentId);
      const elec = plantState.electricalCircuits.find((c) => c.equipmentId === equipmentId);

      const prompt = `
Analyse la panne industrielle suivante et fournis un diagnostic structuré en français pour un technicien de maintenance usine.

Équipement concerné : ${eq ? `${eq.code} — ${eq.name} (${eq.manufacturer} ${eq.model}, ${eq.powerKw} kW, statut: ${eq.status})` : 'Équipement général / non spécifié'}
Zone : ${eq?.zone ?? 'Non précisée'}
Code défaut / alarme relevé : ${faultCode || 'Aucun code saisi'}
Symptômes décrits par le technicien : ${symptoms}
Contexte additionnel : ${contextNotes || 'Aucun'}

Historique récent GMAO sur cet équipement :
${history || 'Aucun historique récent enregistré.'}

Données capteurs disponibles :
${pred ? `- Vibration RMS : ${pred.vibrationRmsMmS} mm/s (pic ${pred.vibrationPeakHz} Hz), T° palier : ${pred.bearingTempC} °C, Score anomalie : ${pred.anomalyScorePercent} %` : '- Pas de relevé vibratoire récent'}
${elec ? `- Armoire ${elec.cabinetCode} : ${elec.voltageV} V, ${elec.actualCurrentA}/${elec.nominalCurrentA} A, Disjoncteur: ${elec.breakerState}, Isolement: ${elec.insulationMohm} MΩ` : ''}

Exigeances de sécurité : rappelle toujours les consignes LOTO (consignation électrique/mécanique/fluide) et précise que toute modification automate requiert une validation humaine hors cycle production.
`;

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'Tu es un ingénieur senior en maintenance industrielle (GMAO, automatisme PLC, électrotechnique, mécanique, instrumentation). Tu réponds toujours en français technique précis, concret et orienté sécurité.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              severityLevel: { type: Type.STRING },
              estimatedMttrHours: { type: Type.NUMBER },
              safetyChecks: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              probableCauses: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    cause: { type: Type.STRING },
                    probabilityPercent: { type: Type.NUMBER },
                    explanation: { type: Type.STRING },
                  },
                },
              },
              diagnosticSteps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              recommendedParts: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Erreur lors de l’appel à Gemini.';
      console.error('AI diagnose error:', error);
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/chat', requireAuth, async (req, res) => {
    try {
      const { messages, equipmentId } = req.body as {
        messages: { role: 'user' | 'assistant'; text: string }[];
        equipmentId?: string;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Historique de discussion vide.' });
        return;
      }

      const eq = plantState.equipments.find((e) => e.id === equipmentId);
      const eqContext = eq
        ? `Contexte machine actif : ${eq.code} (${eq.name}, ${eq.manufacturer} ${eq.model}, statut ${eq.status}, MTBF ${eq.mtbfHours} h, MTTR ${eq.mttrHours} h).`
        : 'Contexte usine global MAINTENANCE 360.';

      const transcript = messages
        .map((m) => `${m.role === 'user' ? 'Technicien' : 'Assistant IA'}: ${m.text}`)
        .join('\n');

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `${eqContext}\n\nConversation:\n${transcript}\n\nRéponds à la dernière question du technicien de façon claire, structurée et sécurisée.`,
        config: {
          systemInstruction:
            'Tu es l’assistant IA de MAINTENANCE 360. Aide les techniciens et automaticiens sur le dépannage, les schémas, les variateurs, les capteurs PID et les bonnes pratiques LOTO en français.',
        },
      });

      res.json({ reply: response.text ?? 'Aucune réponse générée.' });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Erreur lors de la discussion IA.';
      console.error('AI chat error:', error);
      res.status(500).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MAINTENANCE 360 server listening on http://localhost:${PORT}`);
  });
}

startServer();
