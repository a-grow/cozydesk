import React, { useState } from "react";
import { Rnd } from "react-rnd";
import { useDragProps, useTouch } from "../utils/deskView";
import { aliveOf, useMotion } from "../utils/motion";
import Alive, { Hearts, Lamp, Sparkles } from "./Alive";

const OVERSHOOT = 30;

const clampPosition = (x, y, w, h, deskW, deskH) => ({
  x: Math.max(-OVERSHOOT, Math.min(x, deskW - w + OVERSHOOT)),
  y: Math.max(-OVERSHOOT, Math.min(y, deskH - h + OVERSHOOT)),
});

/* ── Handle dot base (corner resize, rotate, flip) ── */
const handleDot = {
  position: "absolute",
  width: "10px",
  height: "10px",
  borderRadius: "50%",
  background: "rgba(255,255,255,0.85)",
  border: "1.5px solid #bbb",
  boxSizing: "border-box",
  transition: "box-shadow 0.15s, background 0.15s",
  zIndex: 20,
};

const flipBtn = {
  ...handleDot,
  width: "18px",
  height: "18px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "10px",
  padding: 0,
  cursor: "pointer",
  lineHeight: 1,
};

const Sticker = ({
  src, alt, x, y, width, height,
  isSelected, onSelect, onUpdate, onDelete,
  deskW = window.innerWidth, deskH = window.innerHeight,
  isBackdrop = false, layer, onContextMenu,
  isAttached = false, onDragMove, onResizeMove,
  focusActive = false, bounceDelay = 0,
  flippedX: initFlippedX = false,
  flippedY: initFlippedY = false,
  rotation: initRotation = 0,
  onTransformChange,
  onTap,        // optional: called on a plain click (world tap sounds / food machine)
  overlay,      // optional: drawn on top of the sticker image (food machine)
  interactive = false, // tap = use it, no handles; double-click = select (handles) to resize/rotate
  justPut = false,     // someone has just put it here (not a ready-made desk): sparkles
  glow = false,        // soft teal pulse until it has been tapped once
  lit = false,         // light switched on: show the "lights on" layer
  tag,                 // optional { title, text }: shown while selected (a plant you grew)
  seed = 0,            // any number, so two of the same sticker don't move in step
  hearts = 0,          // goes up with every tap on a pet: hearts
  litSrc,              // the sticker's "lights on" layer (only its lights, brighter, same colours)
}) => {
  const touch = useTouch();
  const drag = useDragProps(isSelected, isAttached);
  const [flippedX, setFlippedX] = useState(initFlippedX);
  const [flippedY, setFlippedY] = useState(initFlippedY);
  const [rotation, setRotation] = useState(initRotation);

  const [isBouncing, setIsBouncing] = useState(false);
  const prevFocusRef = React.useRef(focusActive);
  React.useEffect(() => {
    if (focusActive && !prevFocusRef.current) {
      setIsBouncing(true);
      const t = setTimeout(() => setIsBouncing(false), bounceDelay + 500);
      prevFocusRef.current = focusActive;
      return () => clearTimeout(t);
    }
    prevFocusRef.current = focusActive;
  }, [focusActive]);

  // A phone has a Flip button in the row at the bottom (DeskShell) instead of the little arrows.
  const flipRef = React.useRef(null);
  React.useEffect(() => {
    flipRef.current = () => { const next = !flippedX; setFlippedX(next); onTransformChange?.({ flippedX: next, flippedY, rotation }); };
  });
  React.useEffect(() => {
    if (!touch || !isSelected || isBackdrop) return;
    const flip = () => flipRef.current();
    window.addEventListener('cozydesk-flip', flip);
    return () => window.removeEventListener('cozydesk-flip', flip);
  }, [touch, isSelected, isBackdrop]);

  // Live rotation, readable at gesture-end. The state variable is frozen inside
  // handleRotate's closure, so onUp must read the latest angle from this ref.
  const rotationRef = React.useRef(initRotation);
  const draggedRef = React.useRef(false);   // true if the last press moved the sticker (then it's not a tap)
  const dragStartRef = React.useRef({ x: 0, y: 0 });

  // Make the sticker's box match its picture's true shape so the handles hug the
  // art and overlapping stickers stop stealing each other's clicks. Display-only:
  // it never changes how sizes are saved. Backdrops (corkboard) are left as-is.
  const [imgAspect, setImgAspect] = useState(null);
  const boxHeight = (!isBackdrop && imgAspect) ? width / imgAspect : height;

  const handleRotate = (e) => {
    e.stopPropagation();
    e.preventDefault();
    const rect = e.currentTarget.parentElement.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
    const startRot = rotation;
    const onMove = (ev) => {
      const angle = Math.atan2(ev.clientY - cy, ev.clientX - cx) * (180 / Math.PI);
      const next = startRot + (angle - startAngle);
      rotationRef.current = next;
      setRotation(next);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      onTransformChange?.({ flippedX, flippedY, rotation: rotationRef.current });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  // Small quiet movement (utils/motion.js). Not while it is turned upside down. A view or steam goes on while it is
  // selected or dragged; swaying and breathing wait, the handles would come loose.
  const motion = useMotion();
  const what = motion ? aliveOf(alt) : undefined;
  const alive = isSelected && (what?.sway || what?.breathe) ? undefined : what;
  const [fresh] = useState(() => Math.abs(Date.now() - seed) < 3000); // its id is the moment it was put on the desk
  const upright = !flippedY && Math.abs(((rotation % 360) + 540) % 360 - 180) < 25;

  const zIndex = layer != null
    ? layer
    : isBackdrop
      ? 2
      : 5;

  return (
    <Rnd
      size={{ width, height: boxHeight }}
      position={{ x, y }}
      bounds={undefined}
      lockAspectRatio={true}
      disableDragging={isAttached}
      {...drag}
      enableResizing={isSelected && !isAttached ? {
        top: false, right: false, bottom: false, left: false,
        topRight: true, bottomRight: true, bottomLeft: true, topLeft: true,
      } : false}
      resizeHandleClasses={{
        topLeft: "sticker-corner-handle nwse c-tl",
        topRight: "sticker-corner-handle nesw c-tr",
        bottomLeft: "sticker-corner-handle nesw c-bl",
        bottomRight: "sticker-corner-handle nwse c-br",
      }}
      style={{ zIndex, border: "none", boxShadow: "none", borderRadius: "8px", ...(interactive ? { cursor: "pointer" } : {}) }}
      onClick={(e) => {
        e.stopPropagation();
        if (!interactive || touch) onSelect(); // a finger has no double-click: one tap uses it AND selects it
        if (!draggedRef.current) onTap?.();
      }}
      onDoubleClick={interactive ? (e) => { e.stopPropagation(); onSelect(); } : undefined}
      onDragStart={(e, d) => { draggedRef.current = false; dragStartRef.current = { x: d.x, y: d.y }; if (!interactive) onSelect(); }}
      onDrag={(e, d) => {
        // A real click wiggles a pixel or two — only a move of 5px+ counts as a drag (not a tap).
        if (Math.abs(d.x - dragStartRef.current.x) + Math.abs(d.y - dragStartRef.current.y) > 5) draggedRef.current = true;
        if (onDragMove) onDragMove({ x: d.x, y: d.y });
      }}
      onDragStop={(e, d) => {
        onUpdate({ x: d.x, y: d.y, width, height });
      }}
      onResize={(e, direction, ref, delta, position) => {
        if (onResizeMove) onResizeMove({ x: position.x, y: position.y, width: ref.offsetWidth, height: ref.offsetHeight });
      }}
      onResizeStop={(e, direction, ref, delta, position) => {
        onUpdate({ x: position.x, y: position.y, width: ref.offsetWidth, height: ref.offsetHeight });
      }}
    >
      <div
        className={isBouncing ? "sticker-settle" : undefined}
        style={{
          width: "100%",
          height: "100%",
          animationDelay: `${bounceDelay}ms`,
        }}
      >
      <div
        onContextMenu={onContextMenu}
        style={{
        width: "100%",
        height: "100%",
        position: "relative",
        transform: isBackdrop ? "none" : `rotate(${rotation}deg)`,
        animation: glow && !lit ? "sticker-live-glow 1.8s ease-in-out infinite" : undefined,
      }}>
        {glow && (
          <style>{`@keyframes sticker-live-glow {
            0%, 100% { filter: drop-shadow(0 0 0 rgba(111,243,234,0)); }
            50%      { filter: drop-shadow(0 0 14px rgba(111,243,234,0.95)); }
          }`}</style>
        )}
        <div className={alive?.sway && upright ? "al-sway" : alive?.breathe && upright ? "al-breathe" : undefined} style={{ position: "relative", width: "100%", height: "100%", "--al-deg": `${alive?.sway || 0}deg`, animationDelay: alive ? `${-(seed % 7)}s` : undefined }}>
        <img
          src={src}
          alt={alt}
          onLoad={(e) => {
            const w = e.currentTarget.naturalWidth;
            const h = e.currentTarget.naturalHeight;
            if (w && h) setImgAspect(w / h);
          }}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
            transform: `scaleX(${flippedX ? -1 : 1}) scaleY(${flippedY ? -1 : 1})`,
            pointerEvents: "none",
            filter: isBackdrop
              ? "drop-shadow(0 8px 28px rgba(0,0,0,0.25))"
              : "drop-shadow(0 4px 12px rgba(0,0,0,0.2))",
            borderRadius: isBackdrop ? "12px" : "8px",
            border: "none",
          }}
        />
        {litSrc && (
          <img
            src={litSrc}
            alt=""
            aria-hidden
            style={{
              position: "absolute", inset: 0, width: "100%", height: "100%",
              objectFit: "contain",
              transform: `scaleX(${flippedX ? -1 : 1}) scaleY(${flippedY ? -1 : 1})`,
              pointerEvents: "none",
              opacity: lit ? 1 : 0,
              transition: "opacity 0.35s ease",
            }}
          />
        )}
        <Lamp src={litSrc || src} name={alt} lit={lit} flip={`scaleX(${flippedX ? -1 : 1}) scaleY(${flippedY ? -1 : 1})`} />
        {alive && upright && <div style={{ position: "absolute", inset: 0, transform: flippedX ? "scaleX(-1)" : undefined, pointerEvents: "none" }}><Alive what={alive} seed={seed} name={alt} fresh={fresh} /></div>}
        {fresh && motion && justPut && <Sparkles />}
        </div>
        {hearts > 0 && <div style={{ position: "absolute", inset: 0, transform: `rotate(${-rotation}deg)`, pointerEvents: "none" }}><Hearts name={alt} tick={hearts} /></div>}
        {overlay}

        {isSelected && (
          <>
            {/* Delete */}
            <button
              className="delete-btn"
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              style={{ top: "4px", right: "4px" }}
            >
              ✕
            </button>

            {!isBackdrop && (
              <>
                {/* ── Rotate handle (above top center) ── */}
                <div
                  className="rotate-handle nodrag"
                  style={{
                    ...handleDot,
                    width: "14px",
                    height: "14px",
                    top: "-24px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    cursor: "grab",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "9px",
                  }}
                  onPointerDown={handleRotate}
                >
                  ↻
                </div>

                {/* ── Flip horizontal (left edge) ── */}
                <button
                  className="flip-handle nodrag"
                  style={{
                    ...flipBtn,
                    left: "-22px",
                    top: "50%",
                    transform: "translateY(-50%)",
                  }}
                  onClick={(e) => { e.stopPropagation(); const next = !flippedX; setFlippedX(next); onTransformChange?.({ flippedX: next, flippedY, rotation }); }}
                >
                  ⇋
                </button>

                {/* ── Flip horizontal (right edge) ── */}
                <button
                  className="flip-handle nodrag"
                  style={{
                    ...flipBtn,
                    right: "-22px",
                    top: "50%",
                    transform: "translateY(-50%)",
                  }}
                  onClick={(e) => { e.stopPropagation(); const next = !flippedX; setFlippedX(next); onTransformChange?.({ flippedX: next, flippedY, rotation }); }}
                >
                  ⇋
                </button>

                {/* ── Flip vertical (top edge) ── */}
                <button
                  className="flip-handle nodrag"
                  style={{
                    ...flipBtn,
                    top: "-22px",
                    left: "calc(50% + 16px)",
                    transform: "translateX(-50%)",
                  }}
                  onClick={(e) => { e.stopPropagation(); const next = !flippedY; setFlippedY(next); onTransformChange?.({ flippedX, flippedY: next, rotation }); }}
                >
                  ⇅
                </button>

                {/* ── Flip vertical (bottom edge) ── */}
                <button
                  className="flip-handle nodrag"
                  style={{
                    ...flipBtn,
                    bottom: "-22px",
                    left: "50%",
                    transform: "translateX(-50%)",
                  }}
                  onClick={(e) => { e.stopPropagation(); const next = !flippedY; setFlippedY(next); onTransformChange?.({ flippedX, flippedY: next, rotation }); }}
                >
                  ⇅
                </button>
              </>
            )}
          </>
        )}
      </div>
      </div>
      {tag && isSelected && <div className={y < 110 ? "st-tag st-tag-low" : "st-tag"}>{tag.title}<small>{tag.text}</small></div>}
    </Rnd>
  );
};

export default Sticker;
