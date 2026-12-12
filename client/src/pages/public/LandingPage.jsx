import { Link } from 'react-router-dom'
import { ArrowRight, Building2, CalendarCheck2, CheckCircle2, Clock3, ShieldCheck, Sparkles } from 'lucide-react'

const benefits = [
  {
    icon: CalendarCheck2,
    title: 'Book with confidence',
    description: 'Find the right room or equipment and request a time that fits your campus schedule.',
  },
  {
    icon: ShieldCheck,
    title: 'Conflict-aware by design',
    description: 'Availability checks and final booking validation help prevent overlapping reservations.',
  },
  {
    icon: Clock3,
    title: 'Know where things stand',
    description: 'Follow every request from pending review through approval, rejection, or cancellation.',
  },
]

const steps = [
  ['01', 'Find a resource', 'Explore campus spaces and equipment by type, location, and capacity.'],
  ['02', 'Choose your time', 'Check the slot and send a request with the details your team needs.'],
  ['03', 'Track your booking', 'See the decision and manage your upcoming reservations in one place.'],
]

export default function LandingPage() {
  return (
    <div className="landing">
      <header className="landing-header">
        <Link className="landing-brand" to="/" aria-label="ResourceHub home">
          <span className="brand-mark"><Building2 size={21} aria-hidden="true" /></span>
          <span>Resource<span className="brand-mark__accent">Hub</span></span>
        </Link>
        <nav className="landing-nav" aria-label="Main navigation">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <div className="landing-actions">
          <Link className="landing-login" to="/login">Log in</Link>
          <Link className="button button--primary button--small" to="/register">Get started <ArrowRight size={15} /></Link>
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-hero__copy">
            <span className="landing-kicker"><Sparkles size={14} /> CAMPUS RESOURCE MANAGEMENT</span>
            <h1>Make campus resources work <span>better for everyone.</span></h1>
            <p>One clear place to discover spaces, request equipment, and keep every campus booking on track.</p>
            <div className="landing-hero__actions">
              <Link className="button button--primary" to="/register">Create your account <ArrowRight size={16} /></Link>
              <Link className="button button--secondary" to="/login">Sign in</Link>
            </div>
            <div className="landing-proof"><CheckCircle2 size={17} /> Transparent requests. Fewer scheduling conflicts.</div>
          </div>
          <div className="landing-visual" aria-label="Resource booking overview illustration">
            <div className="landing-visual__grid" />
            <div className="booking-preview">
              <div className="booking-preview__top"><span className="booking-preview__icon"><Building2 size={17} /></span><span className="booking-preview__label">RESOURCE REQUEST</span><span className="status-badge status-badge--approved"><span className="status-badge__dot" /> Approved</span></div>
              <h2>Innovation Lab</h2>
              <p>Engineering Building · Room 204</p>
              <div className="booking-preview__rule" />
              <div className="booking-preview__time"><CalendarCheck2 size={17} /><span><strong>Today, 2:00 PM – 4:00 PM</strong><small>Team project session</small></span></div>
              <div className="booking-preview__footer"><span><span className="avatar avatar--small">AR</span> A request, clearly tracked</span><CheckCircle2 size={19} /></div>
            </div>
            <div className="floating-note"><span className="floating-note__check"><CheckCircle2 size={17} /></span><span><strong>Slot confirmed</strong><small>Booking status updated</small></span></div>
          </div>
        </section>

        <section id="features" className="landing-section">
          <div className="landing-section__heading">
            <span className="eyebrow">BUILT FOR CAMPUS LIFE</span>
            <h2>Everything in sync, from request to response</h2>
            <p>Less back-and-forth for people booking resources. More clarity for the teams managing them.</p>
          </div>
          <div className="benefit-grid">
            {benefits.map(({ icon: Icon, title, description }) => (
              <article className="benefit-card" key={title}>
                <span className="benefit-card__icon"><Icon size={20} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="steps-section">
          <div className="landing-section__heading">
            <span className="eyebrow">HOW IT WORKS</span>
            <h2>A straightforward way to get things done</h2>
          </div>
          <div className="steps-grid">
            {steps.map(([number, title, description]) => (
              <article className="step-card" key={number}>
                <span className="step-card__number">{number}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-cta">
          <div><h2>Ready to make your next campus booking?</h2><p>Create an account and find the resources that help your work happen.</p></div>
          <Link className="button button--primary" to="/register">Get started <ArrowRight size={16} /></Link>
        </section>
      </main>

      <footer className="landing-footer">
        <Link className="landing-brand" to="/"><span className="brand-mark"><Building2 size={18} /></span><span>Resource<span className="brand-mark__accent">Hub</span></span></Link>
        <span>Clearer bookings for a better-connected campus.</span>
        <span>© {new Date().getFullYear()} ResourceHub</span>
      </footer>
    </div>
  )
}
