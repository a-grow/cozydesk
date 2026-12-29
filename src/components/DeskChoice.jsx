import { useEffect, useRef } from 'react';
import { useTheme } from '../themes/ThemeContext';
import { phoneArt } from '../utils/lightArt';
import { soundManager } from '../utils/soundManager';
import './welcome.css';

// Small pictures of the ready-made desks (utils/starterDesk.js). Made with tools/desk-pictures.py.
const files = import.meta.glob('../assets/onboarding/desk-*.webp', { eager: true, import: 'default' });
export const deskPicture = (world) => files[`../assets/onboarding/desk-${world}.webp`];

// The first time someone opens a world: decorated or empty? The same question in all worlds.
export default function DeskChoice({ onChoose }) {
  const { theme, themeName } = useTheme();
  const first = useRef(null);
  useEffect(() => { first.current?.focus({ preventScroll: true }); }, []);
  const room = theme.background.match(/url\(["']?(.*?)["']?\)/)?.[1];
  const pick = (decorated) => { soundManager.play(decorated ? 'sfx_alert_box' : 'sfx_click_button'); onChoose(decorated); };
  return (
    <div className="cw cw-over cd-ui" role="dialog" aria-label="Decorated or empty?" onClick={(e) => e.stopPropagation()}>
      <main className="cw-card cw-choice">
        {/* COPY: edit anytime */}
        <h1>{theme.name}</h1>
        <p>How would you like your desk?</p>
        <div className="cw-worlds">
          <button ref={first} type="button" onClick={() => pick(true)}><img src={deskPicture(themeName)} alt="" /><span>Decorated</span></button>
          <button type="button" onClick={() => pick(false)}><img src={phoneArt(room)} alt="" /><span>Empty</span></button>
        </div>
        <p className="cw-small">You can move, add or remove everything later.</p>
        {/* END COPY */}
      </main>
    </div>
  );
}
