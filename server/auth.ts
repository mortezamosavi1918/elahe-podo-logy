import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

export interface AdminCredentialRecord {
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

interface SessionRecord {
  tokenHash: string;
  email: string;
  expiresAt: number;
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const activeSessions = new Map<string, SessionRecord>();

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const resolvedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, resolvedSalt, 64).toString('hex');
  return { hash: derived, salt: resolvedSalt };
}

export function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function safeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function getEnvAdminConfig(): { email: string; passcode: string } | null {
  const passcode = (process.env.ADMIN_PASSCODE || '').trim();
  if (!passcode) return null;
  const email = (process.env.ADMIN_EMAIL || 'admin@saadatmandi-clinic.ir').trim().toLowerCase();
  return { email, passcode };
}

export function issueSessionToken(email: string): string {
  const now = Date.now();
  for (const [key, session] of activeSessions.entries()) {
    if (session.expiresAt <= now) {
      activeSessions.delete(key);
    }
  }
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  activeSessions.set(tokenHash, {
    tokenHash,
    email,
    expiresAt: now + SESSION_TTL_MS,
  });
  return rawToken;
}

export function revokeSessionToken(rawToken: string): void {
  const tokenHash = hashToken(rawToken);
  activeSessions.delete(tokenHash);
}

export function verifySessionToken(rawToken: string): SessionRecord | null {
  if (!rawToken) return null;
  const tokenHash = hashToken(rawToken);
  const record = activeSessions.get(tokenHash);
  if (!record) return null;
  if (record.expiresAt <= Date.now()) {
    activeSessions.delete(tokenHash);
    return null;
  }
  return record;
}

export function extractBearerToken(req: Request): string {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

export function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({
      error: 'احراز هویت مدیر معتبر نیست یا نشست شما منقضی شده است.',
    });
    return;
  }
  (req as Request & { adminEmail?: string }).adminEmail = session.email;
  next();
}
