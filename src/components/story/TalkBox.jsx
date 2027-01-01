import { useCallback, useEffect, useRef, useState } from 'react';
import { soundManager } from '../../utils/soundManager';
import { blip } from '../../utils/mugzyVoice';
import { forScreen } from '../../utils/lightArt';
import wave from '../../assets/mascot/mug-wave.png';
import cheer from '../../assets/mascot/mug-cheer.png';
import sparkle from '../../assets/mascot/mug-sparkle.png';
import sad from '../../assets/mascot/mug-sad.png';
import surprised from '../../assets/mascot/mug-surprised.png';
import talk1 from '../../assets/mascot/mug-talk1.png';
import talk2 from '../../assets/mascot/mug-talk2.png';
import talk3 from '../../assets/mascot/mug-talk3.png';
import run from '../../assets/mascot/mug-run.png';
import Signs from './Signs';
import './story.css';

const HAND = 74, LABEL = 156;

const POSES = { wave, cheer, sparkle, run, sad, surprised, talk: talk1 };
const MOUTH = [talk1, talk2, talk3, talk2]; // 'talk' moves his mouth while the words type
const still = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

// The pointing hand beside the bright spot: above things at the bottom, right of the side buttons, below the rest.
function Hand({ spot, label, handRef, below }) {
  const x = spot.left + spot.width / 2, y = spot.top + spot.height / 2;
  const [left, top, turn] = spot.top + spot.height > window.innerHeight - HAND - 20 ? [x, spot.top - HAND / 2 - 6, 180]
    : spot.height > spot.width && !below ? [spot.left + spot.width + HAND / 2 + 6, y, -90]
      : [x, spot.top + spot.height + HAND / 2 + 6, 0];
  const shapes = (
    <>
      <rect x="27" y="4" width="15" height="46" rx="7.5" />
      <rect x="40" y="27" width="14" height="28" rx="7" />
      <rect x="51" y="31" width="13" height="26" rx="6.5" />
      <rect x="12" y="35" width="14" height="28" rx="7" transform="rotate(-28 19 49)" />
      <rect x="21" y="37" width="43" height="32" rx="14" />
    </>
  );
  return (
    <div ref={handRef} className="tb-hand" style={{ left: left - HAND / 2, top: top - HAND / 2, transform: `rotate(${turn}deg)` }}>
      <svg width={HAND} height={HAND} viewBox="0 0 80 88" aria-hidden="true">
        <g fill="none" stroke="#6b4a3a" strokeWidth="6" strokeLinejoin="round">{shapes}</g>
        <g fill="#fffaf3">{shapes}</g>
        <path d="M41 38v11M52.5 40v10" stroke="#e3cfc0" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="25" y="67" width="36" height="15" rx="6" fill="#f3a9c4" stroke="#6b4a3a" strokeWidth="3" />
        <circle cx="43" cy="74.5" r="2.6" fill="#fffaf3" />
      </svg>
      {label && <b style={{ transform: `rotate(${-turn}deg)`, marginLeft: (turn === 180 ? -1 : 1) * Math.max(8 - left + LABEL / 2, Math.min(0, window.innerWidth - 8 - LABEL / 2 - left)) - LABEL / 2 }}>{label}</b>}
    </div>
  );
}

// "*word*" = a coloured key word.
function Words({ text, shown }) {
  let n = 0;
  return text.split('*').map((part, i) => {
    const from = n;
    n += part.length;
    const cut = Math.max(0, Math.min(part.length, shown - from));
    return <span key={i} className={part === '▶' ? 'tb-moves' : i % 2 ? 'tb-key' : undefined}>{part.slice(0, cut)}<span style={{ visibility: 'hidden' }}>{part.slice(cut)}</span></span>;
  });
}

