import { useEffect, useRef, useState } from 'react';
import { timerStore } from '../utils/timerStore';
import { mugzySay, fireTaskComplete } from '../utils/mugzyBus';
import { finishTour, skipTour } from '../utils/tourState';
import wavePose from '../assets/mascot/mug-wave.png';
import idlePose from '../assets/mascot/mug-idle.png';
import focusPose from '../assets/mascot/mug-focus.png';
import cheerPose from '../assets/mascot/mug-cheer.png';

// The short first-visit tour, led by Mugzy: a pointing hand + his bubble, three things to try.
// He says hello in step 1, and hops to his usual corner when it ends.
// Each step finishes when the person really does it. "Skip tour" is always there.
// It only watches the desk. The one thing it changes: ticking the matching starter to-do.

const STEPS = {
  drag:  { title: 'Drag me!', text: 'Everything on your desk moves. Hold and slide this somewhere new.' },
  add:   { title: 'Add something cute', text: 'Drag one of these onto your desk, or double-click it. There are lots more below.' },
  focus: { title: 'Ready to focus?', text: 'Press Start Focus. Music plays and the timer begins. You can pause anytime.' },
};
// Finishing a step ticks its line on the starter desk's to-do list (utils/starterDesk.js).
const TODO = { drag: 'Move a sticker', focus: 'Press Start Focus' };
// Step 1 is also where Mugzy says hello.
const HELLO = {
  drag: "This desk is all yours. Let me show you around! First, hold this and slide it somewhere new.",
  add: "This desk is all yours. Let me show you around! First, drag one of these onto your desk, or double-click it.",
};
const POSE = { drag: idlePose, add: idlePose, focus: focusPose };
const BUBBLE_W = 290;
const HAND = 74;

const allItems = (desk) => [...desk.stickers, ...desk.notes, ...desk.papers, ...desk.clocks, ...desk.calendars];

// Where everything is right now, so we can tell when something moved or was added.
const snapshot = (desk) => ({
  stickerIds: new Set(desk.stickers.map((s) => s.id)),
  places: new Map(allItems(desk).map((i) => [i.id, [i.xRatio, i.yRatio]])),
});

const somethingMoved = (desk, before) => allItems(desk).some((i) => {
  const p = before.places.get(i.id);
  return p && Math.abs(p[0] - i.xRatio) + Math.abs(p[1] - i.yRatio) > 0.005;
});

// Stickers attached to something else can't be dragged on their own.
const canDrag = (s) => !s.attachedTo;

// The sticker's picture on screen (its saved height can be taller than the real picture).
function stickerBox(s) {
  let best = null, bestGap = Infinity;
  document.querySelectorAll('.react-draggable img').forEach((img) => {
    if (img.alt !== s.name) return;
    const b = img.getBoundingClientRect();
    const gap = Math.abs(b.left - s.xRatio * window.innerWidth) + Math.abs(b.top - s.yRatio * window.innerHeight);
    if (b.width && gap < bestGap) { best = b; bestGap = gap; }
  });
  return best && { x: best.left, y: best.top, w: best.width, h: best.height };
}

// Pick a sticker that is easy to grab: near the middle of the desk, nothing covering it.
function pickSticker(stickers) {
  const w = window.innerWidth, h = window.innerHeight;
  const far = (c) => Math.hypot(c.cx - w * 0.45, c.cy - h * 0.7);
  const seen = stickers
    .filter((s) => canDrag(s) && !s.backdrop)
    .map((s) => { const b = stickerBox(s); return b && { s, cx: b.x + b.w / 2, cy: b.y + b.h / 2 }; })
    .filter((c) => {
      if (!c || c.cx < 290 || c.cx > w - 200 || c.cy < 60 || c.cy > h - 80) return false;
      const hit = document.elementFromPoint(c.cx, c.cy)?.closest('.react-draggable');
      return hit?.querySelector('img')?.alt === c.s.name;
    });
  // Best: standing on the desk and in front of the others, so it never slides behind something.
  const onDesk = seen.filter((c) => c.cy > h * 0.55);
  if (onDesk.length) return onDesk.sort((a, b) => (b.s.layer ?? 0) - (a.s.layer ?? 0))[0].s.id;
  seen.sort((a, b) => far(a) - far(b));
  return seen[0]?.s.id ?? stickers.find(canDrag)?.id ?? null;
}

