import { Eye, FileSearch, Lock, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { GlassPanel } from '@/components/ui/GlassPanel';

const pillars = [
  {
    icon: <Lock className="h-5 w-5 text-primary" />,
    title: 'Secure Examination Engine',
    description:
      'Role-scoped access, server-authoritative timers, protected answer keys, autosave, and transactional duplicate-submission prevention.',
  },
  {
    icon: <Eye className="h-5 w-5 text-accent" />,
    title: 'Consent-Based Proctoring',
    description:
      'Explicit browser screen-capture permission, configurable intervals, non-punitive three-strike review flags, and private evidence storage.',
  },
  {
    icon: <ShieldCheck className="h-5 w-5 text-status-success" />,
    title: 'Security Operations Center',
    description:
      'Centralized security event monitoring, login anomaly analysis, incident workflows, and explainable rule-based risk assessments.',
  },
  {
    icon: <FileSearch className="h-5 w-5 text-status-info" />,
    title: 'Digital Forensics & Integrity',
    description:
      'SHA-256 evidence digests, hash-chained audit logs, verified access history, and strict chain-of-custody records.',
  },
];

export function LandingPage() {
  return (
    <div data-theme="student" className="min-h-screen se-bg-ambient text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 text-ink no-underline">
            <span className="flex h-9 w-9 items-center justify-center rounded-control bg-primary text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold">SafeExam</span>
          </Link>
          <div className="flex items-center gap-2.5">
            <Link to="/login">
              <Button variant="primary" size="sm">
                Sign in
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <section className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            Cybersecure Academic Assessment Platform
          </span>
          <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
            Trustworthy Online Examinations with Built-In Digital Forensics
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-ink-muted">
            SafeExam unifies secure exam delivery, transparent browser-based proctoring, Security
            Operations monitoring, and tamper-evident evidence handling in one role-protected
            platform.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/login">
              <Button size="lg">Continue to Sign in</Button>
            </Link>
            <a href="#capabilities">
              <Button variant="outline" size="lg">
                Explore capabilities
              </Button>
            </a>
          </div>
        </section>

        <section
          id="capabilities"
          className="mt-16 grid grid-cols-1 gap-5 sm:grid-cols-2"
          aria-label="Core platform capabilities"
        >
          {pillars.map((pillar) => (
            <GlassPanel key={pillar.title} className="bg-surface/90">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-control bg-secondary">
                {pillar.icon}
              </div>
              <h2 className="m-0 font-display text-lg font-semibold text-ink">{pillar.title}</h2>
              <p className="mt-2 mb-0 text-sm leading-relaxed text-ink-muted">
                {pillar.description}
              </p>
            </GlassPanel>
          ))}
        </section>

        <section className="mt-12 rounded-panel border border-line bg-surface p-6 text-sm text-ink-muted">
          <h2 className="m-0 font-display text-base font-semibold text-ink">
            Transparency & Monitoring Notice
          </h2>
          <p className="mt-2 mb-0 leading-relaxed">
            SafeExam never bypasses browser permissions. Screen capture uses explicit consent via
            the browser Screen Capture API and stops immediately when revoked. Copy/paste monitoring
            applies only inside the active exam tab and never collects clipboard contents. Automated
            alerts and risk scores strictly assist human faculty and security reviewers.
          </p>
        </section>
      </main>
    </div>
  );
}