// Mugzy talks: a box at the bottom, the words type themselves with his little voice.
// Only the button goes on, or the thing the hand points at (Andy 12-29: a stray click on Start Focus ended the tour).
// A click anywhere else shows the whole sentence, and after that makes the button or the hand hop. Enter and Space go on.
// At the end he walks to his own corner. What a line can hold: Story.jsx.
export default function TalkBox({ lines, paused, phone, greenhouse, onGreenhouse, onPanel, onPlace, onDone, onSkip }) {
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(0);
  const line = lines[at];
  const length = line.text.replaceAll('*', '').length;
  const typing = shown < length;
  const lineRef = useRef(line);
  useEffect(() => { lineRef.current = line; });

  // Fetch all his faces first, so his mouth never blinks.
  useEffect(() => { [...MOUTH, ...lines.map((l) => POSES[l.pose])].forEach((src) => { new Image().src = forScreen(src); }); }, [lines]);

  useEffect(() => {
    if (!typing || paused) return; // paused: the big card of the first plant is open
    const letters = lineRef.current.text.replaceAll('*', '');
    const before = letters[shown - 1] || '';
    // A small breath after a comma or a full stop, like talking.
    const wait = still() ? 0 : /[.!?]/.test(before) ? 260 : before === ',' ? 130 : 27;
    const t = setTimeout(() => {
      if (still()) { setShown(length); return; }
      if (shown % 2 === 0) blip(letters[shown]);
      setShown(shown + 1);
    }, wait);
    return () => clearTimeout(t);
  }, [shown, typing, length, paused]);

  // The walk home: from the box to his corner, then the tour is over.
  const face = useRef(null);
  const [walk, setWalk] = useState(null);
  const finish = useCallback(() => {
    const from = face.current?.getBoundingClientRect(), to = document.querySelector('.mugzy-corner .mp, .mugzy-corner img')?.getBoundingClientRect();
    if (!from || !to?.width || still()) { onDone(); return; }
    setWalk({ from, x: to.left + to.width / 2 - from.left - from.width / 2, y: to.bottom - from.bottom, k: to.height / from.height });
  }, [onDone]);
  const walker = useCallback((el) => {
    if (!el || !walk) return;
    const { x, y, k } = walk, hop = (t, up) => ({ transform: `translate(${x * t}px, ${y * t - up}px) scale(${1 + (k - 1) * t})` });
    const a = el.animate([hop(0, 0), hop(0.17, 34), hop(0.34, 0), hop(0.5, 28), hop(0.67, 0), hop(0.84, 20), hop(1, 0)], { duration: 1050, easing: 'linear', fill: 'forwards' });
    a.onfinish = onDone;
  }, [walk]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = useCallback(() => { if (at + 1 < lines.length) { setAt(at + 1); setShown(0); } else finish(); }, [at, lines.length, finish]);
  const go = useCallback(() => {
    if ((line.act === 'place' || line.act === 'gift') && !typing) { if (line.act === 'place') soundManager.play('sfx_place_note'); onPlace(); return; } // the first plant (Greenhouse.jsx), or Mugzy's gift (Story.jsx)
    if (typing) { setShown(length); return; }
    soundManager.play('sfx_click_button');
    if (line.act === 'desk') { onGreenhouse(false); return; } // the effect below goes on
    if (line.act === 'greenhouse') onGreenhouse(true);
    next();
  }, [typing, length, line, next, onGreenhouse, onPlace]);
  // The panel he is talking about is open, and closes again when he goes on.
  useEffect(() => { if (!line.panel) return undefined; onPanel(line.panel); return () => onPanel(null); }, [line]); // eslint-disable-line react-hooks/exhaustive-deps
  // However they leave the greenhouse, he goes on with his story.
  const wasIn = useRef(false);
  useEffect(() => {
    if (wasIn.current && !greenhouse && (line.act === 'desk' || line.act === 'gift')) next();
    wasIn.current = greenhouse;
  }, [greenhouse]); // eslint-disable-line react-hooks/exhaustive-deps

  // A click somewhere else: the button, or the hand, hops. "I'm over here!"
  const button = useRef(null), hand = useRef(null);
  const nudge = () => (line.act ? hand : button).current?.animate([{ translate: '0 0' }, { translate: '0 -12px' }, { translate: '0 0' }, { translate: '0 -7px' }, { translate: '0 0' }], { duration: 520, easing: 'ease-out' });

  useEffect(() => {
    if (walk || paused) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && onSkip) { e.preventDefault(); onSkip(); return; }
      if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest?.('.tb')) { e.preventDefault(); e.stopPropagation(); go(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [go, onSkip, walk, paused]);

  // A soft dark over everything else, a bright ring and a pointing hand at the thing he is talking about.
  const [ring, setRing] = useState(null);
  useEffect(() => {
    let last = '';
    const find = () => {
      const r = line.point && document.querySelector(line.point)?.getBoundingClientRect();
      const now = r?.width ? { left: r.left - 8, top: r.top - 8, width: r.width + 16, height: r.height + 16 } : null;
      if (JSON.stringify(now) !== last) { last = JSON.stringify(now); setRing(now); }
    };
    // The greenhouse takes a moment to open and things may still be moving in: keep looking.
    const t = setTimeout(find, 60), again = setInterval(find, 250);
    window.addEventListener('resize', find);
    return () => { clearTimeout(t); clearInterval(again); window.removeEventListener('resize', find); };
  }, [line]);
  const onAll = (e) => {
    e.stopPropagation();
    const { clientX: x, clientY: y } = e;
    // The bright thing, the hand and its words all count.
    const lit = [ring, ...[...(hand.current?.querySelectorAll('svg, b') || [])].map((el) => el.getBoundingClientRect())].some((q) => q && x > q.left && x < q.left + q.width && y > q.top && y < q.top + q.height);
    if (typing && lit && (line.act === 'place' || line.act === 'gift')) { if (line.act === 'place') soundManager.play('sfx_place_note'); onPlace(); } // no need to read to the end
    else if (typing || (line.act && lit)) go(); else nudge();
  };

  if (paused) return null;
  if (line.signs) return <div className="tb-all" role="dialog" aria-label="The two little signs on stickers" onClick={(e) => { e.stopPropagation(); nudge(); }}><Signs phone={phone} nextRef={button} onNext={go} /></div>;

  // When the box would cover what he points at, it moves to the top.
  const covers = ring && ring.top + ring.height > window.innerHeight - 200 && ring.left < window.innerWidth / 2 + 425 && ring.left + ring.width > window.innerWidth / 2 - 425 && ring.height < ring.width * 1.5;

  if (walk) return <div className="tb-all"><img ref={walker} className="tb-walk" src={forScreen(run)} alt="" style={{ left: walk.from.left, top: walk.from.top, width: walk.from.width, height: walk.from.height }} /></div>;
  const last = at + 1 === lines.length;
  return (
    <div className="tb-all" onClick={onAll}>
      {/* Dark from the very first box, so he stands out (Andy 12-29). The last box is light again: the desk is yours. */}
      {!ring && !line.clear && !last && <div className={at ? 'tb-shade' : 'tb-shade tb-fade'} />}
      {ring && <><div className={line.clear ? 'tb-ring tb-clear' : 'tb-ring'} style={ring} /><Hand spot={ring} below={line.below} handRef={hand} label={line.act && !typing ? `${phone ? 'Tap' : 'Click'} ${line.hand}` : null} /></>}
      <div className={!line.low && ((phone && line.point) || covers) ? 'tb tb-top' : line.below ? 'tb tb-aside' : 'tb'} role="dialog" aria-label="Mugzy is talking">
        <img ref={face} key={line.pose} className={typing ? 'tb-mugzy tb-talking' : 'tb-mugzy'} src={forScreen(line.pose === 'talk' && typing ? MOUTH[Math.floor(shown / 3) % 4] : POSES[line.pose])} alt="" />
        <div className="tb-name">Mugzy</div>
        <p className="tb-text" aria-hidden="true"><Words text={line.text} shown={shown} /></p>
        <p className="tb-read" aria-live="polite">{line.text.replaceAll('*', '')}</p>
        <div className={line.act ? 'tb-foot tb-empty' : 'tb-foot'}>
          <button ref={button} type="button" className={line.act ? 'tb-read' : typing ? 'tb-next tb-wait' : 'tb-next'} onClick={(e) => { e.stopPropagation(); go(); }}>{line.button || line.hand || 'Next'}{!last && !line.act && <span aria-hidden="true">▼</span>}</button>
        </div>
      </div>
    </div>
  );
}
