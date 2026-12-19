import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db.ts';
import {
  clearSessionCookie,
  mapUserRow,
  requireAuth,
  setSessionCookie,
  type AuthedRequest,
} from '../middleware/auth.ts';
import {
  generateId,
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  sanitizeEmail,
  sanitizeText,
  verifyPassword,
} from '../utils/security.ts';

const router = Router();
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(80),
  email: z.string().trim().email('Please enter a valid email address.').max(120),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128),
  academicLevel: z
    .enum(['High School', 'Undergraduate', 'Postgraduate', 'Self-Learner'])
    .optional()
    .default('Undergraduate'),
  institution: z.string().trim().max(120).optional().default(''),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(120),
  password: z.string().min(1, 'Password is required.').max(128),
});

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(80),
  academicLevel: z.enum(['High School', 'Undergraduate', 'Postgraduate', 'Self-Learner']),
  institution: z.string().trim().max(120).default(''),
  studyGoal: z.string().trim().max(240).default(''),
  targetSubjects: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(128),
});

function createSession(userId: string): string {
  const db = getDb();
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000).toISOString();

  db.prepare(
    'INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)'
  ).run(generateId('sess'), userId, tokenHash, expiresAt);

  return rawToken;
}

router.post('/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
    return;
  }

  const db = getDb();
  const email = sanitizeEmail(parsed.data.email);
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists. Please sign in instead.' });
    return;
  }

  const userId = generateId('usr');
  const passwordHash = hashPassword(parsed.data.password);

  try {
    db.prepare(
      `INSERT INTO users (id, full_name, email, password_hash, academic_level, institution, target_subjects, study_goal)
       VALUES (?, ?, ?, ?, ?, ?, '[]', '')`
    ).run(
      userId,
      sanitizeText(parsed.data.fullName, 80),
      email,
      passwordHash,
      parsed.data.academicLevel,
      sanitizeText(parsed.data.institution, 120)
    );

    const token = createSession(userId);
    setSessionCookie(res, token, SESSION_MAX_AGE_SECONDS);

    const userRow = db
      .prepare(
        `SELECT id, full_name, email, academic_level, institution, target_subjects, study_goal, created_at
         FROM users WHERE id = ?`
      )
      .get(userId);

    res.status(201).json({
      user: userRow ? mapUserRow(userRow) : null,
      token,
    });
  } catch {
    res.status(500).json({ error: 'Could not create account. Please try again.' });
  }
});

router.post('/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid login credentials.' });
    return;
  }

  const db = getDb();
  const email = sanitizeEmail(parsed.data.email);
  const row = db
    .prepare(
      `SELECT id, full_name, email, password_hash, academic_level, institution, target_subjects, study_goal, created_at
       FROM users WHERE email = ?`
    )
    .get(email);

  if (!row || !verifyPassword(parsed.data.password, String(row.password_hash))) {
    res.status(401).json({ error: 'Incorrect email or password.' });
    return;
  }

  const userId = String(row.id);
  const token = createSession(userId);
  setSessionCookie(res, token, SESSION_MAX_AGE_SECONDS);

  res.json({
    user: mapUserRow(row),
    token,
  });
});

router.post('/logout', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  if (req.sessionId) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(req.sessionId);
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.get('/session', (req, res) => {
  const authHeader = req.headers.authorization;
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const cookieToken = req.cookies?.aisla_session as string | undefined;
  const rawToken = bearer || cookieToken || null;

  if (!rawToken) {
    res.json({ authenticated: false, user: null });
    return;
  }

  const db = getDb();
  const tokenHash = hashSessionToken(rawToken);
  const row = db
    .prepare(
      `SELECT s.id AS session_id, s.expires_at,
              u.id, u.full_name, u.email, u.academic_level, u.institution,
              u.target_subjects, u.study_goal, u.created_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash);

  if (!row || !Number.isFinite(Date.parse(String(row.expires_at))) || Date.parse(String(row.expires_at)) < Date.now()) {
    res.json({ authenticated: false, user: null });
    return;
  }

  res.json({ authenticated: true, user: mapUserRow(row) });
});

router.get('/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: req.user });
});

router.put('/profile', requireAuth, (req: AuthedRequest, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile data.' });
    return;
  }

  const db = getDb();
  const userId = req.user!.id;
  const subjects = Array.from(
    new Set(parsed.data.targetSubjects.map((s) => sanitizeText(s, 40)).filter(Boolean))
  );

  db.prepare(
    `UPDATE users
     SET full_name = ?, academic_level = ?, institution = ?, study_goal = ?,
         target_subjects = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    sanitizeText(parsed.data.fullName, 80),
    parsed.data.academicLevel,
    sanitizeText(parsed.data.institution, 120),
    sanitizeText(parsed.data.studyGoal, 240),
    JSON.stringify(subjects),
    userId
  );

  const updated = db
    .prepare(
      `SELECT id, full_name, email, academic_level, institution, target_subjects, study_goal, created_at
       FROM users WHERE id = ?`
    )
    .get(userId);

  res.json({ user: updated ? mapUserRow(updated) : null });
});

router.put('/password', requireAuth, (req: AuthedRequest, res) => {
  const parsed = passwordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password input.' });
    return;
  }

  const db = getDb();
  const userId = req.user!.id;
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId);
  if (!row || !verifyPassword(parsed.data.currentPassword, String(row.password_hash))) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }

  const nextHash = hashPassword(parsed.data.newPassword);
  db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(
    nextHash,
    userId
  );

  // Invalidate other sessions while preserving the current one
  if (req.sessionId) {
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND id != ?').run(userId, req.sessionId);
  }

  res.json({ ok: true });
});

export default router;
