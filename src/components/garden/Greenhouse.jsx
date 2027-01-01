import { useEffect, useRef, useState } from 'react';
import { garden, useGarden } from '../../utils/garden';
import { GROWING, PLANTS, plantOf } from '../../utils/plantArt';
import { forScreen } from '../../utils/lightArt';
import { soundManager } from '../../utils/soundManager';
import background from '../../assets/garden/greenhouse.webp';
import board from '../../assets/garden/shelf-board.webp';
import post from '../../assets/garden/shelf-post.webp';
import plate from '../../assets/garden/shelf-plate.webp';
import mugzy from '../../assets/mascot/mug-talk2.png';
import TalkBox from '../story/TalkBox';
import { THEME_CONFIGS } from '../../themes/themeRegistry';
import './garden.css';

const columns = () => { const w = window.innerWidth; return w < 700 ? 3 : w < 1000 && window.innerHeight > w ? 4 : 6; };

// The greenhouse: your plants in the order they bloomed, then the one that is growing, then empty plates.
export default function Greenhouse({ onPlace, onClose, guide, onGuided, phone, welcome }) {
  const { have, all, fresh, first, gift, stage, minutesLeft, times } = useGarden();
  const [arrived] = useState(fresh?.id || (welcome && gift?.id));          // the one that just moved in gets a little hop
  const [cols, setCols] = useState(columns);
  const back = useRef(null);
  useEffect(() => {
    garden.welcomed();
    back.current?.focus({ preventScroll: true });
    const size = () => setCols(columns());
    const key = (e) => { if (e.key === 'Escape' && !e.defaultPrevented) onClose(); };
    window.addEventListener('resize', size);
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('resize', size); window.removeEventListener('keydown', key); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The first plant: dark, a bright spot, the hand, and a click on it brings it to the desk.
  const [show] = useState(() => plantOf(fresh?.id || have.at(-1)));
  const guiding = guide && show;
  const [lines] = useState(() => show && [{ pose: 'cheer', text: `Meet your *${show.title}!* ${phone ? 'Tap' : 'Click'} it and I'll put it on your desk.`, point: '.gd-guide', hand: 'here to put it on your desk', act: 'place', low: true, below: true }]);

  // Twelve places first. When they are full, the greenhouse gets bigger.
  const slots = PLANTS.slice(0, have.length < 12 ? 12 : PLANTS.length).map((_, i) => (i < have.length ? plantOf(have[i]) : i === have.length ? 'growing' : null));
  const rows = [];
  for (let i = 0; i < slots.length; i += cols) rows.push(slots.slice(i, i + cols));
  const minutes = `${minutesLeft} more minute${minutesLeft === 1 ? '' : 's'}`;
  const say = first ? `Finish one focus session and your ${have.length ? 'next' : 'first'} plant blooms. I wonder what it is!`
    : all ? 'You grew them all! Press a plant to put it on your desk.'
      : have.length === 12 ? `Your greenhouse just got bigger! There are ${PLANTS.length - 12} more plants to discover.`
        : `Press a plant to put it on your desk. The next one blooms after ${minutes} of focus.`;

  return (
    <div className="gd-house cd-ui" role="dialog" aria-label="Your greenhouse" style={{ backgroundImage: `url("${background}")`, '--gd-cols': cols, '--gd-board': `url("${board}")`, '--gd-post': `url("${post}")` }} onClick={(e) => e.stopPropagation()}>
      <header>
        <button ref={back} type="button" className="gd-back" onClick={() => { soundManager.play('sfx_click_button'); onClose(); }}><span aria-hidden="true">‹</span> My desk</button>
        <h2>Your greenhouse{have.length > 0 && <small>{have.length} of {PLANTS.length}</small>}</h2>
      </header>
      <div className="gd-scroll">
        <div className="gd-stand">
          {rows.map((row, r) => (
            <div className="gd-shelf" key={r}>
              {row.map((p, i) => (p === 'growing'
                ? <div className="gd-slot" key="growing"><img src={GROWING[stage]} alt="" /><span>Growing now</span></div>
                : p
                  ? <button type="button" className={`gd-slot ${p.id === arrived ? 'gd-new' : ''} ${guiding && p.id === show.id ? 'gd-guide' : ''}`} key={p.id} data-gift={p.id === gift?.id || undefined} aria-label={`${p.title}, from the ${THEME_CONFIGS[p.world]?.name} world. Put it on my desk`} onClick={() => onPlace(p)}><i className="gd-from" aria-hidden="true" style={p.id === 'mixtape-fern' ? { marginBottom: 'calc(var(--p) * -0.44)' } : undefined /* the only really short plant */}>{THEME_CONFIGS[p.world]?.name} World</i><img src={p.src} alt="" />{times[p.id] > 1 && <em title={`You grew ${times[p.id]} of these`}>×{times[p.id]}</em>}<span>{p.title}</span></button>
                  : <div className="gd-slot" key={i}><img className="gd-plate" src={plate} alt="" /></div>))}
            </div>
          ))}
        </div>
        <div className="gd-say" style={guiding ? { visibility: 'hidden' } : undefined}><p role="status">{say}</p><img src={forScreen(mugzy)} alt="" /></div>
      </div>
      {guiding && <TalkBox lines={lines} phone={phone} greenhouse onGreenhouse={() => {}} onPlace={() => onPlace(show)} onDone={onGuided} onSkip={onGuided} />}
    </div>
  );
}
