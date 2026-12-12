export default function StatCard({ label, value, icon: Icon, tone = 'indigo', detail }) {
  return (
    <article className="stat-card">
      <span className={`stat-card__icon stat-card__icon--${tone}`}><Icon size={19} aria-hidden="true" /></span>
      <div className="stat-card__copy"><span>{label}</span><strong>{value ?? '—'}</strong>{detail && <small>{detail}</small>}</div>
    </article>
  )
}
