import { ShieldCheck } from 'lucide-react';
import { clientEnv } from '@/config/env';

export default function App() {
  return (
    <main
      data-theme="student"
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: '1.5rem',
      }}
    >
      <section
        style={{
          maxWidth: '34rem',
          width: '100%',
          background: '#ffffff',
          border: '1px solid #dce5f5',
          borderRadius: '18px',
          padding: '2rem',
          boxShadow: '0 12px 32px rgba(36, 50, 75, 0.08)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
          <ShieldCheck size={28} color="#5277E8" aria-hidden="true" />
          <h1 style={{ margin: 0, fontFamily: "'Manrope', sans-serif", fontSize: '1.5rem' }}>
            {clientEnv.appName}
          </h1>
        </div>
        <p style={{ margin: 0, color: '#71809b', fontSize: '0.95rem', lineHeight: 1.6 }}>
          Frontend foundation initialized. Theme system, portal routing, and dashboards will be implemented in upcoming phases.
        </p>
      </section>
    </main>
  );
}
