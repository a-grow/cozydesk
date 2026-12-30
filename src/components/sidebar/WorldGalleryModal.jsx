import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  THEME_CONFIGS,
  availableThemeNames,
  THEME_GUMROAD_URLS,
  WORLDS,
  getThemeStickers,
} from '../../themes/themeRegistry';
import { isPaidWorld, isWorldUnlocked, verifyAndUnlock, paidWorlds } from '../../utils/licenseManager';
import { WORLD_PICTURES } from '../../themes/worldPictures';
import { soundManager } from '../../utils/soundManager';
import { thumbOf } from '../../utils/lightArt';
import { usePass, visiting } from '../../utils/freePass';
import { count } from '../../utils/visitCounter';
import ticket from '../../assets/onboarding/free-pass.webp';

// Flavor text and price come from each world's world.js.
const FLAVOR = Object.fromEntries(WORLDS.filter((w) => w.flavor).map((w) => [w.key, w.flavor]));
const PRICE = Object.fromEntries(WORLDS.filter((w) => w.price).map((w) => [w.key, w.price]));

const BUNDLE_TEXT = "Café, Steampunk, Space Cruiser and Ancient Dynasty, all in one. Buy once, they're all yours. New worlds are included too.";

// What is inside a world: counted from its folder, so it is always true.
function inside(world) {
  const all = getThemeStickers(world).filter((s) => !/clock|calendar|todo|stickynote|corkboard/.test(s.name));
  const songs = WORLDS.find((w) => w.key === world)?.music?.length || 0;
  const nice = all.filter((s) => !/whiskey|wine/.test(s.name)); // the app is for all ages
  const show = [...Array(7)].map((_, i) => nice[Math.floor(((i + 0.5) * nice.length) / 7)]).filter(Boolean);
  return { show, line: `${all.length} stickers, ${songs} songs, its own to-do list, calendar and clock. A decorated desk is ready for you.` };
}

const overlay = {
  position: 'fixed', inset: 0, zIndex: 10000,
  background: 'rgba(20,16,24,0.72)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  padding: '24px',
};

