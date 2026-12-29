import './alive.css';

const box = ([x, y, w, h]) => ({ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` });

// What moves on top of one sticker (utils/motion.js says what). Decoration only: it can't be pressed.
export default function Alive({ what, seed = 0 }) {
  const wait = -((seed % 97) / 97) * 6; // so two cups never steam in step
  if (what.steam) {
    const { x, y, w } = what.steam;
    return (
      <span className="al-steam" aria-hidden="true" style={{ left: `${x - w / 2}%`, bottom: `${100 - y}%`, width: `${w}%` }}>
        {[0, 1].map((i) => <i key={i} style={{ left: `${i * 44}%`, animationDelay: `${wait - i * 2.5}s` }} />)}
      </span>
    );
  }
  // Clipped to the glass, so nothing ever falls over a frame or something that stands inside.
  if (what.rain) {
    return what.rain.map((pane, i) => (
      <span key={i} className="al-rain" aria-hidden="true" style={{ clipPath: `polygon(${pane})` }}>
        <span className="al-fall"><i /><i /></span>
        {(what.drops?.[i] || []).map(([x, y, long, size, secs, gone]) => (
          <span key={x} className="al-drop" style={{ left: `${x}%`, top: `${y}%`, '--l': long, '--s': size, animationDuration: `${secs}s`, animationDelay: `${(-secs * gone) / 100}s` }}>
            <span className="al-wet"><i /></span><b />
          </span>
        ))}
      </span>
    ));
  }
  if (what.bubbles) {
    return (
      <span className="al-tank" aria-hidden="true" style={{ clipPath: `polygon(${what.water})` }}>
        <span className="al-water" style={box(what.bubbles)}>{[4, 19, 38, 57, 76, 94].map((l, i) => <i key={l} style={{ left: `${l}%`, width: `max(3px, ${1 + (i % 3) * 0.45}%)`, animationDelay: `${wait - i * 1.9}s`, animationDuration: `${6 + (i % 4)}s` }} />)}</span>
      </span>
    );
  }
  return null;
}
