import steam from '../assets/mascot/standing/steam.webp';
import body from '../assets/mascot/standing/body.webp';
import armL from '../assets/mascot/standing/armL.webp';
import armR from '../assets/mascot/standing/armR.webp';
import legL from '../assets/mascot/standing/legL.webp';
import legR from '../assets/mascot/standing/legR.webp';
import eyeL from '../assets/mascot/standing/eyeL.webp';
import eyeR from '../assets/mascot/standing/eyeR.webp';
import smile from '../assets/mascot/standing/smile.webp';
import talk from '../assets/mascot/standing/talk.webp';
import laugh from '../assets/mascot/standing/laugh.webp';
import yawn from '../assets/mascot/standing/yawn.webp';
import './mugzyPuppet.css';

const Part = ({ n, src }) => <img className={`mp-${n}`} src={src} alt="" draggable="false" />;
const Lids = ({ n, d }) => <svg className={`mp-${n}`} viewBox="0 0 368 461" aria-hidden="true"><path d={d} fill="none" stroke="#1a0e14" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;

// Standing Mugzy, a paper puppet: copies of parts of his talking drawings (tools/cut-mugzy-standing.py).
// act: idle, wave, giggle, yay, dance, stretch, nap. What each one does is in mugzyPuppet.css.
export default function MugzyPuppet({ act = 'idle' }) {
  return (
    <div className={`mp mp-${act}`} role="img" aria-label="Mugzy">
      <div className="mp-hop">
        <svg className="mp-joint" viewBox="0 0 368 461" aria-hidden="true"><path d="M55 287L96 294" fill="none" stroke="#1a0e14" strokeWidth="27" strokeLinecap="round" /></svg>
        <Part n="armL" src={armL} /><Part n="legL" src={legL} /><Part n="legR" src={legR} />
        <div className="mp-body">
          <Part n="steam" src={steam} /><Part n="cup" src={body} />
          <div className="mp-look mp-open"><Part n="eyeL" src={eyeL} /><Part n="eyeR" src={eyeR} /></div>
          <Lids n="happy" d="M101 236Q119 208 137 236M195 234Q213 206 232 234" />
          <Lids n="asleep" d="M101 228Q119 248 137 228M195 226Q213 246 232 226" />
          <Part n="smile" src={smile} /><Part n="talk" src={talk} /><Part n="laugh" src={laugh} /><Part n="yawn" src={yawn} />
          <Part n="armR" src={armR} />
        </div>
      </div>
      <div className="mp-z" aria-hidden="true"><i>z</i><i>z</i><i>z</i></div>
    </div>
  );
}
