// freePass.js: after the first finished session you win one free focus session in a paid world.
//
// It has its OWN key and never touches purchases ('cozydesk_unlocked') or desks:
//   'cozydesk_pass' = { v: 1, s, world, home, late }
//     s  'waiting'   won, not used yet ("No thanks" keeps it here: the shop shows it)
//        'visiting'  sitting in `world` with the pass
//        'over'      the session there is finished, the "keep it?" card has not been answered yet
//        'used'      done. It is won only once.
//     home  the world to go back to
//     late  true = a session was already running when they went in, that one does not use up the pass
// A visited world is NOT unlocked: isWorldUnlocked() stays false, only canEnter() says yes.
import { useSyncExternalStore } from 'react';
import { isWorldUnlocked, paidWorlds } from './licenseManager';
import { isRestoreDone } from './backupManager';

const KEY = 'cozydesk_pass';
const read = () => { try { const p = JSON.parse(localStorage.getItem(KEY)); return p && typeof p.s === 'string' ? p : null; } catch { return null; } };
let pass = read();
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());
function set(next) {
  pass = { v: 1, ...next };
  if (!isRestoreDone()) try { localStorage.setItem(KEY, JSON.stringify(pass)); } catch { /* storage blocked: it works until the page closes */ }
  emit();
}
window.addEventListener('storage', (e) => { if (e.key === KEY) { pass = read(); emit(); } }); // changed in another tab

export const visiting = () => (pass?.s === 'visiting' ? pass.world : null);
export const canEnter = (world) => isWorldUnlocked(world) || visiting() === world;

export const freePass = {
  now: () => pass,
  // The worlds that can be tried: every paid world they don't have yet. New worlds join by themselves.
  worlds: () => paidWorlds().filter((w) => !isWorldUnlocked(w)),
  canWin() { return !pass && this.worlds().length > 0; },
  win() { if (this.canWin()) set({ s: 'waiting' }); },
  use(world, home, late) { if (pass?.s === 'waiting' && this.worlds().includes(world)) set({ s: 'visiting', world, home, late: !!late }); },
  // A focus session in this world is finished. True = that was the free one.
  sessionDone(world) {
    if (visiting() !== world || isWorldUnlocked(world)) return false;
    if (pass.late) { set({ ...pass, late: false }); return false; }
    set({ ...pass, s: 'over' });
    return true;
  },
  close() { if (pass) set({ ...pass, s: 'used' }); },
};
export const usePass = () => useSyncExternalStore((fn) => { listeners.add(fn); return () => listeners.delete(fn); }, () => pass);
