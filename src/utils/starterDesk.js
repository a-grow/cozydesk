// starterDesk.js: the ready-made desk of every world.
//
// The first time someone opens a world they choose: decorated (this file) or empty (components/DeskChoice.jsx).
// It is only ever offered for a world whose desk is empty, so it can never replace someone's own desk.
//
// Positions: x = from the middle of the free area (right of the buttons), y = from the line where
// the wall meets the desk (minus = up on the wall, plus = down on the desk). Units are pixels on a
// 1440x900 window; everything is scaled to fit the visitor's own window.

import { getThemeStickers } from '../themes/themeRegistry';

const SIDEBAR = 84;                 // the round buttons on the left (a phone has none, see `rail`)
const ART = [1536, 1024];           // size of the background picture (drawn 'cover' + centred), unless a layout has its own

const TODOS = ['Move a sticker', 'Press Start Focus', 'Make it yours'];

// stickers: [file name without ending, x, y, width, height] — listed back to front.
const LAYOUTS = {
  cozykawaii: {
    deskLine: 658,
    stickers: [
      ['cozystringlights', -595, -592, 500, 138],
      ['cozyplantshanging', 240, -592, 170, 151],
      ['cozywindowrainy', -255, -510, 450, 337],
      ['cozyspringflowers', 66, -328, 118, 149],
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
  cafe: {
    deskLine: 667, art: [1659, 948],
    stickers: [
      ['cafe-light-blue-hanging', -597, -641, 150, 167],
      ['cafe-light-hanging', 246, -641, 140, 149],
      ['cafe-wallart-window-cozy-city', -204, -525, 408, 352],
      ['cafe-wall-board-menu', 223, -418, 160, 158],
      ['cafe-wallart-shelf', -627, -181, 225, 82],
      ['cafe-plants-sunflower', -644, -77, 104, 176],
      ['cafe-animal-cat-station', 150, -128, 232, 221],
      ['cafe-device-laptop', -202, -85, 310, 246],
      ['cafe-food-croissant', -527, 79, 190, 104],
      ['cafe-drink-cappuccino', 132, 108, 140, 111],
    ],
    todo: { x: -637, y: -448, w: 250, h: 247 },
    calendar: { x: 403, y: -523 },
    clock: { x: 388, y: -98 },
  },
  steampunk: {
    deskLine: 739, art: [1536, 1024],
    stickers: [
      ['steampunklightlampbulb', -390, -669, 120, 194],
      ['steampunklightlampbulb2', 243, -669, 140, 156],
      ['steampunkwindow', -214, -551, 430, 323],
      ['steampunkposterframedpilot', -367, -425, 112, 147],
      ['steampunkanimalbirdperch', 238, -441, 135, 135],
      ['steampunkdeskplantgroup', -642, -83, 215, 126],
      ['steampunkanimalfishtankround', 143, -123, 215, 187],
      ['steampunkdevicetypewriter', -197, -111, 300, 222],
      ['steampunkdesklamp', -384, -53, 110, 159],
      ['steampunk-drink-tea', 118, 48, 175, 127],
    ],
    todo: { x: -612, y: -448, w: 200, h: 290 },
    calendar: { x: 403, y: -473 },
    clock: { x: 410, y: -193 },
  },
  spacecruiser: {
    deskLine: 756, art: [1920, 1080],
    stickers: [
      ['spacecruiser-light-pendant', -377, -636, 120, 146],
      ['spacecruiser-light-pendant', 248, -636, 120, 146],
      ['spacecruiser-wallart-window-panorama', -225, -480, 450, 245],
      ['spacecruiser-light-string-stars', -190, -552, 380, 150],
      ['spacecruiser-wallart-poster-rocket', -367, -405, 108, 144],
      ['spacecruiser-wallart-radar', 246, -415, 122, 122],
      ['spacecruiser-rocket-model', -634, -132, 102, 222],
      ['spacecruiser-animal-cat-pod', 150, -110, 215, 211],
      ['spacecruiser-device-alien-curved-screen', -182, -130, 300, 275],
      ['spacecruiser-astronaut-helmet', -512, -10, 140, 163],
      ['spacecruiser-food-donuts', 143, 108, 112, 119],
    ],
    todo: { x: -637, y: -440, w: 215, h: 252 },
    calendar: { x: 403, y: -520 },
    clock: { x: 388, y: -130 },
  },
  dynasty: {
    deskLine: 756, art: [1920, 1080],
    stickers: [
      ['dynasty-light-lantern-red', -377, -634, 112, 142],
      ['dynasty-light-lantern-red', 250, -634, 112, 142],
      ['dynasty-window-moon', -190, -530, 380, 384],
      ['dynasty-wallart-peony-silk', -357, -425, 128, 138],
      ['dynasty-wallart-scroll-landscape', 258, -440, 95, 216],
      ['dynasty-plants-orchid-pink', -627, -140, 150, 192],
      ['dynasty-plants-pine', 153, -110, 205, 185],
      ['dynasty-desk-fan', -462, 75, 170, 102],
      ['dynasty-drink-teapot-peony', -152, -18, 210, 169],
      ['dynasty-food-dumplings', 93, 50, 150, 170],
    ],
    todo: { x: -637, y: -445, w: 240, h: 240 },
    calendar: { x: 403, y: -520 },
    clock: { x: 378, y: -70 },
  },
};

// The starter desk for this world, ready for useDeskState — or null.
export function getStarterDesk(theme, { width, height, rail = SIDEBAR }) {
  const layout = LAYOUTS[theme];
  if (!layout || !width || !height) return null;

  const [artW, artH] = layout.art || ART;
  const line = (w, h) => { const cover = Math.max(w / artW, h / artH); return layout.deskLine * cover + (h - artH * cover) / 2; };
  const lineY = line(width, height);
  const centreX = rail + (width - rail) / 2;
  const u = Math.min((width - rail) / 1190, height / 900, lineY / line(1440, 900));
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
