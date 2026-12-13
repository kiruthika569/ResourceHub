import { useEffect, useState } from 'react'
import { ArrowRight, Building2, CalendarCheck2, CalendarClock, CalendarDays, CircleX, Clock3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { dashboardApi } from '../../api/dashboard'
import { bookingsApi } from '../../api/bookings'
import { getErrorMessage } from '../../api/http'
import Alert from '../../components/common/Alert'
import EmptyState from '../../components/common/EmptyState'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import StatusBadge from '../../components/common/StatusBadge'
import StatCard from '../../components/dashboard/StatCard'
import StatusChart from '../../components/dashboard/StatusChart'
import { formatDateTime } from '../../utils/date'

export default function AdminDashboardPage() {
  const [result, setResult] = useState(null)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true
    function refreshResourceStats() {
      setRefresh((value) => value + 1)
    }
    window.addEventListener('resourcehub:resources-changed', refreshResourceStats)
    Promise.all([
      dashboardApi.get(),
      bookingsApi.list({ page: 1, limit: 5, status: 'pending' }),
    ]).then(([dashboardResponse, bookingResponse]) => {
      if (active) setResult({ dashboard: dashboardResponse.data.dashboard, bookings: bookingResponse.data.bookings, error: '' })
    }).catch((error) => {
      if (active) setResult({ error: getErrorMessage(error) })
    })
    return () => {
      active = false
      window.removeEventListener('resourcehub:resources-changed', refreshResourceStats)
    }
  }, [refresh])

  if (!result) return <LoadingSpinner label="Loading administrator dashboard" />
  if (result.error) return <Alert>{result.error}</Alert>

  const stats = result.dashboard
  const pending = result.bookings || []
  return (
    <>
      <header className="page-heading page-heading--row">
        <div><p className="eyebrow">CAMPUS OVERVIEW</p><h1>Administrator dashboard</h1><p className="text-muted">A live view of resources and booking requests.</p></div>
        <Link className="button button--primary" to="/admin/bookings">Review bookings <ArrowRight size={16} /></Link>
      </header>
      <section className="stat-grid" aria-label="Campus statistics">
        <StatCard label="Total resources" value={stats.totalResources} icon={Building2} tone="blue" />
        <StatCard label="Active resources" value={stats.activeResources} icon={Building2} tone="green" />
        <StatCard label="Total bookings" value={stats.totalBookings} icon={CalendarDays} />
        <StatCard label="Pending" value={stats.pendingBookings} icon={Clock3} tone="amber" />
        <StatCard label="Approved" value={stats.approvedBookings} icon={CalendarCheck2} tone="green" />
        <StatCard label="Rejected" value={stats.rejectedBookings} icon={CircleX} tone="red" />
        <StatCard label="Cancelled" value={stats.cancelledBookings} icon={CalendarClock} tone="gray" />
      </section>
      <section className="dashboard-grid">
        <article className="panel"><div className="panel__heading"><div><h2>Booking status</h2><p>Current booking distribution</p></div></div><StatusChart counts={stats} /></article>
        <article className="panel">
          <div className="panel__heading"><div><h2>Pending requests</h2><p>Requests waiting for an administrator decision</p></div><Link to="/admin/bookings?status=pending">Manage <ArrowRight size={14} /></Link></div>
          {pending.length ? <div className="activity-list">{pending.map((booking) => <Link className="admin-request-row" to="/admin/bookings?status=pending" key={booking._id}><span className="activity-row__icon"><CalendarClock size={17} /></span><span className="activity-row__main"><strong>{booking.resourceId?.name || 'Campus resource'}</strong><small>{booking.requestedBy?.name || 'Requester'} · {formatDateTime(booking.startAt)}</small></span><StatusBadge status={booking.status} /><ArrowRight size={15} /></Link>)}</div> : <EmptyState title="No pending requests" description="New requests awaiting your review will appear here." />}
        </article>
      </section>
      <section className="admin-quick-actions">
        <Link to="/admin/resources" className="admin-quick-action"><span className="admin-quick-action__icon"><Building2 size={20} /></span><span><strong>Manage resources</strong><small>Add, update, and deactivate campus resources</small></span><ArrowRight size={17} /></Link>
        <Link to="/admin/bookings" className="admin-quick-action"><span className="admin-quick-action__icon admin-quick-action__icon--blue"><CalendarDays size={20} /></span><span><strong>Manage bookings</strong><small>Review requests and handle booking decisions</small></span><ArrowRight size={17} /></Link>
      </section>
    </>
  )
}
