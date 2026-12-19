import type { NextFunction, Request, Response } from 'express';
import { getDb } from '../db.ts';
import { hashSessionToken } from '../utils/security.ts';

export const SESSION_COOKIE_NAME = 'aisla_session';

export interface AuthenticatedUser {
  id: string;
  fullName: string;
  email: string;
  academicLevel: string;
  institution: string;
  targetSubjects: string[];
  studyGoal: string;
  createdAt: string;
}

export interface AuthedRequest extends Request {
  user?: AuthenticatedUser;
  sessionId?: string;
}

function parseBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
}

function verifyCsrfForCookieMutation(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  const requestedWith = req.headers['x-requested-with'];
  if (requestedWith === 'XMLHttpRequest') {
    return true;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) ?? req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      return originHost === host;
    } catch {
      return false;
    }
  }
  return false;
}

export function setSessionCookie(res: Response, rawToken: string, maxAgeSeconds: number): void {
  const cookieValue = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    `Max-Age=${maxAgeSeconds}`,
    'Path=/',
    'HttpOnly',
    'Secure',
    'SameSite=None',
    'Partitioned',
  ].join('; ');
  res.setHeader('Set-Cookie', cookieValue);
}

export function clearSessionCookie(res: Response): void {
  const cookieValue = [
    `${SESSION_COOKIE_NAME}=`,
    'Max-Age=0',
    'Path=/',
    'HttpOnly',
    'Secure',
    'SameSite=None',
    'Partitioned',
  ].join('; ');
  res.setHeader('Set-Cookie', cookieValue);
}

export function mapUserRow(row: Record<string, unknown>): AuthenticatedUser {
  let targetSubjects: string[] = [];
  if (typeof row.target_subjects === 'string') {
    try {
      const parsed = JSON.parse(row.target_subjects);
      if (Array.isArray(parsed)) {
        targetSubjects = parsed.filter((item): item is string => typeof item === 'string');
      }
    } catch {
      targetSubjects = [];
    }
  }

  return {
    id: String(row.id),
    fullName: String(row.full_name),
    email: String(row.email),
    academicLevel: String(row.academic_level || 'Undergraduate'),
    institution: String(row.institution || ''),
    targetSubjects,
    studyGoal: String(row.study_goal || ''),
    createdAt: String(row.created_at),
  };
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const bearer = parseBearerToken(req);
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const usingCookie = !bearer && Boolean(cookieToken);
  const rawToken = bearer || cookieToken || null;

  if (!rawToken) {
    res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
    return;
  }

  if (usingCookie && !verifyCsrfForCookieMutation(req)) {
    res.status(403).json({ error: 'Invalid request origin.' });
    return;
  }

  const tokenHash = hashSessionToken(rawToken);
  const db = getDb();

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

  if (!row) {
    res.status(401).json({ error: 'Your session has expired or is invalid. Please sign in again.' });
    return;
  }

  const expiresAt = Date.parse(String(row.expires_at));
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(String(row.session_id));
    clearSessionCookie(res);
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    return;
  }

  req.sessionId = String(row.session_id);
  req.user = mapUserRow(row);
  next();
}
