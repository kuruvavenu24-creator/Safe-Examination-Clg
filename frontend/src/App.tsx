import { ShieldCheck } from 'lucide-react';
import { clientEnv } from '@/config/env';

export default function App() {
  return (
    <main
      data-theme="student"
      className="min-h-screen grid place-items-center bg-canvas px-4 py-8 text-ink"
    >
      <section className="w-full max-w-lg rounded-panel border border-line bg-surface p-8 shadow-glass">
        <div className="mb-3 flex items-center gap-3">
          <ShieldCheck className="h-7 w-7 text-primary" aria-hidden="true" />
          <h1 className="m-0 font-display text-2xl font-bold">{clientEnv.appName}</h1>
        </div>
        <p className="m-0 text-sm leading-relaxed text-ink-muted">
          Frontend foundation, Tailwind CSS, and three-theme design tokens are configured.
        </p>
      </section>
    </main>
  );
}
