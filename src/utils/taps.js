// taps.js: stickers in the free and older worlds that do something when you tap them. Nothing is saved, no new art.
//   lights: tap = brighter, with warm light around it. [x %, y %, how wide in % of the picture, colour]
//   pets:   tap = little hearts. [x %, y %] where they rise
//   music:  tap = the music starts or stops, with little notes
//   rain:   tap = the sound of rain starts or stops (ambienceManager). It also starts when someone puts the window on the desk.
// The Space Cruiser has its own list in world.js (it has real "lights on" pictures).
const WARM = '255, 214, 120', EMBER = '255, 168, 92', PINK = '214, 140, 255', GREEN = '140, 255, 90', STAR = '236, 255, 150', BLUE = '90, 190, 255', ROSE = '255, 90, 150';
const row = (color, wide, ...spots) => ({ lights: spots.map(([x, y]) => [x, y, wide, color]) });

const TAPS = {
  cozystringlights: row(WARM, 17, [6.5, 35], [21, 60], [36, 73], [51, 79], [65, 72], [79, 57], [93, 38]),
  cozylamp: row(WARM, 120, [32, 28]), cozylampclockbooks: row(WARM, 120, [35, 25]), cozydesklampheadph: row(WARM, 120, [35, 25]),
  cozycandles: row(WARM, 46, [48, 13], [23.5, 62], [74, 67]),
  lofistringlightspurple: row(PINK, 9, [3.2, 28], [10, 47], [17.3, 62], [25, 71], [33, 81], [41.5, 87], [50, 88], [58, 87], [66.3, 82], [74.7, 71], [82.7, 60], [90, 46], [96.8, 27]),
  lofistars: { lights: [[40, 37.6, 17, STAR], [52.8, 64.3, 17, STAR], [54.4, 16.1, 16, STAR], [14.4, 85.3, 16, STAR], [25.4, 11.9, 16, STAR], [70.4, 41.5, 16, STAR], [23.8, 55.5, 15, STAR], [66.9, 90.9, 16, STAR], [92.1, 38.9, 13, STAR], [37.2, 81.4, 12, STAR], [80.3, 69.1, 12, STAR], [6.6, 36.1, 11, STAR], [79.5, 19.9, 10, STAR]] },
  lofilightswords: { lights: [[29, 66, 62, BLUE], [71, 66, 62, ROSE], [52, 14, 26, PINK]] }, // two neon guitars since 12-30, the name stays for old desks
  lofidesklamp: row(WARM, 130, [36, 26]), lofineongamecontroller: row(GREEN, 95, [50, 45]),
  'cafe-light-blue-hanging': row(WARM, 130, [50, 84]), 'cafe-light-hanging': row(WARM, 130, [50, 82]),
  'cafe-light-sconce': row(WARM, 120, [68, 74]), 'cafe-light-sconcefancy': row(WARM, 170, [50, 70]),
  'cafe-light-sconceplain': row(WARM, 150, [50, 72]), 'cafe-light-table-lamp': row(WARM, 160, [50, 30]),
  // Dynasty: the four lanterns flicker by themselves, so tapped they also show a steady bright picture (dynasty/lights/, see its world.js)
  'dynasty-light-lantern-desk': row(WARM, 150, [50, 50]), 'dynasty-light-lantern-red': row(EMBER, 135, [50, 50]),
  'dynasty-light-lantern-plum': row(WARM, 130, [50, 40]), 'dynasty-light-lantern-wall': row(WARM, 125, [58, 43]),
  'dynasty-light-desklamp': row(WARM, 170, [42, 30]),
  steampunklightlamp: row(WARM, 150, [50, 63]), steampunkdesklamp: row(WARM, 120, [40, 42]),
  steampunklightlampbulb: row(WARM, 62, [12, 74], [36, 90], [62, 53], [90, 70]), steampunklightlampbulb2: row(WARM, 46, [6.5, 82], [30, 91], [50.5, 65], [72, 52], [94, 38]),
  'steampunk-animal-cat': { pet: [26, 12] }, steampunkanimalbirdperch: { pet: [48, 22] }, steampunkanimalbirdcage: { pet: [55, 46] },
  'steampunk-gramophone': { music: [30, 12] }, loficassetteplayer: { music: [50, 16] }, 'cafe-music-station': { music: [36, 24] },
  cozywindowrainy: { rain: [50, 40] }, lofiwindowrainy: { rain: [50, 46] },
  cozypetkitten: { pet: [32, 18] }, cozypetpuppy: { pet: [38, 16] }, cozyshibudog: { pet: [42, 12] }, cozyshibudog2: { pet: [42, 12] },
  cozycapybarareadbook: { pet: [62, 8] }, cozycapybaralaptop: { pet: [62, 8] }, cozycapybarawaterplant: { pet: [58, 8] },
  lofianimalcat: { pet: [14, 14] }, lofianimalcatblack: { pet: [72, 34] }, lofianimaldog: { pet: [48, 22] },
  'cafe-animal-cat-grey': { pet: [46, 8] }, 'cafe-animal-cat-station': { pet: [70, 58] },
};
export const isRainy = (name) => !!tapOf(name)?.rain;
export const tapOf = (name) => TAPS[name?.replace(/\.[a-z0-9]+$/i, '')];
