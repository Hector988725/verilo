'use client';
import { useEffect } from 'react';
import { initMonitor } from '../lib/monitor';

export default function Monitor() {
  useEffect(() => { initMonitor(); }, []);
  return null;
}
