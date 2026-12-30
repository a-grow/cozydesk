// ambienceManager.js: the sounds around you. Rain, a fire, the sea... each with its own volume, mixed as people like.
// They were made for CozyDesk (tools/make-sounds.py), except the rain, the summer
// night (recordings, tools/sound-loop.py) and the garden and the space ship, which came with their worlds.
//
// Until someone touches a sound, every world brings its own (world.js `ambience`):
//   { sound, volume, when: 'always' | 'focus' }. 'focus' = only while a focus session is running.
// A rainy window on the desk brings rain too (utils/taps.js): right away when someone puts it there or taps it,
// otherwise only during a focus session. Take the window away and its rain stops.
// After that their own mix plays everywhere. Saved: 'cozydesk_sounds' = { mix: { rain: 0.5 }, on: true }
import { soundManager } from './soundManager';
import { onFocusChange } from './focusBus';
import { isWorldUnlocked } from './licenseManager';
import garden from '../themes/dynasty/sounds/dynasty-ambience-garden-stream-birds-29993-420899-336990.mp3';
import ship from '../themes/spacecruiser/sounds/spacecruiser-ambience-bretbernhoft-space-flight-10-422488.mp3';

const made = import.meta.glob(['../assets/sounds/around/*.mp3', '!../assets/sounds/around/rain-dragon-studio-gentle-midday*'], { eager: true, import: 'default' });
const url = (n) => made[`../assets/sounds/around/${n}.mp3`];
export const SOUNDS = [
  { id: 'rain', name: 'Rain', url: url('rain-dragon-studio-15-minutes-of-rain-sound-for-relaxation-and-sleep-study-312863') }, // a real recording, Andy's pick 12-30, made softer; the file name is the licence proof
  { id: 'fire', name: 'Fireplace', url: url('fire') },
  { id: 'waves', name: 'Ocean', url: url('waves') },
  { id: 'wind', name: 'Wind in the trees', url: url('wind') },
  { id: 'crickets', name: 'Summer night', url: url('crickets-schorsch1964-night-atmosphere-with-crickets-374652') }, // Andy's pick 12-29, Pixabay
  { id: 'garden', name: 'Garden stream', url: garden, whole: true, world: 'dynasty' },
  { id: 'ship', name: 'Space ship', url: ship, whole: true, world: 'spacecruiser', trim: 0.3 },
  { id: 'deep', name: 'Deep hush', url: url('deep') },
];
// The last two belong to paid worlds: only for people who have them.
export const mySounds = () => SOUNDS.filter((s) => !s.world || isWorldUnlocked(s.world));
const KEY = 'cozydesk_sounds';
const LOUD = 1.6; // the slider all the way up
const RAIN = 0.26; // how loud a rainy window is

