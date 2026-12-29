import { soundManager } from '../../utils/soundManager';

export default function Switch({ label, hint, on, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="cd-row" onClick={() => { soundManager.play('sfx_click_button'); onChange(!on); }}>
      <span>{label}{hint && <small>{hint}</small>}</span>
      <i className={on ? 'cd-switch cd-on' : 'cd-switch'} />
    </button>
  );
}
