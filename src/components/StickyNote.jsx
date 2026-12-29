import React, { useState, useEffect, useRef } from "react";
import { Rnd } from "react-rnd";
import defaultNoteImg from "../assets/stickynotes/stickynotecozyyellow.png";
import { useTheme } from "../themes/ThemeContext";
import { useDragProps } from '../utils/deskView';
import { forScreen } from '../utils/lightArt';
import { soundManager } from '../utils/soundManager';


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

const StickyNote = ({
  x, y, width, height,
  src = defaultNoteImg,
  pinned = false,
  isAttached = false,
  initialText = "",
  initialRotation = 0,
  isSelected,
  onSelect,
  onUpdate,
  onDelete,
  layer,
  onContextMenu,
}) => {
  const drag = useDragProps(isSelected, isAttached);
  const { themeStickyNotes, themeName, theme } = useTheme();
  const stickyNoteAssets = themeStickyNotes.filter(a => !a.name.includes('todo'));
  const [text, setText] = useState(initialText);
  const [rotation, setRotation] = useState(initialRotation);
  const rotationRef = useRef(initialRotation);
  const [fontFamily, setFontFamily] = useState(theme.defaultNoteFont || "'Nunito', sans-serif");
  const [fontSizeRatio, setFontSizeRatio] = useState(0.055);
  const [isHovered, setIsHovered] = useState(false);
  const [isPinned, setIsPinned] = useState(pinned);
  const contentRef = useRef(null);

  useEffect(() => {
    if (contentRef.current && contentRef.current.innerText !== initialText) {
      contentRef.current.innerText = initialText;
      setText(initialText);
    }
  }, [initialText]);

  // Keep local pin state in sync when changed externally (e.g. right-click "Unpin")
  useEffect(() => { setIsPinned(pinned); }, [pinned]);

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
      onUpdate({ rotation: rotationRef.current });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const handleBlur = () => {
    if (!contentRef.current) return;
    const currentText = contentRef.current.innerText;
    onUpdate({ text: currentText });
  };

  return (
    <Rnd
      size={{ width, height }}
      position={{ x, y }}
      bounds="parent"
      cancel=".nodrag"
      lockAspectRatio={true}
      disableDragging={isAttached}
      {...drag}
      enableResizing={isSelected && !isAttached ? {
        top: true, right: true, bottom: true, left: true,
        topRight: true, bottomRight: true, bottomLeft: true, topLeft: true
      } : false}
      resizeHandleClasses={{
        topLeft: "sticker-corner-handle nwse c-tl",
        topRight: "sticker-corner-handle nesw c-tr",
        bottomLeft: "sticker-corner-handle nesw c-bl",
        bottomRight: "sticker-corner-handle nwse c-br",
      }}
      style={{
        zIndex: isPinned ? 450 : (layer != null ? layer : 5),
        borderRadius: "8px",
        border: "none",
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onDragStart={onSelect}
      onDragStop={(e, d) => {
        onUpdate({ x: d.x, y: d.y, width, height, text: contentRef.current?.innerText || text });
      }}
      onResizeStop={(e, direction, ref, delta, position) => {
        onUpdate({
          x: position.x,
          y: position.y,
          width: ref.offsetWidth,
          height: ref.offsetHeight,
          text: contentRef.current?.innerText || text
        });
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="sticky-note-wrapper"
    >
      <div
        onContextMenu={onContextMenu}
        style={{
        width: "100%",
        height: "100%",
        position: "relative",
        transform: `rotate(${rotation}deg)`,
        transition: isHovered && !isSelected ? "transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)" : "none",
      }}>
        <img
          src={forScreen(src || defaultNoteImg)}
          alt="Sticky Note"
          style={{
            width: "100%",
            height: "100%",
            position: "absolute",
            top: 0,
            left: 0,
            pointerEvents: "none",
            filter: isHovered ? "drop-shadow(0 4px 16px rgba(0,0,0,0.3)) brightness(1.05)" : "drop-shadow(0 4px 12px rgba(0,0,0,0.2))",
            transition: "filter 0.3s ease"
          }}
        />

        <div style={{
          position: "absolute",
          top: "-10px",
          left: "50%",
          transform: "translateX(-50%)",
          fontSize: "18px",
          cursor: "pointer",
          zIndex: 30,
          opacity: isPinned || isHovered ? 1 : 0,
          transition: "opacity 0.2s, transform 0.2s",
          textShadow: "0 2px 4px rgba(0,0,0,0.3)",
        }}
        onClick={(e) => {
          e.stopPropagation();
          setIsPinned(!isPinned);
          onUpdate({ x, y, width, height, pinned: !isPinned });
        }}
        title={isPinned ? "Unpin this note" : "Pin to keep it in front"}
        >
          {isPinned ? "📌" : "📍"}
        </div>

        <div
          ref={contentRef}
          contentEditable
          suppressContentEditableWarning={true}
          dir="ltr"
          data-placeholder="Write a note..."
          style={{
            position: "absolute",
            top: theme.stickyNoteTextArea?.top ?? '20%',
            left: theme.stickyNoteTextArea?.left ?? '19%',
            right: theme.stickyNoteTextArea?.right ?? '19%',
            bottom: theme.stickyNoteTextArea?.bottom ?? '22%',
            outline: "none",
            fontSize: `${Math.max(12, Math.min(24, width * fontSizeRatio))}px`,
            fontFamily: fontFamily,
            lineHeight: "1.5",
            color: "#3a2a1a",
            cursor: "text",
            overflow: "hidden",
            background: "transparent",
            boxShadow: "none",
            padding: "4px",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
          onPointerDownCapture={(e) => e.stopPropagation()}
          onInput={e => setText(e.currentTarget.innerText)}
          onBlur={handleBlur}
        />

        {isSelected && (
          <>
            <button
              className="delete-btn"
              onClick={(e) => {
                e.stopPropagation();
                soundManager.play('sfx_delete_whoosh');
                onDelete();
              }}
              style={{ top: "4px", right: "4px" }}
            >
              ✕
            </button>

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

            <div className="nodrag" style={{
              position: "absolute",
              top: "105%", // Adjusted slightly if needed
              left: "50%",
              transform: "translateX(-50%)",
              background: "rgba(255,255,255,0.95)",
              padding: "10px",
              borderRadius: "12px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              zIndex: 30,
              width: "200px",
              cursor: "default"
            }}>
              {/* Color Chooser Bar */}
              <div style={{ display: "flex", gap: "8px", justifyContent: "center", marginBottom: "4px" }}>
                {stickyNoteAssets.map((asset) => (
                  <button
                    key={asset.name}
                    onClick={() => {
                        // Persist current text when changing color
                        onUpdate({ src: asset.src, text: contentRef.current?.innerText || text });
                    }}
                    style={{
                      width: "24px",
                      height: "24px",
                      borderRadius: "50%",
                      border: src === asset.src ? "2px solid #666" : "1px solid #ddd",
                      background: asset.name.includes("yellow") ? "#ffed91" :
                                 asset.name.includes("pink") ? "#ffc6c6" :
                                 asset.name.includes("blue") ? "#97e1ff" :
                                 asset.name.includes("green") ? "#a9f7a9" : "#fff",
                      cursor: "pointer",
                      padding: 0,
                      boxShadow: src === asset.src ? "inset 0 0 4px rgba(0,0,0,0.2)" : "none"
                    }}
                    title={asset.name}
                  />
                ))}
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px", color: "#333", background: "#f9f9f9", padding: "4px", borderRadius: "6px" }}>
                <span>Size</span>
                <input type="range" min="0.04" max="0.1" step="0.005" value={fontSizeRatio} onChange={(e) => setFontSizeRatio(Number(e.target.value))} style={{ width: "60px", cursor: "pointer" }} />
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px", color: "#333", background: "#f9f9f9", padding: "4px", borderRadius: "6px" }}>
                <span>Font</span>
                <select value={fontFamily} onChange={(e) => setFontFamily(e.target.value)} style={{ width: "90px", border: "1px solid #ccc", borderRadius: "4px", padding: "2px", cursor: "pointer" }}>
                  <option value="'Caveat', cursive">Caveat</option>
                  <option value="'Indie Flower', cursive">Indie Flower</option>
                  <option value="'Shadows Into Light', cursive">Shadows Into Light</option>
                  <option value="'Permanent Marker', cursive">Permanent Marker</option>
                  <option value="'Fredoka', sans-serif">Fredoka</option>
                  <option value="'Nunito', sans-serif">Nunito</option>
                </select>
              </div>
            </div>
          </>
        )}
      </div>
    </Rnd>
  );
};

export default StickyNote;
