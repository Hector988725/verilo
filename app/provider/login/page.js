'use client';
import PasswordMeter from '../../../components/PasswordMeter';
import { passwordError } from '../../../lib/password';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../../components/AuthProvider';

export default function ProviderLoginPage() {
  return (
    <Suspense fallback={<div className="wrap"><p style={{ textAlign: 'center', color: 'var(--muted)' }}>Loading...</p></div>}>
      <ProviderLoginContent />
    </Suspense>
  );
}

function ProviderLoginContent() {
  const { user, signUp, signIn, signInWithGoogle, resetPassword } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get('next') || '/provider/dashboard';

  // If Supabase already established a session on this page load — e.g. the
  // user just clicked their email confirmation link, which lands back here
  // with ?next= preserved — skip straight to where they were heading
  // instead of making them sign in again.
  useEffect(() => {
    if (user) router.replace(next);
  }, [user, next]);

  // Last dekhi hui city (ya ?next=/city/<city>/... se) — "← <city>" link ke liye.
  const [lastCity, setLastCity] = useState(null);
  useEffect(() => {
    let c = null;
    try { c = JSON.parse(sessionStorage.getItem('verilo_last_city') || 'null'); } catch (e) {}
    if (!c) {
      const m = /^\/city\/([^/?]+)/.exec(next);
      if (m) {
        const st = /[?&]state=([^&]+)/.exec(next);
        try { c = { city: decodeURIComponent(m[1]), state: st ? decodeURIComponent(st[1]) : '' }; } catch (e) {}
      }
    }
    if (c && c.city) setLastCity(c);
  }, [next]);

  const [mode, setMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [gBusy, setGBusy] = useState(false);

  // Google, Facebook/Instagram/WhatsApp jaise in-app browser me login nahi karne deta
  async function handleGoogle() {
    setErr(''); setInfo('');
    let embedded = false;
    try { embedded = /FBAN|FBAV|Instagram|Line\/|; wv\)|WhatsApp/i.test(navigator.userAgent || ''); } catch (e) {}
    if (embedded) { setErr('Google login does not work inside this app. Open this page in Chrome (menu ⋮ → Open in Chrome).'); return; }
    setGBusy(true);
    const { error } = await signInWithGoogle();
    if (error) {
      setErr(/provider is not enabled|Unsupported provider/i.test(error.message || '') ? 'Google login is not available right now. Please use email.' : (error.message || 'Could not start Google login'));
      setGBusy(false);
    }
  }
  // 'signup' / 'forgot' = mail bhej di gayi: tab form chhupakar sirf "mail check karo" sandesh dikhao
  const [sent, setSent] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setErr('');
    setInfo('');

    if (mode === 'forgot') {
      if (!email.trim()) { setErr('Please enter your email.'); return; }
      setBusy(true);
      try {
        const { error } = await resetPassword(email.trim());
        if (error) setErr(error.message);
        else setSent('forgot');
      } catch (err2) {
        setErr(err2?.message || 'Something went wrong. Please try again.');
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!email.trim() || !password) { setErr('Please fill in email and password.'); return; }
    if (mode === 'signup' && !name.trim()) { setErr('Please enter your name.'); return; }
    if (mode === 'signup') { const pe = passwordError(password, { email }); if (pe) { setErr(pe); return; } }

    setBusy(true);
    try {
      if (mode === 'signup') {
        const { error } = await signUp(name.trim(), email.trim(), password);
        if (error) setErr(error.message);
        else setSent('signup');
      } else {
        const { error } = await signIn(email.trim(), password);
        if (error) { setErr(error.message); return; }
        router.push(next);
        return;
      }
    } catch (err2) {
      setErr(err2?.message || 'Something went wrong. Please check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="city-screen">
      <div style={{ width: '100%', maxWidth: 360, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8 }}>
        <Link href="/" replace style={{ fontFamily: "'Rozha One', serif", fontSize: 20, color: 'var(--navy)', textDecoration: 'none' }}>← Verilo</Link>
        {lastCity && (
          <Link
            href={`/city/${encodeURIComponent(lastCity.city)}${lastCity.state ? '?state=' + encodeURIComponent(lastCity.state) : ''}`}
            replace
            style={{ fontSize: 13, fontWeight: 700, color: 'var(--brand-green)', textDecoration: 'none', border: '1.5px solid var(--brand-green)', borderRadius: 999, padding: '5px 12px' }}
          >📍 {lastCity.city}</Link>
        )}
      </div>
      <div className="pin"></div>
      <h1>Verilo</h1>
      <p className="tagline">Service Provider Login</p>
      <p style={{ fontSize: 13, color: 'var(--muted)', maxWidth: 320, marginTop: -8 }}>
        List your business, manage it anytime, and pay to stay visible — all from one account.
      </p>

      {sent ? (
        <div className="form-card" style={{ width: '100%', maxWidth: 360, marginTop: 20, textAlign: 'left' }}>
          <div style={{ background: 'rgba(31,111,82,0.1)', border: '1.5px solid #1F6F52', borderRadius: 10, padding: '14px 14px' }}>
            <p style={{ color: '#1F6F52', fontSize: 15, fontWeight: 700, margin: 0 }}>
              {sent === 'signup' ? '✅ Account created! Ab apna email check karo' : '✅ Reset link bhej diya gaya hai'}
            </p>
            <p style={{ color: 'var(--ink)', fontSize: 13.5, margin: '8px 0 0', lineHeight: 1.5 }}>
              {sent === 'signup'
                ? <>Humne <b>{email.trim()}</b> par confirmation link bheja hai. Inbox ke saath <b>Spam / Promotions</b> folder bhi dekho. Link par click karte hi aap seedha andar aa jaoge.</>
                : <>Agar <b>{email.trim()}</b> par account hai to reset link bhej diya gaya hai. Inbox aur <b>Spam</b> folder dekho.</>}
            </p>
          </div>
          {sent === 'signup' && (
            <button className="btn-primary" type="button" onClick={() => { setSent(''); setMode('signin'); setPassword(''); setErr(''); setInfo(''); }} style={{ marginTop: 14 }}>
              Maine confirm kar liya — Sign In
            </button>
          )}
          <p style={{ textAlign: 'center', marginTop: 12 }}>
            <span onClick={() => { setSent(''); setPassword(''); setErr(''); setInfo(''); if (sent === 'forgot') setMode('signin'); }} style={{ fontSize: 12.5, color: 'var(--muted)', textDecoration: 'underline', cursor: 'pointer' }}>
              {sent === 'signup' ? 'Galat email? Dobara bharo' : '← Back to Sign In'}
            </span>
          </p>
        </div>
      ) : (
      <div className="form-card" style={{ width: '100%', maxWidth: 360, marginTop: 20, textAlign: 'left' }}>
        {mode !== 'forgot' && (
          <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
            <button type="button" className={'tab' + (mode === 'signin' ? ' active' : '')} onClick={() => { setMode('signin'); setErr(''); setInfo(''); }} style={{ flex: 1, textAlign: 'center' }}>Sign In</button>
            <button type="button" className={'tab' + (mode === 'signup' ? ' active' : '')} onClick={() => { setMode('signup'); setErr(''); setInfo(''); }} style={{ flex: 1, textAlign: 'center' }}>Register as Provider</button>
          </div>
        )}
        {mode === 'forgot' && (
          <p style={{ fontSize: 13.5, color: 'var(--muted)', marginBottom: 4 }}>
            Enter the email on your provider account — we'll send you a link to reset your password.
          </p>
        )}

        {mode !== 'forgot' && (
          <div style={{ margin: '4px 0 10px' }}>
            <button type="button" onClick={handleGoogle} disabled={gBusy}
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, background: '#fff', color: '#1A1A1A', fontWeight: 700, fontSize: 14.5, border: '1.5px solid var(--line-strong)', borderRadius: 10, padding: '11px 0', cursor: gBusy ? 'wait' : 'pointer', fontFamily: 'inherit' }}>
              <span aria-hidden="true" style={{ fontWeight: 900, fontSize: 17, color: '#4285F4', fontFamily: 'Arial, sans-serif' }}>G</span>
              {gBusy ? 'Opening Google...' : mode === 'signup' ? 'Sign up with Google' : 'Sign in with Google'}
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--muted)', fontSize: 12, marginTop: 10 }}>
              <span style={{ flex: 1, height: 1, background: 'var(--line)' }} />or use email<span style={{ flex: 1, height: 1, background: 'var(--line)' }} />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <>
              <label>Your Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rahul Sharma" />
            </>
          )}
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          {mode !== 'forgot' && (
            <>
              <label>Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'Create a strong password' : 'Password'}
                  style={{ paddingRight: 44 }}
                />
                <button type="button" onClick={() => setShowPass((s) => !s)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: 'var(--muted)', padding: 4 }}>
                  {showPass ? '🙈' : '👁️'}
                </button>
              </div>
              {mode === 'signup' && <div style={{ marginTop: 8 }}><PasswordMeter password={password} email={email} /></div>}
            </>
          )}
          {mode === 'signin' && (
            <p style={{ textAlign: 'right', marginTop: 6 }}>
              <span onClick={() => { setMode('forgot'); setErr(''); setInfo(''); }} style={{ fontSize: 12.5, color: 'var(--muted)', textDecoration: 'underline', cursor: 'pointer' }}>
                Forgot password?
              </span>
            </p>
          )}
          {err && <p style={{ color: 'var(--vermillion)', fontSize: 13, marginTop: 8 }}>{err}</p>}
          {info && (
            <div style={{ background: 'rgba(31,111,82,0.1)', border: '1.5px solid #1F6F52', borderRadius: 10, padding: '10px 12px', marginTop: 10 }}>
              <p style={{ color: '#1F6F52', fontSize: 13, fontWeight: 600, margin: 0 }}>{info}</p>
            </div>
          )}
          <button className="btn-primary" type="submit" disabled={busy}>
            {busy ? 'Please wait...' : mode === 'forgot' ? 'Send Reset Link' : mode === 'signup' ? 'Create Provider Account' : 'Sign In'}
          </button>
          {mode === 'forgot' && (
            <p style={{ textAlign: 'center', marginTop: 10 }}>
              <span onClick={() => { setMode('signin'); setErr(''); setInfo(''); }} style={{ fontSize: 12.5, color: 'var(--muted)', textDecoration: 'underline', cursor: 'pointer' }}>
                ← Back to Sign In
              </span>
            </p>
          )}
        </form>
      </div>
      )}
    </div>
  );
}
