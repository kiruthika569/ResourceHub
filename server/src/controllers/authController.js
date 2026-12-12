import {
  loginUser,
  registerUser,
} from '../services/authService.js';

function handleAuthError(error, next) {
  if (Number.isInteger(error.status)) {
    return error;
  }
  return next(error);
}

export async function register(req, res, next) {
  try {
    const result = await registerUser(req.body);
    return res.status(201).json(result);
  } catch (error) {
    const handledError = handleAuthError(error, next);
    if (handledError) {
      return res.status(handledError.status).json({ message: handledError.message });
    }
    return undefined;
  }
}

export async function login(req, res, next) {
  try {
    const result = await loginUser(req.body);
    return res.status(200).json(result);
  } catch (error) {
    const handledError = handleAuthError(error, next);
    if (handledError) {
      return res.status(handledError.status).json({ message: handledError.message });
    }
    return undefined;
  }
}

export function me(req, res) {
  return res.status(200).json({ user: req.user });
}
