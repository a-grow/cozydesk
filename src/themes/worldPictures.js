// Decorated pictures of every world, for the world gallery and the buy screens.
// File name = world key. A new world needs a world-<key>.webp here (1120x700).
const files = import.meta.glob('../assets/worlds/world-*.webp', { eager: true, import: 'default' });

export const WORLD_PICTURES = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.match(/world-(.+)\.webp$/)[1], url])
);
