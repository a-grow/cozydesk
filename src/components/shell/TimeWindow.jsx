import { canTell, timerStore } from '../../utils/timerStore';
import { spoken, useFocusLog } from '../../utils/focusLog';
import Switch from './Switch';

const PRESETS = [[25, 5], [50, 10], [90, 20]];

// Everything about time in one place. Opens when you press the clock in the focus bar.
export default function TimeWindow({ timer, onClose }) {
  const Row = ({ label, value, set }) => (
    <div className="cd-len">
      <span>{label}</span>
      <button className="cd-step" aria-label={`${label}, less`} onClick={() => set(value - (value > 5 ? 5 : 1))}>−</button>
      <input type="number" min={1} max={99} value={value} aria-label={`${label} in minutes`} onChange={(e) => set(+e.target.value)} />
      <button className="cd-step" aria-label={`${label}, more`} onClick={() => set(value < 5 ? value + 1 : value + 5)}>+</button>
      <span className="cd-min">min</span>
    </div>
  );
  return (
    <div className="cd-lengths cd-ui">
      {Row({ label: 'Focus', value: timer.workMins, set: timerStore.setWork })}
      {Row({ label: 'Break', value: timer.breakMins, set: timerStore.setBreak })}
      <div className="cd-presets">
        {PRESETS.map(([w, b]) => (
          <button key={w} aria-pressed={timer.workMins === w && timer.breakMins === b} onClick={() => { timerStore.setWork(w); timerStore.setBreak(b); }}>{w} / {b}</button>
        ))}
      </div>
      <Switch label="Go on by itself" hint="Breaks and the next session start alone" on={timer.autoStart} onChange={(v) => timerStore.choose('autoStart', v)} />
      <Switch label="Long break after 4 sessions" on={timer.longBreak} onChange={(v) => timerStore.choose('longBreak', v)} />
      {canTell() && <Switch label="Tell me when time is up" hint="Also when CozyDesk is behind another window" on={timer.tell} onChange={(v) => timerStore.choose('tell', v)} />}
      <Week />
      <button className="cd-plain" onClick={() => { timerStore.reset(); onClose(); }}>Start over from the full time</button>
    </div>
  );
}

function Week() {
  const { week, today, total } = useFocusLog();
  const most = Math.max(60, ...week.map((d) => d.minutes));
  return (
    <div className="cd-week">
      <p>{total ? <>This week you focused <strong>{spoken(total)}</strong>{today > 0 && today < total ? <>, today <strong>{spoken(today)}</strong></> : null}.</> : 'Your focus time this week will grow here.'}</p>
      <div aria-hidden="true">
        {week.map((d, i) => <span key={i} className={d.today ? 'cd-today' : undefined} title={spoken(d.minutes)}><i style={{ height: `${d.minutes ? Math.max(9, (d.minutes / most) * 100) : 0}%` }} />{d.label}</span>)}
      </div>
    </div>
  );
}
