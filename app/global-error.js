'use client';
import { useEffect } from 'react';
import { initMonitor, reportError } from '../lib/monitor';

// Poora page crash ho to safed screen ke bajay saaf message; error alert bhi jaata hai.
export default function GlobalError({ error, reset }) {
  useEffect(() => { initMonitor(); setTimeout(() => reportError(error), 1500); }, [error]);
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#FAF8F4', display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <div style={{ maxWidth: 360, textAlign: 'center', background: '#fff', border: '1px solid #E6DFD2', borderRadius: 14, padding: 22 }}>
          <div style={{ fontSize: 30 }}>😕</div>
          <h2 style={{ margin: '8px 0 6px', fontSize: 17 }}>Something went wrong</h2>
          <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#5C5747' }}>Kuch gadbad ho gayi. Dobara try karein.</p>
          <button onClick={() => reset()} style={{ width: '100%', background: '#14342A', color: '#fff', border: 'none', borderRadius: 10, padding: '12px 0', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>Try again</button>
        </div>
      </body>
    </html>
  );
}
