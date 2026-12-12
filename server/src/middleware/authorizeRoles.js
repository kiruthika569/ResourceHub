const SUPPORTED_ROLES = new Set(['student', 'faculty', 'admin']);

export default function authorizeRoles(...roles) {
  if (roles.some((role) => !SUPPORTED_ROLES.has(role))) {
    throw new TypeError('authorizeRoles received an unsupported role');
  }

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    return next();
  };
}
