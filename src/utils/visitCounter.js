// Simple anonymous counts, seen at https://cozydesk.goatcounter.com (no cookies, no names, no desk content).
// 'cozydesk_counts' = 'on' is written only when a new visitor enters from the welcome screen, where we tell them.
// People who used CozyDesk before that have no flag and are never counted. Settings has an off switch.
import { timerStore } from './timerStore';

const KEY = 'cozydesk_counts';
const LIVE_HOST = 'app.cozydesk.app'; // test copies on localhost never count
// Andy's own browsers are not counted: open https://app.cozydesk.app/#toggle-goatcounter once in each browser (again = back on).
// The same words work on cozydesk.app, where GoatCounter's own script does it. His home address is also on "Ignore IPs" there.
const SKIP = 'skipgc';
const skipped = () => { try { return localStorage.getItem(SKIP) === 't'; } catch { return false; } };
function toggleSkip() {
  if (window.location.hash !== '#toggle-goatcounter') return;
  const on = !skipped();
  try { if (on) localStorage.setItem(SKIP, 't'); else localStorage.removeItem(SKIP); } catch { return; }
  window.history.replaceState(null, '', window.location.pathname + window.location.search); // a refresh must not switch it back
  const note = document.createElement('div');
  note.textContent = on ? 'Done! This browser is not counted any more.' : 'This browser is counted again.';
  note.style.cssText = "position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:30000;padding:14px 24px;border-radius:24px;background:#fff8ec;color:#4b3323;font:800 17px 'Nunito',sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.4);text-align:center";
  document.body.append(note);
  setTimeout(() => note.remove(), 7000);
}
const sent = new Set();               // each thing at most once per page load

export const countsOn = () => {
  try { return localStorage.getItem(KEY) === 'on'; } catch { return false; }
};
export const setCounts = (on) => {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* storage blocked: nothing is counted */ }
};

export function count(name, title) {
  if (window.location.hostname !== LIVE_HOST || !countsOn() || skipped() || sent.has(name)) return;
  sent.add(name);
  const img = new Image();
  img.referrerPolicy = 'no-referrer';
  img.src = `https://cozydesk.goatcounter.com/count?e=true&p=${encodeURIComponent(name)}&t=${encodeURIComponent(title)}&rnd=${Date.now()}`;
}

// Called once at startup.
export function startCounting() {
  toggleSkip();
  try {
    const firstDay = localStorage.getItem('cozydesk_terms_v1');
    const today = new Date().toISOString().slice(0, 10);
    if (firstDay && firstDay !== today) count('app-came-back', 'App: came back another day');
  } catch { /* ignore */ }
  timerStore.subscribe(() => {
    if (timerStore.getState().isRunning) count('app-focus-started', 'App: pressed Start Focus');
  });
}
