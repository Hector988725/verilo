import { NextResponse } from 'next/server';
import { razorpay } from '../../../../lib/razorpay';
import { supabaseAdmin } from '../../../../lib/supabaseClient';

// Plan pricing: months -> amount in paise. Longer plans are discounted to
// encourage upfront payment (better cash flow, fewer reminders needed).
// Final daam, GST-inclusive. Mahine wala (1) plan band hai.
const PLANS = {
  3: 24900,   // ₹249 for 3 months
  6: 39900,   // ₹399 for 6 months
  12: 59900,  // ₹599 for 12 months
};

export async function POST(req) {
  try {
    const { listing_id, months } = await req.json();
    if (!listing_id) return NextResponse.json({ error: 'listing_id required' }, { status: 400 });

    const plan = Number(months);
    if (!PLANS[plan]) return NextResponse.json({ error: 'Choose a 3, 6 or 12 month plan' }, { status: 400 });
    const amount = PLANS[plan];

    const order = await razorpay.orders.create({
      amount,
      currency: 'INR',
      // Razorpay caps `receipt` at ~40 chars. A full UUID listing_id plus a
      // prefix and timestamp was blowing past that, so we use a short hash
      // of the listing_id instead of the full UUID, and a shorter timestamp.
      receipt: `l_${listing_id.replace(/-/g, '').slice(0, 20)}_${Date.now().toString(36)}`,
      notes: { listing_id, months: String(plan) },
    });

    const admin = supabaseAdmin();
    const { error: dbError } = await admin.from('payments').insert({
      listing_id,
      razorpay_order_id: order.id,
      amount_paise: amount,
      status: 'created',
    });
    if (dbError) {
      console.error('[create-order] Supabase insert failed:', dbError);
      return NextResponse.json({ error: `Database error: ${dbError.message}` }, { status: 500 });
    }

    return NextResponse.json({ ...order, months: plan });
  } catch (err) {
    // Razorpay's SDK often throws a plain object like
    // { statusCode, error: { code, description } } instead of a real Error,
    // so err.message can be undefined. Pull the real reason out either way.
    const razorpayDescription = err?.error?.description;
    const message = razorpayDescription || err?.message || 'Unknown error creating payment order';
    console.error('[create-order] Failed:', JSON.stringify(err, null, 2));
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
