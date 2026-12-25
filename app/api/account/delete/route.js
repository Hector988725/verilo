import { NextResponse } from 'next/server';
import { supabaseAdmin } from '../../../../lib/supabaseClient';
import { getUserFromRequest } from '../../../../lib/serverAuth';

// Customer apna account delete kare (Google Play ki shart).
// Reviews hata diye jate hain, phir login account hamesha ke liye delete.
// Jis account ki koi listing hai (provider), use yahan se delete nahi kar sakte — pehle listing delete karni hogi.
export async function POST(req) {
  try {
    const admin = supabaseAdmin();
    const user = await getUserFromRequest(req, admin);
    if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

    const { data: owned, error: ownedErr } = await admin.from('listings').select('id').eq('owner_id', user.id).limit(1);
    if (ownedErr) return NextResponse.json({ error: 'Could not check your account. Please try again.' }, { status: 500 });
    if (owned && owned.length) {
      return NextResponse.json({
        error: 'This account has a business listing. Delete your listing first from its manage page, or contact us and we will delete everything for you.',
      }, { status: 409 });
    }

    const { error: rErr } = await admin.from('ratings').delete().eq('customer_id', user.id);
    if (rErr) return NextResponse.json({ error: 'Could not delete your reviews. Please try again.' }, { status: 500 });

    const { error: dErr } = await admin.auth.admin.deleteUser(user.id);
    if (dErr) return NextResponse.json({ error: 'Could not delete your account. Please try again or contact us.' }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
  }
}
