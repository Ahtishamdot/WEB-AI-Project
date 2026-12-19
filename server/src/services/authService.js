import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ACADEMIC_DIVISIONS, User } from '../models/User.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

export function signToken(user) {
  if (!env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured.');
  }
  return jwt.sign({ sub: String(user._id), role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN, jwtid: randomUUID(),
  });
}

function validateNonBlank(value, label) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(`${label} is required.`, 400, 'VALIDATION_ERROR');
  }
  return value.trim();
}

function validateEmail(rawEmail) {
  const email = normalizeEmail(rawEmail);
  if (!email || !EMAIL_REGEX.test(email)) {
    throw new AppError('Please enter a valid email address.', 400, 'INVALID_EMAIL');
  }
  return email;
}

function validatePassword(rawPassword) {
  if (typeof rawPassword !== 'string' || !rawPassword.trim()) {
    throw new AppError('Password is required.', 400, 'INVALID_PASSWORD');
  }
  return rawPassword;
}

export async function registerParticipant(payload) {
  if (payload.role && payload.role !== 'participant') {
    throw new AppError('Public registration creates participants only.', 403, 'FORBIDDEN_ROLE');
  }

  const name = validateNonBlank(payload.name, 'Name');
  const email = validateEmail(payload.email);
  const password = validatePassword(payload.password);
  const university = validateNonBlank(payload.university, 'University');

  if (!ACADEMIC_DIVISIONS.includes(payload.academicDivision)) {
    throw new AppError('Academic Division must be A, B, or C.', 400, 'INVALID_DIVISION');
  }

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email address already exists.', 409, 'DUPLICATE_EMAIL');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: 'participant',
    university,
    academicDivision: payload.academicDivision,
  });

  const token = signToken(user);
  return { token, user: user.toPublicProfile() };
}

export async function signIn({ email: rawEmail, password }) {
  const email = normalizeEmail(rawEmail);
  if (!email || typeof password !== 'string' || !password) {
    throw new AppError('Email and Password are required.', 400, 'MISSING_CREDENTIALS');
  }

  const user = await User.findOne({ email });
  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const matched = await bcrypt.compare(password, user.passwordHash);
  if (!matched) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const token = signToken(user);
  return { token, user: user.toPublicProfile() };
}

export async function createStaffUser(payload) {
  const allowedRoles = ['organizer', 'judge'];
  if (!allowedRoles.includes(payload.role)) {
    throw new AppError('Administrators may create organizer and judge accounts only.', 400, 'INVALID_STAFF_ROLE');
  }

  const name = validateNonBlank(payload.name, 'Name');
  const email = validateEmail(payload.email);
  const password = validatePassword(payload.password);

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email address already exists.', 409, 'DUPLICATE_EMAIL');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: payload.role,
  });

  return user.toPublicProfile();
}

export async function updateParticipantProfile(userId, payload) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User account not found.', 404, 'USER_NOT_FOUND');
  }
  if (user.role !== 'participant') {
    throw new AppError('Only participants can update name and university on My Profile.', 403, 'FORBIDDEN');
  }

  if (payload.email !== undefined && normalizeEmail(payload.email) !== user.email) {
    throw new AppError('Email cannot be changed. Only name and university may be updated.', 400, 'IMMUTABLE_FIELD');
  }
  if (payload.academicDivision !== undefined && payload.academicDivision !== user.academicDivision) {
    throw new AppError(
      'Academic Division cannot be changed. Only name and university may be updated.',
      400,
      'IMMUTABLE_FIELD'
    );
  }
  if (payload.role !== undefined && payload.role !== user.role) {
    throw new AppError('Role cannot be changed. Only name and university may be updated.', 400, 'IMMUTABLE_FIELD');
  }
  if (payload.password !== undefined) {
    throw new AppError('Password cannot be changed here. Only name and university may be updated.', 400, 'IMMUTABLE_FIELD');
  }

  const name = validateNonBlank(payload.name, 'Name');
  const university = validateNonBlank(payload.university, 'University');

  user.name = name;
  user.university = university;
  await user.save();
  return user.toPublicProfile();
}

export async function getUserTotalsByRole() {
  const rows = await User.aggregate([
    { $group: { _id: '$role', count: { $sum: 1 } } },
  ]);
  const totals = {
    participant: 0,
    organizer: 0,
    judge: 0,
    admin: 0,
    total: 0,
  };
  for (const row of rows) {
    if (row._id in totals) {
      totals[row._id] = row.count;
      totals.total += row.count;
    }
  }
  return totals;
}

export async function listUsers({ search = '', role = 'all' } = {}) {
  const trimmedSearch = typeof search === 'string' ? search.trim().toLowerCase() : '';
  const query = {};
  if (role && role !== 'all') {
    query.role = role;
  }

  const docs = await User.find(query).sort({ createdAt: -1, name: 1 });
  const filtered = trimmedSearch
    ? docs.filter(
        (u) =>
          u.name.toLowerCase().includes(trimmedSearch) ||
          u.email.toLowerCase().includes(trimmedSearch)
      )
    : docs;

  return {
    totalMatching: filtered.length,
    users: filtered.map((u) => u.toPublicProfile()),
  };
}
