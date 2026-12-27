// The first-visit tour (components/FirstTour.jsx).
// 'cozydesk_tour' = 'todo' is written once, when a brand-new visitor finishes the welcome screens.
// People who already use CozyDesk have no flag, so the tour never pops up for them.
// Settings > "Show me around" starts it for anyone.
import { count } from './visitCounter';

const KEY = 'cozydesk_tour';
const listeners = new Set();

const set = (value) => {
  try { localStorage.setItem(KEY, value); } catch { /* storage blocked: no tour, no harm */ }
  listeners.forEach((fn) => fn());
};

export const startTour = () => set('todo');
export const endTour = () => set('done');
export const finishTour = () => { count('app-tour-finished', 'App: finished the tour'); endTour(); };
export const skipTour = () => { count('app-tour-skipped', 'App: skipped the tour'); endTour(); };
export const tourPending = () => {
  try { return localStorage.getItem(KEY) === 'todo'; } catch { return false; }
};
export const onTourChange = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

// True exactly once: the tour is over, Mugzy is showing, and the handles tip was never given.
export const takeHandlesTip = () => {
  try {
    if (localStorage.getItem(KEY) !== 'done') return false;
    if (localStorage.getItem('cozydesk_mugzy') === 'off') return false;
    if (localStorage.getItem('cozydesk_tip_handles') === 'seen') return false;
    localStorage.setItem('cozydesk_tip_handles', 'seen');
    return true;
  } catch { return false; }
};
