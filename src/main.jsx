import React, { useState } from "react";
import ReactDOM from "react-dom/client";
import { ThemeProvider, useTheme } from "./themes/ThemeContext.jsx";
import { WORLDS } from "./themes/themeRegistry";
import Cozykawaii from "./themes/cozykawaii.jsx";
import ErrorBoundary from "./ErrorBoundary.jsx";
import OnboardingFlow from "./components/OnboardingFlow.jsx";
import TitleScreen from "./components/title/TitleScreen.jsx";
import { hasAgreedToTerms, hasExistingDeskData, recordTermsAgreement } from "./utils/onboardingState.js";
import { titleDue } from "./utils/titleScreen.js";
import { startTour } from "./utils/tourState.js";
import { markNewsSeen } from "./utils/news.js";
import './index.css';
import { installManager } from './utils/installManager.js';
import { count, setCounts, startCounting } from './utils/visitCounter.js';
import { timerStore } from './utils/timerStore';

installManager.init();
startCounting();

// Gatekeeper: decides whether to show onboarding or the desk on launch.
// Wrapped defensively — if the check ever throws, we fall through to the desk.
// Captured ONCE at module load — before any component mounts or autosaves.
// If we read this during AppGate's render instead, the desk's first autosave
// can write a cozydesk_state_ key before the read, making a true first-timer
// look like an existing user (skips splash + pick-your-world). Freeze it here.
const INITIAL_EXISTING_USER = (() => {
  try {
    return hasExistingDeskData();
  } catch (_) {
    return false;
  }
})();

function AppGate() {
  const { setThemeDirect } = useTheme();
  const [needsOnboarding, setNeedsOnboarding] = useState(() => {
    try {
      return !hasAgreedToTerms();
    } catch (_) {
      return false;
    }
  });
  const existingUser = INITIAL_EXISTING_USER;

  // The title screen: the way in for a new visitor, and a short hello once a day for everyone else (utils/titleScreen.js).
  const [title, setTitle] = useState(() => (needsOnboarding ? (existingUser ? null : 'new') : titleDue() ? 'back' : null));
  // A new visitor picked a room. It says there that this means yes to the terms, and that we count simple things.
  const enter = (world) => {
    setThemeDirect(world);
    setCounts(true);
    count(`app-tried-${world}`, `App: tried ${WORLDS.find((w) => w.key === world)?.config.name}`);
    timerStore.firstSession(); // 1 minute, so they see a plant grow and bloom before they leave
    startTour(); // Mugzy says hello (components/story)
    markNewsSeen();
    recordTermsAgreement();
    setNeedsOnboarding(false);
  };

  // Someone who has desks from before there were terms: only a quick OK.
  if (needsOnboarding && existingUser) return <OnboardingFlow onFinish={() => setNeedsOnboarding(false)} />;

  return (
    <>
      {!needsOnboarding && <Cozykawaii />}
      {title && <TitleScreen mode={title} onEnter={enter} onGone={() => setTitle(null)} />}
    </>
  );
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary>
      <ThemeProvider>
        <AppGate />
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
