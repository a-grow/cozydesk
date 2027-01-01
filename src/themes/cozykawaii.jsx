// The desk for ALL worlds (the file name is old). The buttons around it live in components/shell/.
import React, { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef, lazy, Suspense } from "react";
import Sticker from "../components/Sticker";
import StickyNote from "../components/StickyNote";
import ReminderPaper from "../components/ReminderPaper";
import ClockSticker from "../components/ClockSticker";
import LofiClockSticker from "../components/LofiClockSticker";
import SteampunkClockSticker from "../components/SteampunkClockSticker";
import DigitalClockSticker from "../components/DigitalClockSticker";
import DeskShell from "../components/shell/DeskShell";
import Story from "../components/story/Story";
import Reminders from "../components/Reminders";
import CalendarSticker from "../components/CalendarSticker";
import ContextMenu from "../components/ContextMenu";
import Mugzy from "../components/Mugzy";
import FocusOverlay from "../components/FocusOverlay";
import DeskCards from "../components/DeskCards";
import DeskChoice from "../components/DeskChoice";
import SessionEnd, { GiftMoment } from "../components/session/SessionEnd";
import { count } from '../utils/visitCounter';
import { tourPending, onTourChange, takeHandlesTip } from "../utils/tourState";
import { onFocusChange } from "../utils/focusBus";
import { useTheme } from "./ThemeContext";
import { useDeskState } from "../hooks/useDeskState";
import { soundManager } from '../utils/soundManager';
import { mugzySay, fireTaskComplete } from '../utils/mugzyBus';
import { ambienceManager } from '../utils/ambienceManager';
import FoodGenerator from '../components/FoodGenerator';
import { healStickerSrc, healNoteSrc } from '../utils/assetHeal';
import { phoneArt, forScreen } from '../utils/lightArt';
import { DeskView, isTouchOnly, useDeskLayout } from '../utils/deskView';
import '../utils/stayAwake';
import { timerStore } from '../utils/timerStore';
import audioManager from '../utils/audioManager';
import Plant from '../components/garden/Plant';
import { findSpot } from '../utils/findSpot';
import { SHAPE } from '../utils/plantArt';
import { newsDue } from '../utils/news';
import { sayHello } from '../utils/mugzyTalk';
import { isRainy, tapOf } from '../utils/taps';
import { tagOf, useGarden } from '../utils/garden';
import { visiting } from '../utils/freePass';
import { firstDesk } from '../utils/titleScreen';

const Greenhouse = lazy(() => import('../components/garden/Greenhouse')); // its pictures load when you visit

