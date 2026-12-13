import { Router } from 'express';
import {
  activate,
  create,
  deactivate,
  getById,
  list,
  update,
} from '../controllers/resourceController.js';
import { availability } from '../controllers/bookingController.js';
import authenticate from '../middleware/authenticate.js';
import authorizeRoles from '../middleware/authorizeRoles.js';
import {
  createResourceValidation,
  listResourcesValidation,
  resourceIdValidation,
  updateResourceValidation,
  validateResourceRequest,
} from '../validators/resourceValidators.js';
import {
  availabilityValidation,
  bookingIdValidation,
} from '../validators/bookingValidators.js';

const router = Router();

router.use(authenticate);
router.get('/', listResourcesValidation, validateResourceRequest, list);
router.get(
  '/:id/availability',
  bookingIdValidation,
  availabilityValidation,
  availability
);
router.get('/:id', resourceIdValidation, validateResourceRequest, getById);
router.post(
  '/',
  authorizeRoles('admin'),
  createResourceValidation,
  validateResourceRequest,
  create
);
router.patch(
  '/:id/activate',
  authorizeRoles('admin'),
  resourceIdValidation,
  validateResourceRequest,
  activate
);
router.patch(
  '/:id',
  authorizeRoles('admin'),
  resourceIdValidation,
  updateResourceValidation,
  validateResourceRequest,
  update
);
router.delete('/:id', authorizeRoles('admin'), resourceIdValidation, validateResourceRequest, deactivate);

export default router;
