import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, X } from 'lucide-react'
import Button from './Button'

export default function ConfirmDialog({ open, title, children, confirmLabel = 'Confirm', danger = false, loading = false, onConfirm, onCancel }) {
  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !loading) onCancel()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, loading, onCancel])

  if (!open) return null
  return createPortal(
    <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !loading) onCancel() }}>
      <section className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dialog-title">
        <button type="button" className="dialog__close" onClick={onCancel} disabled={loading} aria-label="Close dialog"><X size={20} /></button>
        <span className={`dialog__icon${danger ? ' dialog__icon--danger' : ''}`}><AlertTriangle size={22} aria-hidden="true" /></span>
        <h2 id="dialog-title">{title}</h2>
        <div className="dialog__body">{children}</div>
        <div className="dialog__actions">
          <Button type="button" variant="secondary" onClick={onCancel} disabled={loading}>Keep</Button>
          <Button type="button" variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
        </div>
      </section>
    </div>,
    document.body,
  )
}
