// When the title screen shows (components/title/TitleScreen.jsx). A brand-new visitor always sees it: it is the way in.
// People who already have a desk see the short version, once a day: 'cozydesk_title' = the last day it was shown.
import { tourPending } from './tourState';
import { timerStore } from './timerStore';

const KEY = 'cozydesk_title';
const today = () => new Date().toDateString();
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || localStorage.getItem('cozydesk_motion') === 'off';

export const titleShown = () => { try { localStorage.setItem(KEY, today()); } catch { /* storage blocked */ } };
// Never while the timer runs (they only refreshed), never in the middle of the tour, never for people who switched movement off.
export const titleDue = () => {
  try { return localStorage.getItem(KEY) !== today() && !timerStore.getState().isRunning && !tourPending() && !calm(); } catch { return false; }
};
// The room someone picked on the title screen: 'decorated' or 'empty'. The desk takes it, so it doesn't have to ask again.
export const firstDesk = { is: null };
