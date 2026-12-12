import {
  getAdminDashboard,
  getPersonalDashboard,
} from '../services/dashboardService.js';

export async function dashboard(req, res, next) {
  try {
    const stats =
      req.user.role === 'admin'
        ? await getAdminDashboard()
        : await getPersonalDashboard(req.user.id);
    return res.status(200).json({ dashboard: stats });
  } catch (error) {
    return next(error);
  }
}
