// garden.js: one plant next to Mugzy grows while you focus. When it blooms it moves to the greenhouse.
//   * Focus minutes add up over sessions, so short sessions count and stopping early loses nothing.
//   * The first plant blooms when you finish your first session, however short (Andy 12-29: his wife waited for it after
//     1 minute and nothing happened). The second takes 25 minutes, the next ones 100. It never dies.
//   * People always see how long it still takes (`minutesLeft`): in the focus bar, from Mugzy and in the greenhouse.
//   * Every bloom is a plant you don't have yet. When you have them all, they come again.
//   * The same plant in every world, free for everyone.
//
// Saved in its own key, apart from desks and purchases:
//   'cozydesk_garden' = { v: 1, got: [plant ids, in the order they bloomed], secs, fresh: id or null,
//                        when: { plant id: day it first bloomed },
//                        gift: the plant Mugzy gave in the tour (Andy 1-1). It is in `got`, but it doesn't count as grown:
//                              the first finished session still always gives a plant }
//   'cozydesk_plant'  = 'off' when hidden in Settings
import { useSyncExternalStore } from 'react';
import { PLANTS, plantOf } from './plantArt';
import { timerStore } from './timerStore';
import { isRestoreDone } from './backupManager';
import { dayKey, shortDay } from './focusLog';

const KEY = 'cozydesk_garden', SHOW = 'cozydesk_plant';
const SOON = 25 * 60, NEXT = 100 * 60; // seconds of focus until it blooms: the first two, and the ones after that
// Trying it out on a test copy: open it with ?fast and 1 minute of focus counts as 25. Never on the live site.
const SPEED = window.location.hostname !== 'app.cozydesk.app' && new URLSearchParams(window.location.search).has('fast') ? 25 : 1;

const read = () => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.got)) return { ...s, secs: Math.max(0, Number(s.secs) || 0), fresh: s.fresh || null, when: s.when && typeof s.when === 'object' ? s.when : {} };
  } catch { /* unreadable: start with a new seed */ }
  return { v: 1, got: [], secs: 0, fresh: null, when: {} };
};
let state = read();
let shown = (() => { try { return localStorage.getItem(SHOW) !== 'off'; } catch { return true; } })();
const listeners = new Set(), bloomListeners = new Set();
const grown = (s) => s.got.length - (s.gift ? 1 : 0); // how many they grew themselves
const need = (s) => (grown(s) < 2 ? SOON : NEXT);
let best = 0; // the first plant grows along with the session and never shrinks when the timer is started over
let snapshot = view();

// How far it is (0 to 1), and how many real minutes of focus it still takes.
function growth() {
  const all = need(state), left = (all - state.secs) / SPEED;
  if (grown(state)) return { part: state.secs / all, left, whole: all / SPEED };
  const t = timerStore.getState(), session = t.mode === 'work' ? t.timeLeft : t.workMins * 60;
  best = Math.max(best, state.secs / all, 1 - session / (t.workMins * 60));
  return { part: Math.min(best, 0.99), left: Math.min(left, session), whole: Math.min(all / SPEED, t.workMins * 60) };
}
// The sprout comes after ONE minute, so nobody stares at an empty pot (Andy 12-29: "what do they see at 5 min?").
// With 100 minutes every session of 25 still shows something new: sprout, small plant, bud, bloom.
function stageOf(part, whole) { return part >= 0.6 ? 3 : part >= 0.3 ? 2 : part >= Math.min(0.15, 60 / whole) ? 1 : 0; }

