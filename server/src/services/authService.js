import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const TOKEN_EXPIRATION = '1h';
const BCRYPT_ROUNDS = 12;

export class AuthError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function getJwtSecret() {
  const { JWT_SECRET } = process.env;
  if (!JWT_SECRET || JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be set to at least 32 characters');
  }
  return JWT_SECRET;
}

export function toSafeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
    isActive: user.isActive,
  };
}

function createToken(user) {
  return jwt.sign({ sub: user._id.toString() }, getJwtSecret(), {
    algorithm: 'HS256',
    expiresIn: TOKEN_EXPIRATION,
  });
}

export async function registerUser({ name, email, password, department, role = 'student' }) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    const user = await User.create({
      name,
      email: email.trim().toLowerCase(),
      passwordHash,
      department,
      role,
    });
    return { user: toSafeUser(user), token: createToken(user) };
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) {
      throw new AuthError('An account with this email already exists', 409);
    }
    throw error;
  }
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AuthError('Invalid email or password', 401);
  }

  return { user: toSafeUser(user), token: createToken(user) };
}

export function createAuthToken(user) {
  return createToken(user);
}
