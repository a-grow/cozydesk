import { useEffect, useRef } from 'react';
import back from '../assets/mascot/reading/back.webp';
import cup from '../assets/mascot/reading/cup.webp';
import eyeL from '../assets/mascot/reading/eyeL.webp';
import eyeR from '../assets/mascot/reading/eyeR.webp';
import front from '../assets/mascot/reading/front.webp';
import foot from '../assets/mascot/reading/foot.webp';
import steam from '../assets/mascot/reading/steam.webp';
import './mugzyReading.css';

// One page goes over from his right hand to his left. t runs from 0 to 1, the numbers are the picture's own (793 x 848).
function pagePath(t) {
  const e = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, a = Math.PI * (0.09 + 0.82 * e);
  const x = 290 + 138 * Math.cos(a), y = 520 - 138 * Math.sin(a) * 0.56;
  const mx = 290 + 76 * Math.cos(a) + 46 * Math.sin(Math.PI * e), my = 510 - 76 * Math.sin(a) * 0.56;
  return `M290 526Q${mx} ${my} ${x} ${y}L${x + (290 - x) * 0.06} ${Math.min(y + 92, 560)}Q${mx} ${my + 88} 290 586Z`;
}

// Mugzy keeps you company while you focus: he reads line by line, blinks, taps his foot, turns a page now and then and
// once in a while looks up at you. A paper puppet: copies of parts of mug-focus.png (tools/cut-mugzy-reading.py) moved
// by mugzyReading.css. Slow on purpose. Never shown when movement is switched off (Mugzy.jsx).
export default function MugzyReading() {
  const page = useRef(null);
  useEffect(() => {
    let timer, frame;
    const turn = () => {
      const from = performance.now();
      const draw = (now) => {
        const t = (now - from) / 640, el = page.current;
        if (!el) return;
        if (t < 1) { el.setAttribute('d', pagePath(Math.max(0, t))); frame = requestAnimationFrame(draw); } else el.setAttribute('d', '');
      };
      if (!document.hidden) frame = requestAnimationFrame(draw);
      timer = setTimeout(turn, 17000 + Math.random() * 12000);
    };
    timer = setTimeout(turn, 9000);
    return () => { clearTimeout(timer); cancelAnimationFrame(frame); };
  }, []);
  return (
    <div className="mr" role="img" aria-label="Mugzy is reading">
      <img src={back} alt="" />
      <div className="mr-cup">
        <img src={cup} alt="" />
        <div className="mr-lens mr-l"><div className="mr-look"><img src={eyeL} alt="" /></div></div>
        <div className="mr-lens mr-r"><div className="mr-look"><img src={eyeR} alt="" /></div></div>
      </div>
      <svg viewBox="0 0 793 848" aria-hidden="true"><path ref={page} fill="#fffdf6" stroke="#140c0a" strokeWidth="7" strokeLinejoin="round" /></svg>
      <img src={front} alt="" />
      <img className="mr-foot" src={foot} alt="" />
      <img className="mr-steam" src={steam} alt="" />
    </div>
  );
}