function view() {
  const { part, left, whole } = growth();
  const have = [...new Set(state.got)].filter(plantOf); // ids from a newer version stay saved, but are not shown
  return {
    have, shown, when: state.when,
    times: Object.fromEntries(have.map((id) => [id, state.got.filter((g) => g === id).length])),
    all: have.length === PLANTS.length,
    fresh: plantOf(state.fresh) || null,                // just bloomed, still standing next to Mugzy
    stage: stageOf(part, whole),
    percent: Math.floor(part * 100),                    // the thin line in the focus bar
    minutesLeft: Math.max(1, Math.ceil(left / 60)),
    first: !grown(state),                               // nothing grown yet: finishing one session is enough
    grown: grown(state), gift: plantOf(state.gift) || null,
  };
}
const emit = () => { // the screen is only redrawn when something you can see changed
  const next = view();
  if (JSON.stringify(next) === JSON.stringify(snapshot)) return;
  snapshot = next;
  listeners.forEach((fn) => fn());
};
function save() {
  if (isRestoreDone()) return; // a backup was just restored: don't overwrite it before the reload
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full: the desk shows its own warning */ }
}
window.addEventListener('storage', (e) => { // changed in another tab
  if (e.key === KEY) state = read();
  else if (e.key === SHOW) shown = e.newValue !== 'off';
  else return;
  emit();
});

function surprise(got) {
  const left = PLANTS.filter((p) => !got.includes(p.id));
  const from = left.length ? left : PLANTS.filter((p) => p.id !== got.at(-1));
  return from[Math.floor(Math.random() * from.length)].id;
}

// ── It grows while you focus ──
let last = timerStore.getState().timeLeft, wasRunning = false, savedAt = 0;
timerStore.subscribe(() => {
  const t = timerStore.getState();
  const passed = last - t.timeLeft;
  last = t.timeLeft;
  const work = t.mode === 'work', running = work && t.isRunning, stopped = wasRunning && !running;
  if (running && !wasRunning && state.fresh) { state = { ...state, fresh: null }; save(); emit(); } // a new seed
  wasRunning = running;
  if (work && passed > 0 && (t.isRunning || t.isComplete)) {
    let { secs, got, fresh, when } = state;
    secs += passed * SPEED;
    if (t.isComplete && !grown(state)) secs = Math.max(secs, SOON); // the first finished session always gives a plant
    while (secs >= need({ got, gift: state.gift })) { secs -= need({ got, gift: state.gift }); fresh = surprise(got); got = [...got, fresh]; if (!when[fresh]) when = { ...when, [fresh]: dayKey() }; }
    const bloomed = got !== state.got;
    state = { ...state, secs, got, fresh, when };
    if (bloomed || Date.now() - savedAt > 5000) { savedAt = Date.now(); save(); }
    emit();
    if (bloomed) bloomListeners.forEach((fn) => fn(plantOf(fresh)));
  }
  if (stopped) save();
  if (!grown(state)) emit(); // another focus time was chosen
});
document.addEventListener('visibilitychange', () => { if (document.hidden && wasRunning) save(); });
window.addEventListener('pagehide', () => { if (wasRunning) save(); });

export const garden = {
  now: () => snapshot,
  onBloom(fn) { bloomListeners.add(fn); return () => bloomListeners.delete(fn); },
  // It has moved to the greenhouse: next to Mugzy stands a new seed.
  welcomed() { if (state.fresh) { state = { ...state, fresh: null }; save(); emit(); } },
  // The first plant is a present, in the tour. Only for someone who has no plants at all.
  giveGift(id) {
    if (state.got.length || !plantOf(id)) return;
    state = { ...state, got: [id], gift: id, when: { ...state.when, [id]: dayKey() } };
    save(); emit();
  },
  show(on) {
    shown = on;
    try { localStorage.setItem(SHOW, on ? 'on' : 'off'); } catch { /* storage blocked */ }
    emit();
  },
};
export const useGarden = () => useSyncExternalStore((fn) => { listeners.add(fn); return () => listeners.delete(fn); }, () => snapshot);

// The tag on a plant that stands on a desk: its name, and that you grew it.
export function tagOf(stickerName, { have, when, gift, times }) {
  const plant = PLANTS.find((p) => stickerName?.replace(/\.[a-z0-9]+$/i, '') === `plant-${p.id}`);
  if (!plant) return undefined;
  if (!have.includes(plant.id)) return { title: plant.title, text: 'From the greenhouse' };
  if (gift?.id === plant.id && times[plant.id] === 1) return { title: plant.title, text: 'A gift from Mugzy' };
  return { title: plant.title, text: when[plant.id] ? `You grew this. ${shortDay(when[plant.id])}` : 'You grew this' };
}
