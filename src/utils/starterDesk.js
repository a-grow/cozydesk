// starterDesk.js — the ready-made desk a BRAND-NEW visitor sees the first time they open a world.
//
// Who gets it: only people who went through onboarding as a first-timer and did not pick
// "Start with an empty desk" (flag below = 'on'). Everyone who used CozyDesk before this existed
// has no flag, so nothing changes for them. It is only ever used when a world has NO saved desk,
// so it can never replace someone's own desk.
//
// Positions: x = from the middle of the free area (right of the sidebar), y = from the line where
// the wall meets the desk (minus = up on the wall, plus = down on the desk). Units are pixels on a
// 1440x900 window; everything is scaled to fit the visitor's own window.

import { getThemeStickers } from '../themes/themeRegistry';

const FLAG = 'cozydesk_starter';
const SIDEBAR = 250;
const ART = { w: 1536, h: 1024 };   // size of the free worlds' background pictures (drawn 'cover' + centred)

export function setStarterDesk(on) {
  try { localStorage.setItem(FLAG, on ? 'on' : 'off'); } catch { /* ignore */ }
}

const TODOS = ['Move a sticker', 'Press Start Focus', 'Make it yours'];

// stickers: [file name without ending, x, y, width, height] — listed back to front.
const LAYOUTS = {
  cozykawaii: {
    deskLine: 658,
    stickers: [
      ['cozystringlights', -595, -592, 500, 138],
      ['cozyplantshanging', 240, -592, 170, 151],
      ['cozywindowblue', -240, -505, 420, 351],
      ['cozyspringflowers', 62, -318, 122, 154],
      ['cozyshelfplushies', -545, -165, 200, 113],
      ['cozyplantsucculent', -590, -30, 105, 127],
      ['cozycapybarareadbook', -480, 10, 205, 160],
      ['cozybobatea', -258, -58, 118, 212],
      ['cozycomputerlaptoppink', -128, -62, 345, 235],
      ['cozystrawberrycupcake', 236, 92, 100, 105],
    ],
    todo: { x: -555, y: -442, w: 232, h: 260 },
    calendar: { x: 335, y: -342 },
    clock: { x: 262, y: -66 },
  },
  lofi: {
    deskLine: 702,
    stickers: [
      ['lofistringlightspurple', -595, -632, 560, 74],
      ['lofihangingplant', 235, -632, 105, 200],
      ['lofiwindowrainy', -275, -512, 490, 265],
      ['lofianimalcat', 10, -334, 160, 93],
      ['lofishelves', -565, -205, 225, 151],
      ['lofidesklamp', -335, -120, 135, 242],
      ['loficomputer', -200, -190, 450, 329],
      ['lofifoodcupnoodles', -455, 20, 95, 109],
      ['lofiheadphones', -580, 30, 118, 85],
      ['lofidrinkmugcoffee', 262, 34, 78, 108],
    ],
    todo: { x: -570, y: -500, w: 240, h: 257 },
    calendar: { x: 345, y: -384 },
    clock: { x: 292, y: -90 },
  },
};

// The starter desk for this world, ready for useDeskState — or null when it should stay empty.
export function getStarterDesk(theme, { width, height }) {
  try {
    if (localStorage.getItem(FLAG) !== 'on') return null;
  } catch { return null; }
  const layout = LAYOUTS[theme];
  if (!layout || !width || !height) return null;

  const cover = Math.max(width / ART.w, height / ART.h);
  const lineY = layout.deskLine * cover + (height - ART.h * cover) / 2;
  const centreX = SIDEBAR + (width - SIDEBAR) / 2;
  const u = Math.min((width - SIDEBAR) / 1190, height / 900, lineY / (layout.deskLine * 0.9375 - 30));
  const at = (x, y) => ({ xRatio: (centreX + x * u) / width, yRatio: (lineY + y * u) / height });

  const art = getThemeStickers(theme);
  const base = Date.now();
  let n = 0;
  const next = () => ({ id: base + n, layer: ++n });

  const stickers = layout.stickers.flatMap(([name, x, y, w, h]) => {
    const pic = art.find((a) => a.name.replace(/\.[a-z0-9]+$/i, '') === name);
    if (!pic) return [];
    return [{
      ...next(), name: pic.name, src: pic.src, ...at(x, y),
      wRatio: (w * u) / width, hRatio: (h * u) / height, backdrop: false,
    }];
  });
  // Clock and calendar only come in fixed pixel sizes: pick one that suits the window, keep it on screen.
  const sizePreset = u < 0.9 ? 'xs' : u < 1.3 ? 'sm' : 'md';
  const widget = (spot, px) => {
    const pos = at(spot.x, spot.y);
    return { ...next(), ...pos, xRatio: Math.min(pos.xRatio, (width - px[sizePreset] - 10) / width), sizePreset };
  };
  const calendars = [widget(layout.calendar, { xs: 160, sm: 220, md: 260 })];
  const clocks = [widget(layout.clock, { xs: 190, sm: 280, md: 380 })];
  const reminders = TODOS.map((text) => ({ id: next().id, text, emoji: '', done: false }));
  const papers = [{
    ...next(), ...at(layout.todo.x, layout.todo.y),
    w: layout.todo.w * u, h: layout.todo.h * u,
    reminderIds: reminders.map((r) => r.id), rotation: 0,
  }];
  return { stickers, calendars, clocks, reminders, papers };
}
