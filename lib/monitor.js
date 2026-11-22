// Error alerts (Sentry). NEXT_PUBLIC_SENTRY_DSN set na ho to kuch nahi karta.
// Koi personal data (email/IP) nahi bhejta.
let S = null;
export function initMonitor() {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn || typeof window === 'undefined' || S) return;
  import('@sentry/browser').then((mod) => {
    mod.init({
      dsn,
      environment: window.location.hostname,
      sendDefaultPii: false,
      tracesSampleRate: 0,
      denyUrls: [/extensions\//i, /^chrome-extension:\/\//i, /^moz-extension:\/\//i],
      ignoreErrors: ['ResizeObserver loop limit exceeded', 'ResizeObserver loop completed with undelivered notifications', 'Non-Error promise rejection captured'],
    });
    S = mod;
  }).catch(() => {});
}
export function reportError(err) {
  try { if (S) S.captureException(err); } catch (e) { /* ignore */ }
}
