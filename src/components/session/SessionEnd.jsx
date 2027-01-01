import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../themes/ThemeContext';
import { THEME_CONFIGS, THEME_GUMROAD_URLS, WORLDS } from '../../themes/themeRegistry';
import { WORLD_PICTURES } from '../../themes/worldPictures';
import WorldGalleryModal from '../sidebar/WorldGalleryModal';
import { freePass, usePass } from '../../utils/freePass';
import { garden } from '../../utils/garden';
import { isWorldUnlocked } from '../../utils/licenseManager';
import { forScreen } from '../../utils/lightArt';
import { PLANTS } from '../../utils/plantArt';
import { fireTaskComplete, mugzySay } from '../../utils/mugzyBus';
import { useMotion } from '../../utils/motion';
import { soundManager } from '../../utils/soundManager';
import { timerStore } from '../../utils/timerStore';
import { count } from '../../utils/visitCounter';
import cheer from '../../assets/mascot/mug-cheer.png';
import ticket from '../../assets/onboarding/free-pass.webp';
import './session.css';

// The big moment after a finished focus session. One card after the other, never during a session:
//   plant  a new plant bloomed: dark room, warm light, falling petals
//   won    once, after the first finished session: a free pass for one session in a paid world
//   over   the free session is finished: keep the world, or go home
const nameOf = (world) => THEME_CONFIGS[world]?.name || world;
const priceOf = (world) => WORLDS.find((w) => w.key === world)?.price || '$2.99';
const buy = (world) => { count(`app-buy-${world}`, `App: pressed buy (${world})`); window.open(THEME_GUMROAD_URLS[world], '_blank', 'noopener,noreferrer'); };

export default function SessionEnd({ onBusy }) {
  const { themeName, setThemeDirect } = useTheme();
  const pass = usePass(), motion = useMotion();
  const [steps, setSteps] = useState(() => (freePass.now()?.s === 'over' ? ['over'] : [])); // closed the page before answering
  const [plants, setPlants] = useState([]);
  const [key, setKey] = useState(null); // the shop's key screen, opened from the last card
  const world = useRef(themeName);
  useEffect(() => { world.current = themeName; }, [themeName]);
  const step = steps[0];
  const next = () => setSteps((s) => s.slice(1));

  const box = useRef(null);
  // The keyboard goes to the card, so Space doesn't press the button behind it.
  useEffect(() => { onBusy(!!step); if (step) box.current?.focus({ preventScroll: true }); }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let bloomed = [], done = timerStore.getState().isComplete;
    const offBloom = garden.onBloom((p) => { bloomed.push(p); }); // it can bloom in the middle of a session: the card waits for the end
    const offTimer = timerStore.subscribe(() => {
      const t = timerStore.getState(), was = done;
      done = t.isComplete && t.mode === 'work';
      if (!done || was) return;
      count('app-focus-finished', 'App: finished a focus session');
      const cards = [], fresh = bloomed;
      bloomed = [];
      if (fresh.length && garden.now().shown) cards.push('plant');
      if (freePass.sessionDone(world.current)) cards.push('over');
      else if (freePass.canWin()) { freePass.win(); count('app-pass-won', 'App: won the free pass'); cards.push('won'); }
      if (cards.includes('won')) new Image().src = ticket; // ready when its moment comes
      if (cards.length) setTimeout(() => { setPlants(fresh); setSteps(cards); }, 700); // the bell rings first
    });
    const ask = () => setSteps(['won']); // "Use my free pass" in the shop
    window.addEventListener('cozydesk-pass', ask);
    return () => { offBloom(); offTimer(); window.removeEventListener('cozydesk-pass', ask); };
  }, []);

  if (!step) return null;
  return (
    <div ref={box} tabIndex={-1} className={motion ? 'se cd-ui' : 'se se-still cd-ui'} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
      {step === 'plant' && <PlantCard plants={plants} onDone={() => {
        soundManager.play('sfx_place_note');
        if (steps.length === 1) { fireTaskComplete(); mugzySay(`Press your ${plants.at(-1).title} to see your greenhouse.`); }
        next();
      }} />}

      {step === 'won' && <WonCard onNo={() => {
        soundManager.play('sfx_click_button');
        count('app-pass-no', 'App: free pass, no thanks');
        mugzySay('No problem! I keep your free pass under Worlds.', 'wave');
        next();
      }} onOk={(to) => {
        const t = timerStore.getState(), busy = t.mode === 'work' && !t.isComplete && (t.isRunning || t.timeLeft < t.workMins * 60);
        freePass.use(to, themeName, busy);
        if (!busy) timerStore.skipBreak(); // ready for the next session
        count(`app-pass-${to}`, `App: free pass for ${nameOf(to)}`);
        soundManager.play('sfx_alert_box');
        setThemeDirect(to);
        next();
        setTimeout(() => mugzySay(`Welcome to ${nameOf(to)}! Press Start Focus when you're ready.`, 'wave'), 2200);
      }} />}

      {step === 'over' && pass?.world && <OverCard world={pass.world} onKeep={() => { buy(pass.world); setKey(pass.world); }} onAll={() => { buy('allaccess'); setKey('allaccess'); }} onKey={() => setKey(pass.world)} onHome={() => {
        soundManager.play('sfx_click_button');
        const { world: from, home } = pass;
        freePass.close();
        if (themeName === from && !isWorldUnlocked(from)) setThemeDirect(home && home !== from && isWorldUnlocked(home) ? home : 'cozykawaii');
        next();
      }} />}
      {key && <WorldGalleryModal currentTheme={themeName} start={key} onClose={() => setKey(null)} onPick={() => { const to = pass.world; freePass.close(); setKey(null); setThemeDirect(to); next(); }} />}
    </div>
  );
}

