import { useCallback, useEffect, useState } from 'react';
import '../Sidebar.css';   // still styles the My Desks window and the calendar
import './shell.css';
import { useTheme } from '../../themes/ThemeContext';
import { soundManager } from '../../utils/soundManager';
import { timerStore } from '../../utils/timerStore';
import { onFocusChange } from '../../utils/focusBus';
import WorldGalleryModal from '../sidebar/WorldGalleryModal';
import SavedDesksModal from '../sidebar/SavedDesksModal';
import SavePopup from '../sidebar/SavePopup';
import Icon from './icons';
import FocusBar from './FocusBar';
import { NotesPanel, SettingsPanel, StickersPanel } from './panels';
import MusicPanel from './MusicPanel';

// Everything around the desk: the focus bar, the round buttons and their panels. One for all worlds.
// It replaces the two long sidebars.

const TOOLS = [
  ['worlds', 'Worlds'], ['stickers', 'Stickers'], ['notes', 'Notes'], ['music', 'Sound'], ['desks', 'My Desks'],
];
const TITLES = { stickers: 'Stickers', notes: 'Notes and tools', music: 'Music and sounds', settings: 'Settings' };

// During a focus session the buttons fade away. Move the mouse and they come back for a few seconds.
function useQuiet(busy) {
  const [focusing, setFocusing] = useState(() => { const t = timerStore.getState(); return t.isRunning && t.mode === 'work'; });
  const [still, setStill] = useState(false);
  useEffect(() => onFocusChange(setFocusing), []);
  useEffect(() => {
    if (!focusing) return;
    let t;
    const wake = () => { setStill(false); clearTimeout(t); t = setTimeout(() => setStill(true), 3500); };
    wake();
    window.addEventListener('pointermove', wake);
    window.addEventListener('pointerdown', wake);
    return () => { clearTimeout(t); setStill(false); window.removeEventListener('pointermove', wake); window.removeEventListener('pointerdown', wake); };
  }, [focusing]);
  return focusing && still && !busy;
}

function Tool({ name, label, active, onClick }) {
  return (
    <button type="button" className={active ? 'cd-tool cd-active' : 'cd-tool'} data-tool={name} onClick={onClick} aria-pressed={active}>
      <Icon name={name} /><span>{label}</span>
    </button>
  );
}
const Round = ({ icon, label, ...rest }) => (
  <button type="button" className="cd-round" title={label} aria-label={label} {...rest}><Icon name={icon} size={22} /></button>
);

