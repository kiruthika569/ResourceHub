import { useEffect, useMemo, useState } from 'react'
import { Search, SlidersHorizontal } from 'lucide-react'
import { resourcesApi } from '../../api/resources'
import { getErrorMessage } from '../../api/http'
import Alert from '../../components/common/Alert'
import EmptyState from '../../components/common/EmptyState'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import Pagination from '../../components/common/Pagination'
import ResourceCard from '../../components/resources/ResourceCard'

const types = ['', 'lab', 'seminar hall', 'classroom', 'equipment', 'other']

export default function ResourcesPage() {
  const [filters, setFilters] = useState({ search: '', type: '', minCapacity: '' })
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const params = useMemo(() => ({
    page,
    limit: 9,
    ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
    ...(filters.type ? { type: filters.type } : {}),
    ...(filters.minCapacity ? { minCapacity: filters.minCapacity } : {}),
  }), [page, filters])
  const queryKey = JSON.stringify(params)

  useEffect(() => {
    let active = true
    resourcesApi.list(params)
      .then(({ data }) => { if (active) setResult({ key: queryKey, data, error: '' }) })
      .catch((error) => { if (active) setResult({ key: queryKey, data: null, error: getErrorMessage(error) }) })
    return () => { active = false }
  }, [params, queryKey])

  const loading = result?.key !== queryKey
  const resources = result?.data?.resources || []
  const pagination = result?.data?.pagination

  function updateFilter(event) {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }))
    setPage(1)
  }

  return (
    <>
      <header className="page-heading page-heading--row">
        <div><p className="eyebrow">CAMPUS DIRECTORY</p><h1>Browse resources</h1><p className="text-muted">Find spaces and equipment available across campus.</p></div>
        <span className="directory-count">{pagination?.total ?? '—'} resources</span>
      </header>
      <section className="filter-bar" aria-label="Resource filters">
        <label className="search-field"><Search size={17} aria-hidden="true" /><input name="search" value={filters.search} onChange={updateFilter} placeholder="Search resources or locations" aria-label="Search resources" /></label>
        <label className="select-field"><span className="sr-only">Resource type</span><select name="type" value={filters.type} onChange={updateFilter}><option value="">All resource types</option>{types.slice(1).map((type) => <option value={type} key={type}>{type[0].toUpperCase() + type.slice(1)}</option>)}</select></label>
        <label className="select-field select-field--capacity"><SlidersHorizontal size={15} aria-hidden="true" /><span className="sr-only">Minimum capacity</span><input name="minCapacity" type="number" min="1" value={filters.minCapacity} onChange={updateFilter} placeholder="Min. capacity" /></label>
      </section>
      {loading && <LoadingSpinner label="Loading resources" />}
      {!loading && result?.error && <Alert>{result.error}</Alert>}
      {!loading && !result?.error && resources.length === 0 && <div className="card"><EmptyState title="No resources found" description="Try changing your search or filters to find another campus resource." /></div>}
      {!loading && !result?.error && resources.length > 0 && (
        <>
          <div className="resource-grid">{resources.map((resource) => <ResourceCard key={resource._id} resource={resource} />)}</div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}
    </>
  )
}
