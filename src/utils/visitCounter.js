// Simple anonymous counts, seen at https://cozydesk.goatcounter.com (no cookies, no names, no desk content).
// 'cozydesk_counts' = 'on' is written only when a new visitor enters from the welcome screen, where we tell them.
// People who used CozyDesk before that have no flag and are never counted. Settings has an off switch.
import { timerStore } from './timerStore';

const KEY = 'cozydesk_counts';
const LIVE_HOST = 'app.cozydesk.app'; // test copies on localhost never count
const sent = new Set();               // each thing at most once per page load

export const countsOn = () => {
  try { return localStorage.getItem(KEY) === 'on'; } catch { return false; }
};
export const setCounts = (on) => {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* storage blocked: nothing is counted */ }
};

export function count(name, title) {
  if (window.location.hostname !== LIVE_HOST || !countsOn() || sent.has(name)) return;
  sent.add(name);
  const img = new Image();
  img.referrerPolicy = 'no-referrer';
  img.src = `https://cozydesk.goatcounter.com/count?e=true&p=${encodeURIComponent(name)}&t=${encodeURIComponent(title)}&rnd=${Date.now()}`;
}

// Called once at startup.
export function startCounting() {
  try {
    const firstDay = localStorage.getItem('cozydesk_terms_v1');
    const today = new Date().toISOString().slice(0, 10);
    if (firstDay && firstDay !== today) count('app-came-back', 'App: came back another day');
  } catch { /* ignore */ }
  timerStore.subscribe(() => {
    if (timerStore.getState().isRunning) count('app-focus-started', 'App: pressed Start Focus');
  });
}
