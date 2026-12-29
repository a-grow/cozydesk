import React, { useState } from 'react';
import { useTheme } from '../themes/ThemeContext.jsx';
import { recordTermsAgreement } from '../utils/onboardingState.js';
import { getThemeConfig, WORLDS as ALL_WORLDS } from '../themes/themeRegistry';
import { isPaidWorld } from '../utils/licenseManager';
import { markNewsSeen } from '../utils/news';
import { startTour } from '../utils/tourState';
import { count, setCounts } from '../utils/visitCounter';
import wavePose from '../assets/mascot/mug-wave.png';
import { forScreen, phoneArt } from '../utils/lightArt';
import './welcome.css';
import { deskPicture } from './DeskChoice';

// The worlds shown on the pick-your-world screen (from the world.js files, in gallery order).
// Card image = each theme's existing background. To swap in styled hero shots
// later, change ONLY what worldImage() returns — nothing else needs to change.
// Onboarding shows FREE worlds only — paid worlds are discovered later via the
// World Gallery (where the buy flow lives).
const WORLDS = ALL_WORLDS
  .map((w) => ({ key: w.key, label: w.config.name }))
  .filter((w) => !isPaidWorld(w.key));

// Pull a displayable background image URL out of a theme's config.
function worldImage(themeKey) {
  if (deskPicture(themeKey)) return deskPicture(themeKey);
  try {
    const cfg = getThemeConfig(themeKey);
    const bg = cfg && cfg.background ? cfg.background : '';
    const match = bg.match(/url\(["']?(.*?)["']?\)/);
    if (match && match[1]) return phoneArt(match[1]);
  } catch (_) {}
  return '';
}

const TERMS_URL   = 'https://cozydesk.app/legal/terms.html';
const PRIVACY_URL = 'https://cozydesk.app/legal/privacy.html';

// One small step: the desk is already there behind the card. Pick a world, agree, and go in.
// The picture is only a picture: the real desk opens (and starts saving) after the OK.
export default function OnboardingFlow({ isExistingUser, onFinish }) {
  const { setThemeDirect, themeName } = useTheme();
  const [chosenWorld, setChosenWorld] = useState(() => (WORLDS.some((w) => w.key === themeName) ? themeName : 'cozykawaii'));
  const worldLabel = (WORLDS.find((w) => w.key === chosenWorld) || {}).label || '';

  const finish = () => {
    if (!isExistingUser) {
      setThemeDirect(chosenWorld);
      setCounts(true); // new visitors only, told on this screen; off switch in Settings
      count(`app-tried-${chosenWorld}`, `App: tried ${worldLabel}`);
      startTour(); // Mugzy says hello (components/story)
      markNewsSeen();
    }
    recordTermsAgreement();
    onFinish();
  };

  const legal = (
    <p className="cw-small">
      By going in you agree to our <a href={TERMS_URL} target="_blank" rel="noopener noreferrer">Terms of Service</a> and{' '}
      <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer">Privacy Policy</a>.
    </p>
  );

  return (
    <div className="cw">
      {WORLDS.map((w) => (
        <div key={w.key} aria-hidden="true" className="cw-room" style={{ backgroundImage: `url("${worldImage(w.key)}")`, opacity: (isExistingUser ? themeName : chosenWorld) === w.key ? 1 : 0 }} />
      ))}
      <main className="cw-card">
        <img className="cw-mugzy" src={forScreen(wavePose)} alt="" />
        {/* COPY: edit anytime */}
        <h1>{isExistingUser ? 'Welcome back' : 'Welcome to CozyDesk'}</h1>
        <p>{isExistingUser ? 'Your desks are right where you left them. We just need a quick OK before you continue.' : 'A cozy place to focus. Where would you like to sit?'}</p>
        {/* END COPY */}
        {!isExistingUser && (
          <div className="cw-worlds" role="radiogroup" aria-label="Pick a world">
            {WORLDS.map((w) => (
              <button key={w.key} type="button" role="radio" aria-checked={chosenWorld === w.key} onClick={() => setChosenWorld(w.key)}>
                <img src={worldImage(w.key)} alt="" /><span>{w.label}</span>
              </button>
            ))}
          </div>
        )}
        <button type="button" className="cw-go" onClick={finish}>{isExistingUser ? 'Agree and open my desk' : 'Agree and go in'}</button>
        {legal}
        {!isExistingUser && (
          <>
            <p className="cw-small">
              Your desk saves by itself, on this device only. We count simple things, like which world people try.
              No names, no cookies. You can turn it off in Settings.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
