// Mugzy's little typing voice: soft blips made in the browser, one for every other letter.
// No sound file, so nothing to license. Follows the Sound Effects switch.
import { soundManager } from './soundManager';

export function blip(letter) {
  if (!soundManager.enabled || !/[a-z0-9]/i.test(letter)) return;
  try {
    const ctx = soundManager._getCtx();
    if (ctx.state === 'suspended') { ctx.resume(); return; }
    const t = ctx.currentTime, osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(470 + (letter.toLowerCase().charCodeAt(0) % 12) * 24, t);
    osc.frequency.exponentialRampToValueAtTime(390 + (letter.charCodeAt(0) % 5) * 30, t + 0.06);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.32, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.08);
  } catch { /* no sound: the words are still there */ }
}
