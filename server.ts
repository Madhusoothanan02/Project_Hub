import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  createInitialSeedState,
  hashSecret,
  verifySecret,
  type StoreState,
  type StoredUser,
} from './server/seed.ts';
import {
  downloadFileFromSupabaseStorage,
  isSupabaseConfigured,
  loadStoreFromSupabase,
  syncStoreToSupabase,
  uploadFileToSupabaseStorage,
} from './server/supabase.ts';
import type {
  DifficultyLevel,
  FundingProofType,
  LicenseType,
  ProjectCategory,
  PublicUser,
  TrackingStage,
  UserActivityLog,
  UserRole,
} from './src/types.ts';

dotenv.config();

const PORT = Number(process.env['PORT'] || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_FILE = path.resolve(DATA_DIR, 'projecthub-store.json');

const TRACKING_PROGRESS: Record<TrackingStage, number> = {
  Requested: 10,
  'Team Assigned': 22,
  'Development Started': 36,
  'In Progress': 52,
  Testing: 68,
  'Final Review': 85,
  Completed: 94,
  Delivered: 100,
};

function ensureDirs(): void {
  try {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  } catch {
    // Graceful fallback if filesystem is read-only
  }
}

function loadStore(): StoreState {
  ensureDirs();
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as StoreState;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.projects)) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Store load fallback to seed:', err);
  }
  const seed = createInitialSeedState();
  saveStore(seed);
  return seed;
}

function saveStore(state: StoreState): void {
  try {
    ensureDirs();
    fs.writeFileSync(STORE_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch {
    // Keep operating cleanly in memory if disk write is unavailable
  }
  if (isSupabaseConfigured()) {
    void syncStoreToSupabase(state);
  }
}

let store: StoreState = loadStore();
if (!Array.isArray(store.activityLogs)) {
  store.activityLogs = [];
}

async function hydrateFromSupabase(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const remote = await loadStoreFromSupabase();
  if (!remote) return;
  if (remote.users.length === 0) {
    // First connection to an empty Supabase database: push current seeded state
    await syncStoreToSupabase(store);
    console.log('ProjectHub seeded Supabase PostgreSQL tables.');
  } else {
    store = remote;
    if (!Array.isArray(store.activityLogs)) store.activityLogs = [];
    console.log('ProjectHub loaded state from Supabase PostgreSQL.');
  }
}

interface SessionRecord {
  userId: string;
  isAdmin: boolean;
  expiresAt: number;
}

const sessions = new Map<string, SessionRecord>();
const resetCodes = new Map<string, { code: string; expiresAt: number }>();

const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function createSession(userId: string, isAdmin = false): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, {
    userId,
    isAdmin,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return token;
}

function getSessionFromReq(req: Request): SessionRecord | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    sessions.delete(token);
    return null;
  }
  return session;
}

function sanitizeUser(user: StoredUser, includePrivate = false): PublicUser {
  const base: PublicUser = {
    id: user.id,
    name: user.name,
    college: user.college,
    department: user.department,
    roles: user.roles,
    emailVerified: user.emailVerified,
    termsAccepted: user.termsAccepted,
    shareContact: user.shareContact,
    avatarInitials: user.avatarInitials,
    walletBalance: user.walletBalance,
    pendingBalance: user.pendingBalance,
    joinedAt: user.joinedAt,
    bio: user.bio,
  };
  if (includePrivate || user.shareContact) {
    base.email = user.email;
    base.mobile = user.mobile;
  }
  return base;
}

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PH';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function nowStamp(): string {
  const d = new Date();
  return `${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 5)}`;
}

function safeString(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function safeNumber(val: unknown, min = 0, max = 10000000): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function isSafeHttpUrl(url: string): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function addNotification(
  userId: string,
  title: string,
  body: string,
  category: 'Payment' | 'Project' | 'Team' | 'Job' | 'Funding' | 'System',
  linkPage?: string,
): void {
  store.notifications.unshift({
    id: `ntf-${crypto.randomBytes(4).toString('hex')}`,
    userId,
    title,
    body,
    category,
    read: false,
    linkPage: linkPage as any,
    createdAt: todayIso(),
  });
}

function logUserActivity(
  userId: string,
  userName: string,
  userEmail: string | undefined,
  action: string,
  category: UserActivityLog['category'],
  page: string,
  details: string,
  targetId?: string,
): void {
  if (!Array.isArray(store.activityLogs)) store.activityLogs = [];
  store.activityLogs.unshift({
    id: `act-${crypto.randomBytes(4).toString('hex')}`,
    userId,
    userName,
    userEmail,
    action,
    category,
    page,
    details: details.slice(0, 400),
    targetId,
    createdAt: nowStamp(),
  });
  if (store.activityLogs.length > 300) {
    store.activityLogs = store.activityLogs.slice(0, 300);
  }
}

function getAdminUser(): PublicUser {
  return {
    id: 'usr-admin-root',
    name: 'ProjectHub Administrator',
    email: store.adminCredential?.email || 'admin@projecthub.local',
    college: 'ProjectHub Operations',
    department: 'Trust & Governance',
    roles: ['admin'],
    emailVerified: true,
    termsAccepted: true,
    shareContact: false,
    avatarInitials: 'AD',
    walletBalance: 0,
    pendingBalance: 0,
    joinedAt: store.adminCredential?.claimedAt || '2026-01-01',
    bio: 'Protected administrator account for moderation, grants, offers, and platform governance.',
  };
}

function hasEnvAdminPasscode(): boolean {
  const envPass = process.env['ADMIN_PASSCODE'];
  return typeof envPass === 'string' && envPass.trim().length > 0;
}

interface AuthedReq extends Request {
  session?: SessionRecord;
  currentUser?: StoredUser;
}

function requireAuth(req: AuthedReq, res: Response, next: NextFunction): void {
  const session = getSessionFromReq(req);
  if (!session) {
    res.status(401).json({ error: 'Please login or register to access this feature.' });
    return;
  }
  req.session = session;
  if (!session.isAdmin) {
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.status(401).json({ error: 'Please login or register to access this feature.' });
      return;
    }
    req.currentUser = user;
  }
  next();
}

function requireAdmin(req: AuthedReq, res: Response, next: NextFunction): void {
  const session = getSessionFromReq(req);
  if (!session || !session.isAdmin) {
    res.status(403).json({ error: 'Administrator access is required for this area.' });
    return;
  }
  req.session = session;
  next();
}

function optionalAuth(req: AuthedReq, _res: Response, next: NextFunction): void {
  const session = getSessionFromReq(req);
  if (session) {
    req.session = session;
    if (!session.isAdmin) {
      req.currentUser = store.users.find((u) => u.id === session.userId);
    }
  }
  next();
}