// `start` = open straight on the key screen of that world (from the card after a free session).
export default function WorldGalleryModal({ currentTheme, onPick, onClose, start = null }) {
  const pass = usePass();
  // When set to a world key, we're showing that world's unlock preview screen.
  const [previewWorld, setPreviewWorld] = useState(start);
  // When true, we're showing the key-entry screen for the current previewWorld.
  const [enteringKey, setEnteringKey] = useState(!!start);
  const [keyInput, setKeyInput] = useState('');
  const [keyStatus, setKeyStatus] = useState(null); // null | 'checking' | 'invalid' | 'network' | 'success'

  // Anonymous counts, only for people who are counted (utils/visitCounter.js).
  useEffect(() => { if (!start) count('app-shop-open', 'App: opened the shop'); }, [start]);
  useEffect(() => { if (previewWorld && !start) count(`app-look-${previewWorld}`, `App: looked at ${previewWorld}`); }, [previewWorld, start]);

  // The world a successful unlock should drop the user into.
  // For the bundle screen we use 'cafe' (verifyAndUnlock tries cafe, then the bundle).
  function unlockTargetWorld() {
    return previewWorld === 'allaccess' ? 'cafe' : previewWorld;
  }

  async function handleUnlockSubmit() {
    if (keyStatus === 'checking') return;
    const target = unlockTargetWorld();
    setKeyStatus('checking');
    const result = await verifyAndUnlock(target, keyInput);
    if (result.ok) {
      setKeyStatus('success');
      soundManager.play('sfx_place_note');
      // Drop straight into the unlocked world after a short beat.
      setTimeout(() => { onPick(target); }, 900);
    } else {
      setKeyStatus(result.reason === 'network' ? 'network' : 'invalid');
    }
  }

  function openKeyEntry() {
    setKeyInput('');
    setKeyStatus(null);
    setEnteringKey(true);
  }

  function closeKeyEntry() {
    setEnteringKey(false);
    setKeyStatus(null);
    setKeyInput('');
  }

  // ---------- Key-entry screen (shared by both preview screens) ----------
  function renderKeyEntry() {
    const checking = keyStatus === 'checking';
    const success = keyStatus === 'success';
    return createPortal(
      <div style={overlay} onClick={onClose}>
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'relative',
            width: 'min(460px, 92vw)',
            borderRadius: '18px',
            background: '#fff8f0',
            padding: '34px 30px 30px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
            fontFamily: "'Nunito', sans-serif",
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '22px', fontWeight: 800, color: '#4b3b2a', marginBottom: '10px' }}>
            Enter your unlock key
          </div>
          <div style={{ fontSize: '14.5px', lineHeight: 1.55, color: '#8a6f52', marginBottom: '20px' }}>
            Check your email for a message from Gumroad. Your key is inside.
            Paste it below and press Unlock.
          </div>

          <input
            type="text"
            value={keyInput}
            onChange={(e) => { setKeyInput(e.target.value); if (keyStatus === 'invalid' || keyStatus === 'network') setKeyStatus(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') handleUnlockSubmit(); }}
            placeholder="XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX"
            disabled={checking || success}
            autoFocus
            style={{
              width: '100%', boxSizing: 'border-box',
              padding: '13px 14px', borderRadius: '12px',
              border: '2px solid #e0cdb8',
              background: '#fffdf8', color: '#4b3b2a',
              fontSize: '15px', fontFamily: "'Nunito', sans-serif",
              textAlign: 'center', letterSpacing: '0.5px',
              marginBottom: '16px', outline: 'none',
            }}
          />

          <button
            type="button"
            onClick={handleUnlockSubmit}
            disabled={checking || success}
            style={{
              width: '100%',
              padding: '13px 0', borderRadius: '30px',
              border: '1px solid rgba(255,240,200,0.6)',
              cursor: (checking || success) ? 'default' : 'pointer',
              fontWeight: 800, fontSize: '16px',
              background: 'linear-gradient(180deg, #ffd98a 0%, #f6b73c 55%, #e8992e 100%)',
              color: '#3a2410',
              boxShadow: '0 6px 18px rgba(180,120,30,0.4), inset 0 1px 1px rgba(255,255,255,0.5)',
              opacity: (checking || success) ? 0.75 : 1,
            }}
          >
            {checking ? 'Checking your key…' : success ? "You're in! Unlocking…" : 'Unlock'}
          </button>

          {keyStatus === 'invalid' && (
            <div style={{ marginTop: '16px', fontSize: '13.5px', lineHeight: 1.5, color: '#a4442f' }}>
              That key didn't work. Double-check it matches the one in your email,
              or reach us at cozydesksupport@gmail.com
            </div>
          )}
          {keyStatus === 'network' && (
            <div style={{ marginTop: '16px', fontSize: '13.5px', lineHeight: 1.5, color: '#a4442f' }}>
              Couldn't connect. Please check your internet and try again.
            </div>
          )}

          {!success && (
            <div
              onClick={closeKeyEntry}
              style={{
                marginTop: '18px', fontSize: '13px', textDecoration: 'underline',
                cursor: 'pointer', color: '#8a6f52',
              }}
            >
              Back
            </div>
          )}
        </div>
      </div>,
      document.body
    );
  }

  if (enteringKey) {
    return renderKeyEntry();
  }

  function handleCardClick(key) {
    const paid = isPaidWorld(key);
    const unlocked = isWorldUnlocked(key);
    if (paid && !unlocked && !(visiting() === key && key !== currentTheme)) {
      setPreviewWorld(key);   // open the unlock preview
    } else {
      soundManager.play('sfx_place_note');
      onPick(key);            // free or already-unlocked → switch
    }
  }

  // ---------- Buy screen (one world, or the All-Access bundle) ----------
  if (previewWorld) {
    const bundle = previewWorld === 'allaccess';
    const title = bundle ? 'Unlock Every World' : THEME_CONFIGS[previewWorld]?.name || previewWorld;
    const text = bundle ? BUNDLE_TEXT : FLAVOR[previewWorld];
    const picture = WORLD_PICTURES[bundle ? 'all-access' : previewWorld];
    const corner = {
      position: 'absolute', top: '12px', zIndex: 2, width: '34px', height: '34px', borderRadius: '50%', padding: 0,
      border: 'none', background: 'rgba(30,20,16,0.62)', color: '#fff', fontSize: '20px', lineHeight: 1, cursor: 'pointer',
    };
    return createPortal(
      <div style={overlay} onClick={onClose}>
        <div
          key={previewWorld}
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'relative', width: 'min(560px, 92vw)', maxHeight: '92vh', overflowY: 'auto',
            borderRadius: '18px', background: '#fff8f0', boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
            fontFamily: "'Nunito', sans-serif", textAlign: 'center', color: '#4b3b2a',
          }}
        >
          <img src={picture} alt={`${title}, decorated`} style={{ display: 'block', width: '100%', aspectRatio: bundle ? '16 / 9' : '16 / 10', objectFit: 'cover' }} />
          <div style={{ padding: '22px 28px 26px' }}>
            <div style={{ fontSize: '26px', fontWeight: 800, marginBottom: '8px' }}>{title}</div>
            <div style={{ fontSize: '16px', lineHeight: 1.55, maxWidth: '430px', margin: `0 auto ${bundle ? 20 : 14}px`, color: '#6b5340' }}>{text}</div>
            {!bundle && (() => {
              const { show, line } = inside(previewWorld);
              return (
                <div style={{ maxWidth: '430px', margin: '0 auto 18px' }}>
                  <div aria-hidden="true" style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginBottom: '9px' }}>
                    {show.map((s) => <img key={s.name} src={thumbOf(s.src)} alt="" style={{ flex: '1 1 0', minWidth: 0, maxWidth: '56px', aspectRatio: '1', objectFit: 'contain' }} />)}
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: 700, lineHeight: 1.45, color: '#4b3b2a' }}>{line}</div>
                </div>
              );
            })()}
            <button
              type="button"
              onClick={() => { count(`app-buy-${previewWorld}`, `App: pressed buy (${previewWorld})`); window.open(THEME_GUMROAD_URLS[previewWorld], '_blank', 'noopener,noreferrer'); }}
              style={{
                padding: '13px 30px', borderRadius: '30px', border: '1px solid rgba(255,240,200,0.6)', cursor: 'pointer',
                fontWeight: 800, fontSize: '17px', fontFamily: "'Nunito', sans-serif",
                background: 'linear-gradient(180deg, #ffd98a 0%, #f6b73c 55%, #e8992e 100%)', color: '#3a2410',
                boxShadow: '0 6px 18px rgba(180,120,30,0.4), inset 0 1px 1px rgba(255,255,255,0.5)',
              }}
            >
              {bundle ? 'Get All-Access for $10.99' : `Unlock for ${PRICE[previewWorld] || '$2.99'}`}
            </button>
            <div style={{ marginTop: '10px', fontSize: '14px', color: '#8a6f52' }}>One payment. No subscription.</div>
            <button
              type="button"
              onClick={openKeyEntry}
              style={{ marginTop: '12px', border: 'none', background: 'none', padding: '4px', fontSize: '14px', fontFamily: "'Nunito', sans-serif", textDecoration: 'underline', cursor: 'pointer', color: '#7a5f45' }}
            >
              Already bought? Enter your key
            </button>
          </div>
          <button type="button" onClick={() => setPreviewWorld(null)} style={{ ...corner, left: '12px' }} title="Back" aria-label="Back">‹</button>
          <button type="button" onClick={onClose} style={{ ...corner, right: '12px' }} title="Close" aria-label="Close">×</button>
        </div>
      </div>,
      document.body
    );
  }

  // ---------- Gallery grid ----------
  return createPortal(
    <div style={overlay} onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          width: 'min(720px, 94vw)',
          maxHeight: '86vh', overflowY: 'auto',
          background: '#fff8f0',
          borderRadius: '18px',
          padding: '28px 26px 32px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
          fontFamily: "'Nunito', sans-serif",
        }}
      >
        <div
          onClick={onClose}
          style={{
            position: 'absolute', top: '16px', right: '18px',
            fontSize: '24px', cursor: 'pointer', color: '#7a6a58', lineHeight: 1,
          }}
          title="Close"
        >
          ×
        </div>

        <div style={{ fontSize: '22px', fontWeight: 800, color: '#4b3b2a', marginBottom: '4px' }}>
          Choose your world
        </div>
        <div style={{ fontSize: '14px', color: '#a07850', marginBottom: '22px' }}>
          Each world is its own cozy place to work.
        </div>

        {pass?.s === 'waiting' && !paidWorlds().every((w) => isWorldUnlocked(w)) && (
          <button
            type="button"
            onClick={() => { soundManager.play('sfx_click_button'); onClose(); window.dispatchEvent(new Event('cozydesk-pass')); }}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '18px', width: '100%', marginBottom: '20px', padding: '10px 16px', borderRadius: '16px', cursor: 'pointer',
              border: '2px dashed #e2a33a', background: '#fff0cf', color: '#4b3b2a', fontFamily: "'Nunito', sans-serif", fontSize: '16.5px', fontWeight: 800,
            }}
          >
            <img src={ticket} alt="" style={{ width: '148px', flex: 'none', filter: 'drop-shadow(0 4px 6px rgba(80,45,10,0.35))' }} />
            <span>You have a Free Pass! Try a world for 1 session</span>
          </button>
        )}

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: '18px',
        }}>
          {availableThemeNames.map((key) => {
            const cfg = THEME_CONFIGS[key];
            const bg = WORLD_PICTURES[key];
            const paid = isPaidWorld(key);
            const unlocked = isWorldUnlocked(key);
            const locked = paid && !unlocked;
            const isCurrent = key === currentTheme;

            return (
              <div
                key={key}
                onClick={() => handleCardClick(key)}
                style={{
                  position: 'relative',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  border: isCurrent ? '3px solid #d4a373' : '3px solid transparent',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.18)',
                }}
              >
                <div style={{
                  width: '100%', aspectRatio: '16 / 10',
                  backgroundImage: bg ? `url(${bg})` : 'none',
                  backgroundColor: '#e8ddd0',
                  backgroundSize: 'cover', backgroundPosition: 'center',
                  
                }} />

                {locked && (
                  <div style={{
                    position: 'absolute', top: '10px', right: '10px',
                    background: 'rgba(0,0,0,0.6)', color: '#fff',
                    borderRadius: '20px', padding: '4px 10px',
                    fontSize: '12px', fontWeight: 700,
                    display: 'flex', alignItems: 'center', gap: '5px',
                  }}>
                    {visiting() === key ? 'Free pass: 1 session' : <><span aria-hidden="true">🔒</span>{PRICE[key] || ''}</>}
                  </div>
                )}

                <div style={{
                  position: 'absolute', left: 0, right: 0, bottom: 0,
                  padding: '10px 12px',
                  background: 'linear-gradient(to top, rgba(0,0,0,0.75), rgba(0,0,0,0))',
                  color: '#fff', fontWeight: 800, fontSize: '15px',
                }}>
                  {cfg?.name || key}
                  {isCurrent && (
                    <span style={{ fontWeight: 600, fontSize: '12px', opacity: 0.85 }}>  · current</span>
                  )}
                </div>
              </div>
            );
          })}

        </div>

        {!paidWorlds().every((w) => isWorldUnlocked(w)) && (
          <div
            onClick={() => {
              soundManager.play('sfx_click_button');
              setPreviewWorld('allaccess');
            }}
            style={{
              position: 'relative',
              marginTop: '22px',
              borderRadius: '14px',
              overflow: 'hidden',
              cursor: 'pointer',
              boxShadow: '0 4px 16px rgba(0,0,0,0.22)',
              minHeight: '150px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              background: '#ffeeda',
            }}
          >
            <img src={WORLD_PICTURES['all-access']} alt="" style={{ flex: '1 1 230px', minWidth: 0, alignSelf: 'stretch', aspectRatio: '16 / 9', objectFit: 'cover', display: 'block' }} />
            <div style={{ flex: '1 1 230px', padding: '18px 20px', textAlign: 'center', color: '#4b3b2a', boxSizing: 'border-box' }}>
              <div style={{ fontSize: '20px', fontWeight: 800 }}>Unlock Every World</div>
              <div style={{ fontSize: '14.5px', lineHeight: 1.5, margin: '6px 0 12px', color: '#6b5340' }}>{BUNDLE_TEXT}</div>
              <div style={{
                display: 'inline-block', padding: '10px 20px', borderRadius: '24px',
                border: '1px solid rgba(255,240,200,0.6)',
                background: 'linear-gradient(180deg, #ffd98a 0%, #f6b73c 55%, #e8992e 100%)',
                color: '#3a2410', fontWeight: 800, fontSize: '15px',
                boxShadow: '0 4px 14px rgba(180,120,30,0.45), inset 0 1px 1px rgba(255,255,255,0.5)',
              }}>
                Get All-Access for $10.99
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
