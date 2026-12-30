import { useState } from 'react';
import { useTheme } from '../../themes/ThemeContext';
import { aliveOf, setMotion, useMotion } from '../../utils/motion';
import { tapOf } from '../../utils/taps';
import { getThemeStickers } from '../../themes/themeRegistry';
import { soundManager } from '../../utils/soundManager';
import { countsOn, setCounts } from '../../utils/visitCounter';
import { startTour } from '../../utils/tourState';
import { thumbOf } from '../../utils/lightArt';
import { garden, useGarden } from '../../utils/garden';
import { useTouch } from '../../utils/deskView';
import Badge from './Badge';
import Switch from './Switch';
import InstallButton from '../InstallButton';
import logo from '../../assets/logo/cozydesk-logo-stacked.webp';
import pkg from '../../../package.json';

const click = () => soundManager.play('sfx_click_button');

// Something you can put on the desk: press it once, or drag it with a mouse.
function Thing({ data, src, label, onAdd, className = 'cd-thing', badges, title }) {
  const touch = useTouch();
  return (
    <button
      type="button"
      className={className}
      title={title || (touch ? label : 'Click to add, or drag it to your desk')}
      aria-label={`Add ${label}`}
      draggable={!touch}
      onClick={(e) => { if (e.detail < 2) onAdd(data); }}  // a double-click still adds just one
      onDragStart={(e) => {
        soundManager.play('sfx_sticker_lift');
        e.dataTransfer.setData('application/json', JSON.stringify(data));
        e.dataTransfer.effectAllowed = 'copy';
        const img = e.currentTarget.querySelector('img');
        if (img) e.dataTransfer.setDragImage(img, img.width / 2, img.height / 2);
      }}
    >
      <img src={src} alt="" draggable={false} loading="lazy" />
      {badges}
      {className === 'cd-thing' && <span>{label}</span>}
    </button>
  );
}

// Files keep their old name because saved desks look for it. The name people see: here.
const NAMES = { 'lofilightswords.png': 'neon guitars', 'lofipostermovie1.png': 'poster Neon Coast', 'lofipostermovie2.png': 'poster Star Courier', 'lofipostermovie3.png': 'poster Umbrella For Two' };
const nice = (file) => NAMES[file] || file.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]/g, ' ');

export function StickersPanel({ stickers, onAdd }) {
  const { theme } = useTheme();
  const live = (n) => !!(theme.stickerSounds?.[n] || theme.foodGenerators?.[n] || theme.lightToggles?.[n] || tapOf(n));
  const moves = (n) => /\.webp$/i.test(n) || !!aliveOf(n); // moving pictures are .webp, the others move by code (utils/motion.js)
  const touch = useTouch();
  return (
    <>
    {/* What the two little signs mean. Mugzy shows them in the tour (story/Signs.jsx). */}
    <p className="cd-signs"><span><Badge kind="live" /> {touch ? 'Tap' : 'Click'} to play</span><span><Badge kind="moves" /> Animated</span></p>
    <div className="cd-grid">
      {stickers.map((s) => (
        <Thing
          key={s.name} data={s} src={thumbOf(s.src)} label={nice(s.name)} onAdd={onAdd} className="cd-sticker"
          title={live(s.name) ? touch ? 'Tap it on your desk to play' : 'Click it on your desk to play' : moves(s.name) ? 'Animated' : nice(s.name)}
          badges={<>
            {live(s.name) && <span className="cd-badge cd-badge-live"><Badge kind="live" /></span>}
            {moves(s.name) && <span className="cd-badge cd-badge-moves"><Badge kind="moves" /></span>}
          </>}
        />
      ))}
    </div>
    </>
  );
}

