// songs.js: names and even volume for the songs. The music files themselves are never changed.
// key = a part of the file name. lufs = how loud the file is (measured with ffmpeg ebur128, 12-28).
const INFO = [
  ['golden-era-groove', 'Golden Era Groove', 'Cocosmusic', -15.1], ['jazz-cafe-379564', 'Jazz Cafe', 'Soundore', -9.5],
  ['tunetank-cafe-music', 'Cafe Music', 'Tunetank', -10.0], ['calm-lounge-cafe', 'Calm Lounge Cafe', 'Tunetank', -11.6],
  ['gardens-of-the-dynasty', 'Gardens of the Dynasty', 'Djovan', -14.1], ['nights-of-the-palace', 'Nights of the Palace', 'Djovan', -13.9],
  ['mountain-spring', 'Mountain Spring', 'Kaazoom', -14.0], ['chinese-harmony', 'Chinese Harmony', 'LunarBoomMusic', -14.0], ['wither-tears', 'Wither Tears', 'MCCB Visuals', -14.0],
  ['strawberry-mousse', 'Strawberry Mousse', 'Bluelike_U', -15.9], ['Mochi Tea Party', 'Mochi Tea Party', 'Cavnai', -13.9], ['Mossy Tea Picnic', 'Mossy Tea Picnic', 'Cavnai', -14.1],
  ['magical-burger-town', 'Magical Burger Town', 'RuminaMusic', -12.9],
  // the six by lofi_nemuko have Japanese titles, these are ours. They are in YouTube Content ID: never use them in our own videos.
  ['lofi-222194', 'Soda Lollipop', 'lofi_nemuko', -14.1], ['lofi-218436', 'Shall We Go Home', 'lofi_nemuko', -14.0], ['lofi-218275', 'Fluffy Nap', 'lofi_nemuko', -14.2],
  ['lofi-217666', 'Soap Bubbles', 'lofi_nemuko', -14.3], ['lofi-217665', 'Look Up, a Wishing Star', 'lofi_nemuko', -14.5], ['kawaiilofi-215774', 'Breezy Picnic', 'lofi_nemuko', -14.2],
  ['peaceful-cafe-jazz', 'Peaceful Cafe Jazz', 'Alex Morgan', -10.2], ['lemonmusiclab', 'Lo-Fi', 'LemonMusicLab', -10.4], ['lofi-production', 'Lo-Fi', 'Lofi Production', -13.7], ['lofi_library-coffee', 'Coffee', 'Lofi Library', -12.0],
  ['galactic-contact', 'Galactic Contact', 'Geoff Harvey', -11.5], ['planetarium', 'Planetarium', 'Geoff Harvey', -14.0], ['starfleet-command', 'Command', 'Geoff Harvey', -15.7], ['blue-nebulae', 'The Blue Nebulae', 'Geoff Harvey', -14.8],
  ['string-quartet-elegance', 'String Quartet Elegance', 'Alex Morgan', -10.1], ['Tea at Baker Street', 'Tea at Baker Street', 'Cavnai', -14.1],
  ['clockwork-adventure', 'Clockwork Adventure', 'Luis Humanoide', -13.9], ['under-the-london-fog', 'Under the London Fog', 'Pardeep Patel', -15.6],
];
const EVEN = -15; // loud songs are turned down to this, so no song jumps out

export function songInfo(url) {
  let file = '';
  try { file = decodeURIComponent(url); } catch { file = String(url); }
  const hit = INFO.find(([key]) => file.includes(key));
  if (!hit) return { title: 'Song', by: '', gain: 0.7 };
  return { title: hit[1], by: hit[2], gain: Math.min(1, 10 ** ((EVEN - hit[3]) / 20)) };
}
