import { Router } from 'express';
import {
  create,
  deactivate,
  getById,
  list,
  update,
} from '../controllers/resourceController.js';
import authenticate from '../middleware/authenticate.js';
import authorizeRoles from '../middleware/authorizeRoles.js';
import {
  createResourceValidation,
  listResourcesValidation,
  resourceIdValidation,
  updateResourceValidation,
  validateResourceRequest,
} from '../validators/resourceValidators.js';

const router = Router();

router.use(authenticate);
router.get('/', listResourcesValidation, validateResourceRequest, list);
router.get('/:id', resourceIdValidation, validateResourceRequest, getById);
router.post(
  '/',
  authorizeRoles('admin'),
  createResourceValidation,
  validateResourceRequest,
  create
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
