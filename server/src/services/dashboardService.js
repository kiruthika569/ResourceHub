import Booking from '../models/Booking.js';
import Resource from '../models/Resource.js';

const STATUSES = ['pending', 'approved', 'rejected', 'cancelled'];

export async function getPersonalDashboard(userId, now = new Date()) {
  const counts = await Promise.all(
    STATUSES.map((status) => Booking.countDocuments({ requestedBy: userId, status }))
  );
  const upcomingApprovedBookings = await Booking.countDocuments({
    requestedBy: userId,
    status: 'approved',
    startAt: { $gt: now },
  });
  const [pendingBookings, approvedBookings, rejectedBookings, cancelledBookings] = counts;
  return {
    totalBookings: counts.reduce((total, count) => total + count, 0),
    pendingBookings,
    approvedBookings,
    rejectedBookings,
    cancelledBookings,
    upcomingApprovedBookings,
  };
}

export async function getAdminDashboard() {
  const [totalResources, activeResources, totalBookings, ...statusCounts] = await Promise.all([
    Resource.countDocuments({}),
    Resource.countDocuments({ isActive: true }),
    Booking.countDocuments({}),
    ...STATUSES.map((status) => Booking.countDocuments({ status })),
  ]);
  const [pendingBookings, approvedBookings, rejectedBookings, cancelledBookings] = statusCounts;
  return {
    totalResources,
    activeResources,
    totalBookings,
    pendingBookings,
    approvedBookings,
    rejectedBookings,
    cancelledBookings,
  };
}
