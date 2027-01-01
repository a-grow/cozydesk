import { soundManager } from './soundManager';
import audioManager from './audioManager';
import { setFocusActive } from './focusBus';
import { isRestoreDone } from './backupManager';

// The one timer of the whole app. It owns the time AND the ticking, so it keeps going whatever is on screen.
//
// Saved in 'cozydesk_timer': the lengths and switches people chose, and where the timer is right now.
// A refresh simply carries on. After closing CozyDesk, or in a second tab, it waits, paused, at the time it had. So nobody loses a session, and a closed app earns nothing.
const KEY = 'cozydesk_timer';
const AWAY = 5 * 60 * 1000; // a refresh never takes this long
export const LONG_EVERY = 4, LONG_MINS = 15;

const state = {
  workMins: 25,
  breakMins: 5,
  mode: 'work',
  timeLeft: 25 * 60,
  isRunning: false,
  isComplete: false,
  round: 0,           // finished focus sessions since the last long break
  long: false,        // this break is the long one
  autoStart: false,   // breaks and the next session start by themselves
  longBreak: true,    // a longer break after every 4 sessions
  tell: false,        // a message from the computer when time is up
  music: true,        // Start Focus also starts the music
  short: false,       // the very first session of a new visitor: 1 minute to try it, then it is 25 again (Andy 1-1)
};
const FIRST_MINS = 1;
const CHOICES = ['workMins', 'breakMins', 'autoStart', 'longBreak', 'tell', 'music'];

const listeners = new Set();
let ticking = false;
let endsAt = 0; // the finish time on the real clock. Time left always comes from this, never from counting ticks.
let savedAt = 0;
const TAB = (() => { // a refresh keeps this, a second tab gets its own
  try { return (sessionStorage.cozydesk_tab ||= Math.random().toString(36).slice(2)); } catch { return ''; }
})();

function save() {
  if (isRestoreDone()) return; // a backup was just restored: don't overwrite it before the reload
  savedAt = Date.now();
  try {
    const { timeLeft, mode, isRunning, isComplete, round, long, short } = state;
    localStorage.setItem(KEY, JSON.stringify({
      ...Object.fromEntries(CHOICES.map((k) => [k, state[k]])), timeLeft, mode, isRunning, isComplete, round, long, short, at: savedAt, tab: TAB,
    }));
  } catch { /* storage full or blocked: the timer still works */ }
}
function emit() {
  if (Date.now() - savedAt > 4000) save();
  listeners.forEach((fn) => fn());
}
const changed = () => { save(); syncFocus(); listeners.forEach((fn) => fn()); };

// Focus mode is driven from here so it stays correct regardless of what is mounted.
function syncFocus() {
  setFocusActive(state.isRunning && state.mode === 'work');
}

// ── Ticking. Browsers slow down hidden tabs to one tick a minute; a tiny worker is not slowed down,
// so the bell rings on the second even when CozyDesk is behind another window.
let worker = null, fallback = null;
try {
  worker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),500)'], { type: 'text/javascript' })));
  worker.onmessage = () => tick();
  worker.onerror = () => { worker = null; if (ticking) startFallback(); };
} catch { worker = null; }
function startFallback() { if (!fallback) fallback = setInterval(tick, 500); }

function tick() {
  if (!ticking) return;
  const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
  if (left === state.timeLeft) return;
  state.timeLeft = left;
  if (left === 0) finish(); else emit();
}
function run() {
  endsAt = Date.now() + state.timeLeft * 1000;
  ticking = true;
  if (!worker) startFallback();
}
function stop() {
  ticking = false;
  clearInterval(fallback);
  fallback = null;
}

const breakLength = () => (state.long ? Math.max(LONG_MINS, state.breakMins) : state.breakMins);
const fullTime = () => (state.mode === 'work' ? state.workMins : breakLength()) * 60;

// The short first session is finished: from now on the normal 25.
function endShort() {
  if (!state.short) return;
  state.short = false;
  state.workMins = 25;
}

function finish() {
  stop();
  state.isRunning = false;
  state.isComplete = true;
  if (state.mode === 'work') state.round += 1;
  soundManager.play('sfx_timer_end');
  changed();
  tellThem();
  if (state.autoStart) setTimeout(() => { if (state.isComplete) nextPhase(); }, 6000); // time to see the flower
}
function nextPhase() {
  if (state.mode === 'work' && state.short) { // nobody needs a break after 1 minute: the button starts a real session
    endShort();
    state.round = 0;
  } else if (state.mode === 'work') {
    state.long = state.longBreak && state.round >= LONG_EVERY;
    if (state.long) state.round = 0;
    state.mode = 'break';
  } else {
    state.mode = 'work';
    state.long = false;
  }
  state.timeLeft = fullTime();
  state.isComplete = false;
  state.isRunning = true;
  soundManager.play('sfx_timer_start');
  run();
  changed();
}

