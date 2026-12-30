import { useEffect, useRef } from 'react';

// Rain behind the glass of the title screen. Drawn, because it covers a big window and has to stay light.
// PANES = the outline of each pane in % of the picture (the same as lofiwindowrainy in utils/motion.js).
const PANES = [
  [[4.9, 3.6], [30.8, 3.6], [30.8, 88.2], [19, 88.2], [19, 86.4], [14.8, 84.6], [14.8, 82], [6.8, 82], [6.8, 76], [9.2, 75], [9.2, 67], [6, 61.5], [4.9, 61]],
  [[34, 3.6], [65.8, 3.6], [65.8, 88.2], [34, 88.2]],
  [[68.8, 3.6], [87.6, 3.6], [88.7, 20], [89.7, 35], [90.6, 47], [91.4, 53], [91.2, 62], [90.4, 88.2], [68.8, 88.2]],
];

export default function Rain() {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d');
    if (!g || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const drops = Array.from({ length: 140 }, () => ({ x: Math.random() * 1.1, y: Math.random(), near: 0.35 + Math.random() * 0.65 }));
    let last = 0, frame = 0;
    const draw = (t) => {
      frame = requestAnimationFrame(draw);
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const W = c.parentElement.clientWidth, H = c.parentElement.clientHeight;
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      g.clearRect(0, 0, W, H);
      g.save();
      g.beginPath();
      for (const pane of PANES) { pane.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo']((x / 100) * W, (y / 100) * H)); g.closePath(); }
      g.clip();
      g.lineCap = 'round';
      for (const d of drops) {
        d.y += dt * (1.1 + d.near * 1.3);
        if (d.y > 1.05) { d.y = -0.1; d.x = Math.random() * 1.1; }
        const x = (d.x - d.y * 0.06) * W, y = d.y * H, long = H * 0.075 * d.near;
        g.strokeStyle = `rgba(196, 206, 255, ${0.16 + d.near * 0.4})`;
        g.lineWidth = Math.max(1, W * 0.0019 * d.near);
        g.beginPath(); g.moveTo(x, y); g.lineTo(x - long * 0.11, y + long); g.stroke();
      }
      g.restore();
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={ref} />;
}
