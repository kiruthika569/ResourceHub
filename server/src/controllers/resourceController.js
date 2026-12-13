import {
  activateResource,
  createResource,
  deactivateResource,
  getResource,
  listResources,
  ResourceError,
  updateResource,
} from '../services/resourceService.js';
import { resourceUpdateFields } from '../validators/resourceValidators.js';

function sendError(error, next, res) {
  if (error instanceof ResourceError) {
    return res.status(error.status).json({ message: error.message });
  }
  if (error.name === 'ValidationError') {
    return res.status(400).json({ message: error.message });
  }
  return next(error);
}

export async function list(req, res, next) {
  if (req.query.isActive !== undefined && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Insufficient permissions' });
  }

  try {
    const result = await listResources({
      query: req.query,
      isAdmin: req.user.role === 'admin',
    });
    return res.status(200).json(result);
  } catch (error) {
    return sendError(error, next, res);
  }
}

export async function getById(req, res, next) {
  try {
    const resource = await getResource(req.params.id, req.user.role === 'admin');
    return res.status(200).json({ resource });
  } catch (error) {
    return sendError(error, next, res);
  }
}

export async function create(req, res, next) {
  try {
    const resource = await createResource(resourceUpdateFields(req.body));
    return res.status(201).json({ resource });
  } catch (error) {
    return sendError(error, next, res);
  }
}

export async function update(req, res, next) {
  try {
    const resource = await updateResource(req.params.id, resourceUpdateFields(req.body));
    return res.status(200).json({ resource });
  } catch (error) {
    return sendError(error, next, res);
  }
}

export async function deactivate(req, res, next) {
  try {
    const resource = await deactivateResource(req.params.id);
    return res.status(200).json({ resource });
  } catch (error) {
    return sendError(error, next, res);
  }
}

export async function activate(req, res, next) {
  try {
    const resource = await activateResource(req.params.id);
    return res.status(200).json({ resource });
  } catch (error) {
    return sendError(error, next, res);
  }
}
