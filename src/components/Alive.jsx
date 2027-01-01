import { useEffect, useState } from 'react';
import { tapOf } from '../utils/taps';
import balloonPastel from '../assets/alive/balloon-pastel.webp';
import balloonWarm from '../assets/alive/balloon-warm.webp';
import plane from '../assets/alive/plane.webp';
import boat from '../assets/alive/boat.webp';
import airship from '../assets/alive/airship.webp';
import airshipRed from '../assets/alive/airship-red.webp';
import gear from '../assets/alive/gear.webp';
import bluebird from '../assets/alive/bluebird.webp';
import butterfly from '../assets/alive/butterfly.webp';
import './alive.css';

// The things that pass by outside. Two pictures side by side = the wings go up and down.
const ART = { 'balloon-pastel': [balloonPastel, 0.7], 'balloon-warm': [balloonWarm, 0.7], plane: [plane, 1.63], boat: [boat, 0.99], airship: [airship, 1.586], 'airship-red': [airshipRed, 1.349], bluebird: [bluebird, 0.93, true] };
const Gull = ({ x, y, k, wait }) => <g transform={`translate(${x} ${y}) scale(${k})`}><path className="al-wing" style={{ animationDelay: `${wait}s` }} d="M-10 -3Q-5 -7 0 0Q5 -7 10 -3Q5 -4.6 0 2Q-5 -4.6 -10 -3Z" /></g>;
function Flyer({ what }) {
  if (what === 'gulls') return <svg viewBox="0 0 100 44"><Gull x={78} y={12} k={1.1} wait={0} /><Gull x={46} y={24} k={0.9} wait={-0.35} /><Gull x={18} y={14} k={0.8} wait={-0.6} /></svg>;
  const [src, shape, wings] = ART[what];
  return <span className={wings ? 'al-pic al-wings' : 'al-pic'} style={{ backgroundImage: `url("${src}")`, aspectRatio: shape }} />;
}
const HOW = { plane: 'al-rare', bluebird: 'al-often', gulls: 'al-often' };

