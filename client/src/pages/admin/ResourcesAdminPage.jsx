import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Search, SlidersHorizontal, X } from 'lucide-react'
import { resourcesApi } from '../../api/resources'
import { getErrorMessage } from '../../api/http'
import Alert from '../../components/common/Alert'
import Button from '../../components/common/Button'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import EmptyState from '../../components/common/EmptyState'
import FormField from '../../components/common/FormField'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import Pagination from '../../components/common/Pagination'
import ResourceCard from '../../components/resources/ResourceCard'

const emptyResource = { name: '', type: 'classroom', location: '', capacity: '', description: '' }
const types = ['lab', 'seminar hall', 'classroom', 'equipment', 'other']

function ResourceFormDialog({ resource, submitting, error, onClose, onSubmit }) {
  const [values, setValues] = useState(resource ? {
    name: resource.name,
    type: resource.type,
    location: resource.location,
    capacity: String(resource.capacity),
    description: resource.description || '',
  } : emptyResource)
  const [validationError, setValidationError] = useState('')

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape' && !submitting) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [submitting, onClose])

  function update(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function submit(event) {
    event.preventDefault()
    const capacity = Number(values.capacity)
    if (!Number.isInteger(capacity) || capacity < 1) {
      setValidationError('Capacity must be a positive whole number.')
      return
    }
    if (!values.name.trim() || !values.location.trim()) {
      setValidationError('Name and location are required.')
      return
    }
    setValidationError('')
    await onSubmit({ ...values, capacity })
  }

  return (
    <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) onClose() }}>
      <section className="resource-form-dialog" role="dialog" aria-modal="true" aria-labelledby="resource-dialog-title">
        <header className="resource-form-dialog__heading"><div><p className="eyebrow">RESOURCE DETAILS</p><h2 id="resource-dialog-title">{resource ? 'Edit resource' : 'Add a resource'}</h2></div><button type="button" onClick={onClose} disabled={submitting} aria-label="Close"><X size={20} /></button></header>
        {(error || validationError) && <Alert>{validationError || error}</Alert>}
        <form className="resource-form" onSubmit={submit}>
          <FormField id="resource-name" name="name" label="Resource name" value={values.name} onChange={update} required />
          <FormField id="resource-type" name="type" label="Resource type"><select id="resource-type" name="type" value={values.type} onChange={update}>{types.map((type) => <option value={type} key={type}>{type[0].toUpperCase() + type.slice(1)}</option>)}</select></FormField>
          <FormField id="resource-location" name="location" label="Location" value={values.location} onChange={update} required />
          <FormField id="resource-capacity" name="capacity" type="number" label="Capacity" value={values.capacity} onChange={update} min="1" step="1" required />
          <FormField id="resource-description" name="description" label="Description"><textarea id="resource-description" name="description" value={values.description} onChange={update} rows="3" /></FormField>
          <div className="resource-form-dialog__actions"><Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>Cancel</Button><Button type="submit" loading={submitting}>{resource ? 'Save changes' : 'Create resource'}</Button></div>
        </form>
      </section>
    </div>
  )
}