// ─── Main component ───────────────────────────────────────────────────────────
export default function Cozykawaii() {
  const { theme, themeName, themeStickers, carryOverPending, resolveCarryOver, clearCarryOver, setTheme: rawSetTheme } = useTheme();

  // How the desk fits this screen (utils/deskView.js). On a computer this is simply the window size.
  const [folded, setFolded] = useState(false); // a phone: the panel at the bottom is folded down (not saved)
  const layout = useDeskLayout(folded);
  const dimensions = useMemo(() => ({ width: layout.width, height: layout.height, rail: layout.pan ? 0 : undefined }), [layout.width, layout.height, layout.pan]);
  const view = useMemo(() => ({ touch: layout.touch, scale: layout.scale }), [layout.touch, layout.scale]);
  const viewRef = useRef(null);   // the part of the screen that shows the desk
  const deskRef = useRef(null);   // the desk itself

  // Folding the panel makes the desk bigger or smaller. Keep looking at the same spot.
  const middleRef = useRef(null);
  const fold = (on) => {
    const v = viewRef.current;
    if (v) middleRef.current = (v.scrollLeft + v.clientWidth / 2) / v.scrollWidth;
    setFolded(on);
  };
  useLayoutEffect(() => {
    const v = viewRef.current;
    if (v && middleRef.current !== null) v.scrollLeft = middleRef.current * v.scrollWidth - v.clientWidth / 2;
    middleRef.current = null;
  }, [layout.scale]);

  // The songs follow the world (this used to live inside the sidebar's music player).
  useEffect(() => { audioManager.switchTheme(themeName); }, [themeName]);

  useEffect(() => {
    const off = onFocusChange(setFocusActive);
    return () => off();
  }, []);



  // UI-only state (not persisted with desk items)
  const [selectedId, setSelectedId]       = useState(null);
  const [panel, setPanel]                 = useState(null); // the open panel: stickers, notes, music or settings
  const [contextMenu, setContextMenu]     = useState(null); // { x, y, itemType, itemId }
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [carryRemember, setCarryRemember] = useState(false);
  const [focusActive, setFocusActive] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(!!document.fullscreenElement);
  const [touring, setTouring] = useState(tourPending);
  const [isNew] = useState(tourPending); // came in through the welcome screen and has not met Mugzy yet
  useEffect(() => onTourChange(() => setTouring(tourPending())), []);
  const clearSelection = useCallback(() => setSelectedId(null), []);
  // First sticker clicked after the tour: Mugzy explains the little handles (once, ever).
  useEffect(() => {
    if (selectedId?.type !== 'sticker' || !takeHandlesTip()) return;
    const words = isTouchOnly() ? "Drag it anywhere you like! Pull a corner to resize, or use the top dot to spin." // a finger gets no flip arrows
      : "See the little dots? Pull a corner to resize, use the top one to spin, and the arrows to flip.";
    setTimeout(() => mugzySay(words), 500);
  }, [selectedId]);

  // Keep the button icon in sync with the browser's real fullscreen state.
  // Sync immediately on mount too (not just on change events) so a world-switch
  // remount can't leave the icon showing a stale state — the same "don't trust
  // the mount-time snapshot" trap as INITIAL_EXISTING_USER.
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    onFsChange();
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Fullscreen can ONLY be triggered by a user gesture (browser rule). Guarded
  // so a Safari/Firefox rejection fails silently instead of crashing the app.
  const toggleFullscreen = useCallback(() => {
    soundManager.play('sfx_click_button');
    try {
      if (!document.fullscreenElement) {
        const el = document.documentElement;
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (req) { const p = req.call(el); if (p && p.catch) p.catch(() => {}); }
      } else {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) { const p = exit.call(document); if (p && p.catch) p.catch(() => {}); }
      }
    } catch (_) { /* fullscreen unsupported/blocked — ignore */ }
  }, []);
  const [calendarShared, setCalendarShared] = useState(() => localStorage.getItem('cozydesk_calendar_shared') === 'on');
  const [calHintDismissed, setCalHintDismissed] = useState(false);
  const [clearAlsoCalendar, setClearAlsoCalendar] = useState(false);

  // Keep the Settings toggle's On/Off label correct each time the panel opens
  useEffect(() => {
    if (panel === 'settings') {
      setCalendarShared(localStorage.getItem('cozydesk_calendar_shared') === 'on');
    }
  }, [panel]);

  // Reset the "drag a calendar" hint dismissal whenever the theme changes
  useEffect(() => {
    setCalHintDismissed(false);
  }, [themeName]);

  // All desk state + operations
  const desk = useDeskState({ dimensions, themeName });

  // Wrap setTheme to pass the current themeName so ThemeContext reads the right localStorage key
  const setTheme = useCallback((name) => {
    rawSetTheme(name, null, themeName);
  }, [rawSetTheme, themeName]);

  // After theme switch resolves, merge or clear the carry-over snapshot
  const prevCarryRef = useRef(null);
  useEffect(() => {
    if (!carryOverPending) return;
    if (carryOverPending.confirmed === null) return; // waiting for user input
    if (prevCarryRef.current === carryOverPending) return;
    prevCarryRef.current = carryOverPending;
    if (carryOverPending.confirmed === true) {
      const t = setTimeout(() => {
        desk.enableCalendarSharing();
        clearCarryOver();
      }, 100);
      return () => clearTimeout(t);
    } else {
      // confirmed === false — no carry, just clear
      clearCarryOver();
    }
  }, [carryOverPending]);

  // Mugzy says hello once a day.
  useEffect(() => (desk.mounted && !touring && !desk.choosing && !newsDue() ? sayHello(!isNew) : undefined), [desk.mounted, touring, desk.choosing]); // eslint-disable-line react-hooks/exhaustive-deps

  // Clocks, calendars and papers live in Notes, not between the stickers.
  const availableStickers = themeStickers.filter((s) => !/clock|calendar|todo|stickynote/.test(s.name));

  const [talking, setTalking] = useState(false); // Mugzy's talking box is open

  // Start Focus puts open panels away, so you see your desk.
  useEffect(() => { if (focusActive) setPanel(null); }, [focusActive]);

  // The starter to-do list ticks "Press Start Focus" by itself.
  useEffect(() => {
    if (!focusActive) return;
    const todo = desk.reminders.find((r) => !r.done && r.text === 'Press Start Focus');
    if (todo) { desk.toggleReminder(todo.id); fireTaskComplete(); }
  }, [focusActive]); // eslint-disable-line react-hooks/exhaustive-deps

  // Decorated or empty: asked once in every world. Decorated things hop in one after the other.
  const [movingIn, setMovingIn] = useState(false);
  const chooseDesk = (decorated, stands = false) => { // stands = they saw this desk on the title screen: nothing hops, it is simply there
    if (isNew && touring) count(decorated ? 'app-start-decorated' : 'app-start-empty', decorated ? 'App: started with a decorated desk' : 'App: started with an empty desk');
    desk.chooseDesk(decorated);
    if (!decorated && !stands) return;
    setMovingIn(stands ? 'stands' : true);
    setTimeout(() => setMovingIn(false), stands ? 1500 : 1900);
  };

  // With a free pass there is no question: they came to see the decorated room.
  const guest = desk.choosing && visiting() === themeName;
  useEffect(() => { if (guest) chooseDesk(true); }, [guest]); // eslint-disable-line react-hooks/exhaustive-deps
  // Came in through the title screen: they chose there.
  useEffect(() => {
    if (!desk.choosing || !firstDesk.is) return;
    const is = firstDesk.is;
    firstDesk.is = null;
    chooseDesk(is === 'decorated', true);
  }, [desk.choosing]); // eslint-disable-line react-hooks/exhaustive-deps
  const [moment, setMoment] = useState(false); // the big card after a session is open

  // Someone puts a new thing on the desk: it sparkles when it is alive, and a rainy window starts to rain, with its sound.
  const [putAt, setPutAt] = useState(Infinity);
  const onPut = (data) => {
    setPutAt((t) => Math.min(t, Date.now() - 50));
    if (!isRainy(data?.name)) return;
    if (soundManager.enabled) setTimeout(() => ambienceManager.rain(true), 60); // after the desk knows about the window
    if (localStorage.getItem('cozydesk_tip_rain') === 'seen') return;
    localStorage.setItem('cozydesk_tip_rain', 'seen');
    setTimeout(() => mugzySay(`Listen, it's raining! ${isTouchOnly() ? 'Tap' : 'Click'} the window to turn the rain sound on or off.`), 1400);
  };

  const addedAt = useRef(0);
  const addToDesk = (data) => {
    onPut(data);
    const v = viewRef.current;
    if (layout.pan) { // the open panel would cover the new thing: put it away, and the thing is ready to be dragged
      addedAt.current = Date.now();
      setPanel(null);
    }
    desk.handleDeskAdd(data, layout.pan && v ? (v.scrollLeft + v.clientWidth / 2) / (layout.width * layout.scale) - 0.055 : undefined);
  };
  useEffect(() => {
    if (!addedAt.current) return;
    const lists = { sticker: desk.stickers, note: desk.notes, paper: desk.papers, calendar: desk.calendars, clock: desk.clocks };
    for (const [type, list] of Object.entries(lists)) {
      const item = list.find((i) => i.id >= addedAt.current);
      if (item) { setSelectedId({ type, id: item.id }); break; }
    }
    addedAt.current = 0;
  }, [desk.stickers, desk.notes, desk.papers, desk.calendars, desk.clocks]);

  // The greenhouse, and putting a plant from it on this desk.
  const [greenhouse, setGreenhouse] = useState(false);
  const garden = useGarden();
  const openGreenhouse = () => { soundManager.play('sfx_click_button'); mugzySay(null); setPanel(null); setSelectedId(null); setGreenhouse(true); };
  // The first time there is a plant, Mugzy shows that it can stand on the desk. Not for people who already did that.
  const [guide, setGuide] = useState(() => { try { return localStorage.getItem('cozydesk_tip_place') !== 'seen'; } catch { return false; } });
  const guided = () => { setGuide(false); try { localStorage.setItem('cozydesk_tip_place', 'seen'); } catch { /* storage blocked */ } };
  const hasPlant = desk.stickers.some((s) => s.name?.startsWith('plant-'));
  useEffect(() => { if (guide && hasPlant) guided(); }, [guide, hasPlant]);
  const [giftCard, setGiftCard] = useState(false); // the big card of the plant Mugzy gives in the tour
  const placePlant = (plant, inTour) => { // in the tour Mugzy is talking already
    if (guide && !inTour) setTimeout(() => mugzySay('There it is! Drag it anywhere you like.', 'wave'), 900);
    guided();
    const spot = findSpot(desk, dimensions, SHAPE, inTour ? 0.08 : 0.1); // the gift is a bit smaller: the decorated desk is full
    desk.addStickerAtPosition(plant, spot.x, spot.y, spot);
    setGreenhouse(false);
    const v = viewRef.current; // a phone slides to where it stands
    if (layout.pan && v) setTimeout(() => v.scrollTo({ left: (spot.x + spot.w / 2) * layout.width * layout.scale - v.clientWidth / 2, behavior: 'smooth' }), 250);
  };

  // Held upright a phone shows a part of the desk. Right after the tour Mugzy tells how to see all of it. Phones only, not tablets.
  const toured = useRef(touring);
  const sidewaysTip = useRef(false);
  useEffect(() => {
    const done = toured.current && !touring;
    toured.current = touring;
    if (!done || !layout.pan || layout.side || Math.min(window.innerWidth, window.innerHeight) >= 600) return;
    const t = setTimeout(() => {
      if (timerStore.getState().isRunning) return;
      sidewaysTip.current = true;
      mugzySay('Psst! Turn your phone sideways to see your whole desk.', 'wave');
    }, 1200);
    return () => clearTimeout(t);
  }, [touring]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // they turned it: no need to keep saying it
    if (layout.side && sidewaysTip.current) { sidewaysTip.current = false; mugzySay(null); }
  }, [layout.side]);

  // A phone shows a part of the desk. Start in the middle, with a small slide so people see there is more.
  useEffect(() => {
    const v = viewRef.current;
    if (!layout.pan || !desk.mounted || !v) return;
    const middle = (layout.width * layout.scale - v.clientWidth) / 2;
    v.scrollLeft = middle * 0.45;
    const t = setTimeout(() => v.scrollTo({ left: middle, behavior: 'smooth' }), 700);
    return () => clearTimeout(t);
  }, [layout.pan, layout.side, desk.mounted, themeName]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── World sounds & smart stickers (from world.js config) ──────────
  // Ambience loop for the current world (none = silence). Tap sounds and the food
  // machine are per sticker name. Food machine state is NOT saved (component only).
  useEffect(() => { ambienceManager.setWorld(theme.ambience); }, [theme]);
  const rainy = desk.stickers.some((s) => isRainy(s.name));
  useEffect(() => { ambienceManager.setWindow(rainy); }, [rainy, themeName]);
  const [genTicks, setGenTicks] = useState({});
  const isInteractive = (name) => !!(theme.stickerSounds?.[name] || theme.foodGenerators?.[name] || theme.lightToggles?.[name] || tapOf(name));
  const [pets, setPets] = useState({});      // sticker id → how often it was petted (not saved)
  const [litIds, setLitIds] = useState({});   // sticker id → light switched on (not saved)
  // Interactive sticker names already tapped once (they stop glowing). Saved as a small list.
  const [tappedNames, setTappedNames] = useState(() => {
    try { return JSON.parse(localStorage.getItem('cozydesk_tapped_interactive') || '[]'); } catch { return []; }
  });
  // First time an interactive sticker is on the desk, Mugzy explains (once, ever).
  const hasInteractiveOnDesk = desk.stickers.some((s) => isInteractive(s.name));
  useEffect(() => {
    if (!hasInteractiveOnDesk || touring || talking || moment || greenhouse || localStorage.getItem('cozydesk_tip_interactive') === 'seen') return;
    // The ready-made desks have such stickers from the first minute: he waits until the tour is over and nobody is focusing.
    const t = setTimeout(() => {
      if (timerStore.getState().isRunning) return;
      localStorage.setItem('cozydesk_tip_interactive', 'seen');
      mugzySay(isTouchOnly() ? 'Psst… anything glowing is alive. Tap it!' : 'Psst… anything glowing is alive. Click it! (Double-click one to resize it.)');
    }, isNew ? 9000 : 1500);
    return () => clearTimeout(t);
  }, [hasInteractiveOnDesk, touring, talking, moment, greenhouse]); // eslint-disable-line react-hooks/exhaustive-deps
  const onStickerTap = (sticker) => {
    if (isInteractive(sticker.name) && !tappedNames.includes(sticker.name)) {
      const next = [...tappedNames, sticker.name];
      setTappedNames(next);
      try { localStorage.setItem('cozydesk_tapped_interactive', JSON.stringify(next)); } catch { /* ignore */ }
    }
    const snd = theme.stickerSounds?.[sticker.name];
    if (snd) soundManager.playUrl(snd);
    const tap = tapOf(sticker.name);
    if (tap?.rain) ambienceManager.rain(!ambienceManager.raining);
    if (tap) soundManager.play(tap.pet ? 'sfx_place_note' : 'sfx_click_button');
    if (tap?.music) { if (audioManager.isPlaying) { audioManager.pause(); return; } audioManager.play(); }
    if (tap?.pet || tap?.music || (tap?.rain && ambienceManager.raining)) setPets((p) => ({ ...p, [sticker.id]: (p[sticker.id] || 0) + 1 }));
    if (theme.lightToggles?.[sticker.name] || tap?.lights) {
      setLitIds((l) => ({ ...l, [sticker.id]: !l[sticker.id] }));
    }
    if (theme.foodGenerators?.[sticker.name]) {
      setGenTicks((t) => ({ ...t, [sticker.id]: (t[sticker.id] || 0) + 1 }));
    }
  };
  const stickerOverlay = (sticker) => {
    const g = theme.foodGenerators?.[sticker.name];
    return g ? <FoodGenerator tick={genTicks[sticker.id] || 0} foods={g.foods} area={g.area} beam={g.beam} /> : null;
  };

  // ─── Keyboard shortcuts ────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault(); desk.handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault(); desk.handleRedo();
      } else if (e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'y') {
        e.preventDefault(); desk.handleRedo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [desk.handleUndo, desk.handleRedo]);

  // ─── Layer management ──────────────────────────────────────────────
  const handleContextMenu = useCallback((e, itemType, itemId) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY, itemType, itemId });
  }, []);

  const getAllItems = () => [
    ...desk.notes.map(n    => ({ ...n, _type: 'note'     })),
    ...desk.stickers.map(s => ({ ...s, _type: 'sticker'  })),
    ...desk.papers.map(p   => ({ ...p, _type: 'paper'    })),
    ...desk.calendars.map(c => ({ ...c, _type: 'calendar' })),
    ...desk.clocks.map(c   => ({ ...c, _type: 'clock'    })),
    ...(desk.remindersVisible ? [{ id: 'reminders-widget', layer: desk.remindersLayer, _type: 'reminders' }] : []),
  ];

  const handleLayerAction = useCallback((action, target = contextMenu) => {
    if (!target) return;
    const { itemType, itemId } = target;

    if (action === 'unpin') {
      if (itemType === 'note') desk.updateNote(itemId, { pinned: false });
      return;
    }

    if (action === 'detach') {
      if (itemType === 'sticker') desk.detachSticker(itemId);
      else if (itemType === 'note') desk.detachNote(itemId);
      return;
    }

    if (action === 'attach') {
      if (itemType !== 'sticker' && itemType !== 'note') return;

      // Resolve the child's geometry as ratios (notes store w in px and are square)
      let child;
      if (itemType === 'sticker') {
        const s = desk.stickers.find(s => s.id === itemId);
        if (!s) return;
        child = { xRatio: s.xRatio, yRatio: s.yRatio, wRatio: s.wRatio, hRatio: s.hRatio, layer: s.layer ?? 0 };
      } else {
        const n = desk.notes.find(n => n.id === itemId);
        if (!n) return;
        child = {
          xRatio: n.xRatio, yRatio: n.yRatio,
          wRatio: n.w != null ? n.w / dimensions.width  : n.wRatio,
          hRatio: n.w != null ? n.w / dimensions.height : n.hRatio,
          layer: n.layer ?? 0,
        };
      }

      const cx = child.xRatio + child.wRatio / 2;
      const cy = child.yRatio + child.hRatio / 2;
      const childLayer = child.layer;
      const candidates = [
        ...desk.notes.filter(n => !(itemType === 'note' && n.id === itemId)).map(n => ({
          ...n, _type: 'note',
          wRatio: n.w != null ? n.w / dimensions.width  : n.wRatio,
          hRatio: n.w != null ? n.w / dimensions.height : n.hRatio,
        })),
        ...desk.stickers.filter(s => !(itemType === 'sticker' && s.id === itemId)).map(s => ({ ...s, _type: 'sticker' })),
        ...desk.papers.map(p   => ({ ...p, _type: 'paper'   })),
      ].filter(item =>
        item.wRatio != null && item.hRatio != null &&
        (item.layer ?? 0) < childLayer &&
        cx >= item.xRatio && cx <= item.xRatio + item.wRatio &&
        cy >= item.yRatio && cy <= item.yRatio + item.hRatio
      );
      if (candidates.length === 0) return;
      candidates.sort((a, b) => (b.layer ?? 0) - (a.layer ?? 0));
      const parent = candidates[0];
      const attachRelative = {
        relX: parent.wRatio > 0 ? (child.xRatio - parent.xRatio) / parent.wRatio : 0,
        relY: parent.hRatio > 0 ? (child.yRatio - parent.yRatio) / parent.hRatio : 0,
        relW: parent.wRatio > 0 ? child.wRatio / parent.wRatio : 1,
        relH: parent.hRatio > 0 ? child.hRatio / parent.hRatio : 1,
      };
      const attachFn = itemType === 'sticker' ? desk.attachSticker : desk.attachNote;
      attachFn(
        itemId, parent._type, parent.id,
        child.xRatio - parent.xRatio,
        child.yRatio - parent.yRatio,
        attachRelative,
      );
      return;
    }

    const allItems = getAllItems();
    const withLayers = allItems.map((item, i) => ({ ...item, layer: item.layer != null ? item.layer : i }));

    // Move Forward / Backward: swap with the immediate neighbor in the stack.
    // (A fixed nudge fails when layer numbers have gaps; swapping always crosses exactly one item.)
    if (action === 'moveForward' || action === 'moveBackward') {
      const ordered = [...withLayers].sort((a, b) => a.layer - b.layer); // back → front
      const idx = ordered.findIndex(it => it._type === itemType && it.id === itemId);
      if (idx === -1) return;
      const clicked = ordered[idx];

      // Bounding box in ratio space. Clocks/calendars/reminders don't store a size
      // here, so bbox returns null and they're treated as "always overlapping" —
      // you can still cross them, it may just cost an extra click.
      const bbox = (it) => {
        switch (it._type) {
          case 'note':    return { x: it.xRatio, y: it.yRatio, w: (it.w ?? 0) / dimensions.width, h: (it.w ?? 0) / dimensions.height };
          case 'sticker': return { x: it.xRatio, y: it.yRatio, w: it.wRatio ?? 0, h: it.hRatio ?? 0 };
          case 'paper': {
            const w = it.w != null ? it.w / dimensions.width  : (it.wRatio ?? 0);
            const h = it.h != null ? it.h / dimensions.height : (it.hRatio ?? 0);
            return { x: it.xRatio, y: it.yRatio, w, h };
          }
          default: return null;
        }
      };
      const overlaps = (a, b) => {
        const A = bbox(a), B = bbox(b);
        if (!A || !B) return true; // unknown size → assume overlap (safe)
        return A.x < B.x + B.w && A.x + A.w > B.x && A.y < B.y + B.h && A.y + A.h > B.y;
      };

      // Re-seat the clicked item just past the nearest item it ACTUALLY overlaps,
      // skipping non-overlapping items so every click makes a visible change.
      if (action === 'moveBackward') {
        let j = -1;
        for (let i = idx - 1; i >= 0; i--) { if (overlaps(clicked, ordered[i])) { j = i; break; } }
        if (j === -1) return; // nothing it overlaps sits behind it
        ordered.splice(idx, 1);
        ordered.splice(j, 0, clicked);
      } else {
        let k = -1;
        for (let i = idx + 1; i < ordered.length; i++) { if (overlaps(clicked, ordered[i])) { k = i; break; } }
        if (k === -1) return; // nothing it overlaps sits in front of it
        ordered.splice(idx, 1);
        ordered.splice(k, 0, clicked);
      }
      const normalized = ordered.map((item, i) => ({ ...item, layer: i }));
      desk.applyNormalizedLayers(normalized);
      return;
    }

    // Bring to Front / Send to Back: jump past everything (these already worked).
    const updated = withLayers.map(item => {
      if (item._type !== itemType || item.id !== itemId) return item;
      const layers = withLayers.map(i => i.layer);
      switch (action) {
        case 'bringToFront': return { ...item, layer: Math.max(...layers) + 1 };
        case 'sendToBack':   return { ...item, layer: Math.min(...layers) - 1 };
        default: return item;
      }
    });
    const sorted     = [...updated].sort((a, b) => a.layer - b.layer);
    const normalized = sorted.map((item, i) => ({ ...item, layer: i }));
    desk.applyNormalizedLayers(normalized);
  }, [dimensions, contextMenu, desk.notes, desk.stickers, desk.papers, desk.calendars,
      desk.clocks, desk.remindersVisible, desk.remindersLayer, desk.applyNormalizedLayers,
      desk.attachSticker, desk.detachSticker, desk.attachNote, desk.detachNote, desk.updateNote]);

  // The first time in a visit Mugzy says what "In front" and "Behind" just did (only a touch screen has these buttons).
  const layersTold = useRef({});
  const explainLayer = (action) => {
    if (layersTold.current[action]) return;
    layersTold.current[action] = true;
    mugzySay(action === 'bringToFront' ? 'Now it sits on top of everything else.' : 'Now it sits behind everything else. Tap "In front" to bring it back.');
  };

  // The row of buttons for a selected thing on a touch screen.
  const selectedTarget = selectedId && (selectedId.type === 'reminders' ? null : { itemType: selectedId.type, itemId: selectedId.id });
  const deleteSelected = () => {
    const { type, id } = selectedId;
    ({ sticker: desk.removeSticker, note: desk.removeNote, paper: desk.removePaper, clock: desk.removeClock, calendar: desk.removeCalendar })[type]?.(id);
    setSelectedId(null);
  };

  // ─── Background ────────────────────────────────────────────────────
  // Each world supplies its own picture. A small copy shows first, so there is never a blank room;
  // the full picture then covers it (a phone keeps the small one). themeMode "desktop" = no picture.
  const getDesktopBackground = () => {
    if (desk.themeMode !== 'cozy') return {};
    const src = theme.background.match(/url\((.*)\)/)?.[1];
    if (!src) return { backgroundColor: theme.background };
    return {
      backgroundImage: layout.touch ? `url("${phoneArt(src)}")` : `url("${src}"), url("${phoneArt(src)}")`,
      backgroundColor: theme.themeColor,
    };
  };

  const hasCalendarEvents = Object.values(desk.calendarEvents).some(arr => Array.isArray(arr) && arr.length > 0);
  const showCalendarHint = hasCalendarEvents && desk.calendars.length === 0 && !calHintDismissed;

  if (!desk.mounted) return null;

  return (
    <DeskView.Provider value={view}>
    <div
      className={layout.touch ? 'cd-touch' : undefined}
      style={{ position: "fixed", inset: 0, overflow: "hidden", fontFamily: "'Nunito', sans-serif", '--cd-k': 1 / layout.scale }}
      onClick={() => { setSelectedId(null); setPanel(null); setContextMenu(null); }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        // Let go over the buttons or a panel = changed their mind.
        if (e.target.closest?.('.cd-ui')) { e.preventDefault(); return; }
        try { onPut(JSON.parse(e.dataTransfer.getData('application/json'))); } catch { /* not one of ours */ }
        desk.handleDeskDrop(e, deskRef.current);
      }}
    >
      <DeskShell
        layout={layout}
        desk={desk}
        stickers={availableStickers}
        panel={panel}
        setPanel={(p) => { setPanel(p); if (p) setSelectedId(null); }}
        onAdd={addToDesk}
        onSetTheme={setTheme}
        isFullscreen={isFullscreen}
        toggleFullscreen={toggleFullscreen}
        calendarShared={calendarShared}
        setCalendarShared={setCalendarShared}
        onClear={() => setShowClearConfirm(true)}
        selected={selectedTarget}
        onLayer={(action) => { handleLayerAction(action, selectedTarget); explainLayer(action); }}
        onDeleteSelected={deleteSelected}
        clearSelection={clearSelection}
        onGreenhouse={openGreenhouse}
        onFold={fold}
      />

      {/* ── One small card at a time: Safari warning, backup reminder or fullscreen tip ── */}
      <DeskCards
        calm={moment}
        touring={touring || talking || moment || desk.choosing || greenhouse || panel === 'settings'}
        itemCount={desk.stickers.length + desk.notes.length + desk.papers.length}
        goFullscreen={toggleFullscreen}
      />

      {/* ── "Drag a calendar" hint (events exist but no calendar on the desk) ── */}
      {showCalendarHint && (
        <div
          onClick={e => e.stopPropagation()}
          style={{
            position: "absolute", top: layout.pan ? "14px" : "98px", left: "50%", transform: "translateX(-50%)", width: "max-content",
            zIndex: 450, maxWidth: "min(360px, 88vw)", boxSizing: "border-box",
            background: "rgba(255,253,248,0.95)", backdropFilter: "blur(5px)",
            border: "1px solid rgba(224,212,200,0.7)", borderRadius: "14px",
            boxShadow: "0 6px 24px rgba(0,0,0,0.12)",
            padding: "12px 14px", display: "flex", alignItems: "center", gap: "10px",
            fontFamily: "'Nunito', sans-serif",
          }}
        >
          <span style={{ fontSize: "22px" }}>📅</span>
          <span style={{ color: "#4b3b2a", fontSize: "0.9rem", fontWeight: 600, lineHeight: 1.35 }}>
            You've got calendar events here! Open Notes and add a calendar to see them.
          </span>
          <button
            onClick={() => setCalHintDismissed(true)}
            aria-label="Dismiss"
            style={{
              border: "none", background: "transparent", cursor: "pointer",
              color: "#a07850", fontSize: "18px", lineHeight: 1, padding: "0 2px",
            }}
          >×</button>
        </div>
      )}

      {/* ── Carry-over popup ── */}
      {carryOverPending && carryOverPending.confirmed === null && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.4)", backdropFilter: "blur(4px)",
          display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10100,
        }}>
          <div
            style={{
              background: "white", padding: "24px", borderRadius: "16px",
              maxWidth: "320px", width: "90%", textAlign: "center",
              boxShadow: "0 10px 40px rgba(0,0,0,0.2)",
              fontFamily: "'Nunito', sans-serif",
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ fontSize: "44px", marginBottom: "8px" }}>📅</div>
            <h3 style={{ margin: "0 0 8px 0", color: "#4b3b2a", fontSize: "1.2rem", fontFamily: "'Nunito', sans-serif", fontWeight: 800 }}>
              One calendar everywhere?
            </h3>
            <p style={{ margin: "0 0 16px 0", color: "#6b5b4a", lineHeight: "1.5", fontSize: "0.88rem", fontFamily: "'Nunito', sans-serif" }}>
              Want your calendar events to show up in all your worlds?<br/>
              <span style={{ color: "#a07850", fontSize: "0.82rem" }}>You can change this anytime in Settings.</span>
            </p>
            <div style={{ display: "flex", gap: "10px", justifyContent: "center", marginBottom: "14px" }}>
              <button
                onClick={() => { resolveCarryOver(true, carryRemember); setCarryRemember(false); }}
                style={{ padding: "9px 20px", borderRadius: "10px", border: "none", background: "#d4a373", color: "white", fontWeight: "bold", cursor: "pointer", fontFamily: "'Nunito', sans-serif", fontSize: "0.9rem" }}
              >
                Yes, share
              </button>
              <button
                onClick={() => { resolveCarryOver(false, carryRemember); setCarryRemember(false); }}
                style={{ padding: "9px 20px", borderRadius: "10px", border: "none", background: "#eee", color: "#4b3b2a", fontWeight: "bold", cursor: "pointer", fontFamily: "'Nunito', sans-serif", fontSize: "0.9rem" }}
              >
                No, keep separate
              </button>
            </div>
            <label style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", cursor: "pointer", fontSize: "0.85rem", color: "#8b7b6a", fontFamily: "'Nunito', sans-serif" }}>
              <input
                type="checkbox"
                checked={carryRemember}
                onChange={e => setCarryRemember(e.target.checked)}
                style={{ width: "15px", height: "15px", cursor: "pointer" }}
              />
              Remember my choice
            </label>
          </div>
        </div>
      )}

      {/* ── Clear All confirmation modal ── */}
      {showClearConfirm && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.4)", backdropFilter: "blur(4px)",
          display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10100,
        }}>
          <div
            style={{
              background: "white", padding: "18px 20px", borderRadius: "16px",
              maxWidth: "300px", width: "90%", textAlign: "center",
              boxShadow: "0 10px 40px rgba(0,0,0,0.2)", animation: "modalFadeIn 0.3s ease-out",
              fontFamily: "'Nunito', sans-serif",
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ fontSize: "44px", marginBottom: "8px" }}>⚠️</div>
            <h3 style={{ margin: "0 0 8px 0", color: "#4b3b2a", fontSize: "1.2rem", fontFamily: "'Nunito', sans-serif", fontWeight: 800 }}>Are you sure?</h3>
            <p style={{ margin: "0 0 16px 0", color: "#6b5b4a", lineHeight: "1.4", fontSize: "0.88rem", fontFamily: "'Nunito', sans-serif" }}>
              {calendarShared
                ? "This clears everything on this desk."
                : "This clears your whole desk: stickers, notes, to-do list and calendar."}
            </p>
            {calendarShared && (
              <label style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", cursor: "pointer", fontSize: "0.85rem", color: "#8b7b6a", fontFamily: "'Nunito', sans-serif", marginBottom: "14px" }}>
                <input
                  type="checkbox"
                  checked={clearAlsoCalendar}
                  onChange={e => setClearAlsoCalendar(e.target.checked)}
                  style={{ width: "15px", height: "15px", cursor: "pointer" }}
                />
                Also erase the calendar you share across worlds
              </label>
            )}
            <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
              <button
                onClick={() => { soundManager.play('sfx_clear_screen'); desk.clearDesk({ clearCalendar: !calendarShared || clearAlsoCalendar }); setClearAlsoCalendar(false); setShowClearConfirm(false); setPanel(null); }}
                style={{ padding: "9px 20px", borderRadius: "10px", border: "none", background: "#ff7675", color: "white", fontWeight: "bold", cursor: "pointer", fontFamily: "'Nunito', sans-serif", fontSize: "0.9rem" }}
              >
                Yes, clear it
              </button>
              <button
                onClick={() => { setClearAlsoCalendar(false); setShowClearConfirm(false); }}
                style={{ padding: "9px 20px", borderRadius: "10px", border: "none", background: "#eee", color: "#4b3b2a", fontWeight: "bold", cursor: "pointer", fontFamily: "'Nunito', sans-serif", fontSize: "0.9rem" }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Storage full warning ── */}
      {desk.storageFull && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.4)", backdropFilter: "blur(4px)",
          display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10100,
        }}>
          <div
            style={{
              background: "white", padding: "18px 20px", borderRadius: "16px",
              maxWidth: "300px", width: "90%", textAlign: "center",
              boxShadow: "0 10px 40px rgba(0,0,0,0.2)",
              fontFamily: "'Nunito', sans-serif",
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ fontSize: "44px", marginBottom: "8px" }}>💾</div>
            <h3 style={{ margin: "0 0 8px 0", color: "#4b3b2a", fontSize: "1.2rem", fontFamily: "'Nunito', sans-serif", fontWeight: 800 }}>Storage is full</h3>
            <p style={{ margin: "0 0 16px 0", color: "#6b5b4a", lineHeight: "1.4", fontSize: "0.88rem", fontFamily: "'Nunito', sans-serif" }}>
              Your browser's storage is full, so recent changes might not be saved. Try removing a few saved desks, or back up your desk before continuing.
            </p>
            <div style={{ display: "flex", justifyContent: "center" }}>
              <button
                onClick={() => desk.setStorageFull(false)}
                style={{ padding: "9px 20px", borderRadius: "10px", border: "none", background: "#d4a373", color: "white", fontWeight: "bold", cursor: "pointer", fontFamily: "'Nunito', sans-serif", fontSize: "0.9rem" }}
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══ The desk itself ══ */}
      <div ref={viewRef} className={layout.pan ? 'cd-view cd-pan' : 'cd-view'} style={layout.pan ? { width: layout.areaW, height: layout.areaH } : undefined}>
      <div style={layout.pan ? { width: layout.room * layout.scale, height: layout.areaH, overflow: 'hidden' } : { height: '100%' }}>
      <div
        ref={deskRef}
        className={movingIn === true ? 'cd-desk cd-moving-in' : 'cd-desk'}
        style={{
          ...getDesktopBackground(),
          width: layout.room || layout.width, height: layout.height,
          ...(layout.room > layout.width ? { backgroundPosition: '50% 70%' } : null), // the edge of the table stays where it was
          transform: layout.scale === 1 ? undefined : `scale(${layout.scale})`,
          filter: focusActive ? "brightness(1.03) saturate(1.08)" : "none",
          transition: "filter 1.4s ease-in-out",
        }}
      >
      {/* ── Reminders widget ── */}
      {desk.remindersVisible && (
        <Reminders
          x={desk.remindersPos.xRatio * dimensions.width}
          y={desk.remindersPos.yRatio * dimensions.height}
          width={desk.remindersPos.wRatio * dimensions.width}
          height={desk.remindersPos.hRatio * dimensions.height}
          reminders={desk.reminders}
          onAddReminder={desk.addReminder}
          onToggleReminder={desk.toggleReminder}
          onDeleteReminder={desk.deleteReminder}
          onEditReminder={desk.editReminder}
          isSelected={selectedId?.type === 'reminders'}
          onSelect={() => setSelectedId({ type: 'reminders', id: 'widget' })}
          onUpdate={desk.updateRemindersPos}
          onClose={() => { desk.toggleRemindersWidget(); }}
          layer={desk.remindersLayer}
          onContextMenu={(e) => handleContextMenu(e, 'reminders', 'reminders-widget')}
        />
      )}

      {/* ── To-do list papers ── */}
      {desk.papers.map(paper => (
        <ReminderPaper
          key={paper.id}
          x={paper.xRatio * dimensions.width}
          y={paper.yRatio * dimensions.height}
          width={paper.w ?? paper.wRatio * dimensions.width}
          height={paper.h ?? paper.hRatio * dimensions.height}
          layer={paper.layer}
          initialRotation={paper.rotation ?? 0}
          reminders={desk.reminders.filter(r => paper.reminderIds.includes(r.id))}
          isSelected={selectedId?.type === "paper" && selectedId?.id === paper.id}
          onSelect={() => setSelectedId({ type: "paper", id: paper.id })}
          onUpdate={data => {
            const dxRatio = data.x / dimensions.width - paper.xRatio;
            const dyRatio = data.y / dimensions.height - paper.yRatio;
            desk.updatePaper(paper.id, data);
            desk.moveAttachedStickers(paper.id, dxRatio, dyRatio);
            desk.moveAttachedNotes(paper.id, dxRatio, dyRatio);
          }}
          onDelete={() => { desk.removePaper(paper.id); setSelectedId(null); }}
          onToggleReminder={desk.toggleReminder}
          onDeleteReminder={desk.deleteReminder}
          onAddInlineReminder={(rem) => desk.addInlineReminder(rem, paper.id)}
          onContextMenu={(e) => handleContextMenu(e, 'paper', paper.id)}
        />
      ))}

      {/* ── Corkboard backdrops (rendered first so everything sits on top) ── */}
      {desk.stickers.filter(s => s.backdrop).map(sticker => (
        <Sticker
          key={sticker.id}
          src={forScreen(healStickerSrc(sticker, themeName))}
          alt={sticker.name}
          x={sticker.xRatio * dimensions.width}
          y={sticker.yRatio * dimensions.height}
          width={sticker.wRatio * dimensions.width}
          height={sticker.hRatio * dimensions.height}
          layer={sticker.layer}
          isSelected={selectedId?.type === "sticker" && selectedId?.id === sticker.id}
          onSelect={() => setSelectedId({ type: "sticker", id: sticker.id })}
          onTap={() => onStickerTap(sticker)}
          overlay={stickerOverlay(sticker)}
          tag={sticker.name?.startsWith('plant-') ? tagOf(sticker.name, garden) : undefined}
          seed={sticker.id}
          interactive={isInteractive(sticker.name)}
          justPut={sticker.id >= putAt}
          glow={!touring && !focusActive && isInteractive(sticker.name) && !tappedNames.includes(sticker.name)}
          hearts={pets[sticker.id]}
          lit={!!litIds[sticker.id]}
          litSrc={theme.lightToggles?.[sticker.name]}
          onDragMove={data => desk.resizeAttachedStickers(
            sticker.id, data.x / dimensions.width, data.y / dimensions.height,
            sticker.wRatio, sticker.hRatio
          )}
          onResizeMove={data => desk.resizeAttachedStickers(
            sticker.id, data.x / dimensions.width, data.y / dimensions.height,
            data.width / dimensions.width, data.height / dimensions.height
          )}
          onUpdate={data => {
            desk.updateSticker(sticker.id, data);
            desk.resizeAttachedStickers(
              sticker.id, data.x / dimensions.width, data.y / dimensions.height,
              data.width / dimensions.width, data.height / dimensions.height
            );
          }}
          onDelete={() => { desk.removeSticker(sticker.id); setSelectedId(null); }}
          deskW={dimensions.width}
          deskH={dimensions.height}
          isBackdrop
          isAttached={!!sticker.attachedTo}
          onContextMenu={(e) => handleContextMenu(e, 'sticker', sticker.id)}
          flippedX={sticker.flippedX || false}
          flippedY={sticker.flippedY || false}
          rotation={sticker.rotation || 0}
          onTransformChange={(t) => desk.updateStickerTransform(sticker.id, t)}
        />
      ))}

      {/* ── Regular stickers ── */}
      {desk.stickers.filter(s => !s.backdrop).map((sticker, i) => (
        <Sticker
          src={forScreen(healStickerSrc(sticker, themeName))}
          alt={sticker.name}
          x={sticker.xRatio * dimensions.width}
          y={sticker.yRatio * dimensions.height}
          width={sticker.wRatio * dimensions.width}
          height={sticker.hRatio * dimensions.height}
          layer={sticker.layer}
          isSelected={selectedId?.type === "sticker" && selectedId?.id === sticker.id}
          onSelect={() => setSelectedId({ type: "sticker", id: sticker.id })}
          onTap={() => onStickerTap(sticker)}
          overlay={stickerOverlay(sticker)}
          tag={sticker.name?.startsWith('plant-') ? tagOf(sticker.name, garden) : undefined}
          seed={sticker.id}
          interactive={isInteractive(sticker.name)}
          justPut={sticker.id >= putAt}
          glow={!touring && !focusActive && isInteractive(sticker.name) && !tappedNames.includes(sticker.name)}
          hearts={pets[sticker.id]}
          lit={!!litIds[sticker.id]}
          litSrc={theme.lightToggles?.[sticker.name]}
          onDragMove={data => desk.resizeAttachedStickers(
            sticker.id, data.x / dimensions.width, data.y / dimensions.height,
            sticker.wRatio, sticker.hRatio
          )}
          onResizeMove={data => desk.resizeAttachedStickers(
            sticker.id, data.x / dimensions.width, data.y / dimensions.height,
            data.width / dimensions.width, data.height / dimensions.height
          )}
          onUpdate={data => {
            desk.updateSticker(sticker.id, data);
            desk.resizeAttachedStickers(
              sticker.id, data.x / dimensions.width, data.y / dimensions.height,
              data.width / dimensions.width, data.height / dimensions.height
            );
          }}
          onDelete={() => { desk.removeSticker(sticker.id); setSelectedId(null); }}
          deskW={dimensions.width}
          deskH={dimensions.height}
          isAttached={!!sticker.attachedTo}
          key={sticker.id}
          focusActive={focusActive}
          bounceDelay={i * 50}
          onContextMenu={(e) => handleContextMenu(e, 'sticker', sticker.id)}
          flippedX={sticker.flippedX || false}
          flippedY={sticker.flippedY || false}
          rotation={sticker.rotation || 0}
          onTransformChange={(t) => desk.updateStickerTransform(sticker.id, t)}
        />
      ))}

      {/* ── Sticky notes ── */}
      {desk.notes.map(note => (
        <StickyNote
          key={note.id}
          x={note.xRatio * dimensions.width}
          y={note.yRatio * dimensions.height}
          width={note.w ?? note.wRatio * dimensions.width}
          height={note.w ?? note.wRatio * dimensions.width}
          src={healNoteSrc(note.src)}
          pinned={note.pinned}
          isAttached={!!note.attachedTo}
          layer={note.layer}
          initialRotation={note.rotation ?? 0}
          initialText={note.text}
          isSelected={selectedId?.type === "note" && selectedId?.id === note.id}
          onSelect={() => setSelectedId({ type: "note", id: note.id })}
          onUpdate={data => {
            desk.updateNote(note.id, data);
            if (data.x !== undefined) {
              desk.moveAttachedStickers(
                note.id,
                data.x / dimensions.width - note.xRatio,
                data.y / dimensions.height - note.yRatio,
              );
              desk.moveAttachedNotes(
                note.id,
                data.x / dimensions.width - note.xRatio,
                data.y / dimensions.height - note.yRatio,
              );
            }
          }}
          onDelete={() => { desk.removeNote(note.id); setSelectedId(null); }}
          onContextMenu={(e) => handleContextMenu(e, 'note', note.id)}
        />
      ))}

      {/* ── Clock stickers ── */}
      {desk.clocks.map(clock => {
        const ClockComponent = theme.clockComponent || ClockSticker;
        return (
          <ClockComponent
            key={clock.id}
            x={clock.xRatio * dimensions.width}
            y={clock.yRatio * dimensions.height}
            sizePreset={clock.sizePreset || 'md'}
            layer={clock.layer}
            isSelected={selectedId?.type === "clock" && selectedId?.id === clock.id}
            onSelect={() => setSelectedId({ type: "clock", id: clock.id })}
            onUpdate={data => {
              const dxRatio = data.x / dimensions.width - clock.xRatio;
              const dyRatio = data.y / dimensions.height - clock.yRatio;
              desk.updateClock(clock.id, data);
              desk.moveAttachedStickers(clock.id, dxRatio, dyRatio);
              desk.moveAttachedNotes(clock.id, dxRatio, dyRatio);
            }}
            flipped={clock.flipped || false}
            onFlip={() => desk.changeClockFlip(clock.id)}
            onDelete={() => { desk.removeClock(clock.id); setSelectedId(null); }}
            onChangeSize={preset => desk.changeClockSize(clock.id, preset)}
            onContextMenu={(e) => handleContextMenu(e, 'clock', clock.id)}
            clockTheme={theme.clockTheme || {}}
            showFlip={!theme.clockTheme?.hideFlip}
          />
        );
      })}

      {/* ── Calendar stickers ── */}
      {desk.calendars.map(cal => {
        const CalComponent = theme.calendarComponent || CalendarSticker;
        return (
          <CalComponent
            key={cal.id}
            x={cal.xRatio * dimensions.width}
            y={cal.yRatio * dimensions.height}
            sizePreset={cal.sizePreset || 'md'}
            layer={cal.layer}
            isSelected={selectedId?.type === "calendar" && selectedId?.id === cal.id}
            onSelect={() => setSelectedId({ type: "calendar", id: cal.id })}
            onUpdate={data => {
              const dxRatio = data.x / dimensions.width - cal.xRatio;
              const dyRatio = data.y / dimensions.height - cal.yRatio;
              desk.updateCalendar(cal.id, data);
              desk.moveAttachedStickers(cal.id, dxRatio, dyRatio);
              desk.moveAttachedNotes(cal.id, dxRatio, dyRatio);
            }}
            onDelete={() => { desk.removeCalendar(cal.id); setSelectedId(null); }}
            onChangeSize={preset => desk.changeCalendarSize(cal.id, preset)}
            events={desk.calendarEvents}
            onAddEvent={desk.addCalendarEvent}
            onRemoveEvent={desk.removeCalendarEvent}
            onContextMenu={(e) => handleContextMenu(e, 'calendar', cal.id)}
          />
        );
      })}

      {/* ── Focus mode overlay ── */}
      <FocusOverlay />
      </div>
      </div>
      </div>
      {/* ══ End of the desk ══ */}

      {/* ── Mugzy the mascot ── */}
      <Mugzy phone={layout.pan} bottom={layout.pan && !layout.side ? window.innerHeight - layout.areaH + 32 : 14} right={layout.side ? (layout.low ? 20 : 258) : layout.pan ? 8 : 20} />

      {/* ── The plant that grows while you focus, and its greenhouse ── */}
      <Plant phone={layout.pan} bottom={layout.pan && !layout.side ? window.innerHeight - layout.areaH + 32 : 14} right={layout.side ? (layout.low ? 20 : 258) : layout.pan ? 8 : 20} onOpen={openGreenhouse} />
      {greenhouse && <Suspense fallback={null}><Greenhouse welcome={touring || talking} guide={guide && !touring && !talking} onGuided={guided} phone={layout.pan} onPlace={placePlant} onClose={() => setGreenhouse(false)} /></Suspense>}

      {/* ── Mugzy's talking box ── */}
      {desk.choosing && !guest && !firstDesk.is && <DeskChoice key={themeName} onChoose={chooseDesk} />}
      {!desk.choosing && !movingIn && <Story
        world={themeName}
        onGift={() => setGiftCard(true)}
        paused={giftCard}
        touring={touring}
        empty={desk.isEmpty}
        greenhouse={greenhouse}
        onGreenhouse={setGreenhouse}
        onPanel={setPanel}
        phone={layout.pan}
        isNew={isNew}
        setBusy={(on) => { setTalking(on); if (on) { setPanel(null); setSelectedId(null); setFolded(false); } }}
      />}

      {giftCard && garden.gift && <GiftMoment plant={garden.gift} onDone={() => { setGiftCard(false); placePlant(garden.gift, true); }} />}

      {/* ── After a session: a new plant, the free pass ── */}
      <SessionEnd onBusy={(on) => { setMoment(on); if (on) { setPanel(null); setSelectedId(null); mugzySay(null); } }} />

      {/* ── Layer context menu ── */}
      {contextMenu && (
        <>
          <div
            style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999 }}
            onClick={() => setContextMenu(null)}
            onContextMenu={(e) => { e.preventDefault(); setContextMenu(null); }}
          />
          <ContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            onAction={handleLayerAction}
            onClose={() => setContextMenu(null)}
            isPinned={
              contextMenu.itemType === 'note' &&
              !!desk.notes.find(n => n.id === contextMenu.itemId)?.pinned
            }
            isAttached={
              (contextMenu.itemType === 'sticker' &&
                !!desk.stickers.find(s => s.id === contextMenu.itemId)?.attachedTo) ||
              (contextMenu.itemType === 'note' &&
                !!desk.notes.find(n => n.id === contextMenu.itemId)?.attachedTo)
            }
            canAttach={
              (contextMenu.itemType === 'sticker' &&
                !desk.stickers.find(s => s.id === contextMenu.itemId)?.attachedTo) ||
              (contextMenu.itemType === 'note' &&
                !desk.notes.find(n => n.id === contextMenu.itemId)?.attachedTo)
            }
          />
        </>
      )}
    </div>
    </DeskView.Provider>
  );
}
