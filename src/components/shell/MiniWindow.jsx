import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useGarden } from '../../utils/garden';
import { GROWING } from '../../utils/plantArt';
import { forScreen } from '../../utils/lightArt';
import { useTimer } from './useTimer';
import idle from '../../assets/mascot/mug-idle.png';
import focus from '../../assets/mascot/mug-focus.png';
import nap from '../../assets/mascot/mug-sleep.png';
import cheer from '../../assets/mascot/mug-cheer.png';

// A tiny CozyDesk that stays on top of your other windows: Mugzy, your plant and the time.
// Only Chrome and Edge on a computer can do this. Everywhere else the button isn't there.
export const canMini = () => 'documentPictureInPicture' in window && window.matchMedia('(hover: hover)').matches;

const CSS = `*{box-sizing:border-box}html,body{margin:0;height:100%;overflow:hidden}
body{background:#fff6e8;color:#4b3323;font-family:'Nunito',sans-serif;user-select:none}
.mw{height:100%;display:flex;align-items:center;gap:4px;padding:8px 14px 8px 8px}
.mw-pals{flex:0 1 auto;max-width:calc(100% - 118px);height:100%;max-height:150px;display:flex;align-items:flex-end}
.mw-pals img{height:92%;min-width:0;max-width:100%;object-fit:contain;object-position:bottom}.mw-pals img+img{height:84%;margin-left:-6px}
.mw-pals img:first-child{transform-origin:50% 100%;animation:b 3.4s ease-in-out infinite}@keyframes b{50%{transform:scale(1.02,.98)}}
.mw-time{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:6px}
.mw-time span{font-size:13px;font-weight:700;color:#7c5d45;white-space:nowrap}
.mw-time strong{font-size:clamp(30px,13vw,46px);line-height:1;font-weight:800;font-variant-numeric:tabular-nums}
.mw-time button{border:0;border-radius:19px;height:38px;padding:0 20px;background:#f6b23c;color:#3a2010;font:800 15px 'Nunito',sans-serif;cursor:pointer;white-space:nowrap;box-shadow:inset 0 -3px 0 #da8f1f}
.mw-time button.mw-quiet{background:#f0dfc6;box-shadow:inset 0 -3px 0 #dcc6a4}
.mw-time button:focus-visible{outline:3px solid #7a4a1e;outline-offset:2px}
@media(max-height:112px){.mw-time span{display:none}.mw-time{gap:4px}.mw-time button{height:32px}}
@media(max-width:210px){.mw-pals img+img{display:none}}
@media(prefers-reduced-motion:reduce){.mw-pals img{animation:none!important}}`;

// open(): call it from a click. It returns false when the browser says no.
export function useMini() {
  const [win, setWin] = useState(null);
  useEffect(() => () => win?.close(), [win]);
  const open = async () => {
    if (win) { win.close(); return; }
    try {
      const w = await window.documentPictureInPicture.requestWindow({ width: 330, height: 160 });
      w.document.title = 'CozyDesk';
      document.querySelectorAll('link[rel="stylesheet"][href*="font"], style').forEach((el) => { if (el.tagName === 'LINK' || /@font-face/.test(el.textContent)) w.document.head.append(el.cloneNode(true)); });
      const faces = [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules].filter((r) => r.type === 5).map((r) => r.cssText.replace(/url\("?(?!data:|https?:)([^")]+)"?\)/g, (_, u) => `url("${new URL(u, s.href || location.href)}")`)); } catch { return []; } });
      const style = w.document.createElement('style');
      style.textContent = faces.join('') + CSS;
      w.document.head.append(style);
      w.addEventListener('pagehide', () => setWin(null));
      setWin(w);
    } catch { /* the browser said no: nothing happens, CozyDesk stays as it is */ }
  };
  return { isOpen: !!win, open, view: win && createPortal(<Mini />, win.document.body) };
}

function Mini() {
  const t = useTimer(), { shown, fresh, stage } = useGarden();
  const mugzy = t.isComplete && t.work ? cheer : t.focusing ? focus : !t.work && t.isRunning ? nap : idle;
  return (
    <div className="mw">
      <div className="mw-pals"><img src={forScreen(mugzy)} alt="Mugzy" />{shown && <img src={fresh ? fresh.src : GROWING[stage]} alt="" />}</div>
      <div className="mw-time"><span role="status">{t.title}</span><strong>{t.clock}</strong><button type="button" className={t.isRunning ? 'mw-quiet' : undefined} onClick={t.start}>{t.button}</button></div>
    </div>
  );
}
