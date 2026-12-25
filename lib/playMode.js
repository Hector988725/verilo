'use client';
import { useEffect, useState } from 'react';

// Google Play wale app ka start address "/?src=play" hota hai. Jo bhi us se khule use yaad rakhte hain,
// taaki app ke andar provider ka paid hissa (listing banana, pricing, dashboard) na dikhe.
// Browser / PWA se aane wale users par kuch nahi badalta.
const KEY = 'verilo_play_app';

export function detectPlayApp() {
  if (typeof window === 'undefined') return false;
  try {
    if (new URLSearchParams(window.location.search).get('src') === 'play') localStorage.setItem(KEY, '1');
    if (document.referrer && document.referrer.startsWith('android-app://')) localStorage.setItem(KEY, '1');
    return localStorage.getItem(KEY) === '1';
  } catch { return false; }
}

export function usePlayApp() {
  const [play, setPlay] = useState(false);
  useEffect(() => { setPlay(detectPlayApp()); }, []);
  return play;
}