export default function ResourcesAdminPage() {
  const [filters, setFilters] = useState({ search: '', type: '', minCapacity: '', isActive: '' })
  const [page, setPage] = useState(1)
  const [refresh, setRefresh] = useState(0)
  const [result, setResult] = useState(null)
  const [editing, setEditing] = useState(null)
  const [resourceAction, setResourceAction] = useState(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const [resourceActionLoading, setResourceActionLoading] = useState(false)
  const resourceActionLock = useRef(false)
  const params = useMemo(() => ({
    page,
    limit: 9,
    ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
    ...(filters.type ? { type: filters.type } : {}),
    ...(filters.minCapacity ? { minCapacity: filters.minCapacity } : {}),
    ...(filters.isActive !== '' ? { isActive: filters.isActive } : {}),
  }), [page, filters])
  const key = `${JSON.stringify(params)}:${refresh}`

  useEffect(() => {
    let active = true
    resourcesApi.list(params)
      .then(({ data }) => { if (active) setResult({ key, data, error: '' }) })
      .catch((error) => { if (active) setResult({ key, data: null, error: getErrorMessage(error) }) })
    return () => { active = false }
  }, [params, key])

  const loading = result?.key !== key
  const resources = result?.data?.resources || []
  const pagination = result?.data?.pagination

  function updateFilter(event) {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }))
    setPage(1)
  }

  async function saveResource(fields) {
    setSaving(true)
    setFormError('')
    try {
      if (editing?._id) await resourcesApi.update(editing._id, fields)
      else await resourcesApi.create(fields)
      setEditing(null)
      setNotice(editing?._id ? 'Resource updated.' : 'Resource created.')
      setRefresh((value) => value + 1)
    } catch (error) {
      setFormError(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  async function confirmResourceAction() {
    if (!resourceAction || resourceActionLock.current) return
    resourceActionLock.current = true
    const { resource, type } = resourceAction
    setResourceActionLoading(true)
    setActionError('')
    try {
      if (type === 'activate') await resourcesApi.activate(resource._id)
      else await resourcesApi.deactivate(resource._id)
      setResourceAction(null)
      setNotice(type === 'activate' ? 'Resource activated and available for new bookings.' : 'Resource deactivated.')
      setRefresh((value) => value + 1)
      if (type === 'activate') window.dispatchEvent(new Event('resourcehub:resources-changed'))
    } catch (error) {
      const message = getErrorMessage(error)
      setActionError(message)
      setResourceAction(null)
      if (error.response?.status === 503) setRefresh((value) => value + 1)
    } finally {
      resourceActionLock.current = false
      setResourceActionLoading(false)
    }
  }

  return (
    <>
      <header className="page-heading page-heading--row">
        <div><p className="eyebrow">CAMPUS DIRECTORY</p><h1>Manage resources</h1><p className="text-muted">Add and maintain campus spaces and equipment.</p></div>
        <Button type="button" onClick={() => { setEditing({ ...emptyResource, _id: null }); setFormError('') }}><Plus size={16} /> Add resource</Button>
      </header>
      {notice && <Alert variant="success" className="page-notice">{notice}</Alert>}
      {actionError && <Alert className="page-notice">{actionError}</Alert>}
      <section className="filter-bar" aria-label="Resource filters">
        <label className="search-field"><Search size={17} aria-hidden="true" /><input name="search" value={filters.search} onChange={updateFilter} placeholder="Search resources or locations" aria-label="Search resources" /></label>
        <label className="select-field"><span className="sr-only">Resource type</span><select name="type" value={filters.type} onChange={updateFilter}><option value="">All resource types</option>{types.map((type) => <option value={type} key={type}>{type[0].toUpperCase() + type.slice(1)}</option>)}</select></label>
        <label className="select-field select-field--capacity"><SlidersHorizontal size={15} aria-hidden="true" /><span className="sr-only">Minimum capacity</span><input name="minCapacity" type="number" min="1" value={filters.minCapacity} onChange={updateFilter} placeholder="Min. capacity" /></label>
        <label className="select-field"><span className="sr-only">Resource status</span><select name="isActive" value={filters.isActive} onChange={updateFilter}><option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option></select></label>
      </section>
      {loading && <LoadingSpinner label="Loading resources" />}
      {!loading && result?.error && <Alert>{result.error}</Alert>}
      {!loading && !result?.error && resources.length === 0 && <div className="card"><EmptyState title="No resources found" description="Adjust the filters or add a new campus resource." action={<Button type="button" className="empty-action" onClick={() => setEditing({ ...emptyResource, _id: null })}>Add resource</Button>} /></div>}
      {!loading && !result?.error && resources.length > 0 && (
        <>
          <div className="resource-grid">{resources.map((resource) => <ResourceCard key={resource._id} resource={resource} admin onEdit={(item) => { setEditing(item); setFormError('') }} onDeactivate={(item) => { setResourceAction({ resource: item, type: 'deactivate' }); setActionError('') }} onActivate={(item) => { setResourceAction({ resource: item, type: 'activate' }); setActionError('') }} />)}</div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}
      {editing && <ResourceFormDialog resource={editing._id ? editing : null} submitting={saving} error={formError} onClose={() => setEditing(null)} onSubmit={saveResource} />}
      <ConfirmDialog
        open={Boolean(resourceAction)}
        title={resourceAction?.type === 'activate' ? 'Activate this resource?' : 'Deactivate this resource?'}
        confirmLabel={resourceAction?.type === 'activate' ? 'Activate resource' : 'Deactivate resource'}
        danger={resourceAction?.type === 'deactivate'}
        loading={resourceActionLoading}
        onConfirm={confirmResourceAction}
        onCancel={() => setResourceAction(null)}
      >
        {resourceAction?.type === 'activate'
          ? <p>{resourceAction.resource.name} will become available to students and faculty for new bookings.</p>
          : resourceAction && <p>{resourceAction.resource.name} will no longer be available for new bookings. Pending or approved future bookings prevent deactivation.</p>}
      </ConfirmDialog>
    </>
  )
}
