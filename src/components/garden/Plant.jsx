import { useEffect, useRef, useState } from 'react';
import { garden, useGarden } from '../../utils/garden';
import { GROWING } from '../../utils/plantArt';
import { onFocusChange } from '../../utils/focusBus';
import { fireTaskComplete, mugzySay } from '../../utils/mugzyBus';
import { timerStore } from '../../utils/timerStore';
import './garden.css';

const TALL = [0.45, 0.54, 0.73, 1]; // how much of the picture each stage fills: only that part can be pressed
const mugzyOn = () => localStorage.getItem('cozydesk_mugzy') !== 'off';
const focusingNow = () => { const t = timerStore.getState(); return t.isRunning && t.mode === 'work'; };

// The plant next to Mugzy. Press it to open the greenhouse.
export default function Plant({ phone, bottom, right, onOpen }) {
  const { shown, fresh, stage } = useGarden();
  const [mugzy, setMugzy] = useState(mugzyOn);
  const [focusing, setFocusing] = useState(focusingNow);
  useEffect(() => onFocusChange(setFocusing), []);
  useEffect(() => {
    const f = () => setMugzy(mugzyOn());
    window.addEventListener('cozydesk-mugzy-toggle', f);
    return () => window.removeEventListener('cozydesk-mugzy-toggle', f);
  }, []);
  const shownRef = useRef(shown);
  useEffect(() => { shownRef.current = shown; });
  useEffect(() => garden.onBloom((plant) => {
    if (!shownRef.current || !timerStore.getState().isRunning) return; // at the end of a session it gets the big card (session/SessionEnd.jsx)
    fireTaskComplete();
    mugzySay(`Look, a ${plant.title}! Press it and we'll put it in the greenhouse.`);
  }), []);

  if (!shown) return null;
  const k = phone ? 0.72 : 1;
  const beside = mugzy ? (focusing ? 156 : 120) * k : 0; // his armchair is wider
  const label = fresh ? `${fresh.title} is blooming. Open the greenhouse` : 'Your plant grows while you focus. Open the greenhouse';
  return (
    <button type="button" className={`gd-pot ${fresh ? 'gd-bloom' : ''} ${focusing ? 'gd-growing' : ''}`} title={fresh ? fresh.title : 'It grows while you focus'} aria-label={label}
      style={{ right: right + beside, bottom, width: 116 * k, height: 170 * k * (fresh ? 1 : TALL[stage]) }} onClick={(e) => { e.stopPropagation(); onOpen(); }}>
      <img key={fresh ? fresh.id : stage} src={fresh ? fresh.src : GROWING[stage]} alt="" draggable="false" />
    </button>
  );
}