const Butterfly = ({ at: [x, y, w] }) => <span className="al-flutter" aria-hidden="true" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%` }}><span className="al-pic al-wings" style={{ backgroundImage: `url("${butterfly}")`, aspectRatio: 0.9 }} /></span>;

// How far on their way they already are when someone has just put the window on the desk: in full view, so it moves right away.
const SEEN = { plane: 0.1, bluebird: 0.23, gulls: 0.25, airship: 0.46, 'airship-red': 0.68, boat: 0.45 };

// Shooting stars: one every few seconds, now and then two. Side, place, angle, speed and size are chance.
const between = (a, b) => a + Math.random() * (b - a);
function newStar(n) {
  const size = [0.4, 0.65, 1, 1.5, 2.1][Math.floor(Math.random() * 5)] * between(0.9, 1.1), left = Math.random() < 0.5, tilt = between(12, 36);
  return { n, at: {
    left: `${left ? between(22, 48) : between(54, 80)}%`, top: `${between(9, 27)}%`, '--a': `${left ? tilt : 180 - tilt}deg`, '--far': `${between(16, 24) * (0.7 + size * 0.5)}cqw`,
    width: `${6.5 * size + 2}cqw`, height: `max(1px, ${0.36 * size + 0.06}cqw)`, '--o': Math.min(1, 0.6 + size * 0.3), animationDuration: `${between(0.75, 1.35)}s`,
  } };
}
function ShootingStars() {
  const [stars, setStars] = useState([]);
  useEffect(() => {
    let n = 0, t;
    const next = () => {
      const star = newStar(n += 1);
      setStars((old) => [...old.slice(-2), star]); // the last few stay until they have faded
      t = setTimeout(next, Math.random() < 0.2 ? 450 : between(3500, 9500));
    };
    t = setTimeout(next, 1400);
    return () => clearTimeout(t);
  }, []);
  return <span className="al-shoots">{stars.map(({ n, at }) => <span key={n} className="al-shoot" style={at} />)}</span>;
}

function View({ what, seed, fresh }) {
  const start = (seed % 89) / 89;
  // Every round they come from the left or the right, by chance, at a slightly other height (Andy 12-30). The art looks to
  // the right and the whole lane is mirrored, so nothing ever flies backwards. A bird with a delay follows the one before it.
  const [ways, setWays] = useState(() => { const w = []; what.fly.forEach((f, i) => { w[i] = f[4] ? w[i - 1] : { left: Math.random() < 0.5, up: 0 }; }); return w; });
  const again = (i) => (e) => {
    if (e.target !== e.currentTarget) return; // a wing or a bob inside it
    setWays((w) => w.map((old, k) => (k !== i ? old : what.fly[i][4] ? w[i - 1] : { left: Math.random() < 0.5, up: Math.random() * 6 - 3 })));
  };
  return (
    <>
      <span className="al-view" aria-hidden="true" style={{ WebkitMaskImage: `url("${what.sky}")`, maskImage: `url("${what.sky}")` }}>
        {what.fly.map(([name, y, wide, secs, late = 0], i) => (
          <span key={i} className={ways[i].left ? 'al-lane al-back' : 'al-lane'}>
            {/* the first bird is there a few seconds after the window appears */}
            <span onAnimationIteration={again(i)} className={`al-fly ${HOW[name] || 'al-slow'}`} style={{ top: `${y + ways[i].up}%`, width: `${wide}%`, '--w': wide, animationDuration: `${secs}s`, animationDelay: `${fresh ? late - secs * ((SEEN[name] ?? 0.42) - (late ? 0 : i * 0.04)) : name === 'bluebird' || name === 'gulls' ? late + 1 + i * 2 : late - secs * ((start + i * 0.37) % 1)}s` }}>
              <span className={`al-bob al-${name}`} style={{ animationDelay: `${-i * 1.3 - start * 3}s` }}><Flyer what={name} /></span>
            </span>
          </span>
        ))}
        {what.shooting && <ShootingStars />}
        {what.inside && <Butterfly at={what.inside} />}
      </span>
      {what.butterfly && <Butterfly at={what.butterfly} />}
      {what.gear && <span className="al-gear" aria-hidden="true" style={{ left: `${what.gear[0]}%`, top: `${what.gear[1]}%`, width: `${what.gear[2]}%`, backgroundImage: `url("${gear}")` }} />}
      {what.puffs?.map(([x, y, w], i) => <span key={i} className="al-steam al-hiss" aria-hidden="true" style={{ left: `${x - w / 2}%`, bottom: `${100 - y}%`, width: `${w}%` }}>{[0, 1].map((k) => <i key={k} style={{ left: `${k * 40}%`, animationDelay: `${2 + i * 5.5 + k * 0.5}s` }} />)}</span>)}
      {what.leaves && <span className="al-leaves" aria-hidden="true" style={{ clipPath: `polygon(${what.leaves})` }}>{[0, 1, 2].map((i) => <i key={i} style={{ left: `${34 + i * 5}%`, animationDelay: `${-start * 9 - i * 6.5}s` }}><b /></i>)}</span>}
      {what.neon && <span className="al-neon" aria-hidden="true" />}
    </>
  );
}
const Spots = ({ list, className, size }) => list.map(([x, y, s = size], i) => <i key={i} className={className} aria-hidden="true" style={{ left: `${x}%`, top: `${y}%`, width: `${s}%`, animationDelay: `${-((i * 7) % 11) * 0.45}s` }} />);

// Painted stars: every moment two or three others light up.
function Stars({ list }) {
  const [now, setNow] = useState({ n: 0, on: [0, 5] });
  useEffect(() => {
    const t = setInterval(() => setNow(({ n, on }) => {
      const free = list.map((_, i) => i).filter((i) => !on.includes(i)), next = [];
      for (let k = Math.random() < 0.5 ? 2 : 3; k; k--) next.push(...free.splice(Math.floor(Math.random() * free.length), 1));
      return { n: n + 1, on: next };
    }), 1900);
    return () => clearInterval(t);
  }, [list]);
  return now.on.map((i, k) => <i key={`${now.n}-${i}`} className="al-painted" aria-hidden="true" style={{ left: `${list[i][0]}%`, top: `${list[i][1]}%`, width: `${list[i][2]}%`, animationDelay: `${k * 0.22}s` }} />);
}

// Tapped a lamp: its light gets brighter and falls on what is around it (utils/taps.js). `flip` = the picture's own transform.
export function Lamp({ src, name, lit, flip }) {
  const lights = tapOf(name)?.lights;
  if (!lights) return null;
  const mask = lights.map(([x, y, w]) => `radial-gradient(circle calc(${w} * 0.42cqw) at ${x}% ${y}%, #000 30%, transparent)`).join(',');
  return (
    <span className={lit ? 'al-lamp al-lit' : 'al-lamp'} aria-hidden="true" style={{ transform: flip }}>
      {lights.map(([x, y, w, c], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, width: `${w * 1.7}%`, background: `radial-gradient(circle, rgba(${c}, 0.62), rgba(${c}, 0.24) 38%, transparent 70%)` }} />)}
      <img src={src} alt="" style={{ WebkitMaskImage: mask, maskImage: mask }} />
    </span>
  );
}
// Petted a pet: hearts. A new `tick` starts them again.
export function Hearts({ name, tick }) {
  const tap = tapOf(name), at = tap?.pet || tap?.music || tap?.rain;
  if (!at || !tick) return null;
  return <span key={tick} className={tap.pet ? 'al-hearts' : tap.rain ? 'al-hearts al-drips' : 'al-hearts al-notes'} aria-hidden="true" style={{ left: `${at[0]}%`, top: `${at[1]}%` }}>{[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ '--x': `${(i - 2) * 17 + (i % 2) * 6}px`, '--k': 0.75 + ((i * 3) % 5) * 0.12, animationDelay: `${i * 0.11}s` }}>{tap.rain ? <svg viewBox="0 0 24 34" width="20"><path d="M12 1.5C13 8 21.5 14 21.5 22.5A9.5 9.8 0 0 1 2.5 22.5C2.5 14 11 8 12 1.5Z" fill="#8fc4ee" stroke="#fff" strokeWidth="2" /></svg> : tap.pet ? '♥' : i % 2 ? '♫' : '♪'}</i>)}</span>;
}

