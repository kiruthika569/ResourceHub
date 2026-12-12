import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { toSafeUser } from '../services/authService.js';

export default async function authenticate(req, res, next) {
  const authorization = req.get('authorization');
  const match = authorization?.match(/^Bearer\s+([^\s]+)$/i);

  if (!match) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  const { JWT_SECRET } = process.env;
  if (!JWT_SECRET || JWT_SECRET.length < 32) {
    return res.status(500).json({ message: 'Authentication is not configured' });
  }

  let payload;
  try {
    payload = jwt.verify(match[1], JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }

  if (typeof payload !== 'object' || typeof payload.sub !== 'string') {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }

  try {
    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid or inactive account' });
    }

    req.user = toSafeUser(user);
    return next();
  } catch (error) {
    return next(error);
  }
}
