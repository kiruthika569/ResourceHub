import mongoose from 'mongoose';
import { body, param, query, validationResult } from 'express-validator';

const RESOURCE_TYPES = ['lab', 'seminar hall', 'classroom', 'equipment', 'other'];
const MUTABLE_FIELDS = ['name', 'type', 'location', 'capacity', 'description'];

const requiredResourceFields = [
  body('name').isString().trim().notEmpty().withMessage('Name is required'),
  body('type').isIn(RESOURCE_TYPES).withMessage('Unsupported resource type'),
  body('location').isString().trim().notEmpty().withMessage('Location is required'),
  body('capacity')
    .isInt({ min: 1 })
    .withMessage('Capacity must be a positive integer')
    .toInt(),
  body('description').optional().isString().trim(),
];

export const createResourceValidation = [
  ...requiredResourceFields,
  body('isActive').not().exists().withMessage('isActive cannot be set directly'),
  body('bookingVersion')
    .not()
    .exists()
    .withMessage('bookingVersion cannot be set directly'),
];

export const updateResourceValidation = [
  body().custom((value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('Request body must be an object');
    }
    if (Object.keys(value).length === 0) {
      throw new Error('At least one resource field is required');
    }
    if (Object.keys(value).some((field) => !MUTABLE_FIELDS.includes(field))) {
      throw new Error('Only name, type, location, capacity, and description can be updated');
    }
    return true;
  }),
  body('name').optional().isString().trim().notEmpty(),
  body('type').optional().isIn(RESOURCE_TYPES),
  body('location').optional().isString().trim().notEmpty(),
  body('capacity').optional().isInt({ min: 1 }).toInt(),
  body('description').optional().isString().trim(),
];

export const resourceIdValidation = [
  param('id').custom((id) => {
    if (!mongoose.isValidObjectId(id)) {
      throw new Error('Resource ID must be a valid MongoDB ObjectId');
    }
    return true;
  }),
];

export const listResourcesValidation = [
  query('type').optional().isIn(RESOURCE_TYPES).withMessage('Unsupported resource type'),
  query('minCapacity').optional().isInt({ min: 1 }).toInt(),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be true or false')
    .toBoolean(),
];

export function validateResourceRequest(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Invalid request data',
      errors: errors.array().map(({ path, msg }) => ({ field: path, message: msg })),
    });
  }
  return next();
}

export function resourceUpdateFields(body) {
  return Object.fromEntries(
    MUTABLE_FIELDS.filter((field) => body[field] !== undefined).map((field) => [
      field,
      body[field],
    ])
  );
}
