export function getDashboardPath(user) {
  return user?.role === 'admin' ? '/admin/dashboard' : '/app/dashboard'
}

export function canAccessRole(user, allowedRoles) {
  return !allowedRoles || allowedRoles.includes(user?.role)
}
