// A nice free place on the desk for a plant from the greenhouse.
// shape = the picture's width divided by its height.
export function findSpot(desk, { width, height }, shape = 1, w = 0.1) {
  const h = Math.min(0.5, (w * width) / shape / height);
  const taken = [
    ...desk.stickers.map((s) => ({ x: s.xRatio, y: s.yRatio, w: s.wRatio, h: Math.min(s.hRatio, 0.5) })),
    ...desk.papers.map((p) => ({ x: p.xRatio, y: p.yRatio, w: (p.w || 300) / width, h: (p.h || 330) / height })),
    ...desk.notes.map((n) => ({ x: n.xRatio, y: n.yRatio, w: (n.w || 180) / width, h: (n.w || 180) / height })),
    ...desk.calendars.map((c) => ({ x: c.xRatio, y: c.yRatio, w: 230 / width, h: 240 / height })),
    ...desk.clocks.map((c) => ({ x: c.xRatio, y: c.yRatio, w: 290 / width, h: 160 / height })),
    { x: 0, y: 0.25, w: 0.075, h: 0.55 },        // the buttons on the left
    { x: 0.3, y: 0, w: 0.4, h: 0.12 },           // the focus bar
    { x: 0.78, y: 0.76, w: 0.22, h: 0.24 },      // Mugzy and the growing plant
  ];
  const cover = (x, y) => taken.reduce((sum, t) => sum
    + Math.max(0, Math.min(x + w, t.x + t.w) - Math.max(x, t.x)) * Math.max(0, Math.min(y + h, t.y + t.h) - Math.max(y, t.y)), 0);
  const top = Math.min(0.6, 0.95 - h), bottom = Math.max(0.6, 0.95 - h);
  let best = null;
  for (let y = top; y <= bottom + 0.001; y += 0.03) {
    for (let x = 0.09; x <= 0.97 - w; x += 0.02) {
      const score = cover(x, y) + Math.abs(x + w / 2 - 0.5) * 0.0008; // a tie: closer to the middle
      if (!best || score < best.score) best = { x, y, w, h, score };
    }
  }
  return best;
}
