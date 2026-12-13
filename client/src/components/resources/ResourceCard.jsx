import { MapPin, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '../common/Button'

const typeLabels = { lab: 'Lab', 'seminar hall': 'Seminar hall', classroom: 'Classroom', equipment: 'Equipment', other: 'Other' }

export default function ResourceCard({ resource, admin = false, onEdit, onDeactivate, onActivate }) {
  return (
    <article className="resource-card">
      <div className="resource-card__top">
        <span className="resource-card__type">{typeLabels[resource.type] || resource.type}</span>
        {admin && <span className={`status-badge status-badge--${resource.isActive ? 'active' : 'inactive'}`}><span className="status-badge__dot" />{resource.isActive ? 'Active' : 'Inactive'}</span>}
      </div>
      <h2>{resource.name}</h2>
      <p className="resource-card__description">{resource.description || 'No description provided.'}</p>
      <div className="resource-card__facts">
        <span><MapPin size={15} />{resource.location}</span>
        <span><Users size={15} />Capacity {resource.capacity}</span>
      </div>
      {admin ? (
        <div className="resource-card__admin-actions">
          <Button type="button" variant="secondary" onClick={() => onEdit(resource)}>Edit</Button>
          {resource.isActive
            ? <Button type="button" variant="danger" onClick={() => onDeactivate(resource)}>Deactivate</Button>
            : <Button type="button" variant="success" onClick={() => onActivate(resource)}>Activate</Button>}
        </div>
      ) : (
        <Link to={`/app/resources/${resource._id}`} className="resource-card__action button button--secondary">
          View details <span aria-hidden="true">→</span>
        </Link>
      )}
    </article>
  )
}
