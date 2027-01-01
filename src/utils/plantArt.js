// plantArt.js: the pictures and names of the plants. To change a picture, replace the file in
// assets/garden/ and KEEP ITS NAME: saved desks and greenhouses find their plants by that name.
import seed from '../assets/garden/grow-seed.webp';
import sprout from '../assets/garden/grow-sprout.webp';
import small from '../assets/garden/grow-small.webp';
import bud from '../assets/garden/grow-bud.webp';

const files = import.meta.glob('../assets/garden/plant-*.webp', { eager: true, import: 'default' });

export const GROWING = [seed, sprout, small, bud]; // the same for every plant, so the bloom stays a surprise
export const SHAPE = 452 / 664; // width / height of every plant picture
// A new plant: add its picture as plant-<id>.webp and a line here, with the world it belongs to. Never rename or remove an id.
export const PLANTS = [
  ['happy-daisy', 'Happy Daisy', 'cozykawaii'], ['strawberry-pal', 'Strawberry Pal', 'cozykawaii'],
  ['coffee-sprout', 'Coffee Sprout', 'cafe'], ['roma-rose', 'Roma Rose', 'cafe'],
  ['dj-cactus', 'DJ Cactus', 'lofi'], ['moonlight-lavender', 'Moonlight Lavender', 'lofi'],
  ['gear-bloom', 'Gear Bloom', 'steampunk'], ['bulb-tulip', 'Bulb Tulip', 'steampunk'],
  ['planet-poppy', 'Planet Poppy', 'spacecruiser'], ['moon-snapper', 'Moon Snapper', 'spacecruiser'],
  ['garden-bamboo', 'Garden Bamboo', 'dynasty'], ['plum-blossom', 'Plum Blossom', 'dynasty'],
  ['rosy-tulip', 'Rosy Tulip', 'cozykawaii'], ['cherry-twins', 'Cherry Twins', 'cozykawaii'],
  ['mixtape-fern', 'Mixtape Fern', 'lofi'], ['midnight-monstera', 'Midnight Monstera', 'lofi'],
  ['kettle-ivy', 'Kettle Ivy', 'steampunk'], ['copper-cactus', 'Copper Cactus', 'steampunk'],
  ['lemon-tree', 'Lemon Tree', 'cafe'], ['kitchen-basil', 'Kitchen Basil', 'cafe'],
  ['crater-mushrooms', 'Crater Mushrooms', 'spacecruiser'], ['star-vine', 'Star Vine', 'spacecruiser'],
  ['pink-peony', 'Pink Peony', 'dynasty'], ['white-orchid', 'White Orchid', 'dynasty'],
].map(([id, title, world]) => ({ id, title, world, name: `plant-${id}.webp`, src: files[`../assets/garden/plant-${id}.webp`] }));

export const plantOf = (id) => PLANTS.find((p) => p.id === id);
// A plant standing on a desk is a normal sticker called "plant-<id>".
export const plantSrc = (stickerName) => PLANTS.find((p) => stickerName?.replace(/\.[a-z0-9]+$/i, '') === `plant-${p.id}`)?.src;