// ── Time is up while CozyDesk is not in front: a message from the computer, if they switched it on.
export const canTell = () => typeof Notification !== 'undefined' && Notification.permission !== 'denied';
let message = null;
async function tellThem() {
  if (!state.tell || !document.hidden || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  const work = state.mode === 'work';
  const title = work ? 'You did it!' : "Break's over";
  const options = { body: work ? 'Your focus session is done. Time for a little rest.' : 'Ready for another one?', icon: '/icons/mugzy-192.png', tag: 'cozydesk-timer' };
  try {
    message = new Notification(title, options);
    message.onclick = () => { window.focus(); message?.close(); };
  } catch { // phones only allow it this way
    try { (await navigator.serviceWorker?.ready)?.showNotification(title, options); } catch { /* not supported */ }
  }
}

// ── The time in the browser tab, so you can see it from another tab.
const TITLE = document.title;
function showInTab() {
  const time = `${String(Math.floor(state.timeLeft / 60)).padStart(2, '0')}:${String(state.timeLeft % 60).padStart(2, '0')}`;
  const next = state.isComplete ? (state.mode === 'work' ? '✓ You did it!' : "Break's over")
    : state.isRunning ? `${time} ${state.mode === 'work' ? 'Focus' : 'Break'}` : TITLE;
  if (document.title !== next) document.title = next;
}
listeners.add(showInTab);

// Back on the tab: show the right time straight away.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (state.isRunning) save(); return; }
  tick();
  message?.close();
});
window.addEventListener('pagehide', () => { if (state.isRunning) save(); });

// ── Carry on where they were.
try {
  const old = JSON.parse(localStorage.getItem(KEY));
  if (old) {
    const mins = (v, d) => (Number.isFinite(v) ? Math.max(1, Math.min(99, Math.round(v))) : d);
    state.workMins = mins(old.workMins, 25);
    state.breakMins = mins(old.breakMins, 5);
    for (const k of ['autoStart', 'longBreak', 'tell', 'music']) if (typeof old[k] === 'boolean') state[k] = old[k];
    state.round = Math.max(0, Math.min(LONG_EVERY, Math.round(old.round) || 0));
    state.short = old.short === true;
    if (old.isComplete) endShort();
    state.timeLeft = state.workMins * 60;
    const away = Math.max(0, Date.now() - (Number(old.at) || 0)); // a clock that was set back is no reason to lose a session
    if (!old.isComplete && Number.isFinite(old.timeLeft) && old.timeLeft > 0 && away < 12 * 3600 * 1000) {
      state.mode = old.mode === 'break' ? 'break' : 'work';
      state.long = !!old.long;
      const gone = Math.round(away / 1000);
      const carryOn = old.isRunning && old.tab === TAB && away < AWAY && gone < old.timeLeft;
      state.timeLeft = Math.max(1, Math.min(fullTime(), Math.round(old.timeLeft) - (carryOn ? gone : 0)));
      if (carryOn) { state.isRunning = true; run(); }
    }
  }
} catch { /* unreadable: the normal 25 and 5 */ }
// Whoever listens to focus mode is there a moment later.
if (state.isRunning) {
  setTimeout(() => { syncFocus(); listeners.forEach((fn) => fn()); }, 0);
  if (state.mode === 'work' && state.music && audioManager.wasOn) { // browsers need a click before music
    const again = () => { window.removeEventListener('pointerdown', again); if (state.isRunning) audioManager.startWithFocus(); };
    window.addEventListener('pointerdown', again);
  }
}

export const timerStore = {
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  getState() {
    return state;
  },

  startStop() {
    if (state.isComplete) { nextPhase(); return; }

    state.isRunning = !state.isRunning;
    if (state.isRunning) {
      soundManager.play('sfx_timer_start');
      if (state.mode === 'work' && state.music) audioManager.startWithFocus();
      run();
    } else {
      // Pausing the timer quiets the music it started.
      soundManager.play('sfx_click_button');
      audioManager.pauseWithFocus();
      stop();
    }
    changed();
  },

  reset() {
    soundManager.play('sfx_timer_reset');
    audioManager.pauseWithFocus();
    stop();
    if (state.isComplete && state.mode === 'work') endShort();
    state.isRunning = false;
    state.isComplete = false;
    state.timeLeft = fullTime();
    changed();
  },

  // Skip (or stop) the break and get ready for the next focus session.
  skipBreak() {
    if (state.mode !== 'break' && !state.isComplete) return;
    soundManager.play('sfx_click_button');
    stop();
    if (state.mode === 'work') endShort();
    state.mode = 'work';
    state.long = false;
    state.isRunning = false;
    state.isComplete = false;
    state.timeLeft = fullTime();
    changed();
  },

  // A brand-new visitor, once (main.jsx). Never for someone who already has a timer.
  firstSession() {
    try { if (localStorage.getItem(KEY)) return; } catch { return; }
    state.short = true;
    state.workMins = FIRST_MINS;
    state.timeLeft = FIRST_MINS * 60;
    changed();
  },

  setWork(v) {
    state.short = false; // they chose: that stays
    state.workMins = Math.max(1, Math.min(99, v || 1));
    if (!state.isRunning && !state.isComplete && state.mode === 'work') state.timeLeft = state.workMins * 60;
    changed();
  },

  setBreak(v) {
    state.breakMins = Math.max(1, Math.min(99, v || 1));
    if (!state.isRunning && !state.isComplete && state.mode === 'break') state.timeLeft = fullTime();
    changed();
  },

  // The switches in the time window: autoStart, longBreak, music, tell.
  async choose(name, on) {
    if (name === 'tell' && on) {
      if (typeof Notification === 'undefined') return;
      if (Notification.permission === 'default') await Notification.requestPermission();
      if (Notification.permission !== 'granted') on = false;
    }
    state[name] = on;
    changed();
  },
};
