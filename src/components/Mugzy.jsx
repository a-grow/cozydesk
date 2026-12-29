import React, { useState, useEffect, useRef } from "react";
import idlePose from "../assets/mascot/mug-idle.png";
import sparklePose from "../assets/mascot/mug-sparkle.png";
import cheerPose from "../assets/mascot/mug-cheer.png";
import focusPose from "../assets/mascot/mug-focus.png";
import blinkPose from "../assets/mascot/mug-blink.png";
import wavePose from "../assets/mascot/mug-wave.png";
import sleepPose from "../assets/mascot/mug-sleep.png";
import { forScreen } from "../utils/lightArt";
import { onTaskComplete, onMugzySay } from "../utils/mugzyBus";
import { onFocusChange } from "../utils/focusBus";
import { garden, useGarden } from "../utils/garden";
import { timerStore } from "../utils/timerStore";
import { answer } from "../utils/mugzyTalk";
import { useMotion } from "../utils/motion";
import MugzyReading from "./MugzyReading";
import MugzyPuppet from "./MugzyPuppet";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const resting = () => { const t = timerStore.getState(); return t.mode !== "work" && t.isRunning; };

export default function Mugzy({ phone = false, bottom = 14, right = 20 }) {
  const { shown: plant } = useGarden(); // the plant stands beside him: his bubble goes above it
  const [visible, setVisible] = useState(
    () => localStorage.getItem('cozydesk_mugzy') !== 'off'
  );
  const [reacting, setReacting] = useState(false);   // task-complete sparkle
  const [cheering, setCheering] = useState(false);   // brief cheer burst on focus start
  const [focusing, setFocusing] = useState(false);   // whole focus session
  const [blinking, setBlinking] = useState(false);   // quick idle blink
  // One little act at a time on top of what he does anyway: giggle, dance, stretch, or talking for a moment.
  const [act, setAct] = useState(null);
  const actRef = useRef(null);
  const play = (name, ms) => { clearTimeout(actRef.current); setAct(name); actRef.current = setTimeout(() => setAct(null), ms); };
  useEffect(() => () => clearTimeout(actRef.current), []);
  useEffect(() => garden.onBloom(() => play("dance", 9000)), []);   // a new plant!
  const lastTimer = useRef(timerStore.getState());
  useEffect(() => timerStore.subscribe(() => {
    const was = lastTimer.current, t = lastTimer.current = { ...timerStore.getState() };
    if (t.mode === "work" && t.isComplete && !was.isComplete) play("dance", 6700);       // session done
    if (t.mode !== "work" && t.isRunning && was.mode === "work") play("stretch", 3400);  // the break begins
  }), []);
  const motion = useMotion();                        // Settings > Gentle movement
  const timerRef = useRef(null);
  const cheerTimerRef = useRef(null);
  const blinkTimeoutRef = useRef(null);
  const [bubble, setBubble] = useState(null);        // short speech-bubble message (or null)
  const bubbleTimerRef = useRef(null);
  const [waving, setWaving] = useState(false);       // says hello, or you pressed him
  const [napping, setNapping] = useState(resting);   // the break is his break too
  useEffect(() => timerStore.subscribe(() => setNapping(resting())), []);

  // Live show/hide from Settings toggle
  useEffect(() => {
    const onToggle = () => setVisible(localStorage.getItem('cozydesk_mugzy') !== 'off');
    window.addEventListener('cozydesk-mugzy-toggle', onToggle);
    return () => window.removeEventListener('cozydesk-mugzy-toggle', onToggle);
  }, []);

  // React to a completed task
  useEffect(() => {
    const off = onTaskComplete(() => {
      setReacting(true);
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setReacting(false), 1100);
    });
    return () => { off(); clearTimeout(timerRef.current); };
  }, []);

  // Focus session: cheer burst on start, then settle into the calm focus pose.
  useEffect(() => {
    const off = onFocusChange((on) => {
      setFocusing(on);
      if (on) {
        setBubble(null); setWaving(false); // he sits down to read, no more talking
        setCheering(true);
        clearTimeout(cheerTimerRef.current);
        cheerTimerRef.current = setTimeout(() => setCheering(false), 1600);
      } else {
        setCheering(false);
        clearTimeout(cheerTimerRef.current);
      }
    });
    return () => { off(); clearTimeout(cheerTimerRef.current); };
  }, []);

  // Speech bubble (mugzySay): show for 7s, then hide.
  useEffect(() => {
    const off = onMugzySay((text, pose) => {
      setBubble(text);
      setWaving(pose === "wave");
      if (text && pose === "wave") setAct((a) => { if (a) return a; clearTimeout(actRef.current); actRef.current = setTimeout(() => setAct(null), 2600); return "wave"; });
      clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = setTimeout(() => { setBubble(null); setWaving(false); }, 7000);
    });
    return () => { off(); clearTimeout(bubbleTimerRef.current); };
  }, []);

  // Idle blink: flick to the closed-eye pose briefly every few seconds.
  useEffect(() => {
    let active = true;
    const scheduleBlink = () => {
      const wait = 2000 + Math.random() * 1500; // 2–3.5s between blinks
      blinkTimeoutRef.current = setTimeout(() => {
        if (!active) return;
        setBlinking(true);
        setTimeout(() => { if (active) setBlinking(false); scheduleBlink(); }, 130);
      }, wait);
    };
    scheduleBlink();
    return () => { active = false; clearTimeout(blinkTimeoutRef.current); };
  }, []);

  if (!visible) return null;

  const BADGE = Math.round((focusing && !cheering ? 164 : 122) * (phone ? 0.72 : 1)); // the armchair is bigger

  const isIdle = !cheering && !reacting && !focusing;
  const pose = cheering ? cheerPose
             : reacting ? sparklePose
             : focusing ? focusPose
             : waving ? wavePose
             : napping ? sleepPose
             : (blinking && isIdle) ? blinkPose
             : idlePose;

  const isPopping = reacting || cheering;
  const alive = motion && !calm();                   // otherwise the still drawings, as before
  const reading = pose === focusPose && alive;
  const doing = isPopping && act !== "dance" ? "yay" : act || (napping ? "nap" : "idle");

  return (
    <div
      className="mugzy-corner"
      style={{
        transition: "opacity 0.5s ease, transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)",
        position: "absolute",
        right: `${right}px`,
        bottom: `${bottom}px`,
        width: `${BADGE}px`,
        height: `${BADGE}px`,
        zIndex: 400,
        pointerEvents: "none",
      }}
    >
      {bubble && (
        <div style={{
          position: "absolute", right: "8px", bottom: `${Math.max(BADGE + 12, plant ? (phone ? 138 : 192) : 0)}px`,
          width: "220px", padding: "10px 14px",
          background: "#fffaf0", color: "#4b3b2a",
          border: "2px solid #c9a227", borderRadius: "16px",
          fontFamily: "'Nunito', sans-serif", fontSize: "14px", fontWeight: 700, lineHeight: 1.35,
          boxShadow: "0 6px 18px rgba(60,40,20,0.28)",
          animation: "mugzy-bubble-in 0.35s ease-out",
        }}>
          {bubble}
          <div style={{
            position: "absolute", right: "52px", bottom: "-9px", width: "14px", height: "14px",
            background: "#fffaf0", borderRight: "2px solid #c9a227", borderBottom: "2px solid #c9a227",
            transform: "rotate(45deg)",
          }} />
        </div>
      )}

      {/* Soft light behind him, so his dark arms and legs show up in the dark worlds too */}
      <div
        style={{
          position: "absolute", inset: "-14%", borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,240,205,0.85) 0%, rgba(255,226,165,0.42) 45%, rgba(255,226,165,0) 70%)",
          opacity: focusing ? 1 : 0.7,
          transition: "opacity 0.8s ease",
          animation: focusing ? "mugzy-focus-glow 3.4s ease-in-out infinite" : "none",
        }}
      />

      {/* Mugzy */}
      {reading ? <MugzyReading /> : alive ? <MugzyPuppet act={doing} /> : <img
        src={forScreen(pose)}
        alt="Mugzy"
        style={{
          position: "absolute",
          left: "50%",
          bottom: 0,
          width: "100%",
          height: "100%",
          filter: "drop-shadow(0 5px 8px rgba(30,16,10,0.35))",
          transform: "translateX(-50%)",
          objectFit: "contain",
          objectPosition: "bottom",
          transformOrigin: "bottom center",
          animation: isPopping
            ? "mugzy-pop 1.1s ease-out"
            : "mugzy-breathe 3.2s ease-in-out infinite",
        }}
      />}

      {/* Press him and he answers */}
      <button type="button" aria-label="Say hi to Mugzy" title="Mugzy" onClick={(e) => { e.stopPropagation(); if (!focusing) play("giggle", 1300); answer(); }}
        style={{ position: "absolute", left: "14%", right: "10%", top: "12%", bottom: 0, padding: 0, border: 0, background: "none", cursor: "pointer", pointerEvents: "auto", borderRadius: "40%", WebkitTapHighlightColor: "transparent" }} />

      <style>{`
        @keyframes mugzy-breathe {
          0%, 100% { transform: translateX(-50%) scale(1, 1); }
          50%      { transform: translateX(-50%) scale(1.03, 0.97); }
        }
        @keyframes mugzy-pop {
          0%   { transform: translateX(-50%) scale(1, 1); }
          15%  { transform: translateX(-50%) scale(0.86, 1.14); }
          40%  { transform: translateX(-50%) scale(1.14, 0.86); }
          65%  { transform: translateX(-50%) scale(0.96, 1.04); }
          100% { transform: translateX(-50%) scale(1, 1); }
        }
        @keyframes mugzy-shadow-breathe {
          0%, 100% { transform: translateX(-50%) scaleX(1);    opacity: 0.30; }
          50%      { transform: translateX(-50%) scaleX(1.05); opacity: 0.24; }
        }
        @keyframes mugzy-shadow-pop {
          0%   { transform: translateX(-50%) scaleX(1);    opacity: 0.30; }
          15%  { transform: translateX(-50%) scaleX(1.12); opacity: 0.34; }
          40%  { transform: translateX(-50%) scaleX(0.82); opacity: 0.18; }
          65%  { transform: translateX(-50%) scaleX(1.04); opacity: 0.28; }
          100% { transform: translateX(-50%) scaleX(1);    opacity: 0.30; }
        }
        @keyframes mugzy-bubble-in {
          0%   { opacity: 0; transform: translateY(8px) scale(0.92); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes mugzy-focus-glow {
          0%, 100% { filter: brightness(1);    }
          50%      { filter: brightness(1.28); }
        }
      `}</style>
    </div>
  );
}
