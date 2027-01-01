import { useEffect, useReducer } from 'react';
import { timerStore } from '../../utils/timerStore';
import { useGarden } from '../../utils/garden';
import { usePass } from '../../utils/freePass';
import { useTheme } from '../../themes/ThemeContext';

const two = (n) => String(n).padStart(2, '0');

// Everything the focus controls need: the time, what to say, and what the big button does.
export function useTimer() {
  const [, redraw] = useReducer((x) => x + 1, 0);
  useEffect(() => timerStore.subscribe(redraw), []);
  const pass = usePass(), { themeName } = useTheme();
  const guest = pass?.s === 'visiting' && pass.world === themeName;
  const { fresh, shown, first, gift, minutesLeft, percent } = useGarden();
  // Always say how long the plant still takes, or it looks broken (Andy 12-29).
  const plant = !shown ? null : `${first && !gift ? 'First' : 'Next'} plant in ${minutesLeft} min`;
  const t = timerStore.getState();
  const work = t.mode === 'work';

  const part = !t.isRunning && !t.isComplete && t.timeLeft < t.workMins * 60; // paused half way
  let title, text, button;
  if (work && t.isComplete) { title = 'You did it!'; text = fresh && shown ? `Look, a ${fresh.title}!` : plant ? `${plant} of focus` : 'Time for a little rest.'; button = t.short ? 'Start Focus' : 'Take a break'; }
  else if (!work && t.isComplete) { title = "Break's over"; text = 'Ready for another one?'; button = 'Start Focus'; }
  else if (!work) { title = t.long ? 'A long break' : 'Break time'; text = t.long ? 'Four sessions! You earned this one.' : 'Stretch, sip, look out the window.'; button = t.isRunning ? 'Pause' : 'Go on'; }
  else if (t.isRunning) { title = 'Focusing'; text = plant || 'Nice and easy.'; button = 'Pause'; }
  else if (part) { title = 'Paused'; text = 'Your session is waiting for you.'; button = 'Go on'; }
  else { title = 'Ready when you are'; text = guest ? 'Your free pass: 1 session here.' : !plant ? 'Settle in for a focus session.' : first ? (t.short ? 'Just 1 minute grows a plant.' : 'One session grows a plant.') : `${plant} of focus`; button = 'Start Focus'; }

  const start = () => {
    try { localStorage.setItem('cozydesk_start_discovered', 'true'); } catch { /* storage blocked */ }
    timerStore.startStop();
  };
  return {
    ...t, work, title, text, button, start,
    clock: `${two(Math.floor(t.timeLeft / 60))}:${two(t.timeLeft % 60)}`,
    focusing: work && t.isRunning,
    grown: plant && work && !part && !(t.isComplete && fresh) ? percent : null, // how far the plant is, shown under the words about it
    canSkip: !work || (t.isComplete && !t.short),
  };
}