class AmbienceManager {
  constructor() {
    this.world = null;          // what this world brings by itself
    this.focusing = false;
    this.mix = null;            // null = never touched
    this.window = false;        // a rainy window is on the desk
    this.pour = null;           // true = its rain is on now, false = switched off, null = only while focusing
    this.live = {};             // id -> { gain, source }
    this.buffers = {};
    this.listeners = new Set();
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d?.mix && typeof d.mix === 'object') this.mix = Object.fromEntries(Object.entries(d.mix).filter(([k, v]) => SOUNDS.some((s) => s.id === k) && v > 0 && v <= 1));
    } catch { /* unreadable: the world's own sound */ }
    soundManager.onChange((on) => { if (!on) this.pour = null; this.sync(); this.notify(); });
    onFocusChange((on) => { this.focusing = on; this.sync(); });
  }

  setWorld(ambience) { this.world = ambience || null; this.sync(); this.notify(); }

  // ── The rainy window ──
  setWindow(on) {
    if (on === this.window) return;
    this.window = on;
    if (!(on && this.pour)) this.pour = null; // it already rains on the title screen: it rains on in a room with a rainy window
    this.sync();
    this.notify();
  }
  get raining() { return !!this.wanted().rain; }
  rain(on) {
    if (this.mix?.rain && !on) this.set('rain', 0);
    this.pour = on;
    this.sync();
    this.notify();
  }
  withRain(base) {
    if (this.pour) return { rain: RAIN, ...base };
    if (this.pour === false) { const { rain, ...rest } = base; return rest; } // eslint-disable-line no-unused-vars
    return !this.mix && this.window && soundManager.enabled && this.focusing ? { rain: RAIN, ...base } : base;
  }

  // What should be heard right now: { id: volume }
  wanted() {
    if (this.mix) return this.withRain(this.mix);
    const w = this.world;
    return this.withRain(!w || !soundManager.enabled || (w.when === 'focus' && !this.focusing) ? {} : { [w.sound]: w.volume });
  }
  // What the switches show. A world's own sound counts as on, also while it waits for a focus session.
  shown() {
    if (this.mix) return this.withRain(this.mix);
    return this.withRain(this.world && soundManager.enabled ? { [this.world.sound]: this.world.volume } : {});
  }
  set(id, volume) {
    // The window's rain stays the window's: it stops with the window and is never saved.
    const windows = this.raining && !this.mix?.rain && (this.pour || this.world?.sound !== 'rain');
    if (windows && id === 'rain' && !volume) { this.rain(false); return; }
    const mix = { ...this.shown() };
    if (id === 'rain') this.pour = null; // from here on it is their own rain
    else if (windows) { this.pour = true; delete mix.rain; }
    if (volume > 0) mix[id] = Math.min(1, volume); else delete mix[id];
    this.mix = mix;
    try { localStorage.setItem(KEY, JSON.stringify({ mix })); } catch { /* storage blocked */ }
    this.sync();
    this.notify();
  }

  // Browsers allow sound only after a click or a key.
  ready() {
    this.ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'running') return true;
    this.ctx.resume?.().then(() => { if (this.ctx.state === 'running') this.sync(); }).catch(() => {});
    if (!this.waiting) {
      this.waiting = true;
      const go = () => {
        this.waiting = false;
        window.removeEventListener('pointerdown', go);
        window.removeEventListener('keydown', go);
        this.sync();
      };
      window.addEventListener('pointerdown', go);
      window.addEventListener('keydown', go);
    }
    return false;
  }
  sync() {
    const want = this.wanted();
    if (!Object.keys(want).length && !Object.keys(this.live).length) return;
    if (!this.ready()) return;
    for (const id of Object.keys(this.live)) if (!want[id]) this.stop(id);
    for (const [id, v] of Object.entries(want)) this.start(id, v);
  }
  async start(id, volume) {
    const now = () => this.ctx.currentTime;
    const sound = SOUNDS.find((s) => s.id === id);
    const level = (v) => v * LOUD * (sound.trim ?? 1);
    if (this.live[id]) { this.live[id].gain.gain.setTargetAtTime(level(volume), now(), 0.15); return; }
    const me = this.live[id] = { gain: this.ctx.createGain() };
    me.gain.gain.value = 0;
    me.gain.connect(this.ctx.destination);
    try {
      this.buffers[id] ??= await this.ctx.decodeAudioData(await (await fetch(sound.url)).arrayBuffer());
    } catch { if (this.live[id] === me) delete this.live[id]; return; }
    if (this.live[id] !== me) return; // switched off while it was loading
    me.source = this.ctx.createBufferSource();
    me.source.buffer = this.buffers[id];
    me.source.loop = true;
    if (!sound.whole) { me.source.loopStart = 0.4; me.source.loopEnd = 40.4; } // the circle is exactly 40 seconds
    me.source.connect(me.gain);
    me.source.start(0, sound.whole ? 0 : 0.4 + Math.random() * 38);
    me.gain.gain.setTargetAtTime(level(this.wanted()[id] ?? volume), now(), 0.7); // comes in softly
  }
  stop(id) {
    const me = this.live[id];
    delete this.live[id];
    me.gain.gain.cancelScheduledValues(this.ctx.currentTime);
    me.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.35);
    setTimeout(() => { try { me.source?.stop(); me.gain.disconnect(); } catch { /* already stopped */ } }, 2000);
  }
  notify() { this.listeners.forEach((fn) => fn()); }
  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
}

export const ambienceManager = new AmbienceManager();