// Just put on the desk: a few sparkles jump out of it, so you see that it is alive.
export const Sparkles = () => <span className="al-new" aria-hidden="true">{[[12, 18], [50, 4], [88, 16], [97, 58], [78, 94], [30, 97], [3, 62]].map(([x, y], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${0.1 + ((i * 3) % 7) * 0.09}s` }} />)}</span>;

const box = ([x, y, w, h]) => ({ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` });

// What moves on top of one sticker (utils/motion.js says what). Decoration only: it can't be pressed.
export default function Alive({ what, seed = 0, name, fresh }) {
  const bulbs = what.bulbs === 'tap' ? tapOf(name).lights : what.bulbs;
  if (what.stars) return <Stars list={what.stars} />;
  if (what.sky || what.twinkle || bulbs || what.code) return (
    <>
      {what.sky && <View what={what} seed={seed} fresh={fresh} />}
      {what.twinkle && <Spots list={what.twinkle} className="al-twinkle" />}
      {bulbs && <Spots list={bulbs.map(([x, y, w]) => [x, y, w ? w * 1.15 : undefined])} size={7} className={name.startsWith('lofi') ? 'al-bulb al-purple' : 'al-bulb'} />}
      {what.code && <span className="al-code" aria-hidden="true"><i /><i /><b /></span>}
    </>
  );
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
      <span key={i} className={name?.startsWith('cozy') ? 'al-rain al-day' : 'al-rain'} aria-hidden="true" style={{ clipPath: `polygon(${pane})` }}>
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
        <span className="al-water" style={box(what.bubbles)}>{[4, 19, 38, 57, 76, 94].map((l, i) => <i key={l} style={{ left: `${l}%`, width: `max(4px, ${1.7 + (i % 3) * 0.7}%)`, animationDelay: `${wait - i * 1.9}s`, animationDuration: `${6 + (i % 4)}s` }} />)}</span>
      </span>
    );
  }
  return null;
}
