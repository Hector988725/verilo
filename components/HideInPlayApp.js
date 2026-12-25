'use client';
import { usePlayApp } from '../lib/playMode';

// Andar ka hissa Google Play wale app me nahi dikhta (browser / PWA me dikhta hai).
export default function HideInPlayApp({ children }) {
  const play = usePlayApp();
  return play ? null : children;
}
