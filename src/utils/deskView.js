// deskView.js: how the desk fits this screen.
//
// Computer (and a tablet held sideways): the desk IS the window, exactly like before.
// Phone, and a tablet held upright: the same wide desk, made smaller to fit the height. You swipe
// sideways across it. Things keep the same places, so a desk looks the same on every device.
import { createContext, useContext, useEffect, useRef, useState } from 'react';

const TOUCH_ONLY = '(hover: none) and (pointer: coarse)'; // a finger is the only pointer
export const isTouchOnly = () => { try { return window.matchMedia(TOUCH_ONLY).matches; } catch { return false; } };

export const SHEET_H = 206;  // the panel at the bottom of a phone (Start Focus + tools)
export const LOW_H = 66;     // the same panel, folded away with the little arrow: only the time and the button
export const SIDE_W = 230;   // the same panel, beside the desk, on a phone held sideways
const TUCK = 30;             // the desk continues a little behind the panel's round corners
const FULL = { w: 1440, h: 900 };

const px = (name) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;

function measure(folded) {
  const w = window.innerWidth, h = window.innerHeight, touch = isTouchOnly();
  if (!touch || (w >= 1000 && h >= 600 && w > h)) return { touch, pan: false, side: false, low: false, scale: 1, width: w, height: h, areaW: w, areaH: h };
  const side = w > h;
  const low = folded;
  const areaW = side && !low ? w - SIDE_W : w;
  const areaH = side ? h : h - (low ? LOW_H : SHEET_H) - px('--cd-safe-bottom') + TUCK;
  const scale = areaH / FULL.h;
  // Sideways with the panel away there is more room beside the desk, not a wider desk: things keep their size and place.
  const width = Math.max(FULL.w, (side ? w - SIDE_W : w) / scale);
  return { touch, pan: true, side, low, scale, width, room: Math.max(width, areaW / scale), height: FULL.h, areaW, areaH };
}

export function useDeskLayout(folded = false) {
  const [layout, setLayout] = useState(() => measure(folded));
  const was = useRef(folded);
  useEffect(() => {
    if (was.current !== folded) { was.current = folded; setLayout(measure(folded)); }
    let width = window.innerWidth;
    const update = () => {
      // A phone's keyboard can make the window shorter. Don't squash the desk while someone types.
      const typing = document.activeElement?.closest?.('input, textarea, [contenteditable]');
      if (isTouchOnly() && typing && window.innerWidth === width) return;
      width = window.innerWidth;
      setLayout(measure(folded));
    };
    const mq = window.matchMedia?.(TOUCH_ONLY);
    window.addEventListener('resize', update);
    window.addEventListener('focusout', update);
    mq?.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('focusout', update);
      mq?.removeEventListener?.('change', update);
    };
  }, [folded]);
  return layout;
}

export const DeskView = createContext({ touch: false, scale: 1 });

// Extra settings for everything that can be dragged. With a mouse nothing changes. With a finger you
// tap a thing first and then drag it, so swiping across the desk never moves things by accident.
export function useDragProps(isSelected, locked = false) {
  const { touch, scale } = useContext(DeskView);
  if (!touch) return { scale };
  return { scale, disableDragging: locked || !isSelected, cancel: 'button, input, select, .nodrag, [contenteditable]' };
}
export const useTouch = () => useContext(DeskView).touch;
