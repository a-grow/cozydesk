// motion.js: small quiet movement on the desk. Steam over hot drinks, rain on the window, a plant that sways.
// It is drawn ON TOP of the art (components/Alive.jsx), the pictures themselves are never touched.
// To give a sticker movement, add its file name (without the ending) here. Numbers are percent of the picture.
import { useSyncExternalStore } from 'react';

const steam = (x, y, w = 22) => ({ steam: { x, y, w } });          // x, y = where the steam begins, w = how wide
const sway = (deg = 0.9) => ({ sway: deg });                      // hangs from its top
const breathe = { breathe: true };                                 // sleeping animals
const rain = (drops, ...panes) => ({ drops, rain: panes });                      // the outline of every pane, drawn AROUND the frame, curtain, plant and books
const bubbles = (box, water) => ({ bubbles: box, water });         // [left, top, width, height] where they rise, and the outline of the water in the front glass

// A view outside a window. `sky` = a small map of the picture (assets/alive/sky-*.webp, made with art/masks.py): things
// are only drawn where the sky is, so they pass BEHIND the frame, the curtain, a plant, a tree and the buildings.
//   fly:     [what, how high %, how wide %, seconds for one round, seconds behind the one before it], see Alive.jsx for what there is.
//            Left or right is chance, every round again
//   twinkle: [x %, y %, size %] stars, glints on water; bulbs: the same for light bulbs
//   gear: [x %, y %, size %] a painted gear that ticks round; puffs: [x %, y %, size %] steam that hisses out now and then
//   stars: [x %, y %, size %] painted stars: two or three shine at a time, by chance
//   shooting: shooting stars, each one from another side and with another size (Andy 1-1: no plane at night, you only saw its lights)
//   butterfly / inside: a butterfly that flutters at [x %, y %, size %]; inside = behind the same map as the flyers
const maps = import.meta.glob('../assets/alive/sky-*.webp', { eager: true, import: 'default' });
const outside = (sky, fly, more = {}) => ({ sky: maps[`../assets/alive/sky-${sky}.webp`], fly, ...more });

const ALIVE = {
  cozywindowblue: outside('blue', [['bluebird', 26, 8.6, 25], ['bluebird', 34, 6.8, 25, 1.6], ['plane', 25, 15, 64], ['bluebird', 55.5, 5.6, 37]], { butterfly: [61, 67, 5] }),
  cozywindowpink: outside('pink', [['balloon-pastel', 19, 10, 95], ['bluebird', 27, 6.8, 27], ['bluebird', 34, 5.4, 27, 1.6]], { butterfly: [55, 62, 4.4] }),
  cozywindowcircle: outside('circle', [['plane', 31, 12, 48], ['bluebird', 39, 6, 25]], { twinkle: [[66, 74.5, 2.4], [30, 73.5, 2.2], [72, 77, 2], [36, 76, 1.8]] }),
  cozywindowrainy: rain([
    [[31, 22, 80, 1.3, 14, 10], [39, 32, 62, 1, 17, 66], [45, 20, 84, 1.2, 15, 38]], [[27, 60, 70, 1, 15, 52], [36, 58, 60, 1.2, 13, 20], [44, 62, 74, 0.9, 16, 84]],
    [[55, 19, 82, 1.2, 16, 30], [62, 30, 64, 1, 13, 74], [69, 40, 50, 0.9, 15, 5]], [[56, 60, 62, 1.1, 14, 60], [63, 58, 46, 0.9, 12, 12], [74, 59, 56, 1.2, 16, 40]],
  ],
  '29.4% 18%, 48% 17.6%, 48% 53.6%, 23.2% 53.6%, 25.4% 48%, 27.4% 40%, 28.7% 28%', '21.9% 56.8%, 48% 56.8%, 48% 86.4%, 33.8% 86.4%, 33.6% 79.6%, 24.4% 79.6%, 24.4% 86.4%, 21.9% 86.4%',
  '52% 17.6%, 67.6% 17.8%, 69.4% 19.5%, 70.3% 30%, 72.6% 41%, 76.2% 49%, 78.6% 53.6%, 52% 53.6%', '52% 56.8%, 79.6% 56.8%, 79.6% 86.4%, 76.6% 86.4%, 75.6% 83.4%, 71% 81.4%, 67.4% 81.6%, 66% 79.8%, 63.6% 82.6%, 58.4% 84.2%, 58.4% 86.4%, 52% 86.4%'),
  lofiwindowcityclearsky: outside('clear', [], { shooting: true, twinkle: [[25.6, 19.6, 4], [31.8, 19, 3], [24.7, 33.6, 4], [38.2, 46, 3.4], [42, 37, 3], [55, 40.6, 3.4], [64.5, 40.6, 3], [75.8, 24.6, 4], [73.8, 33.6, 2.6]] }),
  'cafe-wallart-window-cozy-city': outside('city', [['gulls', 17, 15, 29], ['plane', 20, 9, 71]], { neon: true, bulbs: [[22.5, 13.5], [29.7, 15], [42.5, 17.5], [55.3, 17.2], [67.4, 15.6], [73.8, 13.2], [90.7, 48], [75.7, 89]] }),
  'cafe-wallart-window-italy': outside('italy', [['gulls', 13, 20, 31], ['gulls', 38, 20, 26]], { leaves: '30.6% 33%, 69% 33%, 69% 93%, 30.6% 93%' }),
  'cafe-wallart-window-modern': outside('modern', [['balloon-warm', 31, 5.4, 110], ['gulls', 38, 11, 30]], { twinkle: [[60.8, 81, 1.6], [61.6, 85, 2], [59.8, 88, 1.8], [61, 91, 1.6], [43, 84, 1.2], [52, 87, 1.2], [70, 85, 1.2]] }),
  'cafe-wallart-window-rectangle': outside('rect', [['gulls', 17, 20, 33], ['gulls', 32, 14, 41], ['boat', 53.5, 6.4, 150]]),
  steampunkwindow: outside('steam', [['airship', 25, 19, 78], ['airship-red', 42, 8.5, 118], ['gulls', 32, 9, 34]], { gear: [12.88, 51.76, 16.7], puffs: [[96, 38, 9], [24, 76, 7]] }),
  steampunkwindowairship: outside('airship', [['airship', 21, 30, 84], ['airship-red', 36, 15, 126], ['gulls', 50, 13, 37]], { bulbs: [[5.6, 41, 16], [94.6, 41, 16]], puffs: [[8.5, 24, 9], [92, 24, 9]] }),
  steampunkwindowvictorian: outside('victorian', [], { twinkle: [[43, 61, 2.4], [55, 73, 2.2]], inside: [58, 60, 5] }),
  steampunkdesklamp: { bulbs: 'tap' },
  cozystringlights: { bulbs: 'tap' }, lofistringlightspurple: { bulbs: 'tap' }, cozycandles: { bulbs: 'tap' },
  lofistars: { stars: [[40, 37.6, 11.5], [52.8, 64.3, 11.6], [54.4, 16.1, 10.9], [14.4, 85.3, 10.8], [25.4, 11.9, 10.8], [70.4, 41.5, 10.9], [23.8, 55.5, 10.1], [66.9, 90.9, 10.6], [92.1, 38.9, 8.9], [37.2, 81.4, 8], [80.3, 69.1, 7.8], [6.6, 36.1, 7.4], [79.5, 19.9, 6.7]] },
  loficomputer: { code: true },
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