// Bring a sidebar item into view by scrolling the sidebar only.
function scrollSidebarTo(el) {
  let box = el?.parentElement;
  while (box && !(box.scrollHeight > box.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
  if (!box) return;
  const e = el.getBoundingClientRect(), b = box.getBoundingClientRect();
  box.scrollTo({ top: box.scrollTop + e.top - b.top - box.clientHeight * 0.42, behavior: 'smooth' });
}

function Hand({ drag }) {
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
    <svg width={HAND} height={HAND} viewBox="0 0 80 88" className={drag ? 'tour-hand-drag' : 'tour-hand-tap'} aria-hidden="true">
      <g fill="none" stroke="#6b4a3a" strokeWidth="6" strokeLinejoin="round">{shapes}</g>
      <g fill="#fffaf3">{shapes}</g>
      <path d="M41 38v11M52.5 40v10" stroke="#e3cfc0" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="25" y="67" width="36" height="15" rx="6" fill="#f3a9c4" stroke="#6b4a3a" strokeWidth="3" />
      <circle cx="43" cy="74.5" r="2.6" fill="#fffaf3" />
    </svg>
  );
}

export default function FirstTour({ desk, themeName, sidebarVisible, showSidebar, clearSelection }) {
  // An empty desk has nothing to drag yet, so there we add a sticker first.
  const [order] = useState(() => (desk.stickers.some(canDrag) ? ['drag', 'add', 'focus'] : ['add', 'drag', 'focus']));
  const [index, setIndex] = useState(0);
  const [cheer, setCheer] = useState(false);
  const [spot, setSpot] = useState(null); // the thing we point at, in screen pixels
  const [oneClick, setOneClick] = useState(false); // clicked a sticker once: it needs two
  const [wiggle, setWiggle] = useState(0);         // clicked in the dark: the bubble wiggles
  const step = order[index];

  const deskRef = useRef(desk);
  useEffect(() => { deskRef.current = desk; });
  const before = useRef(null); // the desk when this step began

  // Start of a step (or a world switch): remember the desk, then follow the target around.
  useEffect(() => {
    before.current = null;
    let stickerId = null;
    let scrolled = false;
    if (step !== 'drag') showSidebar();

    const look = () => {
      const d = deskRef.current;
      let r = null;
      if (step === 'drag') {
        if (!d.stickers.some((s) => s.id === stickerId)) stickerId = pickSticker(d.stickers);
        const s = d.stickers.find((x) => x.id === stickerId);
        if (s) r = stickerBox(s);
      } else {
        // Any sticker will do, so light up the first three rows of them.
        const els = step === 'add'
          ? [...document.querySelectorAll('.sticker-thumb-cell')].slice(0, 9)
          : [...document.querySelectorAll('.pomo-main-btn')].slice(0, 1);
        if (els.length) {
          if (!scrolled) { scrolled = true; scrollSidebarTo(els[0]); }
          const boxes = els.map((el) => el.getBoundingClientRect());
          const x = Math.min(...boxes.map((b) => b.left)), y = Math.min(...boxes.map((b) => b.top));
          r = { x, y, w: Math.max(...boxes.map((b) => b.right)) - x, h: Math.max(...boxes.map((b) => b.bottom)) - y };
        }
      }
      setSpot((old) => (old && r && ['x', 'y', 'w', 'h'].every((k) => Math.abs(old[k] - r[k]) < 1) ? old : r));
    };
    const first = setTimeout(() => { before.current = snapshot(deskRef.current); look(); }, 500);
    const didIt = () => {
      const d = deskRef.current, then = before.current;
      if (step === 'drag') return somethingMoved(d, then);
      if (step === 'add') return d.stickers.some((s) => !then.stickerIds.has(s.id));
      return timerStore.getState().isRunning;
    };
    const timer = setInterval(() => {
      if (!before.current) return;
      if (didIt()) { clearInterval(timer); setCheer(true); } else look();
    }, step === 'drag' ? 50 : 120); // quick enough for the light to follow a dragged sticker
    return () => { clearTimeout(first); clearInterval(timer); };
  }, [step, themeName, showSidebar]);

  useEffect(() => {
    if (!cheer) return;
    const d = deskRef.current;
    const todo = d.reminders.find((t) => !t.done && t.text === TODO[step]);
    if (todo) { d.toggleReminder(todo.id); fireTaskComplete(); }
    clearSelection(); // put the resize handles away before the next step
    const t = setTimeout(() => {
      setCheer(false);
      setSpot(null);
      if (index + 1 < order.length) setIndex(index + 1);
      else {
        finishTour();
        mugzySay("You're all set! I'll be right here if you need me.");
      }
    }, 1100);
    return () => clearTimeout(t);
  }, [cheer, index, order.length, clearSelection, step]);

  // A single click on a sticker does nothing, which confuses people. Tell them what works.
  useEffect(() => {
    if (step !== 'add') return;
    const onClick = (e) => { if (e.target.closest?.('.sticker-thumb-cell')) setOneClick(true); };
    document.addEventListener('click', onClick, true);
    return () => { document.removeEventListener('click', onClick, true); setOneClick(false); };
  }, [step]);

  // Esc = skip.
  useEffect(() => {
    const onKey = (e) => { if (e.key !== 'Escape') return;
      skipTour();
      mugzySay('No problem! If you want the tour later, it lives in Settings.');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Hide the timer's own "press Start" hint while the tour is up.
  useEffect(() => {
    document.body.classList.add('cozy-touring');
    return () => document.body.classList.remove('cozy-touring');
  }, []);

  const skip = () => {
    skipTour();
    mugzySay('No problem! If you want the tour later, it lives in Settings.');
  };

  const hello = index === 0;
  const inSidebar = step !== 'drag';
  const shown = spot && (!inSidebar || (sidebarVisible && spot.y + spot.h > 0 && spot.y < window.innerHeight));
  const w = window.innerWidth, h = window.innerHeight;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));

  let bubble = { left: w / 2 - BUBBLE_W / 2, top: 90 };
  let hand = null;
  if (shown && inSidebar) {
    const cy = spot.y + spot.h / 2;
    hand = { left: spot.x + spot.w - 6, top: cy - HAND / 2, rotate: -90 };
    bubble = { left: Math.max(spot.x + spot.w + HAND + 6, 268), top: clamp(cy - 75, 76, h - 210) };
  } else if (shown) {
    const cx = spot.x + spot.w / 2, cy = spot.y + spot.h / 2;
    hand = { left: cx - HAND * 0.43, top: cy, rotate: 0 };
    bubble = { left: clamp(cx - BUBBLE_W / 2, 262, w - BUBBLE_W - 44), top: clamp(spot.y - 222, 76, h - 210) };
  }

  // The bright hole. While nothing is found (or during "Nice!") the dark fades away.
  const lit = Boolean(shown) && !cheer;
  const pad = inSidebar ? 6 : 16;
  const glow = shown
    ? { x: spot.x - pad, y: spot.y - pad, w: spot.w + pad * 2, h: spot.h + pad * 2 }
    : { x: w / 2, y: h / 2, w: 0, h: 0 };

  // Only the bright part can be touched: clear walls around it catch every other click.
  // (Dropping a sticker on a wall still lands on the desk, the drop passes up to it.)
  const wall = { position: 'absolute', pointerEvents: 'auto' };
  const walls = cheer ? [{ inset: 0 }] : !lit ? [] : [
    { left: 0, right: 0, top: 0, height: Math.max(0, glow.y) },
    { left: 0, right: 0, top: glow.y + glow.h, bottom: 0 },
    { left: 0, width: Math.max(0, glow.x), top: glow.y, height: glow.h },
    { left: glow.x + glow.w, right: 0, top: glow.y, height: glow.h },
  ];

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 700, pointerEvents: 'none', fontFamily: "'Nunito', sans-serif" }}>
      <style>{`
        body.cozy-touring .pomo-start-nudge { display: none; }
        body.cozy-touring .mugzy-corner { opacity: 0; transform: translateY(40px) scale(0.6); }
        @keyframes tour-mugzy { 0%, 100% { transform: rotate(-3deg); } 50% { transform: rotate(4deg) translateY(-3px); } }
        .tour-mugzy { animation: tour-mugzy 1.8s ease-in-out infinite; transform-origin: 50% 90%; }
        @keyframes tour-drag { 0%, 15% { transform: translate(0, 0); } 60%, 75% { transform: translate(64px, -12px); } 100% { transform: translate(0, 0); } }
        @keyframes tour-tap  { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(10px); } }
        @keyframes tour-ring { 0% { opacity: 0.95; transform: scale(1); } 100% { opacity: 0; transform: scale(1.28); } }
        @keyframes tour-in   { from { opacity: 0; transform: translateY(8px) scale(0.95); } to { opacity: 1; transform: none; } }
        .tour-hand-drag { animation: tour-drag 2.4s ease-in-out infinite; }
        .tour-hand-tap  { animation: tour-tap 1.1s ease-in-out infinite; }
        .tour-ring { animation: tour-ring 1.5s ease-out infinite; }
        @keyframes tour-wiggle { 0%, 100% { transform: none; } 20%, 60% { transform: translateX(-7px) rotate(-1deg); } 40%, 80% { transform: translateX(7px) rotate(1deg); } }
        .tour-bubble { animation: tour-in 0.3s ease-out; }
        .tour-wiggle { animation: tour-wiggle 0.4s ease-in-out; }
        @media (prefers-reduced-motion: reduce) { .tour-hand-drag, .tour-hand-tap, .tour-ring, .tour-bubble, .tour-wiggle, .tour-mugzy { animation: none; } }
      `}</style>

      {/* Spotlight: everything goes dark except the thing to touch. Clicks still go through. */}
      <div style={{
        position: 'absolute', left: glow.x, top: glow.y, width: glow.w, height: glow.h,
        borderRadius: inSidebar ? 18 : 30,
        boxShadow: `0 0 0 3px rgba(255,240,215,${lit ? 0.95 : 0}), 0 0 26px 8px rgba(255,225,170,${lit ? 0.75 : 0}), 0 0 0 200vmax rgba(24,14,28,${lit ? 0.68 : 0})`,
        transition: 'box-shadow 0.45s ease',
      }} />

      {walls.map((box, i) => (
        <div key={i} className="tour-wall" style={{ ...wall, ...box }} onClick={(e) => { e.stopPropagation(); setWiggle((n) => n + 1); }} onContextMenu={(e) => e.preventDefault()} />
      ))}

      {shown && !cheer && inSidebar && (
        <div className="tour-ring" style={{
          position: 'absolute', left: spot.x - 4, top: spot.y - 4, width: spot.w + 8, height: spot.h + 8,
          borderRadius: 16, border: '4px solid #f08bb4', boxSizing: 'border-box',
        }} />
      )}

      {spot && (
        <div
          key={`${step}${cheer}${wiggle}`}
          className={wiggle && !cheer ? 'tour-bubble tour-wiggle' : 'tour-bubble'}
          role="status"
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'absolute', ...bubble, width: BUBBLE_W, boxSizing: 'border-box',
            background: '#fffaf3', color: '#4b3b2a', border: '3px solid #f3a9c4', borderRadius: 20,
            padding: '14px 18px 12px', boxShadow: '0 10px 28px rgba(60,40,20,0.3)', pointerEvents: 'auto',
          }}
        >
          <img
            src={cheer ? cheerPose : hello ? wavePose : POSE[step]}
            alt="Mugzy"
            className="tour-mugzy"
            style={{ position: 'absolute', right: -34, top: -66, width: 96, height: 104, objectFit: 'contain', pointerEvents: 'none', filter: 'drop-shadow(0 4px 7px rgba(40,25,15,0.35))' }}
          />
          <div style={{ fontSize: 20, fontWeight: 800, lineHeight: 1.2, paddingRight: 44 }}>{cheer ? 'Nice! ✨' : step === 'add' && oneClick ? 'Almost! Click it twice' : hello ? "Hi, I'm Mugzy!" : STEPS[step].title}</div>
          {!cheer && (
            <>
              <p style={{ margin: '5px 0 10px', fontSize: 15, fontWeight: 600, lineHeight: 1.4 }}>
                {inSidebar && !shown ? 'Open the sidebar on the left and scroll a little to find it.' : hello ? HELLO[step] : STEPS[step].text}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#96705a' }}>{index + 1} of {order.length}</span>
                <button
                  onClick={skip}
                  style={{
                    border: 'none', background: '#f7e6dc', color: '#6b4a3a', borderRadius: 10, padding: '6px 12px',
                    fontFamily: "'Nunito', sans-serif", fontSize: 14, fontWeight: 700, cursor: 'pointer',
                  }}
                >
                  Skip tour
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {hand && !cheer && (
        <div style={{
          position: 'absolute', left: hand.left, top: hand.top, width: HAND, height: HAND,
          transform: `rotate(${hand.rotate}deg)`, filter: 'drop-shadow(0 5px 8px rgba(40,25,15,0.35))',
        }}>
          <Hand drag={!inSidebar} />
        </div>
      )}

      {hand && !cheer && hello && step === 'drag' && (
        <div style={{
          position: 'absolute', left: hand.left - 8, top: hand.top + HAND + 6, background: '#d6457f', color: '#fff',
          borderRadius: 20, padding: '4px 14px', fontSize: 15, fontWeight: 800, whiteSpace: 'nowrap',
          boxShadow: '0 4px 12px rgba(40,25,15,0.35)',
        }}>
          Drag me!
        </div>
      )}
    </div>
  );
}
