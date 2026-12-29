// focusLog.js: how long people focused, per day. For the little week chart in the time window. No streaks, no goals.
// Saved: 'cozydesk_focus_log' = { v: 1, days: { '2026-12-28': seconds } }. Stays on this device.
import { useSyncExternalStore } from 'react';
import { timerStore } from './timerStore';
import { isRestoreDone } from './backupManager';

const KEY = 'cozydesk_focus_log', KEEP = 400;
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const read = () => {
  try {
    const o = JSON.parse(localStorage.getItem(KEY));
    if (o?.days && typeof o.days === 'object') return Object.fromEntries(Object.entries(o.days).filter(([k, v]) => /^\d{4}-\d\d-\d\d$/.test(k) && v > 0));
  } catch { /* unreadable: start fresh */ }
  return {};
};
let days = read(), savedAt = 0, snapshot = view();
const listeners = new Set();

function view() {
  const now = new Date(), today = (now.getDay() + 6) % 7; // Monday first
  const week = [...Array(7)].map((_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - today + i);
    return { label: 'MTWTFSS'[i], minutes: Math.floor((days[dayKey(d)] || 0) / 60), today: i === today, later: i > today };
  });
  return { week, today: week[today].minutes, total: week.reduce((n, d) => n + d.minutes, 0) };
}
function save() {
  if (isRestoreDone()) return;
  savedAt = Date.now();
  const keys = Object.keys(days).sort();
  if (keys.length > KEEP) days = Object.fromEntries(keys.slice(-KEEP).map((k) => [k, days[k]]));
  try { localStorage.setItem(KEY, JSON.stringify({ v: 1, days })); } catch { /* storage full */ }
}
const emit = () => {
  const next = view();
  if (JSON.stringify(next) === JSON.stringify(snapshot)) return;
  snapshot = next;
  listeners.forEach((fn) => fn());
};
window.addEventListener('storage', (e) => { if (e.key === KEY) { days = read(); emit(); } });

let last = timerStore.getState().timeLeft, was = false;
timerStore.subscribe(() => {
  const t = timerStore.getState(), passed = last - t.timeLeft, on = t.mode === 'work' && t.isRunning;
  last = t.timeLeft;
  if (t.mode === 'work' && passed > 0 && (t.isRunning || t.isComplete)) {
    const k = dayKey();
    days = { ...days, [k]: (days[k] || 0) + passed };
    if (Date.now() - savedAt > 5000) save();
    emit();
  }
  if (was && !on) save();
  was = on;
});
window.addEventListener('pagehide', () => { if (was) save(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && was) save(); else if (!document.hidden) emit(); });

export const spoken = (m) => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`);
export const useFocusLog = () => useSyncExternalStore((fn) => { listeners.add(fn); return () => listeners.delete(fn); }, () => snapshot);
export const shortDay = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
export const focusNow = () => snapshot; // for Mugzy's lines
