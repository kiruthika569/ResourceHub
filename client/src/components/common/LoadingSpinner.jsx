export default function LoadingSpinner({ label = 'Loading', fullScreen = true }) {
  return (
    <div className={`loading-state${fullScreen ? ' loading-state--screen' : ''}`} role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}
