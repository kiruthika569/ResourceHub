import { useEffect, useMemo, useState } from 'react'
import { bookingsApi } from '../../api/bookings'
import { getErrorMessage } from '../../api/http'
import Alert from '../../components/common/Alert'
import EmptyState from '../../components/common/EmptyState'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import Pagination from '../../components/common/Pagination'
import BookingCard from '../../components/bookings/BookingCard'

const statuses = ['pending', 'approved', 'rejected', 'cancelled']

export default function BookingsPage() {
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [refresh, setRefresh] = useState(0)
  const [result, setResult] = useState(null)
  const params = useMemo(() => ({ page, limit: 10, ...(status ? { status } : {}) }), [page, status])
  const key = `${JSON.stringify(params)}:${refresh}`

  useEffect(() => {
    let active = true
    bookingsApi.mine(params)
      .then(({ data }) => { if (active) setResult({ key, data, error: '' }) })
      .catch((error) => { if (active) setResult({ key, data: null, error: getErrorMessage(error) }) })
    return () => { active = false }
  }, [params, key])

  const loading = result?.key !== key
  const bookings = result?.data?.bookings || []
  const pagination = result?.data?.pagination

  return (
    <>
      <header className="page-heading page-heading--row">
        <div><p className="eyebrow">YOUR REQUESTS</p><h1>My bookings</h1><p className="text-muted">Review your requests and manage upcoming reservations.</p></div>
        <label className="booking-filter"><span>Status</span><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}><option value="">All statuses</option>{statuses.map((item) => <option value={item} key={item}>{item[0].toUpperCase() + item.slice(1)}</option>)}</select></label>
      </header>
      {loading && <LoadingSpinner label="Loading your bookings" />}
      {!loading && result?.error && <Alert>{result.error}</Alert>}
      {!loading && !result?.error && bookings.length === 0 && <div className="card"><EmptyState title="No bookings found" description={status ? 'There are no bookings with this status yet.' : 'Your booking history will appear here once you request a resource.'} /></div>}
      {!loading && !result?.error && bookings.length > 0 && (
        <>
          <div className="booking-list">{bookings.map((booking) => <BookingCard key={booking._id} booking={booking} onCancelled={() => setRefresh((value) => value + 1)} />)}</div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}
    </>
  )
}
