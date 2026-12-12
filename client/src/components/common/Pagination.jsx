import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Pagination({ pagination, onPageChange }) {
  const { page = 1, pages = 0, total = 0 } = pagination || {}
  if (pages <= 1) return null
  return (
    <nav className="pagination" aria-label="Pagination">
      <span className="pagination__summary">{total} results · Page {page} of {pages}</span>
      <div className="pagination__buttons">
        <button type="button" className="button button--secondary button--small" disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="Previous page">
          <ChevronLeft size={16} /> Previous
        </button>
        <button type="button" className="button button--secondary button--small" disabled={page >= pages} onClick={() => onPageChange(page + 1)} aria-label="Next page">
          Next <ChevronRight size={16} />
        </button>
      </div>
    </nav>
  )
}
