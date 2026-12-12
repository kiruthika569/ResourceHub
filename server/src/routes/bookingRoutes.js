import { Router } from 'express';
import {
  cancel,
  create,
  decision,
  getById,
  list,
  mine,
} from '../controllers/bookingController.js';
import authenticate from '../middleware/authenticate.js';
import authorizeRoles from '../middleware/authorizeRoles.js';
import {
  bookingIdValidation,
  bookingListValidation,
  createBookingValidation,
  decisionValidation,
  emptyBodyValidation,
} from '../validators/bookingValidators.js';

const router = Router();

router.use(authenticate);
router.post(
  '/',
  authorizeRoles('student', 'faculty'),
  createBookingValidation,
  create
);
router.get('/mine', authorizeRoles('student', 'faculty'), bookingListValidation, mine);
router.get('/', authorizeRoles('admin'), bookingListValidation, list);
router.get('/:id', bookingIdValidation, getById);
router.patch(
  '/:id/decision',
  authorizeRoles('admin'),
  bookingIdValidation,
  decisionValidation,
  decision
);
router.patch('/:id/cancel', bookingIdValidation, emptyBodyValidation, cancel);

export default router;
