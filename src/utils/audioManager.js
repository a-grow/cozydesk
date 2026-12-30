// ── The music player ──────────────────────────────────────────────────────
// Each world's songs live in its own world.js (`music: [...]`), imported there so they survive the build.
// Filenames are the Pixabay commercial-use paper trail: never rename them.
// Three playlists: this world's songs, the songs of every world someone has, or their own (utils/ownSongs.js).
import { WORLDS } from '../themes/themeRegistry';
import { isWorldUnlocked } from './licenseManager';
import { ownSongs } from './ownSongs';
import { songInfo } from './songs';

const LS_KEY = 'cozydesk_music';
const FADE_MS = 1200;
const mix = (list) => { // shuffled
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

class AudioManager {
  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'none'; // songs are big: fetch one only when someone presses play
    this.world = 'cozykawaii';
    this.from = 'world';         // 'world' | 'all' | 'own'
    this.queue = [];             // [{ url, title, by, gain }]
    this.at = 0;
    this.isPlaying = false;
    this.volume = 0.34;          // for someone new; after that their own choice counts
    this.isMuted = false;
    this.byFocus = false;        // Start Focus switched it on, so pausing the timer may switch it off
    this.fade = null;
    this.listeners = new Set();
    this.canSetVolume = true;    // iPhone and iPad: only the buttons on the side can change it
    try {
      const d = JSON.parse(localStorage.getItem(LS_KEY));
      if (d) {
        if (typeof d.volume === 'number') this.volume = Math.max(0, Math.min(1, d.volume));
        this.isMuted = !!d.isMuted;
        this.wasOn = !!d.isPlaying;  // before a refresh
        if (['world', 'all', 'own'].includes(d.from)) this.from = d.from;
      }
    } catch { /* unreadable: the normal volume */ }
    this.audio.addEventListener('ended', () => this.step(1));
    this.audio.addEventListener('error', () => { // a song that can't be played: try the next one, but don't go round forever
      if (!this.isPlaying || !this.audio.src) return;
      this.misses = (this.misses || 0) + 1;
      if (this.misses < Math.max(2, this.queue.length)) this.step(1); else this.pause();
    });
    this.audio.addEventListener('playing', () => { this.misses = 0; });
    // Try it on a spare player. iOS puts the volume back to 1, sometimes a moment later, so look after a moment.
    const spare = new Audio();
    spare.volume = 0.5;
    setTimeout(() => { if (spare.volume !== 0.5) { this.canSetVolume = false; this.level(); this.notify(); } }, 50);
    this.fill();
    if (this.from === 'own') ownSongs.load();
    ownSongs.subscribe(() => { if (this.from === 'own') this.refill(); else this.notify(); });
  }

  // ── What to play ──
  songsOf(keys) {
    return WORLDS.filter((w) => keys.includes(w.key) && w.music?.length).flatMap((w) => w.music.map((url) => ({ url, ...songInfo(url) })));
  }
  fill() {
    if (this.from === 'own') this.queue = mix(ownSongs.list().map((s) => ({ url: s.url, title: s.title, by: 'My music', gain: 0.8 })));
    else if (this.from === 'all') this.queue = mix(this.songsOf(WORLDS.map((w) => w.key).filter(isWorldUnlocked)));
    else { const s = this.songsOf([this.world]); this.queue = s.length ? s : this.songsOf(['cozykawaii']); }
    this.at = Math.floor(Math.random() * this.queue.length) || 0; // not the same first song every day
    this.load();
  }
  load() {
    const song = this.queue[this.at];
    if (song) { this.audio.src = song.url; this.level(); } else this.audio.removeAttribute('src');
  }
  // The list changed: keep the song that is on, if it is still there.
  refill() {
    const now = this.queue[this.at]?.url, on = this.isPlaying;
    const time = this.audio.currentTime;
    this.fill();
    const i = this.queue.findIndex((s) => s.url === now);
    if (i >= 0) { this.at = i; this.load(); this.audio.currentTime = time; }
    if (on) { if (this.queue.length) this.play(); else this.pause(); }
    this.notify();
  }
  setFrom(from) {
    if (from === this.from) return;
    this.from = from;
    if (from === 'own') ownSongs.load();
    this.change(() => this.fill());
    this.save();
  }
  switchTheme(world) {
    if (world === this.world) return;
    this.world = world;
    if (this.from === 'world') this.change(() => this.fill());
  }

  // ── Volume. Every song has its own small correction, so they all sound equally loud. ──
  level(part = 1) {
    this.audio.muted = this.isMuted; // works everywhere, also where the volume can't be set
    this.audio.volume = this.isMuted ? 0 : Math.min(1, this.volume * (this.queue[this.at]?.gain ?? 1) * part);
  }
  // Fade out, change something, fade in again.
  change(fn) {
    clearInterval(this.fade);
    if (!this.isPlaying) { fn(); this.level(); this.notify(); return; }
    const start = Date.now();
    let out = true;
    this.fade = setInterval(() => {
      const p = Math.min(1, (Date.now() - start) / FADE_MS);
      if (out && p < 0.5) { this.level(1 - p * 2); return; }
      if (out) {
        out = false;
        fn();
        this.level(0);
        if (this.queue.length) this.audio.play().catch(() => {}); else this.pause();
        this.notify();
      }
      this.level(p * 2 - 1);
      if (p === 1) clearInterval(this.fade);
    }, 40);
    this.notify();
  }

  // ── Buttons ──
  play() {
    if (!this.queue.length) return;
    this.isPlaying = true;
    this.audio.play().catch((e) => { if (e?.name === 'NotAllowedError') { this.isPlaying = false; this.notify(); } });
    this.level();
    this.save();
    this.notify();
  }
  pause() {
    clearInterval(this.fade);
    this.audio.pause();
    this.isPlaying = false;
    this.byFocus = false;
    this.save();
    this.notify();
  }
  step(n) {
    if (!this.queue.length) return;
    const last = this.queue[this.at];
    this.at += n;
    if (this.at >= this.queue.length) { // all played: start again, mixed anew when it is a mixed list
      if (this.from !== 'world') { this.queue = mix(this.queue); if (this.queue.length > 1 && this.queue[0] === last) this.queue.push(this.queue.shift()); }
      this.at = 0;
    }
    if (this.at < 0) this.at = this.queue.length - 1;
    this.load();
    if (this.isPlaying) this.audio.play().catch(() => {});
    this.notify();
  }
  next() { this.step(1); }
  prev() { if (this.audio.currentTime > 5) { this.audio.currentTime = 0; return; } this.step(-1); }

  // The title screen: "Calm Rain" comes in softly, and fades away on the way into the room (Andy 12-30):
  // Mugzy talks over the rain only, and Start Focus is what brings the music, as before.
  greet() {
    if (this.isPlaying) return;
    if (this.from === 'world') { this.world = 'cozykawaii'; this.fill(); this.at = Math.max(0, this.queue.findIndex((s) => s.title === 'Calm Rain')); this.load(); }
    if (!this.queue.length) return;
    this.play();
    const start = Date.now();
    clearInterval(this.fade);
    this.level(0);
    this.fade = setInterval(() => { const p = Math.min(1, (Date.now() - start) / 2500); this.level(p); if (p === 1) clearInterval(this.fade); }, 50);
  }

  farewell() { // done in 800 ms: the room opens at 950 ms and may then change the song
    if (!this.isPlaying) return;
    const start = Date.now();
    clearInterval(this.fade);
    this.fade = setInterval(() => { const p = Math.min(1, (Date.now() - start) / 800); this.level(1 - p); if (p === 1) this.pause(); }, 40);
  }

  // Start Focus: a song that is already on simply plays on.
  startWithFocus() {
    if (this.isPlaying) return;
    this.play();
    this.byFocus = this.isPlaying;
  }
  pauseWithFocus() { if (this.byFocus) this.pause(); }

  setVolume(v) {
    this.volume = v;
    this.isMuted = v === 0;
    this.level();
    this.save();
    this.notify();
  }
  toggleMute() {
    this.isMuted = !this.isMuted;
    if (!this.isMuted && this.volume === 0) this.volume = 0.5;
    this.level();
    this.save();
    this.notify();
  }

  notify() { this.listeners.forEach((fn) => fn()); }
  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  getState() {
    const song = this.queue[this.at];
    return { isPlaying: this.isPlaying, volume: this.volume, isMuted: this.isMuted, from: this.from, song, count: this.queue.length, canSetVolume: this.canSetVolume };
  }
  save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify({ isPlaying: this.isPlaying, volume: this.volume, isMuted: this.isMuted, from: this.from })); } catch { /* storage blocked */ }
  }
}

const audioManager = new AudioManager();
export default audioManager;