const ALLOWED_UPLOAD_EXTS = new Set(['.pdf', '.txt', '.md', '.png', '.jpg', '.jpeg', '.zip', '.csv', '.doc', '.docx', '.json']);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'image/png',
  'image/jpeg',
  'application/zip',
  'application/x-zip-compressed',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/json',
  'application/octet-stream',
]);

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '4mb' }));

  // Basic security headers appropriate for iframe preview
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // --- HEALTH & PUBLIC BOOTSTRAP ---
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/public/content', (_req, res) => {
    res.json({
      siteContent: store.siteContent,
      adminSetupRequired: !hasEnvAdminPasscode() && !store.adminCredential,
      stats: {
        isSample: true,
        projectsListed: store.projects.filter((p) => p.status === 'Active').length + 419,
        registeredStudents: store.users.length + 2840,
        verifiedDevelopers: store.developers.length + 312,
        grantsAwarded: 148,
      },
    });
  });

  // --- AUTH ---
  app.get('/api/auth/me', requireAuth, (req: AuthedReq, res) => {
    if (req.session?.isAdmin) {
      res.json({ user: getAdminUser() });
      return;
    }
    res.json({ user: sanitizeUser(req.currentUser!, true) });
  });

  app.get('/api/auth/admin-status', (_req, res) => {
    res.json({
      configured: hasEnvAdminPasscode() || Boolean(store.adminCredential),
      source: hasEnvAdminPasscode() ? 'env' : store.adminCredential ? 'claimed' : 'none',
    });
  });

  app.post('/api/auth/admin-setup', (req, res) => {
    if (hasEnvAdminPasscode() || store.adminCredential) {
      res.status(409).json({ error: 'Administrator credentials are already configured.' });
      return;
    }
    const email = safeString(req.body?.email, 160).toLowerCase() || 'admin@projecthub.local';
    const password = safeString(req.body?.password, 128);
    if (password.length < 8) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
      return;
    }
    const { hash, salt } = hashSecret(password);
    store.adminCredential = {
      email,
      hash,
      salt,
      claimedAt: todayIso(),
    };
    saveStore(store);
    const token = createSession('usr-admin-root', true);
    res.json({ token, user: getAdminUser() });
  });

  app.post('/api/auth/admin-login', (req, res) => {
    const passcode = safeString(req.body?.passcode, 128);
    if (!passcode) {
      res.status(400).json({ error: 'Please enter the administrator passcode.' });
      return;
    }
    const envPass = process.env['ADMIN_PASSCODE']?.trim();
    if (envPass) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPass);
      const match = a.length === b.length && crypto.timingSafeEqual(a, b);
      if (!match) {
        res.status(401).json({ error: 'Invalid administrator credentials.' });
        return;
      }
      const token = createSession('usr-admin-root', true);
      res.json({ token, user: getAdminUser() });
      return;
    }
    if (!store.adminCredential) {
      res.status(400).json({ error: 'Admin access has not been claimed yet. Complete first-run setup.' });
      return;
    }
    if (!verifySecret(passcode, store.adminCredential.hash, store.adminCredential.salt)) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }
    const token = createSession('usr-admin-root', true);
    res.json({ token, user: getAdminUser() });
  });

  app.post('/api/auth/demo', (req, res) => {
    const role = safeString(req.body?.role, 32) as UserRole;
    const roleToUserId: Record<string, string> = {
      student: 'usr-student-1',
      creator: 'usr-creator-1',
      developer: 'usr-dev-1',
      buyer: 'usr-buyer-1',
    };
    const targetId = roleToUserId[role];
    if (!targetId) {
      res.status(400).json({ error: 'Select a valid demo account role.' });
      return;
    }
    const user = store.users.find((u) => u.id === targetId);
    if (!user) {
      res.status(404).json({ error: 'Demo account unavailable.' });
      return;
    }
    const token = createSession(user.id, false);
    logUserActivity(user.id, user.name, user.email, 'Signed In (Demo)', 'Auth', 'login', `Opened demo ${role} workspace.`);
    saveStore(store);
    res.json({ token, user: sanitizeUser(user, true) });
  });

  app.post('/api/auth/register', (req, res) => {
    const name = safeString(req.body?.name, 100);
    const email = safeString(req.body?.email, 160).toLowerCase();
    const mobile = safeString(req.body?.mobile, 30);
    const college = safeString(req.body?.college, 140);
    const department = safeString(req.body?.department, 120);
    const password = safeString(req.body?.password, 128);
    const rawRoles = Array.isArray(req.body?.roles) ? req.body.roles : ['student'];
    const allowedRoles = new Set<UserRole>(['student', 'creator', 'developer', 'buyer']);
    const roles: UserRole[] = Array.from(
      new Set(
        rawRoles.filter(
          (r: unknown): r is UserRole => typeof r === 'string' && allowedRoles.has(r as UserRole),
        ),
      ),
    );

    if (!name || !email || !email.includes('@') || !college || !department) {
      res.status(400).json({ error: 'Please complete all required registration fields with a valid email.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }
    if (roles.length === 0) {
      roles.push('student');
    }
    if (store.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const { hash, salt } = hashSecret(password);
    const verificationCode = String(crypto.randomInt(100000, 999999));
    const newUser: StoredUser = {
      id: `usr-${crypto.randomBytes(5).toString('hex')}`,
      name,
      email,
      mobile,
      college,
      department,
      roles,
      passwordHash: hash,
      passwordSalt: salt,
      emailVerified: false,
      verificationCode,
      termsAccepted: Boolean(req.body?.termsAccepted),
      shareContact: false,
      avatarInitials: makeInitials(name),
      walletBalance: 10000, // Simulated starter test-mode balance for preview
      pendingBalance: 0,
      joinedAt: todayIso(),
    };

    store.users.push(newUser);
    addNotification(
      newUser.id,
      'Welcome to ProjectHub',
      'Verify your email and accept the Terms & Conditions to explore all marketplace services.',
      'System',
      'dashboard',
    );
    saveStore(store);

    const token = createSession(newUser.id, false);
    res.status(201).json({
      token,
      user: sanitizeUser(newUser, true),
      previewVerificationCode: verificationCode,
    });
  });

  app.post('/api/auth/verify-email', requireAuth, (req: AuthedReq, res) => {
    if (!req.currentUser) {
      res.status(400).json({ error: 'Admin email is pre-verified.' });
      return;
    }
    const code = safeString(req.body?.code, 12);
    if (!req.currentUser.emailVerified && req.currentUser.verificationCode !== code) {
      res.status(400).json({ error: 'Invalid verification code. Please check the preview inbox message.' });
      return;
    }
    req.currentUser.emailVerified = true;
    req.currentUser.verificationCode = undefined;
    saveStore(store);
    res.json({ user: sanitizeUser(req.currentUser, true) });
  });

  app.post('/api/auth/accept-terms', requireAuth, (req: AuthedReq, res) => {
    if (req.currentUser) {
      req.currentUser.termsAccepted = true;
      saveStore(store);
      res.json({ user: sanitizeUser(req.currentUser, true) });
      return;
    }
    res.json({ user: getAdminUser() });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = safeString(req.body?.email, 160).toLowerCase();
    const password = safeString(req.body?.password, 128);
    if (!email || !password) {
      res.status(400).json({ error: 'Please enter both email and password.' });
      return;
    }
    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifySecret(password, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = createSession(user.id, false);
    logUserActivity(user.id, user.name, user.email, 'Signed In', 'Auth', 'login', 'Authenticated via email & password.');
    saveStore(store);
    res.json({ token, user: sanitizeUser(user, true) });
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const email = safeString(req.body?.email, 160).toLowerCase();
    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      // Do not reveal account existence
      res.json({ sent: true });
      return;
    }
    const code = String(crypto.randomInt(100000, 999999));
    resetCodes.set(email, { code, expiresAt: Date.now() + 15 * 60 * 1000 });
    res.json({
      sent: true,
      previewResetCode: code,
    });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const email = safeString(req.body?.email, 160).toLowerCase();
    const code = safeString(req.body?.code, 12);
    const newPassword = safeString(req.body?.newPassword, 128);
    const entry = resetCodes.get(email);
    if (!entry || entry.code !== code || entry.expiresAt < Date.now()) {
      res.status(400).json({ error: 'Reset code is invalid or expired.' });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters.' });
      return;
    }
    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const { hash, salt } = hashSecret(newPassword);
    user.passwordHash = hash;
    user.passwordSalt = salt;
    resetCodes.delete(email);
    saveStore(store);
    res.json({ reset: true });
  });

  app.post('/api/auth/logout', (req, res) => {
    const auth = req.headers.authorization;
    if (auth?.startsWith('Bearer ')) {
      sessions.delete(auth.slice(7).trim());
    }
    res.json({ ok: true });
  });

  app.patch('/api/profile', requireAuth, (req: AuthedReq, res) => {
    if (!req.currentUser) {
      res.status(400).json({ error: 'Admin profile is read-only.' });
      return;
    }
    const user = req.currentUser;
    if (typeof req.body?.name === 'string' && req.body.name.trim()) {
      user.name = safeString(req.body.name, 100);
      user.avatarInitials = makeInitials(user.name);
    }
    if (typeof req.body?.mobile === 'string') user.mobile = safeString(req.body.mobile, 30);
    if (typeof req.body?.college === 'string') user.college = safeString(req.body.college, 140);
    if (typeof req.body?.department === 'string') user.department = safeString(req.body.department, 120);
    if (typeof req.body?.bio === 'string') user.bio = safeString(req.body.bio, 400);
    if (typeof req.body?.shareContact === 'boolean') user.shareContact = req.body.shareContact;
    if (Array.isArray(req.body?.roles)) {
      const allowed = new Set<UserRole>(['student', 'creator', 'developer', 'buyer']);
      const nextRoles = req.body.roles.filter((r: unknown): r is UserRole => typeof r === 'string' && allowed.has(r as UserRole));
      if (nextRoles.length > 0) user.roles = Array.from(new Set(nextRoles));
    }
    saveStore(store);
    res.json({ user: sanitizeUser(user, true) });
  });

  // --- PROJECTS (BUY IDEAS) ---
  app.get('/api/projects', optionalAuth, (req: AuthedReq, res) => {
    const search = safeString(req.query['search'], 120).toLowerCase();
    const category = safeString(req.query['category'], 40);
    const difficulty = safeString(req.query['difficulty'], 20);
    const sort = safeString(req.query['sort'], 30);
    const includeAll = req.session?.isAdmin && req.query['all'] === 'true';

    let list = store.projects.filter((p) => (includeAll ? true : p.status === 'Active'));
    if (search) {
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(search) ||
          p.shortSummary.toLowerCase().includes(search) ||
          p.category.toLowerCase().includes(search) ||
          p.techStack.some((t) => t.toLowerCase().includes(search)),
      );
    }
    if (category && category !== 'All') {
      list = list.filter((p) => p.category === category);
    }
    if (difficulty && difficulty !== 'All') {
      list = list.filter((p) => p.difficulty === difficulty);
    }
    if (sort === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
    else if (sort === 'rating') list = [...list].sort((a, b) => b.rating - a.rating);
    else list = [...list].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));

    res.json({ projects: list });
  });

  app.get('/api/projects/:id', optionalAuth, (req: AuthedReq, res) => {
    const project = store.projects.find((p) => p.id === req.params['id']);
    if (!project) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    const reviews = store.reviews.filter(
      (r) => r.targetType === 'project' && r.targetId === project.id && r.status === 'Published',
    );
    const isOwnerOrAdmin = Boolean(req.session?.isAdmin || (req.currentUser && req.currentUser.id === project.sellerId));
    const safeProject = isOwnerOrAdmin
      ? project
      : {
          ...project,
          proofFileId: undefined,
          proofRef: project.proofRef && isSafeHttpUrl(project.proofRef) ? undefined : undefined,
        };
    res.json({ project: safeProject, reviews, canViewProof: isOwnerOrAdmin });
  });

  // --- SELL IDEAS (auto-saves into Buy Projects) ---
  app.get('/api/sell-ideas', requireAuth, (req: AuthedReq, res) => {
    const list = req.session?.isAdmin
      ? store.ideaSubmissions
      : store.ideaSubmissions.filter((s) => s.ownerId === req.currentUser!.id);
    res.json({ submissions: list });
  });

  app.post('/api/sell-ideas', requireAuth, (req: AuthedReq, res) => {
    if (!req.currentUser) {
      res.status(400).json({ error: 'Use a student or creator account to submit ideas.' });
      return;
    }
    const title = safeString(req.body?.title, 140);
    const category = (safeString(req.body?.category, 40) || 'AI') as ProjectCategory;
    const problem = safeString(req.body?.problem, 1000);
    const solution = safeString(req.body?.solution, 1000);
    const uniqueness = safeString(req.body?.uniqueness, 600);
    const techRaw = safeString(req.body?.techStack, 300);
    const expectedPrice = safeNumber(req.body?.expectedPrice, 500, 500000);
    const estimatedBudget = safeNumber(req.body?.estimatedBudget, expectedPrice, 2000000) || Math.round(expectedPrice * 1.4);
    const rawDiff = safeString(req.body?.difficulty, 20);
    const difficulty = (['Beginner', 'Intermediate', 'Advanced'].includes(rawDiff) ? rawDiff : 'Intermediate') as DifficultyLevel;
    const rawLic = safeString(req.body?.licence, 50);
    const validLicences: LicenseType[] = [
      'Academic Personal License',
      'Research & Team License',
      'Commercial Single-Use License',
      'Full Ownership Transfer',
    ];
    const licence = (validLicences.includes(rawLic as LicenseType) ? rawLic : 'Academic Personal License') as LicenseType;
    const deliverablesRaw = safeString(req.body?.deliverables, 500);
    const deliverables = deliverablesRaw
      ? deliverablesRaw.split(',').map((d) => d.trim()).filter(Boolean).slice(0, 8)
      : ['Source code & setup guide', 'Project documentation & report', 'Ownership & licence agreement'];
    const ownershipDeclared = Boolean(req.body?.ownershipDeclared);

    if (!title || !problem || !solution || !uniqueness) {
      res.status(400).json({ error: 'Please complete title, problem, solution, and uniqueness fields.' });
      return;
    }
    if (!ownershipDeclared) {
      res.status(400).json({ error: 'You must confirm you own the original right to sell this idea.' });
      return;
    }

    const techStack = techRaw.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 8);
    const linkedProjectId = `prj-${crypto.randomBytes(4).toString('hex')}`;
    const submissionId = `sub-idea-${crypto.randomBytes(3).toString('hex')}`;

    const accentByCategory: Record<string, string> = {
      AI: '#1d4ed8',
      'Machine Learning': '#4f46e5',
      Web: '#0284c7',
      App: '#db2777',
      IoT: '#0f766e',
      Cybersecurity: '#0c4a6e',
      'Data Science': '#0d9488',
      Cloud: '#2563eb',
      Robotics: '#1e3a8a',
      Hardware: '#b45309',
      'Final Year': '#1d4ed8',
    };

    const projectListing = {
      id: linkedProjectId,
      title,
      category,
      shortSummary: solution.slice(0, 140) + (solution.length > 140 ? '…' : ''),
      problem,
      solution,
      uniqueness,
      techStack: techStack.length ? techStack : [category],
      estimatedBudget,
      price: expectedPrice,
      difficulty,
      licence,
      sellerId: req.currentUser.id,
      sellerName: req.currentUser.name,
      sellerCollege: req.currentUser.college,
      ownershipConfirmed: true,
      accentColor: accentByCategory[category] || '#1d4ed8',
      rating: 5.0,
      reviewCount: 0,
      featured: false,
      status: 'Active' as const,
      createdAt: todayIso(),
      deliverables,
    };

    const item = {
      id: submissionId,
      ownerId: req.currentUser.id,
      ownerName: req.currentUser.name,
      title,
      category,
      problem,
      solution,
      uniqueness,
      techStack: projectListing.techStack,
      expectedPrice,
      estimatedBudget,
      difficulty,
      licence,
      deliverables,
      ownershipDeclared: true,
      linkedProjectId,
      status: 'Submitted' as const,
      createdAt: todayIso(),
    };

    store.projects.unshift(projectListing);
    store.ideaSubmissions.unshift(item);

    // Also initialize a tracking record so the creator can follow review & delivery stages
    store.trackedProjects.unshift({
      id: `trk-${crypto.randomBytes(3).toString('hex')}`,
      reference: `PH-PRJ-${new Date().getFullYear()}-${crypto.randomInt(100, 999)}`,
      title,
      category,
      buyerId: req.currentUser.id,
      buyerName: req.currentUser.name,
      developerId: req.currentUser.id,
      developerName: req.currentUser.name,
      stage: 'Requested',
      progressPercent: 10,
      dueDate: new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10),
      updates: [
        {
          id: `up-${crypto.randomBytes(3).toString('hex')}`,
          stage: 'Requested',
          note: 'Project published to Buy Projects.',
          author: req.currentUser.name,
          createdAt: todayIso(),
        },
      ],
      updatedAt: todayIso(),
    });

    addNotification(
      req.currentUser.id,
      'Project published to Buy Projects',
      `${title} is now saved and live in Buy Projects.`,
      'Project',
      'buy-ideas',
    );
    logUserActivity(
      req.currentUser.id,
      req.currentUser.name,
      req.currentUser.email,
      'Published Project',
      'Project',
      'sell-ideas',
      `Published "${title}" (${category}, ₹${expectedPrice.toLocaleString('en-IN')}) to Buy Projects.`,
      linkedProjectId,
    );

    saveStore(store);
    res.status(201).json({ submission: item, project: projectListing });
  });

  app.post('/api/sell-ideas/:id/accept-offer', requireAuth, (req: AuthedReq, res) => {
    const item = store.ideaSubmissions.find((s) => s.id === req.params['id']);
    if (!item) {
      res.status(404).json({ error: 'Submission not found.' });
      return;
    }
    if (!req.session?.isAdmin && item.ownerId !== req.currentUser?.id) {
      res.status(403).json({ error: 'You can only accept offers on your own submissions.' });
      return;
    }
    if (item.status !== 'Offer Made' || !item.adminOffer) {
      res.status(400).json({ error: 'No active offer is ready to accept.' });
      return;
    }
    item.agreementAccepted = true;
    item.status = 'Paid';
    const owner = store.users.find((u) => u.id === item.ownerId);
    if (owner) {
      owner.walletBalance += item.adminOffer;
    }
    const txnRef = `PH-BUY-${Date.now().toString().slice(-6)}`;
    store.transactions.unshift({
      id: `txn-${crypto.randomBytes(4).toString('hex')}`,
      reference: txnRef,
      userId: item.ownerId,
      userName: item.ownerName,
      counterpartyName: 'ProjectHub Acquisitions',
      itemType: 'idea-buyout',
      itemId: item.id,
      itemTitle: `${item.title} (Licence Agreement)`,
      baseAmount: item.adminOffer,
      platformFee: 0,
      totalAmount: item.adminOffer,
      method: 'Simulated Wallet',
      maskedInstrument: 'Wallet Credit',
      status: 'Verified',
      createdAt: todayIso(),
    });
    addNotification(item.ownerId, 'Offer accepted & credited', `₹${item.adminOffer.toLocaleString('en-IN')} credited to your simulated wallet.`, 'Payment', 'wallet');
    saveStore(store);
    res.json({ submission: item, reference: txnRef, updatedBalance: owner?.walletBalance ?? 0 });
  });

  // --- GET PROJECT IDEAS BANK ---
  app.get('/api/idea-bank', optionalAuth, (req: AuthedReq, res) => {
    const uid = req.currentUser?.id;
    const isAdmin = req.session?.isAdmin;
    const items = store.ideaBank.map((item) => {
      const unlocked = Boolean(item.isFree || isAdmin || (uid && item.unlockedBy?.includes(uid)));
      return {
        ...item,
        unlocked,
        moduleOutline: unlocked ? item.moduleOutline : item.moduleOutline.slice(0, 1).concat(['Unlock idea blueprint to view remaining implementation modules']),
      };
    });
    res.json({ ideas: items });
  });

  // --- DEVELOPERS (privacy gated!) ---
  app.get('/api/developers', optionalAuth, (req: AuthedReq, res) => {
    const search = safeString(req.query['search'], 120).toLowerCase();
    const availability = safeString(req.query['availability'], 40);
    const isAdmin = Boolean(req.session?.isAdmin);
    const uid = req.currentUser?.id;

    let list = store.developers;
    if (search) {
      list = list.filter(
        (d) =>
          d.name.toLowerCase().includes(search) ||
          d.title.toLowerCase().includes(search) ||
          d.skills.some((s) => s.toLowerCase().includes(search)),
      );
    }
    if (availability && availability !== 'All') {
      list = list.filter((d) => d.availability === availability);
    }

    const sanitized = list.map((d) => {
      const allowContact = d.shareContact || isAdmin || d.userId === uid;
      return {
        ...d,
        contactEmail: allowContact ? d.contactEmail : undefined,
        contactMobile: allowContact ? d.contactMobile : undefined,
      };
    });
    res.json({ developers: sanitized });
  });

  app.get('/api/developers/:id', optionalAuth, (req: AuthedReq, res) => {
    const dev = store.developers.find((d) => d.id === req.params['id']);
    if (!dev) {
      res.status(404).json({ error: 'Developer profile not found.' });
      return;
    }
    const allowContact = dev.shareContact || Boolean(req.session?.isAdmin) || dev.userId === req.currentUser?.id;
    const reviews = store.reviews.filter(
      (r) => r.targetType === 'developer' && r.targetId === dev.id && r.status === 'Published',
    );
    res.json({
      developer: {
        ...dev,
        contactEmail: allowContact ? dev.contactEmail : undefined,
        contactMobile: allowContact ? dev.contactMobile : undefined,
      },
      reviews,
    });
  });

  app.post('/api/developers/:id/request-contact', requireAuth, (req: AuthedReq, res) => {
    const dev = store.developers.find((d) => d.id === req.params['id']);
    if (!dev) {
      res.status(404).json({ error: 'Developer not found.' });
      return;
    }
    const fromName = req.currentUser?.name || 'ProjectHub Administrator';
    const fromId = req.currentUser?.id || 'usr-admin-root';
    addNotification(
      dev.userId,
      'Contact permission request',
      `${fromName} requested permission to view your private email/mobile regarding a project collaboration.`,
      'Team',
      'messages',
    );
    store.messages.unshift({
      id: `msg-${crypto.randomBytes(4).toString('hex')}`,
      threadId: `thr-contact-${dev.id}-${fromId}`,
      threadTitle: `Contact request · ${dev.name}`,
      fromUserId: fromId,
      fromUserName: fromName,
      toUserId: dev.userId,
      toUserName: dev.name,
      body: safeString(req.body?.note, 400) || 'Hello, I would like to discuss collaborating on a project. Please share contact details if convenient.',
      createdAt: nowStamp(),
    });
    saveStore(store);
    res.json({ requested: true });
  });

  // --- TEAMS & INVITATIONS ---
  app.get('/api/teams', optionalAuth, (req: AuthedReq, res) => {
    const uid = req.currentUser?.id;
    const isAdmin = Boolean(req.session?.isAdmin);
    const invitations = isAdmin
      ? store.invitations
      : uid
      ? store.invitations.filter((inv) => inv.toUserId === uid || inv.fromUserId === uid)
      : [];
    res.json({
      teams: store.teams,
      invitations,
      directory: store.users.map((u) => ({
        id: u.id,
        name: u.name,
        college: u.college,
        department: u.department,
        roles: u.roles,
        avatarInitials: u.avatarInitials,
      })),
    });
  });

  app.post('/api/teams', requireAuth, (req: AuthedReq, res) => {
    const user = req.currentUser;
    if (!user) {
      res.status(400).json({ error: 'Use a member account to create a team.' });
      return;
    }
    const name = safeString(req.body?.name, 100);
    const projectTitle = safeString(req.body?.projectTitle, 140);
    const category = (safeString(req.body?.category, 40) || 'Web') as ProjectCategory;
    const description = safeString(req.body?.description, 600);
    const openRolesRaw = safeString(req.body?.openRoles, 300);
    if (!name || !projectTitle || !description) {
      res.status(400).json({ error: 'Team name, project title, and description are required.' });
      return;
    }
    const team = {
      id: `team-${crypto.randomBytes(4).toString('hex')}`,
      name,
      projectTitle,
      category,
      description,
      ownerId: user.id,
      ownerName: user.name,
      openRoles: openRolesRaw.split(',').map((r) => r.trim()).filter(Boolean).slice(0, 6),
      members: [{ userId: user.id, name: user.name, role: 'Team Lead', department: user.department }],
      status: 'Recruiting' as const,
      createdAt: todayIso(),
    };
    store.teams.unshift(team);
    saveStore(store);
    res.status(201).json({ team });
  });

  app.post('/api/teams/:id/invite', requireAuth, (req: AuthedReq, res) => {
    const user = req.currentUser;
    if (!user) {
      res.status(400).json({ error: 'Use a member account to send invitations.' });
      return;
    }
    const team = store.teams.find((t) => t.id === req.params['id']);
    const targetUser = store.users.find((u) => u.id === safeString(req.body?.toUserId, 60));
    if (!team || !targetUser) {
      res.status(404).json({ error: 'Team or member not found.' });
      return;
    }
    const roleNeeded = safeString(req.body?.roleNeeded, 80) || 'Collaborator';
    const message = safeString(req.body?.message, 400) || `Would you like to join ${team.name}?`;
    const inv = {
      id: `inv-${crypto.randomBytes(4).toString('hex')}`,
      teamId: team.id,
      teamName: team.name,
      fromUserId: user.id,
      fromUserName: user.name,
      toUserId: targetUser.id,
      toUserName: targetUser.name,
      roleNeeded,
      message,
      status: 'Pending' as const,
      createdAt: todayIso(),
    };
    store.invitations.unshift(inv);
    addNotification(targetUser.id, `Invitation to ${team.name}`, `${user.name} invited you as ${roleNeeded}.`, 'Team', 'teams');
    saveStore(store);
    res.status(201).json({ invitation: inv });
  });

  app.post('/api/invitations/:id/respond', requireAuth, (req: AuthedReq, res) => {
    const inv = store.invitations.find((i) => i.id === req.params['id']);
    if (!inv) {
      res.status(404).json({ error: 'Invitation not found.' });
      return;
    }
    if (!req.session?.isAdmin && inv.toUserId !== req.currentUser?.id) {
      res.status(403).json({ error: 'You can only respond to your own invitations.' });
      return;
    }
    const action = req.body?.action === 'accept' ? 'accept' : 'reject';
    inv.status = action === 'accept' ? 'Accepted' : 'Rejected';
    if (action === 'accept') {
      const team = store.teams.find((t) => t.id === inv.teamId);
      const user = store.users.find((u) => u.id === inv.toUserId);
      if (team && user && !team.members.some((m) => m.userId === user.id)) {
        team.members.push({ userId: user.id, name: user.name, role: inv.roleNeeded, department: user.department });
      }
      addNotification(inv.fromUserId, 'Invitation accepted', `${inv.toUserName} joined ${inv.teamName}.`, 'Team', 'teams');
    } else {
      addNotification(inv.fromUserId, 'Invitation declined', `${inv.toUserName} declined the invite to ${inv.teamName}.`, 'Team', 'teams');
    }
    saveStore(store);
    res.json({ invitation: inv });
  });

  // --- JOBS & APPLICATIONS ---
  app.get('/api/jobs', (_req, res) => {
    res.json({ jobs: store.jobs });
  });

  app.post('/api/jobs', requireAuth, (req: AuthedReq, res) => {
    const user = req.currentUser;
    if (!user) {
      res.status(400).json({ error: 'Switch to a buyer/creator account to post a job.' });
      return;
    }
    const title = safeString(req.body?.title, 120);
    const organization = safeString(req.body?.organization, 120) || user.college;
    const category = (safeString(req.body?.category, 40) || 'Web') as ProjectCategory;
    const workType = (['Fixed Milestone', 'Hourly Contract', 'Part-Time'].includes(req.body?.workType)
      ? req.body.workType
      : 'Fixed Milestone') as 'Fixed Milestone' | 'Hourly Contract' | 'Part-Time';
    const budgetMin = safeNumber(req.body?.budgetMin, 500, 500000);
    const budgetMax = Math.max(budgetMin, safeNumber(req.body?.budgetMax, budgetMin, 1000000));
    const duration = safeString(req.body?.duration, 60) || '2 weeks';
    const skills = safeString(req.body?.skills, 250).split(',').map((s) => s.trim()).filter(Boolean).slice(0, 8);
    const description = safeString(req.body?.description, 1000);
    if (!title || !description) {
      res.status(400).json({ error: 'Job title and description are required.' });
      return;
    }
    const job = {
      id: `job-${crypto.randomBytes(3).toString('hex')}`,
      title,
      postedById: user.id,
      postedByName: user.name,
      organization,
      category,
      workType,
      budgetMin,
      budgetMax,
      duration,
      skills,
      description,
      deliverables: safeString(req.body?.deliverables, 400).split(',').map((s) => s.trim()).filter(Boolean),
      status: 'Open' as const,
      applicantsCount: 0,
      createdAt: todayIso(),
    };
    store.jobs.unshift(job);
    saveStore(store);
    res.status(201).json({ job });
  });

  app.get('/api/applications', requireAuth, (req: AuthedReq, res) => {
    const list = req.session?.isAdmin
      ? store.applications
      : store.applications.filter((a) => a.applicantId === req.currentUser!.id);
    res.json({ applications: list });
  });

  app.post('/api/applications', requireAuth, (req: AuthedReq, res) => {
    const user = req.currentUser;
    if (!user) {
      res.status(400).json({ error: 'Use a member account to apply for jobs.' });
      return;
    }
    const jobId = safeString(req.body?.jobId, 60);
    const job = store.jobs.find((j) => j.id === jobId);
    if (!job) {
      res.status(404).json({ error: 'Job posting not found.' });
      return;
    }
    const coverNote = safeString(req.body?.coverNote, 1000);
    const expectedPay = safeNumber(req.body?.expectedPay, 500, 500000);
    const portfolioUrl = safeString(req.body?.portfolioUrl, 300);
    if (!coverNote) {
      res.status(400).json({ error: 'Please include a short cover note.' });
      return;
    }
    if (!isSafeHttpUrl(portfolioUrl)) {
      res.status(400).json({ error: 'Portfolio link must start with http:// or https://.' });
      return;
    }
    const appItem = {
      id: `app-${crypto.randomBytes(3).toString('hex')}`,
      jobId: job.id,
      jobTitle: job.title,
      applicantId: user.id,
      applicantName: user.name,
      resumeFileId: safeString(req.body?.resumeFileId, 80) || undefined,
      resumeFileName: safeString(req.body?.resumeFileName, 140) || 'Resume_Attached.pdf',
      coverNote,
      expectedPay,
      portfolioUrl: portfolioUrl || undefined,
      status: 'Submitted' as const,
      createdAt: todayIso(),
    };
    store.applications.unshift(appItem);
    job.applicantsCount += 1;
    addNotification(job.postedById, 'New job application', `${user.name} applied for ${job.title}.`, 'Job', 'jobs');
    saveStore(store);
    res.status(201).json({ application: appItem });
  });

  // --- FUNDING (NON-LOAN GRANTS & SPONSORSHIPS) ---
  app.get('/api/funding', requireAuth, (req: AuthedReq, res) => {
    const list = req.session?.isAdmin
      ? store.funding
      : store.funding.filter((f) => f.applicantId === req.currentUser!.id);
    res.json({ applications: list });
  });

  app.post('/api/funding', requireAuth, (req: AuthedReq, res) => {
    const user = req.currentUser;
    if (!user) {
      res.status(400).json({ error: 'Use a student or creator account to submit grant requests.' });
      return;
    }
    const projectTitle = safeString(req.body?.projectTitle, 140);
    const category = (safeString(req.body?.category, 40) || 'AI') as ProjectCategory;
    const fundingType = (['Seed Grant', 'Hardware Sponsorship', 'Research Micro-Grant'].includes(req.body?.fundingType)
      ? req.body.fundingType
      : 'Seed Grant') as 'Seed Grant' | 'Hardware Sponsorship' | 'Research Micro-Grant';
    const summary = safeString(req.body?.summary, 800);
    const developmentPlan = safeString(req.body?.developmentPlan, 1000);
    const teamDetails = safeString(req.body?.teamDetails, 500);
    const academicIntegrityConfirmed = Boolean(req.body?.academicIntegrityConfirmed);
    const validFundingProofTypes: FundingProofType[] = [
      'Faculty / HOD Endorsement Letter',
      'Vendor Quotation / Cost Estimate',
      'Prototype Photo / Lab Report',
      'College ID & Bonafide Certificate',
      'Prior Grant / Sponsor Letter',
      'Bank Account / UPI Verification Slip',
    ];
    const proofTypeRaw = safeString(req.body?.proofType, 80);
    const proofType = (validFundingProofTypes.includes(proofTypeRaw as FundingProofType)
      ? proofTypeRaw
      : 'Faculty / HOD Endorsement Letter') as FundingProofType;
    const proofRef = safeString(req.body?.proofRef, 300);
    const proofFileId = safeString(req.body?.proofFileId, 80) || undefined;
    let proofFileName = safeString(req.body?.proofFileName, 140) || undefined;

    const rawItems = Array.isArray(req.body?.budgetBreakdown) ? req.body.budgetBreakdown : [];
    const budgetBreakdown = rawItems
      .map((item: any) => ({
        label: safeString(item?.label, 120),
        amount: safeNumber(item?.amount, 0, 250000),
      }))
      .filter((i: { label: string; amount: number }) => i.label && i.amount > 0)
      .slice(0, 12);

    if (!projectTitle || !summary || !developmentPlan || budgetBreakdown.length === 0) {
      res.status(400).json({ error: 'Please complete project details, development plan, and at least one budget line item.' });
      return;
    }
    if (!academicIntegrityConfirmed) {
      res.status(400).json({ error: 'Please confirm academic integrity compliance before submitting.' });
      return;
    }
    if (!proofRef && !proofFileId) {
      res.status(400).json({ error: 'Please provide funding proof (a reference ID/link or an uploaded proof document).' });
      return;
    }
    if (proofRef && /^https?:\/\//i.test(proofRef) && !isSafeHttpUrl(proofRef)) {
      res.status(400).json({ error: 'Funding proof link must be a valid http:// or https:// URL.' });
      return;
    }
    if (proofFileId) {
      const uploadMeta = store.uploads.find((u) => u.id === proofFileId);
      if (!uploadMeta || uploadMeta.ownerId !== user.id) {
        res.status(400).json({ error: 'Uploaded proof file was not found for your account. Please re-upload it.' });
        return;
      }
      proofFileName = uploadMeta.originalName;
    }
    const requestedAmount = budgetBreakdown.reduce((acc: number, i: { amount: number }) => acc + i.amount, 0);
    const entry = {
      id: `fnd-${crypto.randomBytes(3).toString('hex')}`,
      applicantId: user.id,
      applicantName: user.name,
      college: user.college,
      projectTitle,
      category,
      fundingType,
      requestedAmount,
      summary,
      developmentPlan,
      teamDetails: teamDetails || user.name,
      budgetBreakdown,
      academicIntegrityConfirmed: true,
      proofType,
      proofRef: proofRef || undefined,
      proofFileId,
      proofFileName,
      status: 'Pending' as const,
      createdAt: todayIso(),
    };
    store.funding.unshift(entry);
    addNotification(
      user.id,
      'Grant proposal submitted',
      `${projectTitle} (₹${requestedAmount.toLocaleString('en-IN')}) with ${proofType} is awaiting review.`,
      'Funding',
      'funding',
    );
    logUserActivity(
      user.id,
      user.name,
      user.email,
      'Submitted Funding Proof',
      'Funding',
      'funding',
      `Applied for ₹${requestedAmount.toLocaleString('en-IN')} (${fundingType}) for "${projectTitle}" with ${proofType}.`,
      entry.id,
    );
    saveStore(store);
    res.status(201).json({ application: entry });
  });

  // --- PAYMENT (TEST MODE) & WALLET ---
  app.post('/api/payments/checkout', requireAuth, (req: AuthedReq, res) => {
    const user = req.currentUser;
    if (!user) {
      res.status(400).json({ error: 'Switch to a buyer or student account to complete checkout.' });
      return;
    }
    const itemType = safeString(req.body?.itemType, 30) as 'project' | 'idea-access' | 'developer-hire';
    const itemId = safeString(req.body?.itemId, 80);
    const method = safeString(req.body?.method, 30);
    const upiId = safeString(req.body?.upiId, 80);
    const cardNumber = safeString(req.body?.cardNumber, 24).replace(/\D/g, '');

    if (!['UPI (Test Mode)', 'Card (Test Mode)', 'Simulated Wallet'].includes(method)) {
      res.status(400).json({ error: 'Please select a valid payment method.' });
      return;
    }

    let title = '';
    let baseAmount = 0;
    let counterpartyId: string | undefined;
    let counterpartyName = 'ProjectHub';
    let category: ProjectCategory = 'Web';

    if (itemType === 'project') {
      const project = store.projects.find((p) => p.id === itemId);
      if (!project) {
        res.status(404).json({ error: 'Project listing not found.' });
        return;
      }
      title = project.title;
      baseAmount = project.price;
      counterpartyId = project.sellerId;
      counterpartyName = project.sellerName;
      category = project.category;
    } else if (itemType === 'idea-access') {
      const idea = store.ideaBank.find((i) => i.id === itemId);
      if (!idea) {
        res.status(404).json({ error: 'Idea blueprint not found.' });
        return;
      }
      title = `${idea.title} (Idea Blueprint)`;
      baseAmount = idea.accessPrice;
      category = idea.category;
    } else if (itemType === 'developer-hire') {
      const dev = store.developers.find((d) => d.id === itemId);
      if (!dev) {
        res.status(404).json({ error: 'Developer profile not found.' });
        return;
      }
      const hours = safeNumber(req.body?.hours, 1, 100) || 10;
      title = `Development Retainer · ${dev.name} (${hours} hrs)`;
      baseAmount = dev.expectedRate * hours;
      counterpartyId = dev.userId;
      counterpartyName = dev.name;
    } else {
      res.status(400).json({ error: 'Invalid checkout item type.' });
      return;
    }

    // Never store CVV, PIN, or banking passwords — only store masked reference!
    let maskedInstrument = 'Simulated Wallet';
    if (method === 'UPI (Test Mode)') {
      if (!upiId || !upiId.includes('@')) {
        res.status(400).json({ error: 'Enter a valid test UPI ID (for example: name@upi).' });
        return;
      }
      maskedInstrument = upiId;
    } else if (method === 'Card (Test Mode)') {
      if (cardNumber.length < 12) {
        res.status(400).json({ error: 'Enter a valid test card number (minimum 12 digits).' });
        return;
      }
      maskedInstrument = `Card •••• ${cardNumber.slice(-4)}`;
    }

    const platformFee = baseAmount > 0 ? Math.round(baseAmount * 0.05) : 0;
    const totalAmount = baseAmount + platformFee;

    if (method === 'Simulated Wallet') {
      if (user.walletBalance < totalAmount) {
        res.status(400).json({ error: 'Insufficient simulated wallet balance. Choose UPI or Card (Test Mode) instead.' });
        return;
      }
      user.walletBalance -= totalAmount;
    }

    if (counterpartyId) {
      const seller = store.users.find((u) => u.id === counterpartyId);
      if (seller) {
        seller.pendingBalance += baseAmount;
      }
    }

    const ref = `PH-TXN-${Date.now().toString().slice(-6)}-${crypto.randomInt(100, 999)}`;
    const txn = {
      id: `txn-${crypto.randomBytes(4).toString('hex')}`,
      reference: ref,
      userId: user.id,
      userName: user.name,
      counterpartyId,
      counterpartyName,
      itemType,
      itemId,
      itemTitle: title,
      baseAmount,
      platformFee,
      totalAmount,
      method: method as 'UPI (Test Mode)' | 'Card (Test Mode)' | 'Simulated Wallet',
      maskedInstrument,
      status: 'Verified' as const,
      createdAt: todayIso(),
    };
    store.transactions.unshift(txn);

    if (itemType === 'idea-access') {
      const idea = store.ideaBank.find((i) => i.id === itemId);
      if (idea) {
        if (!idea.unlockedBy) idea.unlockedBy = [];
        if (!idea.unlockedBy.includes(user.id)) idea.unlockedBy.push(user.id);
      }
    } else {
      store.trackedProjects.unshift({
        id: `trk-${crypto.randomBytes(3).toString('hex')}`,
        reference: `PH-PRJ-${new Date().getFullYear()}-${crypto.randomInt(100, 999)}`,
        title,
        category,
        buyerId: user.id,
        buyerName: user.name,
        developerId: counterpartyId,
        developerName: counterpartyName,
        stage: 'Requested',
        progressPercent: 10,
        dueDate: new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10),
        updates: [
          {
            id: `up-${crypto.randomBytes(3).toString('hex')}`,
            stage: 'Requested',
            note: `Payment verified (${ref}) and licence agreement initiated.`,
            author: 'System',
            createdAt: todayIso(),
          },
        ],
        updatedAt: todayIso(),
      });
    }

    addNotification(user.id, 'Payment verified', `${title} — ₹${totalAmount.toLocaleString('en-IN')} (${ref})`, 'Payment', 'wallet');
    if (counterpartyId) {
      addNotification(counterpartyId, 'New verified order', `${user.name} booked ${title}. Pending release: ₹${baseAmount.toLocaleString('en-IN')}.`, 'Payment', 'tracking');
    }
    logUserActivity(
      user.id,
      user.name,
      user.email,
      'Completed Test Payment',
      'Payment',
      'payment',
      `Paid ₹${totalAmount.toLocaleString('en-IN')} via ${method} for ${title} (${ref}).`,
      itemId,
    );
    saveStore(store);

    res.status(201).json({
      transaction: txn,
      walletBalance: user.walletBalance,
    });
  });

  app.get('/api/wallet', requireAuth, (req: AuthedReq, res) => {
    const isAdmin = Boolean(req.session?.isAdmin);
    const uid = req.currentUser?.id;
    const txns = isAdmin
      ? store.transactions
      : store.transactions.filter((t) => t.userId === uid || t.counterpartyId === uid);
    res.json({
      walletBalance: req.currentUser?.walletBalance ?? 0,
      pendingBalance: req.currentUser?.pendingBalance ?? 0,
      transactions: txns,
      simulatedNotice: 'Simulated wallet for demonstration. Real payouts require an authorised financial provider.',
    });
  });

  app.post('/api/wallet/payout', requireAuth, (req: AuthedReq, res) => {
    const user = req.currentUser;
    if (!user) {
      res.status(400).json({ error: 'Only member wallets support payout simulation.' });
      return;
    }
    const amount = safeNumber(req.body?.amount, 100, user.walletBalance);
    if (amount <= 0 || amount > user.walletBalance) {
      res.status(400).json({ error: 'Enter a valid amount within your simulated balance.' });
      return;
    }
    user.walletBalance -= amount;
    const ref = `PH-PAY-${Date.now().toString().slice(-6)}`;
    const txn = {
      id: `txn-${crypto.randomBytes(4).toString('hex')}`,
      reference: ref,
      userId: user.id,
      userName: user.name,
      itemType: 'payout' as const,
      itemId: user.id,
      itemTitle: 'Simulated Wallet Withdrawal Request',
      baseAmount: amount,
      platformFee: 0,
      totalAmount: amount,
      method: 'Simulated Wallet' as const,
      maskedInstrument: safeString(req.body?.destination, 60) || 'Demo Bank Account',
      status: 'Pending' as const,
      createdAt: todayIso(),
    };
    store.transactions.unshift(txn);
    saveStore(store);
    res.json({ transaction: txn, walletBalance: user.walletBalance });
  });

  // --- TRACKING & SUBMISSIONS ---
  app.get('/api/tracking', requireAuth, (req: AuthedReq, res) => {
    const list = req.session?.isAdmin
      ? store.trackedProjects
      : store.trackedProjects.filter((p) => p.buyerId === req.currentUser!.id || p.developerId === req.currentUser!.id);
    res.json({ projects: list });
  });

  app.post('/api/tracking/:id/update', requireAuth, (req: AuthedReq, res) => {
    const project = store.trackedProjects.find((p) => p.id === req.params['id']);
    if (!project) {
      res.status(404).json({ error: 'Tracked project not found.' });
      return;
    }
    const uid = req.currentUser?.id;
    if (!req.session?.isAdmin && project.buyerId !== uid && project.developerId !== uid) {
      res.status(403).json({ error: 'You do not have permission to update this project.' });
      return;
    }
    const stage = safeString(req.body?.stage, 40) as TrackingStage;
    if (!(stage in TRACKING_PROGRESS)) {
      res.status(400).json({ error: 'Select a valid tracking stage.' });
      return;
    }
    const note = safeString(req.body?.note, 500) || `Project moved to ${stage}.`;
    project.stage = stage;
    project.progressPercent = TRACKING_PROGRESS[stage];
    project.updatedAt = todayIso();
    project.updates.push({
      id: `up-${crypto.randomBytes(3).toString('hex')}`,
      stage,
      note,
      author: req.currentUser?.name || 'Administrator',
      createdAt: todayIso(),
    });
    if (stage === 'Delivered' && project.developerId) {
      const devUser = store.users.find((u) => u.id === project.developerId);
      const relatedTxn = store.transactions.find(
        (t) => t.itemTitle === project.title && t.counterpartyId === project.developerId && t.status === 'Verified',
      );
      if (devUser && relatedTxn && devUser.pendingBalance >= relatedTxn.baseAmount) {
        devUser.pendingBalance -= relatedTxn.baseAmount;
        devUser.walletBalance += relatedTxn.baseAmount;
      }
    }
    saveStore(store);
    res.json({ project });
  });

  app.get('/api/submissions', requireAuth, (req: AuthedReq, res) => {
    const list = req.session?.isAdmin
      ? store.submissions
      : store.submissions.filter((s) => {
          const tracked = store.trackedProjects.find((t) => t.id === s.trackedProjectId);
          return s.submittedById === req.currentUser!.id || tracked?.buyerId === req.currentUser!.id;
        });
    res.json({ submissions: list });
  });

  app.post('/api/submissions', requireAuth, (req: AuthedReq, res) => {
    const user = req.currentUser;
    if (!user) {
      res.status(400).json({ error: 'Use a member account to upload project submissions.' });
      return;
    }
    const trackedProjectId = safeString(req.body?.trackedProjectId, 60);
    const tracked = store.trackedProjects.find((t) => t.id === trackedProjectId);
    const sourceCodeRef = safeString(req.body?.sourceCodeRef, 240);
    const demoVideoUrl = safeString(req.body?.demoVideoUrl, 300);
    if (!sourceCodeRef) {
      res.status(400).json({ error: 'Please provide a source code archive reference or repository URL.' });
      return;
    }
    if (!isSafeHttpUrl(demoVideoUrl)) {
      res.status(400).json({ error: 'Demo video link must start with http:// or https://.' });
      return;
    }
    const sub = {
      id: `psub-${crypto.randomBytes(3).toString('hex')}`,
      trackedProjectId: tracked?.id || 'trk-custom',
      projectTitle: tracked?.title || safeString(req.body?.projectTitle, 140) || 'Project Deliverable Pack',
      submittedById: user.id,
      submittedByName: user.name,
      sourceCodeRef,
      reportFileName: safeString(req.body?.reportFileName, 140) || 'Final_Report.pdf',
      documentationFileName: safeString(req.body?.documentationFileName, 140) || 'Documentation.pdf',
      screenshotFileNames: Array.isArray(req.body?.screenshotFileNames)
        ? req.body.screenshotFileNames.map((n: unknown) => safeString(n, 100)).filter(Boolean).slice(0, 6)
        : [],
      demoVideoUrl: demoVideoUrl || 'https://example.com/demo',
      notes: safeString(req.body?.notes, 600),
      uploadedFileIds: Array.isArray(req.body?.uploadedFileIds)
        ? req.body.uploadedFileIds.map((id: unknown) => safeString(id, 60)).filter(Boolean)
        : [],
      status: 'Submitted' as const,
      createdAt: todayIso(),
    };
    store.submissions.unshift(sub);
    if (tracked) {
      tracked.stage = 'Final Review';
      tracked.progressPercent = 85;
      tracked.updatedAt = todayIso();
      tracked.updates.push({
        id: `up-${crypto.randomBytes(3).toString('hex')}`,
        stage: 'Final Review',
        note: 'Final deliverables submitted for review.',
        author: user.name,
        createdAt: todayIso(),
      });
    }
    saveStore(store);
    res.status(201).json({ submission: sub });
  });

  // --- PROTECTED FILE UPLOADS ---
  app.post('/api/uploads', requireAuth, async (req: AuthedReq, res) => {
    const ownerId = req.currentUser?.id || 'usr-admin-root';
    const originalName = path.basename(safeString(req.body?.fileName, 120));
    const mimeType = safeString(req.body?.mimeType, 100) || 'application/octet-stream';
    const purpose = (['resume', 'submission', 'document'].includes(req.body?.purpose)
      ? req.body.purpose
      : 'document') as 'resume' | 'submission' | 'document';
    const base64Data = safeString(req.body?.base64Data, 3_000_000);

    const ext = path.extname(originalName).toLowerCase();
    if (!originalName || !ALLOWED_UPLOAD_EXTS.has(ext) || !ALLOWED_MIME_TYPES.has(mimeType)) {
      res.status(400).json({ error: 'Unsupported file type. Allowed: PDF, PNG, JPG, ZIP, TXT, CSV, DOC, DOCX, MD, JSON.' });
      return;
    }

    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length > 2 * 1024 * 1024) {
      res.status(400).json({ error: 'File exceeds the 2 MB prototype upload limit.' });
      return;
    }

    const id = `file-${crypto.randomBytes(6).toString('hex')}`;
    const storedName = `${id}${ext}`;
    const resolvedPath = path.resolve(UPLOADS_DIR, storedName);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }

    const uploadedToSupabase = isSupabaseConfigured()
      ? await uploadFileToSupabaseStorage(`${ownerId}/${storedName}`, buffer, mimeType)
      : false;

    if (!uploadedToSupabase) {
      try {
        ensureDirs();
        fs.writeFileSync(resolvedPath, buffer);
      } catch {
        // Metadata still saved cleanly if disk is read-only
      }
    }

    const meta = {
      id,
      ownerId,
      originalName,
      mimeType,
      sizeBytes: buffer.length,
      purpose,
      createdAt: todayIso(),
    };
    store.uploads.unshift(meta);
    saveStore(store);
    res.status(201).json({ file: meta });
  });

  app.get('/api/uploads/:id', requireAuth, async (req: AuthedReq, res) => {
    const meta = store.uploads.find((f) => f.id === req.params['id']);
    if (!meta) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    if (!req.session?.isAdmin && meta.ownerId !== req.currentUser?.id) {
      res.status(403).json({ error: 'You do not have permission to download this protected file.' });
      return;
    }
    const ext = path.extname(meta.originalName).toLowerCase();
    const storedName = `${meta.id}${ext}`;

    if (isSupabaseConfigured()) {
      const remoteBuf = await downloadFileFromSupabaseStorage(`${meta.ownerId}/${storedName}`);
      if (remoteBuf) {
        res.setHeader('Content-Type', meta.mimeType);
        res.setHeader('Content-Disposition', `attachment; filename="${meta.originalName.replace(/"/g, '')}"`);
        res.send(remoteBuf);
        return;
      }
    }

    const resolvedPath = path.resolve(UPLOADS_DIR, storedName);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'File content is unavailable.' });
      return;
    }
    res.setHeader('Content-Type', meta.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${meta.originalName.replace(/"/g, '')}"`);
    res.sendFile(resolvedPath);
  });

  // --- REVIEWS ---
  app.get('/api/reviews', optionalAuth, (req: AuthedReq, res) => {
    const includeAll = Boolean(req.session?.isAdmin);
    const list = includeAll ? store.reviews : store.reviews.filter((r) => r.status === 'Published');
    res.json({ reviews: list });
  });

  app.post('/api/reviews', requireAuth, (req: AuthedReq, res) => {
    const user = req.currentUser;
    if (!user) {
      res.status(400).json({ error: 'Use a member account to post reviews.' });
      return;
    }
    const rating = safeNumber(req.body?.rating, 1, 5);
    const targetType = (['project', 'developer', 'platform'].includes(req.body?.targetType)
      ? req.body.targetType
      : 'project') as 'project' | 'developer' | 'platform';
    const targetId = safeString(req.body?.targetId, 80) || 'platform';
    const targetTitle = safeString(req.body?.targetTitle, 140) || 'ProjectHub Platform';
    const title = safeString(req.body?.title, 120);
    const comment = safeString(req.body?.comment, 800);
    if (!title || !comment) {
      res.status(400).json({ error: 'Please include both a review headline and your written feedback.' });
      return;
    }
    const review = {
      id: `rev-${crypto.randomBytes(3).toString('hex')}`,
      targetType,
      targetId,
      targetTitle,
      authorId: user.id,
      authorName: user.name,
      authorRole: user.roles[0] || 'Student',
      rating,
      title,
      comment,
      status: 'Published' as const,
      createdAt: todayIso(),
    };
    store.reviews.unshift(review);
    if (targetType === 'project') {
      const prj = store.projects.find((p) => p.id === targetId);
      if (prj) {
        const prjRevs = store.reviews.filter((r) => r.targetType === 'project' && r.targetId === prj.id && r.status === 'Published');
        prj.reviewCount = prjRevs.length;
        prj.rating = Number((prjRevs.reduce((s, r) => s + r.rating, 0) / prjRevs.length).toFixed(1));
      }
    }
    saveStore(store);
    res.status(201).json({ review });
  });

  // --- NOTIFICATIONS & MESSAGES ---
  app.get('/api/messages', requireAuth, (req: AuthedReq, res) => {
    const uid = req.currentUser?.id || 'usr-admin-root';
    const isAdmin = Boolean(req.session?.isAdmin);
    const notifications = isAdmin
      ? store.notifications.slice(0, 40)
      : store.notifications.filter((n) => n.userId === uid);
    const messages = isAdmin
      ? store.messages
      : store.messages.filter((m) => m.fromUserId === uid || m.toUserId === uid);
    const contacts = store.users
      .filter((u) => u.id !== uid)
      .map((u) => ({ id: u.id, name: u.name, college: u.college, role: u.roles[0] }));
    res.json({ notifications, messages, contacts });
  });

  app.post('/api/notifications/read-all', requireAuth, (req: AuthedReq, res) => {
    const uid = req.currentUser?.id || 'usr-admin-root';
    for (const n of store.notifications) {
      if (req.session?.isAdmin || n.userId === uid) {
        n.read = true;
      }
    }
    saveStore(store);
    res.json({ ok: true });
  });

  app.post('/api/messages', requireAuth, (req: AuthedReq, res) => {
    const fromId = req.currentUser?.id || 'usr-admin-root';
    const fromName = req.currentUser?.name || 'ProjectHub Administrator';
    const toUserId = safeString(req.body?.toUserId, 60);
    const target = store.users.find((u) => u.id === toUserId);
    const body = safeString(req.body?.body, 1000);
    const threadTitle = safeString(req.body?.threadTitle, 120) || 'Direct message';
    if (!target || !body) {
      res.status(400).json({ error: 'Select a recipient and enter a message.' });
      return;
    }
    const pairKey = [fromId, target.id].sort().join('-');
    const msg = {
      id: `msg-${crypto.randomBytes(4).toString('hex')}`,
      threadId: `thr-${pairKey}`,
      threadTitle,
      fromUserId: fromId,
      fromUserName: fromName,
      toUserId: target.id,
      toUserName: target.name,
      body,
      createdAt: nowStamp(),
    };
    store.messages.push(msg);
    addNotification(target.id, `Message from ${fromName}`, body.slice(0, 90), 'System', 'messages');
    saveStore(store);
    res.status(201).json({ message: msg });
  });

  // --- SUPPORT, FEEDBACK, COMPLAINTS & DISPUTES ---
  app.get('/api/support', optionalAuth, (req: AuthedReq, res) => {
    if (req.session?.isAdmin) {
      res.json({ tickets: store.tickets });
      return;
    }
    if (req.currentUser) {
      res.json({ tickets: store.tickets.filter((t) => t.userId === req.currentUser!.id) });
      return;
    }
    res.json({ tickets: [] });
  });

  app.post('/api/support', optionalAuth, (req: AuthedReq, res) => {
    const name = safeString(req.body?.name, 100) || req.currentUser?.name || '';
    const email = safeString(req.body?.email, 160) || req.currentUser?.email || '';
    const type = (['Help', 'Feedback', 'Complaint', 'Refund Request'].includes(req.body?.type)
      ? req.body.type
      : 'Help') as 'Help' | 'Feedback' | 'Complaint' | 'Refund Request';
    const subject = safeString(req.body?.subject, 140);
    const message = safeString(req.body?.message, 1200);
    if (!name || !email.includes('@') || !subject || !message) {
      res.status(400).json({ error: 'Please complete your name, valid email, subject, and message.' });
      return;
    }
    const ticket = {
      id: `tkt-${crypto.randomBytes(3).toString('hex')}`,
      userId: req.currentUser?.id,
      name,
      email,
      type,
      subject,
      relatedRef: safeString(req.body?.relatedRef, 60) || undefined,
      message,
      status: 'Open' as const,
      createdAt: todayIso(),
    };
    store.tickets.unshift(ticket);
    saveStore(store);
    res.status(201).json({ ticket });
  });

  // --- DASHBOARD SUMMARY ---
  app.get('/api/dashboard', requireAuth, (req: AuthedReq, res) => {
    const uid = req.currentUser?.id;
    const isAdmin = Boolean(req.session?.isAdmin);
    const myNotifications = isAdmin
      ? store.notifications.slice(0, 6)
      : store.notifications.filter((n) => n.userId === uid).slice(0, 6);
    const myTracked = isAdmin
      ? store.trackedProjects
      : store.trackedProjects.filter((t) => t.buyerId === uid || t.developerId === uid);
    const myTransactions = isAdmin
      ? store.transactions
      : store.transactions.filter((t) => t.userId === uid || t.counterpartyId === uid);
    const myFunding = isAdmin
      ? store.funding
      : store.funding.filter((f) => f.applicantId === uid);
    const myApplications = isAdmin
      ? store.applications
      : store.applications.filter((a) => a.applicantId === uid);
    const myIdeaSubmissions = isAdmin
      ? store.ideaSubmissions
      : store.ideaSubmissions.filter((s) => s.ownerId === uid);
    const myTeams = isAdmin
      ? store.teams
      : store.teams.filter((t) => t.ownerId === uid || t.members.some((m) => m.userId === uid));

    res.json({
      featuredProjects: store.projects.filter((p) => p.featured && p.status === 'Active').slice(0, 4),
      recentProjects: store.projects.filter((p) => p.status === 'Active').slice(-3),
      notifications: myNotifications,
      trackedProjects: myTracked,
      transactions: myTransactions.slice(0, 5),
      counts: {
        activeProjects: myTracked.length,
        unreadNotifications: myNotifications.filter((n) => !n.read).length,
        applications: myApplications.length,
        fundingProposals: myFunding.length,
        ideaSubmissions: myIdeaSubmissions.length,
        teams: myTeams.length,
      },
      siteContent: store.siteContent,
    });
  });

  // --- ADMIN CONSOLE ---
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const grossVolume = store.transactions
      .filter((t) => t.status === 'Verified' && t.itemType !== 'refund')
      .reduce((acc, t) => acc + t.totalAmount, 0);
    const platformRevenue = store.transactions
      .filter((t) => t.status === 'Verified')
      .reduce((acc, t) => acc + t.platformFee, 0);
    const grantsApproved = store.funding
      .filter((f) => f.status === 'Approved')
      .reduce((acc, f) => acc + f.requestedAmount, 0);

    const categoryCounts: Record<string, number> = {};
    for (const p of store.projects) {
      categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
    }

    res.json({
      analytics: {
        totalUsers: store.users.length,
        activeListings: store.projects.filter((p) => p.status === 'Active').length,
        grossVolume,
        platformRevenue,
        grantsApproved,
        openTickets: store.tickets.filter((t) => t.status !== 'Resolved').length,
        pendingIdeas: store.ideaSubmissions.filter((i) => i.status === 'Submitted' || i.status === 'Under Review').length,
        categoryCounts,
      },
      users: store.users.map((u) => sanitizeUser(u, true)),
      projects: store.projects,
      ideaSubmissions: store.ideaSubmissions,
      teams: store.teams,
      jobs: store.jobs,
      funding: store.funding,
      transactions: store.transactions,
      tickets: store.tickets,
      reviews: store.reviews,
      activityLogs: (store.activityLogs || []).slice(0, 100),
      siteContent: store.siteContent,
    });
  });

  app.post('/api/admin/ideas/:id/offer', requireAdmin, (req, res) => {
    const item = store.ideaSubmissions.find((s) => s.id === req.params['id']);
    if (!item) {
      res.status(404).json({ error: 'Idea submission not found.' });
      return;
    }
    const status = safeString(req.body?.status, 30) as 'Under Review' | 'Offer Made' | 'Declined';
    const offer = safeNumber(req.body?.adminOffer, 0, 500000);
    const notes = safeString(req.body?.adminNotes, 500);
    if (status === 'Offer Made' && offer > 0) {
      item.status = 'Offer Made';
      item.adminOffer = offer;
    } else if (status === 'Declined') {
      item.status = 'Declined';
    } else {
      item.status = 'Under Review';
    }
    if (notes) item.adminNotes = notes;
    addNotification(item.ownerId, `Idea update: ${item.status}`, `${item.title}${item.adminOffer ? ` — Offer ₹${item.adminOffer.toLocaleString('en-IN')}` : ''}`, 'Project', 'sell-ideas');
    saveStore(store);
    res.json({ submission: item });
  });

  app.post('/api/admin/funding/:id/review', requireAdmin, (req, res) => {
    const item = store.funding.find((f) => f.id === req.params['id']);
    if (!item) {
      res.status(404).json({ error: 'Funding application not found.' });
      return;
    }
    const nextStatus = safeString(req.body?.status, 30) as
      | 'Under Review'
      | 'Approved'
      | 'Changes Requested'
      | 'Declined';
    if (!['Under Review', 'Approved', 'Changes Requested', 'Declined'].includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const wasApproved = item.status === 'Approved';
    item.status = nextStatus;
    item.reviewerNote = safeString(req.body?.reviewerNote, 500) || item.reviewerNote;
    if (nextStatus === 'Approved' && !wasApproved) {
      const applicant = store.users.find((u) => u.id === item.applicantId);
      if (applicant) applicant.walletBalance += item.requestedAmount;
      store.transactions.unshift({
        id: `txn-${crypto.randomBytes(4).toString('hex')}`,
        reference: `PH-GRT-${Date.now().toString().slice(-6)}`,
        userId: item.applicantId,
        userName: item.applicantName,
        counterpartyName: 'ProjectHub Grant Pool',
        itemType: 'grant',
        itemId: item.id,
        itemTitle: `${item.projectTitle} (${item.fundingType})`,
        baseAmount: item.requestedAmount,
        platformFee: 0,
        totalAmount: item.requestedAmount,
        method: 'Platform Grant',
        maskedInstrument: `Grant Award #${item.id.toUpperCase()}`,
        status: 'Verified',
        createdAt: todayIso(),
      });
    }
    addNotification(item.applicantId, `Grant proposal: ${nextStatus}`, item.projectTitle, 'Funding', 'funding');
    saveStore(store);
    res.json({ application: item });
  });

  app.post('/api/admin/transactions/:id/refund', requireAdmin, (req, res) => {
    const txn = store.transactions.find((t) => t.id === req.params['id']);
    if (!txn) {
      res.status(404).json({ error: 'Transaction not found.' });
      return;
    }
    if (txn.status === 'Refunded') {
      res.status(400).json({ error: 'This transaction has already been refunded.' });
      return;
    }
    txn.status = 'Refunded';
    const buyer = store.users.find((u) => u.id === txn.userId);
    if (buyer) buyer.walletBalance += txn.totalAmount;
    store.transactions.unshift({
      id: `txn-${crypto.randomBytes(4).toString('hex')}`,
      reference: `PH-RFD-${Date.now().toString().slice(-6)}`,
      userId: txn.userId,
      userName: txn.userName,
      counterpartyName: 'ProjectHub Dispute Desk',
      itemType: 'refund',
      itemId: txn.id,
      itemTitle: `Refund: ${txn.itemTitle}`,
      baseAmount: txn.totalAmount,
      platformFee: 0,
      totalAmount: txn.totalAmount,
      method: 'Simulated Wallet',
      maskedInstrument: `Original ref ${txn.reference}`,
      status: 'Verified',
      createdAt: todayIso(),
    });
    addNotification(txn.userId, 'Refund credited', `₹${txn.totalAmount.toLocaleString('en-IN')} returned to your simulated wallet.`, 'Payment', 'wallet');
    saveStore(store);
    res.json({ transaction: txn });
  });

  app.post('/api/admin/projects/:id/status', requireAdmin, (req, res) => {
    const prj = store.projects.find((p) => p.id === req.params['id']);
    if (!prj) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    const status = safeString(req.body?.status, 30) as 'Active' | 'Pending Review' | 'Archived';
    if (!['Active', 'Pending Review', 'Archived'].includes(status)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    prj.status = status;
    saveStore(store);
    res.json({ project: prj });
  });

  app.post('/api/admin/reviews/:id/moderate', requireAdmin, (req, res) => {
    const rev = store.reviews.find((r) => r.id === req.params['id']);
    if (!rev) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    const status = safeString(req.body?.status, 30) as 'Published' | 'Flagged' | 'Hidden';
    if (!['Published', 'Flagged', 'Hidden'].includes(status)) {
      res.status(400).json({ error: 'Invalid moderation status.' });
      return;
    }
    rev.status = status;
    saveStore(store);
    res.json({ review: rev });
  });

  app.post('/api/admin/tickets/:id/resolve', requireAdmin, (req, res) => {
    const ticket = store.tickets.find((t) => t.id === req.params['id']);
    if (!ticket) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    ticket.status = 'Resolved';
    ticket.adminReply = safeString(req.body?.adminReply, 600) || 'Resolved by ProjectHub Support.';
    if (ticket.userId) {
      addNotification(ticket.userId, `Ticket resolved: ${ticket.subject}`, ticket.adminReply, 'System', 'support');
    }
    saveStore(store);
    res.json({ ticket });
  });

  app.patch('/api/admin/content', requireAdmin, (req, res) => {
    if (typeof req.body?.announcementBanner === 'string') {
      store.siteContent.announcementBanner = safeString(req.body.announcementBanner, 260);
    }
    if (typeof req.body?.academicIntegrityNotice === 'string') {
      store.siteContent.academicIntegrityNotice = safeString(req.body.academicIntegrityNotice, 360);
    }
    if (typeof req.body?.heroSubheadline === 'string') {
      store.siteContent.heroSubheadline = safeString(req.body.heroSubheadline, 360);
    }
    saveStore(store);
    res.json({ siteContent: store.siteContent });
  });

  // --- USER ACTIVITY TRACKING ---
  app.post('/api/activity/track', requireAuth, (req: AuthedReq, res) => {
    const action = safeString(req.body?.action, 80) || 'Viewed Page';
    const page = safeString(req.body?.page, 40) || 'dashboard';
    const details = safeString(req.body?.details, 300) || `Visited ${page}`;
    const targetId = safeString(req.body?.targetId, 80) || undefined;
    const rawCat = safeString(req.body?.category, 20);
    const validCats: UserActivityLog['category'][] = [
      'Auth', 'Project', 'Proof', 'Payment', 'Team', 'Job', 'Funding', 'Tracking', 'Support', 'Admin',
    ];
    const category = (validCats.includes(rawCat as UserActivityLog['category']) ? rawCat : 'Project') as UserActivityLog['category'];
    const uid = req.currentUser?.id || 'usr-admin-root';
    const uname = req.currentUser?.name || 'ProjectHub Administrator';
    const uemail = req.currentUser?.email || store.adminCredential?.email;
    logUserActivity(uid, uname, uemail, action, category, page, details, targetId);
    saveStore(store);
    res.status(201).json({ ok: true });
  });

  app.get('/api/activity/me', requireAuth, (req: AuthedReq, res) => {
    const uid = req.currentUser?.id || 'usr-admin-root';
    const logs = (store.activityLogs || []).filter((l) => l.userId === uid).slice(0, 60);
    res.json({ logs });
  });

  app.get('/api/admin/activity', requireAdmin, (req, res) => {
    const userId = safeString(req.query['userId'], 80);
    const category = safeString(req.query['category'], 30);
    let logs = store.activityLogs || [];
    if (userId && userId !== 'All') logs = logs.filter((l) => l.userId === userId);
    if (category && category !== 'All') logs = logs.filter((l) => l.category === category);
    res.json({ logs: logs.slice(0, 200) });
  });

  // Catch-all for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // --- VITE / STATIC FRONTEND ---
  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ProjectHub server listening on http://localhost:${PORT}`);
    void hydrateFromSupabase();
  });
}

startServer().catch((err) => {
  console.error('Failed to start ProjectHub server:', err);
  process.exit(1);
});