// The same big moment for the plant Mugzy gives in the tour (Andy 1-1). The button puts it on the desk.
export function GiftMoment({ plant, onDone }) {
  const motion = useMotion(), box = useRef(null);
  useEffect(() => { soundManager.play('sfx_timer_end'); box.current?.focus({ preventScroll: true }); }, []);
  return (
    <div ref={box} tabIndex={-1} className={motion ? 'se cd-ui' : 'se se-still cd-ui'} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
      <PlantCard plants={[plant]} present onDone={() => { soundManager.play('sfx_place_note'); onDone(); }} />
    </div>
  );
}

const PETALS = ['#f6b73c', '#f3a9c4', '#8cc06a', '#ffd98a', '#e98b6d', '#b9dc9a'], GOLD = ['#ffd773', '#f6b73c', '#fff0c2', '#d9962b'];

function Petals({ colors }) {
  const [petals] = useState(() => [...Array(34)].map((_, i) => ({
    left: `${Math.random() * 100}%`, background: colors[i % colors.length], '--r': `${Math.random() * 360}deg`, '--x': `${Math.random() * 16 - 8}vw`, '--s': 0.7 + Math.random() * 0.7,
    animationDuration: `${7 + Math.random() * 6}s`, animationDelay: `${-Math.random() * 12}s`,
  })));
  return <div className="se-petals" aria-hidden="true">{petals.map((style, i) => <i key={i} style={style} />)}</div>;
}

function PlantCard({ plants, onDone, present }) {
  const { have, all, times, gift, grown } = garden.now();
  const mins = timerStore.getState().workMins;
  const title = present ? 'Your first plant!' : plants.length > 1 ? `${plants.length} new plants!` : times[plants[0].id] > 1 ? 'It bloomed again!' : all ? 'Your greenhouse is full!' : gift && grown === 1 ? 'You grew this one yourself!' : have.length === 1 ? 'Your first plant!' : 'A new plant!';
  return (
    <>
      <Petals colors={PETALS} />
      <main className="se-moment" data-many={plants.length > 1 ? '' : undefined}>
        <header className="se-head"><h1>Congratulations!</h1><h2>{title}</h2></header>
        <div className="se-stage">
          <div className="se-light" />
          {plants.slice(-3).map((p, i) => <img key={i} className="se-plant" src={p.src} alt="" />)}
          <img className="se-mugzy" src={forScreen(cheer)} alt="" />
        </div>
        <div className="se-foot">
          <div className="se-tag"><b>{plants.slice(-3).map((p) => p.title).join(' + ')}</b>{plants.length === 1 && <em>{nameOf(plants[0].world)} World</em>}<span>{present ? 'A gift from Mugzy' : `${mins} minute${mins === 1 ? '' : 's'} of focus`} &nbsp;·&nbsp; {have.length} of {PLANTS.length}</span></div>
          <button type="button" className="se-go" onClick={onDone}>{present ? 'Put it on my desk' : plants.length > 1 ? 'Keep them' : 'Keep it'}</button>
        </div>
      </main>
    </>
  );
}

function WonCard({ onOk, onNo }) {
  const [pick, setPick] = useState(null);
  const worlds = freePass.worlds();
  return (
    <>
    <Petals colors={GOLD} />
    <main className="se-prize">
      {/* COPY: Andy's words (12-30). The ticket says FREE PASS, so the title doesn't say it twice. */}
      <div className="se-light" />
      <h1>You won!</h1>
      <div className="se-ticket"><div className="se-gold"><img src={ticket} alt="A golden ticket: Free Pass" width="1200" height="453" /></div></div>
      <div className="se-card se-won">
      <p>Which world would you like to try for 1&nbsp;session?</p>
      <div className="se-worlds" role="radiogroup" aria-label="Pick a world">
        {worlds.map((w) => (
          <button key={w} type="button" role="radio" aria-checked={pick === w} onClick={() => { soundManager.play('sfx_click_button'); setPick(w); }}>
            <img src={WORLD_PICTURES[w]} alt="" /><span>{nameOf(w)}</span>
          </button>
        ))}
      </div>
      <button type="button" className="se-go" disabled={!pick} onClick={() => onOk(pick)}>OK</button>
      <button type="button" className="se-no" onClick={onNo}>No thanks</button>
      </div>
      {/* END COPY */}
    </main>
    </>
  );
}

function OverCard({ world, onKeep, onAll, onKey, onHome }) {
  return (
    <main className="se-card se-over">
      <img className="se-pic" src={WORLD_PICTURES[world]} alt="" />
      <h1>Want to keep {nameOf(world)}?</h1>
      <p>Your free session is over. The desk you made here stays saved.</p>
      <button type="button" className="se-go" onClick={onKeep}>Keep it for {priceOf(world)}</button>
      <button type="button" className="se-all" onClick={onAll}>Get every world for $10.99</button>
      <button type="button" className="se-no" onClick={onHome}>No thanks, back to my desk</button>
      <button type="button" className="se-key" onClick={onKey}>Already bought? Enter your key</button>
    </main>
  );
}
