import { createHash } from 'node:crypto';
import { RevokedSession } from '../models/RevokedSession.js';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

function tokenDigest(token) { return createHash('sha256').update(token).digest('hex'); }

export async function revokeSession(req) {
  const token = extractBearerToken(req);
  if (!token) return;
  let payload;
  try { payload = jwt.verify(token, env.JWT_SECRET); } catch { return; }
  if (!payload.exp) return;
  await RevokedSession.updateOne({_id:tokenDigest(token)},{$setOnInsert:{expiresAt:new Date(payload.exp*1000)}},{upsert:true});
}

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

export async function authenticateOptional(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      req.user = null;
      return next();
    }
    const payload = jwt.verify(token, env.JWT_SECRET);
    if (await RevokedSession.exists({_id: tokenDigest(token)})) { req.user=null; return next(); }
    const user = await User.findById(payload.sub);
    req.user = user
      ? {
          id: String(user._id),
          role: user.role,
          doc: user,
        }
      : null;
    return next();
  } catch {
    req.user = null;
    return next();
  }
}

export async function requireAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return next(new AppError('Authentication required. Please sign in.', 401, 'UNAUTHORIZED'));
    }
    let payload;
    try {
      payload = jwt.verify(token, env.JWT_SECRET);
    } catch {
      return next(new AppError('Session expired or invalid. Please sign in again.', 401, 'INVALID_TOKEN'));
    }

    if (await RevokedSession.exists({_id:tokenDigest(token)})) return next(new AppError('Session signed out. Please sign in again.',401,'INVALID_TOKEN'));
    const user = await User.findById(payload.sub);
    if (!user) {
      return next(new AppError('Account no longer exists. Please sign in again.', 401, 'UNAUTHORIZED'));
    }

    req.user = {
      id: String(user._id),
      role: user.role,
      doc: user,
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required. Please sign in.', 401, 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied: your role (${req.user.role}) does not have permission for this action.`,
          403,
          'FORBIDDEN'
        )
      );
    }
    return next();
  };
}
