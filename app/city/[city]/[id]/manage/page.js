'use client';
import { Suspense, useEffect, useState } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Script from 'next/script';
import { supabase } from '../../../../../lib/supabaseClient';
import { catLabel, initials } from '../../../../../lib/categories';
import { getMyToken, saveMyToken, forgetMyToken } from '../../../../../lib/ownership';

export default function ManageListingPage() {
  return (
    <Suspense fallback={<div className="wrap"><p style={{ textAlign: 'center', color: '#8A94A6' }}>Loading...</p></div>}>
      <ManageContent />
    </Suspense>
  );
}

function ManageContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isWelcome = searchParams.get('welcome') === '1';
  const city = decodeURIComponent(params.city);
  const id = params.id;

  const [listing, setListing] = useState(null);
  const [allowed, setAllowed] = useState(null);
  const [payingNow, setPayingNow] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [justPaid, setJustPaid] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    checkAccess();
  }, [id]);

  async function checkAccess() {
    const tokenFromUrl = searchParams.get('t');

    const savedToken = getMyToken(id);
    if (savedToken) {
      setAllowed(true);
      load();
      return;
    }

    if (tokenFromUrl) {
      try {
        const res = await fetch('/api/verify-manage-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ listing_id: id, token: tokenFromUrl }),
        });
        const result = await res.json();
        if (result.valid) {
          // Valid secret link — grant access and remember the actual token
          // on this device (not just the id), so future actions like edit,
          // delete, or availability changes can be verified server-side.
          saveMyToken(id, tokenFromUrl);
          setAllowed(true);
          load();
          return;
        }
      } catch (e) {}
    }

    setAllowed(false);
  }

  async function load() {
    // Explicit column list (no manage_token — this page doesn't need to
    // read it back, it's only ever verified, never displayed).
    const { data } = await supabase
      .from('listings')
      .select('id, name, service, phone, area, photo_url, is_active, is_available, unavailable_note, trial_ends_at, is_autopay, subscription_status')
      .eq('id', id)
      .single();
    setListing(data);
  }

  async function toggleAvailability() {
    const goingAvailable = listing.is_available === false;
    let note = null;
    if (!goingAvailable) {
      note = prompt('Optional: when will you be available again? (e.g. "Back on Monday", "Available after 5 PM")') || null;
    }
    await fetch('/api/listing/availability', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        listing_id: id,
        token: getMyToken(id),
        is_available: goingAvailable,
        unavailable_note: goingAvailable ? null : note,
      }),
    });
    load();
  }

  const PLAN_LABELS = {
    3: { title: '3 Months', price: '₹249', note: 'About ₹83/month · GST included' },
    6: { title: '6 Months', price: '₹399', note: 'About ₹67/month · Save ₹99' },
    12: { title: '12 Months', price: '₹599', note: 'BEST VALUE · About ₹50/month · Save ₹397' },
  };

  async function handlePayNow(months) {
    if (months === 'auto') return handleStartAutopay();

    setPayingNow(true);
    try {
      const res = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listing_id: id, months }),
      });
      const order = await res.json();
      if (!order.id) throw new Error(order.error || 'Could not create payment order');

      const rzp = new window.Razorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        name: 'Verilo',
        description: `Listing fee — ${months} month${months > 1 ? 's' : ''}`,
        order_id: order.id,
        handler: async function (response) {
          await fetch('/api/razorpay/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...response, listing_id: id }),
          });
          setJustPaid(true);
          load();
        },
        prefill: { contact: listing.phone },
        theme: { color: '#9C2E20' },
      });
      rzp.open();
    } catch (err) {
      alert(err.message);
    } finally {
      setPayingNow(false);
    }
  }

  // ₹30/month plan — sets up Razorpay AutoPay (recurring) instead of a
  // one-time order, so the provider doesn't have to remember to renew.
  async function handleStartAutopay() {
    setPayingNow(true);
    try {
      const res = await fetch('/api/razorpay/create-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listing_id: id }),
      });
      const subscription = await res.json();
      if (!subscription.id) throw new Error(subscription.error || 'Could not start AutoPay');

      const rzp = new window.Razorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        subscription_id: subscription.id,
        name: 'Verilo',
        description: 'Monthly listing fee — AutoPay',
        handler: async function (response) {
          await fetch('/api/razorpay/verify-subscription', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...response, listing_id: id }),
          });
          setJustPaid(true);
          load();
        },
        prefill: { contact: listing.phone },
        theme: { color: '#9C2E20' },
      });
      rzp.open();
    } catch (err) {
      alert(err.message);
    } finally {
      setPayingNow(false);
    }
  }

  async function handleCancelAutopay() {
    const sure = confirm('This will stop future monthly AutoPay charges. Your listing will stay active until the current paid period ends. Continue?');
    if (!sure) return;
    setCancelling(true);
    try {
      const res = await fetch('/api/razorpay/cancel-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listing_id: id, token: getMyToken(id) }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error || 'Could not cancel AutoPay');
      load();
    } catch (err) {
      alert(err.message);
    } finally {
      setCancelling(false);
    }
  }

  async function handleDelete() {
    const sure = confirm('This will permanently remove your listing from Verilo. This cannot be undone. Continue?');
    if (!sure) return;
    setDeleting(true);
    await fetch('/api/listing/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listing_id: id, token: getMyToken(id) }),
    });
    forgetMyToken(id);
    router.push(`/city/${encodeURIComponent(city)}`);
  }

  if (allowed === false) {
    return (
      <div className="wrap">
        <header><div className="pin"></div><h1>Verilo</h1></header>
        <div className="empty">
          <div className="empty-title">Access Not Verified</div>
          <div>
            This page can only be opened using your private management link, or from the
            device that originally added the listing.{' '}
            <Link href={`/city/${encodeURIComponent(city)}/find`} style={{ color: '#A9782E' }}>
              Lost your link? →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (allowed === null || !listing) {
    return <div className="wrap"><p style={{ textAlign: 'center', color: '#8A94A6' }}>Loading...</p></div>;
  }



  return (
    <div className="wrap">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <Link href={`/city/${encodeURIComponent(city)}/${id}`} className="back-link">← View my public profile</Link>

      {isWelcome && (
        <div className="profile-card" style={{ background: '#FFFFFF', border: '1.5px solid rgba(36,31,22,0.12)' }}>
          <h3>📱 Get the Verilo Provider app</h3>
          <p style={{ margin: '0 0 10px' }}>
            Manage your listing and see your reviews in one tap from your home screen.
          </p>
          {/* Plain link on purpose: the provider area is its own installable app and must load fresh. */}
          <a href="/provider/dashboard?install=1" className="btn-primary" style={{ display: 'inline-block', width: 'auto', padding: '8px 16px', textDecoration: 'none', margin: 0 }}>
            Open Provider app
          </a>
        </div>
      )}

      {isWelcome && listing.is_active && listing.trial_ends_at && (
        <div className="profile-card" style={{ background: 'rgba(46,107,78,0.12)', border: '1.5px solid #1F6F52' }}>
          <h3 style={{ color: '#1F6F52' }}>🎉 Your listing is live!</h3>
          <p style={{ margin: 0 }}>
            Customers in {city} can see you now. Your free trial runs until{' '}
            <strong>{new Date(listing.trial_ends_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>.
            Bookmark this page — it's where you'll manage your listing and choose a plan after the trial.
          </p>
        </div>
      )}

      {isWelcome && !listing.is_active && (
        <div className="profile-card" style={{ background: '#F3EEDD', border: '1.5px dashed #8C6224' }}>
          <h3>👋 Almost there!</h3>
          <p style={{ margin: 0 }}>
            Your listing is saved but not visible to customers yet. Complete a payment below to
            go live in {city}. Bookmark this page — it's where you'll always manage your listing.
          </p>
        </div>
      )}

      {justPaid && (
        <div className="profile-card" style={{ background: 'rgba(46,107,78,0.12)', border: '1.5px solid #1F6F52' }}>
          <h3 style={{ color: '#1F6F52' }}>✅ Payment successful — you're live!</h3>
          <p style={{ margin: 0 }}>
            Your listing is now visible to customers, active until{' '}
            <strong>{new Date(listing.trial_ends_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>.
            Thank you for keeping Verilo running!
          </p>
        </div>
      )}

      <div className="profile-header">
        <div className="profile-avatar">
          {listing.photo_url ? <img src={listing.photo_url} alt="" /> : initials(listing.name)}
        </div>
        <h2 className="profile-name">{listing.name}</h2>
        <div className="profile-service">{catLabel(listing.service)}</div>
        {listing.area && <p className="profile-meta">📍 {listing.area}</p>}
      </div>

      <div className="profile-card">
        <h3>Availability</h3>
        <p style={{ fontWeight: 700, color: listing.is_available === false ? '#9C2E20' : '#1F6F52', marginBottom: 4 }}>
          {listing.is_available === false ? '🔴 Marked as Not Available' : '🟢 Marked as Available'}
        </p>
        {listing.is_available === false && listing.unavailable_note && (
          <p style={{ fontSize: 13, color: '#6B7280', marginBottom: 10 }}>{listing.unavailable_note}</p>
        )}
        <button
          className="btn-primary"
          onClick={toggleAvailability}
          style={{ marginTop: 8, background: listing.is_available === false ? '#1F6F52' : '#6B7280' }}
        >
          {listing.is_available === false ? 'Mark as Available' : 'Mark as Not Available'}
        </button>
      </div>

      <div className="profile-card">
        {!listing.is_active && (
          <div style={{ background: '#F3EEDD', border: '1.5px dashed #8A94A6', borderRadius: 10, padding: '10px 12px', marginBottom: 14 }}>
            <strong style={{ color: '#6B7280' }}>🔒 Your listing isn't visible to customers yet</strong>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6B7280' }}>
              Complete a payment below to publish it. This also applies if a past payment lapsed.
            </p>
          </div>
        )}
        <h3>{listing.is_active ? 'Renew your listing' : 'Activate your listing'}</h3>
        <p style={{ marginBottom: 10 }}>
          Choose a plan below — longer plans save you money and mean fewer things to remember.
        </p>
        <ul style={{ margin: '0 0 14px', paddingLeft: 18, fontSize: 13, color: '#6B7280' }}>
          <li>Stay visible to everyone searching in {city}</li>
          <li>Keep your rating & reviews public and growing</li>
          <li>Just ₹1.6/day on the 12-month plan — all prices include GST</li>
        </ul>

        {listing.is_autopay && listing.subscription_status !== 'cancelled' ? (
          <div style={{ background: 'rgba(46,107,78,0.12)', border: '1.5px solid #1F6F52', borderRadius: 10, padding: '12px 14px', marginBottom: 10 }}>
            <strong style={{ color: '#1F6F52' }}>
              🔁 AutoPay is ON — ₹30 renews automatically every month
              {listing.subscription_status === 'pending' && ' (last charge retrying…)'}
            </strong>
            <p style={{ margin: '6px 0 10px', fontSize: 13, color: '#6B7280' }}>
              No action needed. You can cancel anytime — you'll keep access until the current paid period ends.
            </p>
            <button
              onClick={handleCancelAutopay}
              disabled={cancelling}
              style={{ background: 'none', border: 'none', color: '#9C2E20', fontSize: 13, textDecoration: 'underline', cursor: 'pointer', padding: 0 }}
            >
              {cancelling ? 'Cancelling...' : 'Cancel AutoPay'}
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {[3, 6, 12].map((m) => (
              <button
                key={m}
                className="btn-primary"
                onClick={() => handlePayNow(m)}
                disabled={payingNow}
                style={{
                  marginTop: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  background: m === 12 ? '#8C6224' : m === 6 ? '#9C2E20' : '#6B7280', textAlign: 'left', padding: '12px 16px',
                }}
              >
                <span>
                  <strong>{PLAN_LABELS[m].title}</strong> — {PLAN_LABELS[m].price}
                  {PLAN_LABELS[m].note && (
                    <span style={{ display: 'block', fontSize: 11.5, fontWeight: 500, opacity: 0.9 }}>{PLAN_LABELS[m].note}</span>
                  )}
                </span>
                <span>{payingNow ? '...' : '→'}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="profile-card" style={{ textAlign: 'center' }}>
        <Link
          href={`/city/${encodeURIComponent(city)}/${id}/edit`}
          style={{ color: '#8C6224', fontWeight: 700, textDecoration: 'underline', fontSize: 14.5 }}
        >
          ✏️ Edit my listing details
        </Link>
      </div>

      <div className="profile-card" style={{ textAlign: 'center' }}>
        <button
          onClick={handleDelete}
          disabled={deleting}
          style={{
            background: 'none', border: 'none', color: '#9C2E20', fontSize: 13, textDecoration: 'underline', cursor: 'pointer',
          }}
        >
          {deleting ? 'Removing...' : 'Permanently delete my listing'}
        </button>
      </div>
    </div>
  );
}
