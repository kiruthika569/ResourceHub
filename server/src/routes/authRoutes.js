import { Router } from 'express';
import { login, me, register } from '../controllers/authController.js';
import authenticate from '../middleware/authenticate.js';
import {
  loginValidation,
  registerValidation,
  validateRequest,
} from '../validators/authValidators.js';

const router = Router();

router.post('/register', registerValidation, validateRequest, register);
router.post('/login', loginValidation, validateRequest, login);
router.get('/me', authenticate, me);

export default router;
