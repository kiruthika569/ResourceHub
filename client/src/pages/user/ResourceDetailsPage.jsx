import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ArrowLeft, MapPin, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { resourcesApi } from '../../api/resources'
import { getErrorMessage } from '../../api/http'
import Alert from '../../components/common/Alert'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import BookingForm from '../../components/resources/BookingForm'

export default function ResourceDetailsPage() {
  const { id } = useParams()
  const [result, setResult] = useState(null)

  useEffect(() => {
    let active = true
    resourcesApi.get(id)
      .then(({ data }) => { if (active) setResult({ id, resource: data.resource, error: '' }) })
      .catch((error) => { if (active) setResult({ id, resource: null, error: getErrorMessage(error) }) })
    return () => { active = false }
  }, [id])

  if (result?.id !== id) return <LoadingSpinner label="Loading resource details" />
  if (result.error) return <><Link className="back-link" to="/app/resources"><ArrowLeft size={16} /> Browse resources</Link><Alert>{result.error}</Alert></>

  const { resource } = result
  return (
    <>
      <Link className="back-link" to="/app/resources"><ArrowLeft size={16} /> Browse resources</Link>
      <div className="resource-detail-layout">
        <article className="resource-detail-card">
          <span className="resource-detail__type">{resource.type}</span>
          <h1>{resource.name}</h1>
          <div className="resource-card__facts">
            <span><MapPin size={16} />{resource.location}</span>
            <span><Users size={16} />Capacity {resource.capacity}</span>
          </div>
          <div className="resource-detail__divider" />
          <h2>About this resource</h2>
          <p>{resource.description || 'No description provided.'}</p>
        </article>
        <BookingForm resource={resource} />
      </div>
    </>
  )
}
