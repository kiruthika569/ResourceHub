import { useEffect, useState } from 'react'
import { ArrowRight, CalendarCheck2, CalendarClock, CalendarDays, CircleX, Clock3, Sparkles } from 'lucide-react'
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
import { useAuth } from '../../context/useAuth'

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [result, setResult] = useState(null)

  useEffect(() => {
    let active = true
    Promise.all([
      dashboardApi.get(),
      bookingsApi.mine({ page: 1, limit: 5 }),
      bookingsApi.mine({ status: 'approved', from: new Date().toISOString(), page: 1, limit: 4 }),
    ]).then(([dashboardResponse, recentResponse, upcomingResponse]) => {
      if (active) setResult({
        dashboard: dashboardResponse.data.dashboard,
        recent: recentResponse.data.bookings,
        upcoming: upcomingResponse.data.bookings,
        error: '',
      })
    }).catch((error) => {
      if (active) setResult({ error: getErrorMessage(error) })
    })
    return () => { active = false }
  }, [])

  if (!result) return <LoadingSpinner label="Loading your dashboard" />
  if (result.error) return <Alert>{result.error}</Alert>

  const stats = result.dashboard
  const recent = result.recent || []
  const upcoming = result.upcoming || []
  return (
    <>
      <header className="page-heading page-heading--row">
        <div><p className="eyebrow">YOUR RESOURCE HUB</p><h1>Welcome back, {user?.name?.split(/\s+/)[0]}</h1><p className="text-muted">Here’s a snapshot of your campus bookings.</p></div>
        <Link className="button button--primary" to="/app/resources">Browse resources <ArrowRight size={16} /></Link>
      </header>
      <section className="stat-grid" aria-label="Booking totals">
        <StatCard label="Total bookings" value={stats.totalBookings} icon={CalendarDays} />
        <StatCard label="Pending" value={stats.pendingBookings} icon={Clock3} tone="amber" />
        <StatCard label="Approved" value={stats.approvedBookings} icon={CalendarCheck2} tone="green" />
        <StatCard label="Rejected" value={stats.rejectedBookings} icon={CircleX} tone="red" />
        <StatCard label="Cancelled" value={stats.cancelledBookings} icon={CalendarClock} tone="gray" />
        <StatCard label="Upcoming approved" value={stats.upcomingApprovedBookings} icon={Sparkles} tone="blue" />
      </section>
      <section className="dashboard-grid">
        <article className="panel">
          <div className="panel__heading"><div><h2>Booking activity</h2><p>Your booking status breakdown</p></div></div>
          <StatusChart counts={stats} />
        </article>
        <article className="panel">
          <div className="panel__heading"><div><h2>Upcoming bookings</h2><p>Your approved future reservations</p></div><Link to="/app/bookings">View all <ArrowRight size={14} /></Link></div>
          {upcoming.length ? <div className="activity-list">{upcoming.map((booking) => <div className="activity-row" key={booking._id}><span className="activity-row__icon"><CalendarCheck2 size={17} /></span><span className="activity-row__main"><strong>{booking.resourceId?.name || 'Campus resource'}</strong><small>{formatDate(booking.startAt)}</small></span><StatusBadge status={booking.status} /></div>)}</div> : <EmptyState title="Nothing scheduled yet" description="Approved future bookings will appear here." />}
        </article>
      </section>
      <section className="panel recent-panel">
        <div className="panel__heading"><div><h2>Recent booking activity</h2><p>Your latest requests and decisions</p></div><Link to="/app/bookings">Booking history <ArrowRight size={14} /></Link></div>
        {recent.length ? <div className="activity-list">{recent.map((booking) => <div className="activity-row" key={booking._id}><span className="activity-row__icon"><CalendarDays size={17} /></span><span className="activity-row__main"><strong>{booking.resourceId?.name || 'Campus resource'}</strong><small>{booking.purpose} · {formatDate(booking.startAt)}</small></span><StatusBadge status={booking.status} /><Link className="icon-link" to={`/app/bookings/${booking._id}`} aria-label={`View booking for ${booking.resourceId?.name || 'resource'}`}><ArrowRight size={16} /></Link></div>)}</div> : <EmptyState title="No booking activity yet" description="Your resource requests will show up here once you make your first booking." /> }
      </section>
    </>
  )
}
