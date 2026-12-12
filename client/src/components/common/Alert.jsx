import { AlertCircle, CheckCircle2, Info } from 'lucide-react'

const icons = { error: AlertCircle, success: CheckCircle2, info: Info }

export default function Alert({ children, variant = 'error', className = '' }) {
  const Icon = icons[variant] || Info
  return (
    <div className={`alert alert--${variant} ${className}`} role={variant === 'error' ? 'alert' : 'status'}>
      <Icon size={18} aria-hidden="true" />
      <span>{children}</span>
    </div>
  )
}
