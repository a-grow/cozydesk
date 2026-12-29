// lightArt.js: small extra copies of the art, so CozyDesk loads fast.
// The original files are untouched and are what a computer shows on the desk. The copies (made by
// tools/make-light-art.py) are for the little pictures in the sticker panel, and for phones and tablets.
// A picture without a copy shows its original. Never SAVE one of these addresses, they are display-only.
import { isTouchOnly } from './deskView';

const originals = import.meta.glob([
  '../themes/*/stickers/*', '../themes/*/widgets/*', '../themes/*/stickynotes/*',
  '../assets/mascot/*', '../assets/stickynotes/*',
  '../assets/backgrounds/{cafe-background,cozycornerbg,dynasty-background,lofiblue,spacecruiser-background,steampunkbg}.png',
], { eager: true, import: 'default' });
const copies = import.meta.glob('../assets/light/*/*/*.webp', { eager: true, import: 'default' });

const thumbs = {}, phones = {};
for (const [path, url] of Object.entries(originals)) {
  const parts = path.split('/');                       // ../themes/cafe/stickers/x.png or ../assets/mascot/x.png
  const f = parts[2], file = parts.at(-1).replace(/\.[a-z0-9]+$/i, '');
  thumbs[url] = copies[`../assets/light/thumb/${f}/${file}.webp`];
  phones[url] = copies[`../assets/light/phone/${f}/${file}.webp`];
}

const touch = isTouchOnly();
export const thumbOf = (src) => thumbs[src] || phones[src] || src;
export const phoneArt = (src) => phones[src] || src;
export const forScreen = (src) => (touch ? phoneArt(src) : src);
