import { useEffect, useRef, useState } from 'react';
import { downloadBackup } from '../utils/backupManager';
import { backupDue, bumpDays, inSafariTab, keepStorage, later, seen, snoozeBackup } from '../utils/deskSafety';
import { timerStore } from '../utils/timerStore';
import { soundManager } from '../utils/soundManager';
import { useTouch } from '../utils/deskView';

// The small cards top-right. At most ONE per visit, never during the tour:
//   safari     Safari can erase saved desks, so say it early (and once)
//   backup     a gentle backup reminder, once someone has a desk worth keeping
//   fullscreen "want more room?", once ever
// Backup and fullscreen also wait until no focus session is running.
const FONT = "'Nunito', sans-serif";
const btn = (main) => ({
  flex: main ? 1 : 'none', padding: '9px 12px', border: 'none', borderRadius: '10px',
  background: main ? '#b8713a' : '#efe6dc', color: main ? '#fff' : '#4b3b2a',
  fontFamily: FONT, fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer',
});

export default function DeskCards({ touring, itemCount, goFullscreen, calm }) {
  const touch = useTouch();
  const [card, setCard] = useState(null);
  const [saved, setSaved] = useState(false);
  const count = useRef(itemCount);
  useEffect(() => { count.current = itemCount; });
  const calmRef = useRef(false); // a big moment happened in this visit: "want more room?" waits for another day
  useEffect(() => { if (calm) calmRef.current = true; }, [calm]);

  useEffect(() => { bumpDays(); keepStorage(); }, []);

  useEffect(() => {
    if (touring) return;
    let shown = false;
    const show = (name) => { shown = true; setCard(name); };
    const start = Date.now();
    const t = setInterval(() => {
      if (shown) return clearInterval(t);
      const timer = timerStore.getState();
      if (timer.isComplete && timer.mode === 'work') return; // never over a just finished session
      if (touch && (timer.isRunning || timer.isComplete)) return; // a phone is small: never over a session or its new plant
      const secs = (Date.now() - start) / 1000;
      if (secs > (touch ? 60 : 20) && inSafariTab() && !seen('safari')) return show('safari');
      if (secs < 45 || timerStore.getState().isRunning) return;
      if (backupDue(count.current)) return show('backup');
      if (!touch && !calmRef.current && !seen('fullscreen') && !document.fullscreenElement) show('fullscreen');
    }, 2000);
    return () => clearInterval(t);
  }, [touring, touch]);

  if (!card || touring) return null;

  const close = () => {
    if (card === 'backup') snoozeBackup(); else later(card);
    setCard(null);
  };
  const save = () => {
    soundManager.play('sfx_save');
    downloadBackup();
    if (card !== 'backup') later(card);
    setSaved(true);
    setTimeout(() => { setCard(null); setSaved(false); }, 6000);
  };

  const CARDS = {
    safari: {
      title: 'Using Safari? Keep your desk safe',
      text: `Safari can erase saved desks if you don't visit for about a week. Save a backup file now and then${touch ? '.' : ', or open CozyDesk in Chrome, Edge or Firefox.'}`,
      main: ['Save a backup', save], other: 'Got it',
    },
    backup: {
      title: 'Your desk is looking lovely!',
      text: 'It only lives on this device. Save a backup file so you never lose it.',
      main: ['Save a backup', save], other: 'Later',
    },
    fullscreen: {
      title: 'Want more room?',
      text: null,
      main: ['Go fullscreen ✨', () => { goFullscreen(); close(); }], other: 'No thanks',
    },
  };
  const c = CARDS[card];

  return (
    <div
      role="status"
      className="cd-ui"
      onClick={(e) => e.stopPropagation()}
      style={{
        position: 'absolute', top: touch ? '12px' : '84px', right: '16px', zIndex: 510, width: 'min(290px, calc(100vw - 32px))', boxSizing: 'border-box',
        background: 'rgba(255,253,248,0.97)', border: '1px solid rgba(224,212,200,0.8)', borderRadius: '16px',
        boxShadow: '0 8px 26px rgba(60,40,20,0.2)', padding: '15px 17px', fontFamily: FONT, color: '#4b3b2a',
      }}
    >
      {saved ? (
        <p style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, lineHeight: 1.45 }}>
          Saved to your Downloads folder. To bring it back, open My Desks, then Backup & Restore.
        </p>
      ) : (
        <>
          <p style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 800, lineHeight: 1.3 }}>{c.title}</p>
          {c.text && <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, lineHeight: 1.45 }}>{c.text}</p>}
          <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
            <button onClick={c.main[1]} style={btn(true)}>{c.main[0]}</button>
            <button onClick={close} style={btn(false)}>{c.other}</button>
          </div>
        </>
      )}
    </div>
  );
}
