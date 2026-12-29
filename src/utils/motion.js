// motion.js: small quiet movement on the desk. Steam over hot drinks, rain on the window, a plant that sways.
// It is drawn ON TOP of the art (components/Alive.jsx), the pictures themselves are never touched.
// To give a sticker movement, add its file name (without the ending) here. Numbers are percent of the picture.
import { useSyncExternalStore } from 'react';

const steam = (x, y, w = 22) => ({ steam: { x, y, w } });          // x, y = where the steam begins, w = how wide
const sway = (deg = 0.9) => ({ sway: deg });                      // hangs from its top
const breathe = { breathe: true };                                 // sleeping animals
const rain = (drops, ...panes) => ({ drops, rain: panes });                      // the outline of every pane, drawn AROUND the frame, curtain, plant and books
const bubbles = (box, water) => ({ bubbles: box, water });         // [left, top, width, height] where they rise, and the outline of the water in the front glass

const ALIVE = {
  cozycoffeemug: steam(53, 14), lofidrinkmugcoffee: steam(40, 22, 26), lofifoodcupnoodles: steam(52, 34, 34),
  'cafe-mug-cream': steam(53, 8, 26), 'cafe-mug-dark': steam(48, 22, 24), 'cafe-food-soup': steam(55, 22, 34),
  'cafe-drink-cappuccino': steam(48, 16, 28), 'steampunk-drink-tea': steam(30, 56, 12), 'steampunk-toy-train': steam(31, 3, 12),
  cozyplantshanging: sway(), cozyhangingivyplant: sway(), lofihangingplant: sway(1.2), 'cafe-plants-hanging': sway(0.4),
  'cafe-light-blue-hanging': sway(0.7), 'cafe-light-hanging': sway(0.7), steampunklightlamp: sway(0.8),
  steampunklightlampbulb: sway(0.5), steampunklightlampbulb2: sway(0.5),
  cozypetkitten: breathe, cozypetpuppy: breathe, lofianimalcat: breathe, lofianimalcatblack: breathe, lofianimaldog: breathe,
  'steampunk-animal-cat': breathe, 'cafe-animal-cat-grey': breathe, cozycapybarareadbook: breathe,
  lofiwindowrainy: rain(
    // water that slides down the glass, per pane: [x %, y %, how far %, size, seconds, how far along it starts %]
    [
      [[9.5, 12, 80, 1.45, 13, 8], [17.3, 30, 62, 1, 17, 71], [24, 6, 86, 1.2, 15, 40], [28.6, 42, 50, 0.8, 11, 88]],
      [[36.2, 34, 58, 0.95, 14, 55], [43.2, 8, 84, 1.5, 16, 24], [50.8, 22, 70, 1.1, 12, 80], [57.6, 5, 87, 1.3, 18, 5], [63.8, 38, 54, 0.85, 13, 46]],
      [[71.6, 10, 82, 1.35, 15, 62], [79.2, 34, 58, 0.85, 12, 18], [85.2, 16, 76, 1.15, 17, 35]],
    ],
    '4.9% 3.6%, 30.8% 3.6%, 30.8% 88.2%, 19% 88.2%, 19% 86.4%, 14.8% 84.6%, 14.8% 82%, 6.8% 82%, 6.8% 76%, 9.2% 75%, 9.2% 67%, 6% 61.5%, 4.9% 61%',
    '34% 3.6%, 65.8% 3.6%, 65.8% 88.2%, 34% 88.2%',
    '68.8% 3.6%, 87.6% 3.6%, 88.7% 20%, 89.7% 35%, 90.6% 47%, 91.4% 53%, 91.2% 62%, 90.4% 88.2%, 68.8% 88.2%',
  ),
  lofianimalfishtankangle: bubbles([12, 27, 68, 45], '6.6% 20%, 85.2% 25.2%, 85.2% 84%, 6.6% 75%'),
  steampunkanimalfishtankrectangle: bubbles([23, 26, 52, 32], '16.8% 24%, 78% 24%, 82% 25%, 82% 59%, 78% 61%, 20% 59%, 16.8% 58%'),
  steampunkanimalfishtankround: bubbles([22, 27, 56, 42], '18% 24.5%, 50% 26%, 84% 24.5%, 91% 40%, 91% 55%, 85% 69%, 50% 76%, 17% 69%, 9.5% 55%, 9.5% 40%'),
};
export const aliveOf = (name) => ALIVE[name?.replace(/\.[a-z0-9]+$/i, '')];

// The switch in Settings: 'cozydesk_motion' = 'off'. People who ask their computer for less motion never see it.
const KEY = 'cozydesk_motion';
let on = (() => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } })();
const listeners = new Set();
export function setMotion(v) {
  on = v;
  try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch { /* storage blocked */ }
  listeners.forEach((fn) => fn());
}
export const useMotion = () => useSyncExternalStore((fn) => { listeners.add(fn); return () => listeners.delete(fn); }, () => on);
