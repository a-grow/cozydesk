import { useEffect, useState } from 'react';
import Badge from '../shell/Badge';

// One step of the tour (Story.jsx, `signs`): the stickers are open, everything is dark, and two stickers shine at the
// same time, one you can play with and one that moves. Each has its own little message (Andy 12-30).
// COPY: change the words here.
const WORDS = {
  live: ['Play with me!', (tap) => `${tap} me on your desk`],
  moves: ["I'm animated!", () => 'I move all by myself'],
};
const WIDE = 256, HIGH = 74, GAP = 24;
const between = (v, low, high) => Math.max(low, Math.min(high, v));

// Two stickers close to each other, but not touching: one with only ✨, one with only ▶ (or one that has both, if there is no other).
function choose() {
  const all = [...document.querySelectorAll('.cd-panel-stickers .cd-sticker')];
  const kind = (sign, other) => {
    const has = all.filter((el) => el.querySelector(`.cd-badge-${sign}`));
    const only = has.filter((el) => !el.querySelector(`.cd-badge-${other}`));
    return only.length ? only : has;
  };
  const live = kind('live', 'moves'), moves = kind('moves', 'live');
  let best = null;
  for (const a of live) for (const b of moves) {
    const steps = Math.abs(all.indexOf(a) - all.indexOf(b)), far = [0, 4.5, 3.5][steps] || steps; // side by side the two lights would melt together
    if (a !== b && (!best || far < best.far)) best = { far, live: a, moves: b };
  }
  return best;
}

export default function Signs({ phone, nextRef, onNext }) {
  const [at, setAt] = useState(null);
  useEffect(() => {
    let two = null, last = '', tries = 0;
    const find = () => {
      if (!two) {
        two = choose();
        if (!two) { if (++tries > 12) onNext(); return; } // a world without such stickers: go on
        const body = two.live.closest('.cd-panel-body'), mid = (el) => el.offsetTop + el.offsetHeight / 2;
        body.scrollTop = (mid(two.live) + mid(two.moves)) / 2 - body.offsetTop - body.clientHeight / 2;
      }
      const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
      const now = { live: box(two.live), moves: box(two.moves) };
      if (JSON.stringify(now) !== last) { last = JSON.stringify(now); setAt(now); }
    };
    const t = setTimeout(find, 80), again = setInterval(find, 200);
    window.addEventListener('resize', find);
    return () => { clearTimeout(t); clearInterval(again); window.removeEventListener('resize', find); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!at) return <div className="tb-shade" />;

  const W = window.innerWidth, H = window.innerHeight;
  const [up, low] = at.moves.y < at.live.y - 4 ? ['moves', 'live'] : ['live', 'moves'];
  // Beside the stickers when there is room, otherwise one message above and one below.
  const beside = at[low].y - at[up].y > HIGH + 6 && Math.max(at.live.x + at.live.w, at.moves.x + at.moves.w) + GAP + WIDE + 12 < W;
  const place = (sign) => {
    const s = at[sign];
    if (beside) return { left: s.x + s.w + GAP, top: s.y + s.h / 2 - HIGH / 2, tail: 'left' };
    const left = between(s.x + s.w / 2 - WIDE / 2, 10, W - WIDE - 10);
    return { left, top: sign === up ? s.y - HIGH - GAP : s.y + s.h + GAP, tail: sign === up ? 'down' : 'up', point: s.x + s.w / 2 - left };
  };
  const spots = { live: place('live'), moves: place('moves') };
  const under = spots[low];
  const room = under.top + HIGH + 14 + 50 < H - 6;
  const next = room ? { left: under.left + WIDE / 2, top: under.top + HIGH + 14, transform: 'translateX(-50%)' }
    : { left: under.left + WIDE + 126 < W ? under.left + WIDE + 14 : under.left - 126, top: under.top + 12 };

  return (
    <>
      <svg className="tb-holes" aria-hidden="true">
        <mask id="tb-holes"><rect width="100%" height="100%" fill="#fff" />{['live', 'moves'].map((k) => <rect key={k} x={at[k].x - 5} y={at[k].y - 5} width={at[k].w + 10} height={at[k].h + 10} rx="20" fill="#000" />)}</mask>
        <rect width="100%" height="100%" fill="rgba(38, 20, 10, 0.72)" mask="url(#tb-holes)" />
      </svg>
      {['live', 'moves'].map((k) => {
        const s = at[k], b = spots[k], [title, more] = WORDS[k];
        return (
          <div key={k}>
            <div className="tb-lit" style={{ left: s.x - 5, top: s.y - 5, width: s.w + 10, height: s.h + 10 }} />
            <Badge kind={k} big style={k === 'live' ? { left: s.x + s.w - 14, top: s.y + 14 } : { left: s.x + 14, top: s.y + s.h - 14 }} />
            <div className={`tb-sign tb-sign-${b.tail}`} style={{ left: b.left, top: b.top, width: WIDE, height: HIGH, '--x': `${b.point || 0}px` }}>
              <Badge kind={k} /><span><b>{title}</b>{more(phone ? 'Tap' : 'Click')}</span>
            </div>
          </div>
        );
      })}
      <button ref={nextRef} type="button" className="tb-next tb-got" style={next} onClick={(e) => { e.stopPropagation(); onNext(); }}>Got it!</button>
    </>
  );
}
