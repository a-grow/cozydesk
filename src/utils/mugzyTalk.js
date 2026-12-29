// mugzyTalk.js: Mugzy keeps you company. He says hello once a day, says something nice after a session and in the
// break, and answers when you press him. Never while you focus, never about what you did NOT do.
import { focusNow, spoken } from './focusLog';
import { timerStore } from './timerStore';
import { garden } from './garden';
import { mugzySay } from './mugzyBus';

const HELLO = 'cozydesk_hello';
let before = null; // never the same line twice in a row
const pick = (lines) => { const from = lines.filter((l) => l !== before); before = from[Math.floor(Math.random() * from.length)]; return before; };

export function helloLine(now = new Date()) {
  const h = now.getHours(), { total } = focusNow();
  const first = h < 5 ? ['Up late? I brought warm milk.', 'Hello, night owl. Keep it cozy.']
    : h < 11 ? ['Good morning! Coffee first?', 'Good morning! The desk is all yours.']
      : h < 17 ? ['Hey, good to see you!', 'Good afternoon! Ready for a cozy one?']
        : ['Good evening! Get comfy.', 'Hey! Nice to have you here tonight.'];
  return pick(first) + (total >= 25 ? ` You focused ${spoken(total)} this week.` : '');
}
const REST = ['Break time! Shoulders down, big stretch.', 'I need a refill. You too?', "Look at something far away. I'll wait here.", 'Break! Go say hi to someone.', "I'm taking a tiny nap. Wake me up later.", 'A glass of water would be nice now.'];
const DONE = ['That was a good one!', 'Look at you go!', 'Done! I kept your seat warm.', 'Nice and steady. I like working with you.'];
const HI = ['Hi hi!', 'Hey! That tickles.', "Shall we do 25 minutes? I'll sit with you.", "I'm full of coffee. Literally.", 'Everything on this desk can move. Except me, I live here.', 'There is rain under Sound. Just saying.', 'I like what you did with the place.'];
const SHH = ['Shh, we are focusing.', "You're doing great. Keep going!", "I'm right here."];

// Once a day, for people who have been here before (`known`).
export function sayHello(known) {
  try {
    const today = new Date().toDateString(), was = localStorage.getItem(HELLO);
    localStorage.setItem(HELLO, today);
    if (!known || was === today || !was) return undefined; // the first visit belongs to the tour
  } catch { return undefined; }
  const t = setTimeout(() => { if (!timerStore.getState().isRunning) mugzySay(helloLine(), 'wave'); }, 2200);
  return () => clearTimeout(t);
}
export const answer = () => { const t = timerStore.getState(); mugzySay(pick(t.isRunning && t.mode === 'work' ? SHH : HI), 'wave'); };

// After a session without a bloom: how long the plant still takes, so nobody waits for nothing.
function plantNews() {
  const { shown, minutesLeft: n } = garden.now();
  return shown ? ` ${n} more minute${n === 1 ? '' : 's'} of focus and your next plant blooms.` : '';
}

let mode = timerStore.getState().mode, complete = timerStore.getState().isComplete, bloomedAt = 0;
garden.onBloom(() => { bloomedAt = Date.now(); }); // a new plant is bigger news
timerStore.subscribe(() => {
  const t = timerStore.getState();
  if (t.mode === 'work' && t.isComplete && !complete) setTimeout(() => { if (Date.now() - bloomedAt > 4000) mugzySay(pick(DONE) + plantNews()); }, 900);
  if (t.mode !== 'work' && mode === 'work' && t.isRunning) setTimeout(() => mugzySay(pick(REST)), 700);
  mode = t.mode; complete = t.isComplete;
});
