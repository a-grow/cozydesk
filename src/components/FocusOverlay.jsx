import React, { useState, useEffect } from "react";
import { onFocusChange } from "../utils/focusBus";

export default function FocusOverlay() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const off = onFocusChange(setActive);
    return () => off();
  }, []);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 350,
        pointerEvents: "none",
        opacity: active ? 1 : 0,
        transition: "opacity 1.4s ease-in-out",
      }}
    >
      {/* A soft frame at the edges. Never so dark that something looks switched off (Andy 12-28). */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(ellipse 75% 75% at 50% 52%, rgba(0,0,0,0) 32%, rgba(40,20,10,0.12) 76%, rgba(40,20,10,0.34) 100%)",
        }}
      />
      {/* Warm lamp glow in the center — adds richness, not a flat film */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(ellipse 55% 55% at 50% 55%, rgba(255,180,90,0.20) 0%, rgba(255,160,70,0.06) 40%, rgba(0,0,0,0) 70%)",
          mixBlendMode: "screen",
        }}
      />
    </div>
  );
}