export function NotesPanel({ onAdd }) {
  const { theme, themeName, themeStickyNotes } = useTheme();
  const clock = getThemeStickers(themeName).find((s) => s.name.includes('clock'))
    || (theme.clockTheme?.image && { name: `${themeName}-clock.png`, src: theme.clockTheme.image });
  const todo = themeStickyNotes.find((n) => n.name.includes('todo'));
  const notes = themeStickyNotes.filter((n) => !n.name.includes('todo'));
  return (
    <>
      <div className="cd-things">
        <Thing data={{ type: 'todolist' }} src={thumbOf(todo?.src)} label="To-do list" onAdd={onAdd} />
        <Thing data={{ type: 'calendar' }} src={thumbOf(theme.calendarTheme?.image)} label="Calendar" onAdd={onAdd} />
        {clock && <Thing data={clock} src={thumbOf(clock.src)} label="Clock" onAdd={onAdd} />}
      </div>
      <h3>Sticky notes</h3>
      <div className="cd-colors">
        {notes.map((n) => <Thing key={n.name} data={{ type: 'note', src: n.src, name: n.name }} src={thumbOf(n.src)} label={nice(n.name)} onAdd={onAdd} className="cd-color" />)}
      </div>
    </>
  );
}

function SoundSwitch() {
  const [on, setOn] = useState(soundManager.enabled);
  return <Switch label="Sound effects" on={on} onChange={(v) => { soundManager.setEnabled(v); setOn(v); }} />;
}

export function SettingsPanel({ desk, calendarShared, setCalendarShared, onClear, onClose, onGreenhouse }) {
  const { shown: plant } = useGarden();
  const motion = useMotion();
  const [mugzy, setMugzy] = useState(() => localStorage.getItem('cozydesk_mugzy') !== 'off');
  const [counts, setCountsState] = useState(countsOn);
  return (
    <div className="cd-settings">
      {/* Only for people who once switched the room off (plain white in a browser): the way back. */}
      {desk.themeMode !== 'cozy' && <button className="cd-row" onClick={() => desk.setThemeMode('cozy')}><span>Bring the room back</span></button>}
      <SoundSwitch />
      <Switch label="Show Mugzy" on={mugzy} onChange={(v) => {
        localStorage.setItem('cozydesk_mugzy', v ? 'on' : 'off');
        setMugzy(v);
        window.dispatchEvent(new Event('cozydesk-mugzy-toggle'));
      }} />
      <Switch label="Show my plant" hint="It keeps growing, even when you can't see it" on={plant} onChange={garden.show} />
      <Switch label="Gentle movement" hint="Steam, rain and leaves that sway a little" on={motion} onChange={setMotion} />
      <Switch label="Same calendar in every world" on={calendarShared} onChange={(v) => {
        if (v) desk.enableCalendarSharing(); else desk.disableCalendarSharing();
        setCalendarShared(v);
      }} />
      <Switch label="Anonymous counts" hint="No names, no cookies, never your desk" on={counts} onChange={(v) => { setCounts(v); setCountsState(v); }} />
      <hr />
      <button className="cd-row" onClick={() => { click(); onGreenhouse(); }}><span>Open my greenhouse</span></button>
      {desk.isEmpty && <button className="cd-row" onClick={() => { click(); desk.decorate(); onClose(); }}><span>Decorate this desk for me</span></button>}
      <button className="cd-row" onClick={() => { click(); desk.handleTidyDesk(); }}><span>Tidy my notes</span></button>
      <button className="cd-row" onClick={() => { click(); onClose(); startTour(); }}><span>Show me around</span></button>
      <InstallButton />
      <button className="cd-row cd-danger" onClick={() => { soundManager.play('sfx_areyousure'); onClear(); }}><span>Clear this desk</span></button>
      <hr />
      <img className="cd-logo" src={logo} alt="CozyDesk" />
      <p>Version {pkg.version}. The artwork was made with AI tools. Andy picked every piece and fixed some up in Procreate.</p>
      <p><a href={`mailto:cozydesksupport@gmail.com?subject=${encodeURIComponent(`CozyDesk Bug Report (v${pkg.version})`)}&body=${encodeURIComponent(`Tell us what happened:\n\n\nWhat did you expect instead?\n\n\nBrowser (Chrome, Safari, etc.):\n\n\n———\nApp version: ${pkg.version}\n(Please keep this version line so we know which build you're on. Thank you! 🌸)`)}`}>Report a bug</a></p>
    </div>
  );
}
