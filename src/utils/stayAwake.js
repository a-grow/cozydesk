// stayAwake.js: a phone keeps its screen on while a focus session runs, so Mugzy and the time don't go dark.
// Only on phones and tablets. Works in Safari 16.4 and newer; anywhere else nothing happens.
// The phone lets go by itself when you leave the page or lock it, so ask again when you come back.
import { onFocusChange } from './focusBus';
import { isTouchOnly } from './deskView';

let wanted = false, lock = null;

async function sync() {
  if (!wanted) { lock?.release().catch(() => {}); lock = null; return; }
  if (document.hidden || (lock && !lock.released)) return;
  try {
    const mine = await navigator.wakeLock.request('screen');
    if (wanted) lock = mine; else mine.release().catch(() => {}); // the session ended while we asked
  } catch { /* battery saver or not supported: the screen goes dark like always, the timer stays right */ }
}

if (isTouchOnly() && navigator.wakeLock) {
  onFocusChange((on) => { wanted = on; sync(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
}
