import { useCallback, useEffect, useRef, useState } from 'react';
import { getThemeConfig, WORLDS } from '../../themes/themeRegistry';
import { isPaidWorld } from '../../utils/licenseManager';
import { deskPicture } from '../DeskChoice';
import { phoneArt } from '../../utils/lightArt';
import { soundManager } from '../../utils/soundManager';
import audioManager from '../../utils/audioManager';
import { ambienceManager } from '../../utils/ambienceManager';
import { firstDesk, titleShown } from '../../utils/titleScreen';
import logo from '../../assets/logo/cozydesk-logo-stacked.webp';
import Rain from './Rain';
import './title.css';

// "Turn on the light" (Andy 12-30): a dark rainy room, Mugzy sleeps. Press Start: the lamp goes on, he wakes up,
// and you choose where to sit. That click is also what lets a browser play music.
//   mode 'new'   the way in for a new visitor: Start, a room, then a decorated or an empty desk (Andy 12-30). Nothing is saved before that.
//   mode 'back'  someone who has a desk: the light goes on by itself, about two seconds. A click or a key skips it.
const art = import.meta.glob('../../assets/title/*.webp', { eager: true, import: 'default' });
const pic = (name) => art[`../../assets/title/${name}.webp`];
const FREE = WORLDS.filter((w) => !isPaidWorld(w.key)).map((w) => ({ key: w.key, name: w.config.name, art: phoneArt(getThemeConfig(w.key).background.match(/url\(["']?(.*?)["']?\)/)?.[1]) }));
const TERMS_URL = 'https://cozydesk.app/legal/terms.html', PRIVACY_URL = 'https://cozydesk.app/legal/privacy.html';
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function TitleScreen({ mode, onEnter, onGone }) {
  const back = mode === 'back';
  const [step, setStep] = useState('dark');      // dark → lit → pick → in → gone
  const [flick, setFlick] = useState(false);     // the lamp flickers off for a moment
  const [face, setFace] = useState('sleep');
  const [room, setRoom] = useState(null);        // the picked world; before that the two desk buttons sleep
  const [peek, setPeek] = useState(false);       // the mouse is on "Empty desk": the picture shows it
  const [sound, setSound] = useState(() => soundManager.enabled);
  const [ride, setRide] = useState(null);        // the picked picture that grows: { src, from, big }
  const timers = useRef([]), pickRef = useRef(null), doors = useRef({}), stage = useRef(null), litAt = useRef(0);
  const later = useCallback((ms, fn, always) => { timers.current.push(setTimeout(fn, still() && !always ? Math.min(ms, 250) : ms)); }, []);

  const light = useCallback(() => {
    setStep('lit');
    soundManager.play('sfx_mugzy_toggle');
    if (!still()) [[70, true], [170, false], [230, true], [330, false]].forEach(([ms, off]) => later(ms, () => setFlick(off)));
  }, [later]);
  const leave = useCallback(() => { setStep('gone'); setTimeout(onGone, still() ? 0 : 600); }, [onGone]);

  // ── A new visitor ──
  const start = useCallback(() => {
    if (step !== 'dark' || back) return;
    light();
    if (sound) { ambienceManager.rain(true); audioManager.greet(); }
    later(420, () => setFace('surprised'));
    later(1250, () => setFace('wave'));
    litAt.current = Date.now();
    later(2700, () => setFace('cheer'));
    later(4300, () => setStep((s) => (s === 'lit' ? 'pick' : s)), true); // time to enjoy the room (Andy 12-30: 2 seconds longer)
  }, [step, back, light, sound, later]);
  // Seen it already? A click or a key goes on. Not in the first second: that is somebody's double-click.
  const hurry = useCallback(() => { if (step === 'lit' && Date.now() - litAt.current > 1000) setStep('pick'); }, [step]);
  const choose = (w) => { if (step !== 'pick') return; soundManager.play('sfx_click_button'); setRoom(w); };
  const enter = (empty) => {
    if (step !== 'pick' || !room) return;
    soundManager.play('sfx_alert_box');
    const r = doors.current[room.key].getBoundingClientRect();
    setRide({ src: empty ? room.art : deskPicture(room.key), from: { left: r.left, top: r.top, width: r.width, height: r.height } });
    setStep('in');
    requestAnimationFrame(() => requestAnimationFrame(() => setRide((x) => ({ ...x, big: true }))));
    audioManager.farewell();
    if (empty) ambienceManager.rain(false); // no rainy window in there
    later(950, () => { firstDesk.is = empty ? 'empty' : 'decorated'; titleShown(); onEnter(room.key); });
    later(1650, leave); // the real desk stands behind the picture by now
  };
  const toggleSound = () => {
    const on = !sound;
    setSound(on);
    soundManager.setEnabled(on);
    if (audioManager.isMuted === on) audioManager.toggleMute();
    if (step === 'dark') return;
    ambienceManager.rain(on);
    if (on && !audioManager.isPlaying) audioManager.greet();
  };

  // ── Someone who comes back ──
  useEffect(() => {
    const list = timers.current;
    if (back) { titleShown(); later(450, light); later(1000, () => setFace('cheer')); later(2150, leave); }
    return () => { list.forEach(clearTimeout); list.length = 0; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab' || e.key === 'Shift') return;
      if (back) { e.preventDefault(); e.stopPropagation(); leave(); } // whatever they press belongs to this screen, not to the desk behind it
      else if (step === 'lit') hurry();
      else if (step === 'dark' && !e.target.closest?.('button')) { e.preventDefault(); start(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [back, step, start, leave, hurry]);
  useEffect(() => { if (step === 'pick') pickRef.current?.querySelector('button')?.focus({ preventScroll: true }); }, [step]);

  // Near things move a little more than far things.
  const onMove = (e) => {
    if (e.pointerType !== 'mouse' || still()) return;
    stage.current.style.setProperty('--mx', (e.clientX / window.innerWidth - 0.5).toFixed(3));
    stage.current.style.setProperty('--my', (e.clientY / window.innerHeight - 0.5).toFixed(3));
  };

  const lit = step !== 'dark' && !flick;
  return (
    <div className={`ts ts-${step} ${lit ? 'ts-on' : ''} ${flick ? 'ts-flick' : ''}`} role="dialog" aria-label="CozyDesk" onPointerMove={onMove} onClick={back ? leave : hurry}>
      <div className="ts-stage" ref={stage} aria-hidden="true">
        <img className="ts-room" src={pic('room')} alt="" />
        <div className="ts-window" style={{ '--d': 1 }}><img src={pic('window')} alt="" /><Rain /></div>
        <img className="ts-lights" src={pic('lights')} alt="" />
        <img className="ts-hanging" src={pic('hanging')} alt="" />
        <img className="ts-lamp" style={{ '--d': -1 }} src={pic('lamp')} alt="" />
        <img className="ts-phones" style={{ '--d': -1.8 }} src={pic('phones')} alt="" />
        <img className="ts-cat" src={pic('cat')} alt="" />
        <div className="ts-night" /><div className="ts-pool" /><div className="ts-warm" />
        <img className="ts-logo" src={logo} alt="" />
        <div className="ts-mug">
          {['sleep', 'surprised', 'wave', 'cheer'].map((f) => <img key={f} src={pic(`mug-${f}`)} alt="" className={`ts-${f} ${face === f ? 'ts-now' : ''}`} />)}
          <div className="ts-zzz"><i>z</i><i>z</i><i>z</i></div>
        </div>
      </div>

      {!back && (
        <>
          {/* COPY: edit anytime */}
          <button type="button" className="ts-start" onClick={start} disabled={step !== 'dark'}>Press Start</button>
          <div className="ts-choose" ref={pickRef} inert={step !== 'pick'}>
            <h1>Where would you like to sit?</h1>
            <div className={room ? 'ts-rooms ts-chosen' : 'ts-rooms'}>
              {FREE.map((w) => (
                <button key={w.key} type="button" className={`ts-door ts-door-${w.key}`} aria-pressed={room?.key === w.key} onClick={() => choose(w)}>
                  <span ref={(el) => { doors.current[w.key] = el; }}><img src={deskPicture(w.key)} alt="" />{peek && room?.key === w.key && <img src={w.art} alt="" />}</span><b>{w.name}</b>
                </button>
              ))}
            </div>
            <div className="ts-how">
              <h2>{room ? 'How would you like your desk?' : 'Pick a room first'}</h2>
              <div>
                <button type="button" className="ts-go" disabled={!room} onClick={() => enter(false)}>Decorated desk</button>
                <button type="button" className="ts-go ts-plain" disabled={!room} onClick={() => enter(true)}
                  onPointerEnter={(e) => setPeek(e.pointerType === 'mouse')} onPointerLeave={() => setPeek(false)} onFocus={() => setPeek(true)} onBlur={() => setPeek(false)}>Empty desk</button>
              </div>
            </div>
            <p>
              By going in you agree to our <a href={TERMS_URL} target="_blank" rel="noopener noreferrer">Terms of Service</a> and <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer">Privacy Policy</a>.
              Your desk saves by itself, on this device only. We count simple things, like which world people try. No names, no cookies. You can turn it off in Settings.
            </p>
          </div>
          {/* END COPY */}
          <button type="button" className="ts-sound" aria-pressed={sound} onClick={(e) => { e.stopPropagation(); toggleSound(); }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" />{sound ? <path className="ts-line" d="M15.2 9a4.2 4.2 0 0 1 0 6M17.8 6.6a7.6 7.6 0 0 1 0 10.8" /> : <path className="ts-line" d="m16 9.6 4.8 4.8m0-4.8L16 14.4" />}</svg>
            <span>{sound ? 'Sound on' : 'Sound off'}</span>
          </button>
        </>
      )}
      {ride && <img className={ride.big ? 'ts-ride ts-big' : 'ts-ride'} src={ride.src} alt="" style={ride.big ? undefined : ride.from} />}
    </div>
  );
}
