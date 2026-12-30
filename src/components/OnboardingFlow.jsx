import { useTheme } from '../themes/ThemeContext.jsx';
import { recordTermsAgreement } from '../utils/onboardingState.js';
import wavePose from '../assets/mascot/mug-wave.png';
import { forScreen } from '../utils/lightArt';
import { deskPicture } from './DeskChoice';
import './welcome.css';

const TERMS_URL   = 'https://cozydesk.app/legal/terms.html';
const PRIVACY_URL = 'https://cozydesk.app/legal/privacy.html';

// Only for people who have desks from before there were terms: one quick OK. New visitors: title/TitleScreen.jsx.
export default function OnboardingFlow({ onFinish }) {
  const { themeName } = useTheme();
  const finish = () => { recordTermsAgreement(); onFinish(); };
  return (
    <div className="cw">
      <div aria-hidden="true" className="cw-room" style={{ backgroundImage: `url("${deskPicture(themeName)}")` }} />
      <main className="cw-card">
        <img className="cw-mugzy" src={forScreen(wavePose)} alt="" />
        {/* COPY: edit anytime */}
        <h1>Welcome back</h1>
        <p>Your desks are right where you left them. We just need a quick OK before you continue.</p>
        <button type="button" className="cw-go" onClick={finish}>Agree and open my desk</button>
        <p className="cw-small">
          By going in you agree to our <a href={TERMS_URL} target="_blank" rel="noopener noreferrer">Terms of Service</a> and{' '}
          <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer">Privacy Policy</a>.
        </p>
        {/* END COPY */}
      </main>
    </div>
  );
}
