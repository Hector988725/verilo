import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { razorpay } from '../../../../lib/razorpay';
import { supabaseAdmin } from '../../../../lib/supabaseClient';
import { notifyListingOwner } from '../../../../lib/pushServer';

export async function POST(req) {
  try {
    const body = await req.json();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, listing_id } = body;

    // Verify the payment signature — this proves the payment actually happened via Razorpay
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return NextResponse.json({ error: 'Invalid payment signature' }, { status: 400 });
    }

    // Fetch the order back from Razorpay to read how many months were actually
    // paid for — never trust a client-supplied value for this.
    const order = await razorpay.orders.fetch(razorpay_order_id);
    const months = parseInt(order.notes?.months || '1', 10);

    const admin = supabaseAdmin();

    await admin
      .from('payments')
      .update({ razorpay_payment_id, status: 'paid', period_start: new Date().toISOString() })
      .eq('razorpay_order_id', razorpay_order_id);

    // Active period badhao: bacha hua trial/paid samay nahi jaata — naya samay uske baad se judta hai
    const { data: cur } = await admin.from('listings').select('trial_ends_at').eq('id', listing_id).single();
    const curEnd = cur && cur.trial_ends_at ? new Date(cur.trial_ends_at) : null;
    const newTrialEnd = curEnd && curEnd.getTime() > Date.now() ? new Date(curEnd) : new Date();
    newTrialEnd.setMonth(newTrialEnd.getMonth() + months);
    await admin.from('listings').update({ trial_ends_at: newTrialEnd.toISOString(), is_active: true }).eq('id', listing_id);

    await notifyListingOwner(admin, listing_id, {
      title: '✅ Payment received',
      body: `Your Verilo listing is active for ${months} month${months > 1 ? 's' : ''}. Thank you!`,
      tag: 'paid-' + listing_id,
    });

    return NextResponse.json({ success: true, months });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
