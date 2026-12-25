'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../components/AuthProvider';
import { supabase } from '../../lib/supabaseClient';

export default function DeleteAccountPage() {
  const { user, signOut } = useAuth();
  const [txt, setTxt] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);

  async function go() {
    setBusy(true); setErr('');
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      const res = await fetch('/api/account/delete', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'Could not delete your account.');
      await signOut();
      setDone(true);
    } catch (e) { setErr(e.message || 'Could not delete your account.'); }
    setBusy(false);
  }

  return (
    <div className="wrap" style={{ maxWidth: 700 }}>
      <header>
        <div className="pin"></div>
        <h1>Verilo</h1>
        <Link href="/" className="back-link">← Back to home</Link>
      </header>
      <div className="profile-card">
        <h3>Delete your account</h3>
        {done ? (
          <p style={{ color: '#1F6F52', fontWeight: 700 }}>Your account and reviews have been deleted.</p>
        ) : (
          <>
            <p>You sign in on Verilo only to rate or review a service. You can delete that account and all reviews linked to it here.</p>
            <ul style={{ fontSize: 13.5, lineHeight: 1.6, paddingLeft: 18 }}>
              <li>Your login (email), name and your reviews are erased permanently.</li>
              <li>This cannot be undone.</li>
              <li>If you have a business listing, delete the listing first from its manage page, or email us and we will remove everything.</li>
            </ul>
            {user ? (
              <>
                <p style={{ fontSize: 13 }}>Signed in as <b>{user.email}</b></p>
                <input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="Type DELETE to confirm" style={{ width: '100%', boxSizing: 'border-box', padding: 10, borderRadius: 8, border: '1px solid #ddd', fontSize: 14 }} />
                {err && <p style={{ color: '#B3261E', fontSize: 13 }}>{err}</p>}
                <button type="button" disabled={busy || txt.trim() !== 'DELETE'} onClick={go} className="btn-primary" style={{ marginTop: 10, background: '#B3261E', opacity: busy || txt.trim() !== 'DELETE' ? 0.5 : 1 }}>
                  {busy ? 'Deleting...' : 'Delete my account'}
                </button>
              </>
            ) : (
              <p style={{ fontSize: 13.5 }}>
                Sign in first (open any listing and tap Rate), then come back to this page. Or email{' '}
                <a href="mailto:officialhector365@gmail.com?subject=Delete%20my%20Verilo%20account" style={{ color: '#8C6224' }}>officialhector365@gmail.com</a>{' '}
                from your account email with the word DELETE; we delete it within 30 days.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
