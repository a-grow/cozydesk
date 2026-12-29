// plantArt.js: the pictures and names of the plants. To change a picture, replace the file in
// assets/garden/ and KEEP ITS NAME: saved desks and greenhouses find their plants by that name.
import seed from '../assets/garden/grow-seed.webp';
import sprout from '../assets/garden/grow-sprout.webp';
import small from '../assets/garden/grow-small.webp';
import bud from '../assets/garden/grow-bud.webp';

const files = import.meta.glob('../assets/garden/plant-*.webp', { eager: true, import: 'default' });

export const GROWING = [seed, sprout, small, bud]; // the same for every plant, so the bloom stays a surprise
export const SHAPE = 452 / 664; // width / height of every plant picture
// A new plant: add its picture as plant-<id>.webp and a line here. Never rename or remove an id.
export const PLANTS = [
  ['happy-daisy', 'Happy Daisy'], ['strawberry-pal', 'Strawberry Pal'],
  ['coffee-sprout', 'Coffee Sprout'], ['roma-rose', 'Roma Rose'],
  ['dj-cactus', 'DJ Cactus'], ['moonlight-lavender', 'Moonlight Lavender'],
  ['gear-bloom', 'Gear Bloom'], ['bulb-tulip', 'Bulb Tulip'],
  ['planet-poppy', 'Planet Poppy'], ['moon-snapper', 'Moon Snapper'],
  ['garden-bamboo', 'Garden Bamboo'], ['plum-blossom', 'Plum Blossom'],
  ['rosy-tulip', 'Rosy Tulip'], ['cherry-twins', 'Cherry Twins'],
  ['mixtape-fern', 'Mixtape Fern'], ['midnight-monstera', 'Midnight Monstera'],
  ['kettle-ivy', 'Kettle Ivy'], ['copper-cactus', 'Copper Cactus'],
  ['lemon-tree', 'Lemon Tree'], ['kitchen-basil', 'Kitchen Basil'],
  ['crater-mushrooms', 'Crater Mushrooms'], ['star-vine', 'Star Vine'],
  ['pink-peony', 'Pink Peony'], ['white-orchid', 'White Orchid'],
].map(([id, title]) => ({ id, title, name: `plant-${id}.webp`, src: files[`../assets/garden/plant-${id}.webp`] }));

export const plantOf = (id) => PLANTS.find((p) => p.id === id);
// A plant standing on a desk is a normal sticker called "plant-<id>".
export const plantSrc = (stickerName) => PLANTS.find((p) => stickerName?.replace(/\.[a-z0-9]+$/i, '') === `plant-${p.id}`)?.src;
