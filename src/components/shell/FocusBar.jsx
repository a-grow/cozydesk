import { useEffect, useState } from 'react';
import { timerStore } from '../../utils/timerStore';
import { useTimer } from './useTimer';
import TimeWindow from './TimeWindow';
import Icon from './icons';
import { canMini, useMini } from './MiniWindow';

const NEVER_STARTED = () => { try { return !localStorage.getItem('cozydesk_start_discovered'); } catch { return false; } };

// The one thing that is always on screen: the time and Start Focus.
//   bar   = the slim bar at the top of a computer or a tablet held sideways
//   sheet = inside the panel at the bottom of a phone
//   low   = the same panel, folded down
export default function FocusBar({ kind = 'bar' }) {
  const timer = useTimer();
  const [open, setOpen] = useState(false);
  const [glow] = useState(NEVER_STARTED);
  const mini = useMini();
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!e.target.closest?.('.cd-lengths, .cd-time')) setOpen(false); };
    document.addEventListener('pointerdown', away, true);
    return () => document.removeEventListener('pointerdown', away, true);
  }, [open]);

  return (
    <div className={`cd-focus cd-focus-${kind} ${timer.focusing ? 'cd-focusing' : ''}`}>
      <button className="cd-time" onClick={() => setOpen((v) => !v)} title="Time and breaks" aria-expanded={open}>{timer.clock}{kind === 'bar' ? <i className="cd-more" aria-hidden="true" /> : <Icon name="edit" size={19} />}</button>
      <div className="cd-say" role={timer.focusing ? undefined : 'status'}>
        <strong>{timer.title}</strong>
        <span>{timer.text}</span>
        {timer.grown !== null && <i className="cd-grown" aria-hidden="true"><b style={{ transform: `scaleX(${Math.max(0.03, timer.grown / 100)})` }} /></i>}
      </div>
      {timer.canSkip && <button className="cd-plain cd-skip" onClick={() => timerStore.skipBreak()}>Skip</button>}
      <button className={`cd-start ${timer.isRunning ? 'cd-pause' : ''} ${glow && !timer.isRunning ? 'cd-start-glow' : ''}`} onClick={timer.start}>{timer.button}</button>
      {kind === 'bar' && canMini() && <button className="cd-mini" title={mini.isOpen ? 'Close the mini window' : 'Mini window: stays on top while you work'} aria-label="Mini window" aria-pressed={mini.isOpen} onClick={mini.open}><Icon name="mini" size={22} /></button>}
      {mini.view}
      {open && <TimeWindow timer={timer} onClose={() => setOpen(false)} />}
    </div>
  );
}