export default function DeskShell({
  layout, desk, stickers, panel, setPanel, onAdd, onSetTheme,
  isFullscreen, toggleFullscreen, calendarShared, setCalendarShared, onClear,
  selected, onLayer, onDeleteSelected, clearSelection, onGreenhouse, onFold,
}) {
  const { themeName, theme } = useTheme();
  const [modal, setModal] = useState(null);          // 'worlds' | 'desks' | 'save'
  const [hidden, setHidden] = useState(false);       // the little arrow: hide the buttons (not saved)
  const [currentDesk, setCurrentDesk] = useState(null);
  const quiet = useQuiet(!!panel || !!modal || !!selected);

  const open = (name) => {
    soundManager.play('sfx_click_button');
    if (name === 'worlds' || name === 'desks') { setPanel(null); setModal(name); }
    else setPanel(panel === name ? null : name);
  };

  // Remember which saved desk is open, so "Save" offers to update that one.
  const load = useCallback((slot) => {
    try {
      const d = JSON.parse(localStorage.getItem(`cozydesk_saved_${themeName}_slot_${slot}`));
      if (d) setCurrentDesk({ slot, name: d.name || `Slot ${slot}` });
    } catch { /* the slot could not be read: loading it does nothing either */ }
    desk.loadFromSlot(slot);
  }, [themeName, desk]);
  const save = useCallback((slot, name) => { desk.saveToSlot(slot, name); setCurrentDesk({ slot, name }); }, [desk]);

  const m = theme.modalTheme;
  const colors = {
    '--cd-bg': m.bg, '--cd-line': m.border, '--cd-text': m.text, '--cd-soft': m.subtext, '--cd-accent': m.accent, '--cd-head': m.headerBg,
  };
  const undo = [
    <Round key="u" icon="undo" label="Undo" disabled={!desk.undoStack.length} onClick={() => { soundManager.play('sfx_undo_redo'); desk.handleUndo(); }} />,
    <Round key="r" icon="redo" label="Redo" disabled={!desk.redoStack.length} onClick={() => { soundManager.play('sfx_undo_redo'); desk.handleRedo(); }} />,
  ];
  const gear = <Round icon="settings" label="Settings" data-tool="settings" onClick={() => open('settings')} />;
  const phone = layout.pan;

  const panelBox = panel && (
    <section className={`cd-panel cd-panel-${panel}`} aria-label={TITLES[panel]}>
      <header>
        <h2>{TITLES[panel]}</h2>
        {(panel === 'stickers' || panel === 'notes') && undo}
        <Round icon="close" label="Close" onClick={() => setPanel(null)} />
      </header>
      <div className="cd-panel-body">
        {panel === 'stickers' && <StickersPanel stickers={stickers} onAdd={onAdd} />}
        {panel === 'notes' && <NotesPanel onAdd={onAdd} />}
        {panel === 'music' && <MusicPanel />}
        {panel === 'settings' && <SettingsPanel desk={desk} calendarShared={calendarShared} setCalendarShared={setCalendarShared} onClear={onClear} onClose={() => setPanel(null)} onGreenhouse={onGreenhouse} />}
      </div>
    </section>
  );

  const tools = TOOLS.map(([name, label]) => (
    <Tool key={name} name={name} label={phone && name === 'desks' ? 'Desks' : label} active={panel === name} onClick={() => open(name)} />
  ));

  // With a finger there is no right-click, so a selected thing gets its own row of buttons.
  const selection = layout.touch && selected && (
    <div className="cd-selected cd-ui" role="toolbar" aria-label="Selected thing">
      <button onClick={() => onLayer('bringToFront')}><Icon name="inFront" size={19} />In front</button>
      <button onClick={() => onLayer('sendToBack')}><Icon name="behind" size={19} />Behind</button>
      {selected.itemType === 'sticker' && <button onClick={() => window.dispatchEvent(new Event('cozydesk-flip'))}><Icon name="flip" size={19} />Flip</button>}
      <button className="cd-danger" onClick={onDeleteSelected}><Icon name="trash" size={19} />Delete</button>
      <button className="cd-done" onClick={clearSelection}><Icon name="check" size={19} />Done</button>
    </div>
  );

  return (
    <div
      className={`cd-ui cd-shell ${phone ? 'cd-phone' : 'cd-wide'} ${layout.side ? 'cd-side' : ''} ${quiet ? 'cd-quiet' : ''} ${hidden ? 'cd-hidden' : ''}`}
      style={colors}
      data-dark={themeName === 'cozykawaii' ? undefined : ''}
      onClick={(e) => e.stopPropagation()}
    >
      {phone ? (
        <>
          <div className={layout.low ? 'cd-sheet cd-low' : 'cd-sheet'}>
            {(
              <button type="button" className="cd-fold" aria-expanded={!layout.low} aria-label={layout.low ? 'Show the timer and buttons' : 'Hide the timer and buttons'}
                onClick={() => { soundManager.play('sfx_click_button'); setPanel(null); onFold(!layout.low); }}><span aria-hidden="true"><i />{layout.low ? 'Show' : 'Hide'}</span></button>
            )}
            {layout.low ? selection || <FocusBar kind="low" /> : <FocusBar kind="sheet" />}
            {layout.low ? null : selection || <nav aria-label="Desk tools">{tools}{<Tool name="settings" label="Settings" active={panel === 'settings'} onClick={() => open('settings')} />}</nav>}
          </div>
          {panelBox}
        </>
      ) : (
        <>
          <FocusBar />
          <nav className="cd-rail" aria-label="Desk tools">{tools}</nav>
          <button type="button" className="cd-tuck" title={hidden ? 'Show the buttons' : 'Hide the buttons'} aria-label={hidden ? 'Show the buttons' : 'Hide the buttons'}
            onClick={() => { soundManager.play('sfx_click_button'); setHidden((v) => !v); setPanel(null); }}>
            <Icon name={hidden ? 'show' : 'hide'} size={18} />
          </button>
          <div className="cd-corner">
            {undo}
            {!layout.touch && <Round icon={isFullscreen ? 'exitFull' : 'full'} label={isFullscreen ? 'Exit fullscreen' : 'Go fullscreen'} onClick={toggleFullscreen} />}
            {gear}
          </div>
          {panelBox}
          {selection}
        </>
      )}

      {modal === 'worlds' && (
        <WorldGalleryModal currentTheme={themeName} onPick={(key) => { onSetTheme(key); setModal(null); }} onClose={() => setModal(null)} />
      )}
      {modal === 'desks' && (
        <SavedDesksModal themeName={themeName} onLoad={load} onSaveCurrent={() => setModal('save')} onClose={() => setModal((v) => (v === 'desks' ? null : v))} />
      )}
      {modal === 'save' && (
        <SavePopup themeName={themeName} currentDesk={currentDesk} onSave={save} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
