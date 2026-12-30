import Link from 'next/link';

export const metadata = { title: 'Pricing & How It Works | Verilo' };

export default function PricingPage() {
  return (
    <div className="wrap" style={{ maxWidth: 700 }}>
      <header>
        <div className="pin"></div>
        <h1>Verilo</h1>
        <p className="tagline">Trusted local professionals — all in one place</p>
        <Link href="/" className="back-link">← Back to home</Link>
      </header>

      <div className="profile-card">
        <h3>What Verilo Is</h3>
        <p>
          Verilo is a local service directory. Plumbers, electricians, tutors, tailors,
          and other service providers create a public profile listing their name, service,
          experience, area, and contact number. Customers browse by city and category, view
          ratings and reviews, and call the provider directly — Verilo does not take a cut of
          any service payment between the customer and provider.
        </p>
      </div>

      <div className="profile-card">
        <h3>Sample Listing</h3>
        <p style={{ marginBottom: 10 }}>
          Here's a live example of a public service-provider profile on Verilo, showing the
          service, description, location, and contact option a customer sees:
        </p>
        <a
          href="https://verilo.officialhector365.workers.dev/city/anuppur/2f4cbeb2-07fe-4981-9507-d50e26761c1d"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#8C6224', fontWeight: 700 }}
        >
          View a sample listing →
        </a>
      </div>

      <div className="profile-card">
        <h3>Listing Fee for Service Providers</h3>
        <p style={{ marginBottom: 14 }}>
          Every new listing goes live immediately with a 30-day free trial. To stay visible after the
          trial, a provider chooses one of these plans (paid via Razorpay). Prices include GST.
        </p>
        <div style={{ display: 'grid', gap: 10 }}>
          <div style={{ background: '#F3EEDD', borderRadius: 10, padding: '12px 16px' }}>
            <strong>3 Months — ₹249</strong>
          </div>
          <div style={{ background: '#F3EEDD', borderRadius: 10, padding: '12px 16px' }}>
            <strong>6 Months — ₹399</strong> <span style={{ color: '#6B7280', fontSize: 13 }}>(save ₹99)</span>
          </div>
          <div style={{ background: '#F3EEDD', borderRadius: 10, padding: '12px 16px' }}>
            <strong>12 Months — ₹599</strong> <span style={{ color: '#6B7280', fontSize: 13 }}>(best value, save ₹397)</span>
          </div>
        </div>
        <p style={{ marginTop: 14, fontSize: 13, color: '#6B7280' }}>
          Plans do not renew automatically. Browsing listings and calling a provider is always free for customers. See our{' '}
          <Link href="/refund" style={{ color: '#8C6224' }}>Refund & Cancellation Policy</Link>{' '}
          and <Link href="/terms" style={{ color: '#8C6224' }}>Terms & Conditions</Link> for full details.
        </p>
      </div>

      <div className="profile-card">
        <h3>Business Details</h3>
        <p><strong>Operated by:</strong> Hector365</p>
        <p><strong>Address:</strong> 110/4 Chachai Abad, Ward No. 3, Amlai Road, Anuppur, Madhya Pradesh - 484116, India</p>
        <p><strong>Contact:</strong> <Link href="/contact" style={{ color: '#8C6224' }}>See Contact Us page →</Link></p>
      </div>
    </div>
  );
}
