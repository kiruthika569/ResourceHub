import { Mail, ShieldCheck, UserRound } from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import StatusBadge from '../../components/common/StatusBadge'

export default function ProfilePage() {
  const { user } = useAuth()
  const fields = [
    { label: 'Full name', value: user?.name, icon: UserRound },
    { label: 'Email address', value: user?.email, icon: Mail },
    { label: 'Department', value: user?.department, icon: null },
    { label: 'Role', value: user?.role, icon: ShieldCheck, capitalize: true },
  ]

  return (
    <>
      <header className="page-heading"><p className="eyebrow">ACCOUNT</p><h1>My profile</h1><p className="text-muted">Your account information and access status.</p></header>
      <section className="profile-card panel">
        <div className="profile-card__identity"><span className="profile-avatar">{user?.name?.slice(0, 1)?.toUpperCase() || 'U'}</span><div><h2>{user?.name}</h2><p>{user?.email}</p></div><StatusBadge status={user?.isActive ? 'active' : 'inactive'} /></div>
        <div className="profile-card__fields">
          {fields.map(({ label, value, icon: Icon, capitalize }) => (
            <div className="profile-field" key={label}>
              {Icon && <Icon size={17} aria-hidden="true" />}
              <span><small>{label}</small><strong className={capitalize ? 'text-capitalize' : ''}>{value || 'Not provided'}</strong></span>
            </div>
          ))}
        </div>
        <p className="profile-card__note">Profile changes are managed by your campus administrator.</p>
      </section>
    </>
  )
}
