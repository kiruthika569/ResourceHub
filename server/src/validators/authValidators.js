import { body, validationResult } from 'express-validator';

const emailRule = body('email')
  .trim()
  .isEmail()
  .withMessage('A valid email is required')
  .normalizeEmail();

export const registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  emailRule,
  body('password')
    .isString()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters'),
  body('department').trim().notEmpty().withMessage('Department is required'),
  body('role')
    .optional()
    .isIn(['student', 'faculty'])
    .withMessage('Role must be student or faculty'),
];

export const loginValidation = [
  emailRule,
  body('password').isString().notEmpty().withMessage('Password is required'),
];

export function validateRequest(req, res, next) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Invalid request data',
      errors: errors.array().map(({ path, msg }) => ({ field: path, message: msg })),
    });
  }

  return next();
}
