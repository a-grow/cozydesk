import { useEffect, useMemo, useRef, useState } from 'react';
import { endTour, finishTour, skipTour } from '../../utils/tourState';
import { markNewsSeen, newsDue } from '../../utils/news';
import { garden, useGarden } from '../../utils/garden';
import { timerStore } from '../../utils/timerStore';
import { PLANTS } from '../../utils/plantArt';
import TalkBox from './TalkBox';

// What Mugzy says in his talking box, and when. Short on purpose.
//   hello  a brand-new visitor
//   help   "Show me around" in Settings, for anyone
//   news   once, for people who already had a desk: what moved where
// He tells, he never orders (Andy 12-29). One way to go on at a time: the button in his box, OR the thing the hand
// points at (then the box has no button). Never both.
//   if      only for a decorated / empty desk
//   phone   other words on a phone
//   button  the words on the button, "Next" when left out
//   short   other words while the first session is the short one
//   act     'greenhouse' opens it, 'gift' puts Mugzy's plant on the desk, 'desk' goes back, 'next' only goes on: the bright thing itself must be pressed
//   panel   this panel is open while he says it;  signs: no box, two bright stickers with a message each (Signs.jsx)
//   hand    the words at the hand, after "Click" or "Tap"
//   low     keep the box at the bottom, also on a phone;  clear: no soft dark
// COPY: change the words here. *Stars* make a coloured key word. One or two short sentences per box.
const TOOLS = '.cd-rail, .cd-sheet nav', FOCUS = '.cd-focus', PLANT = '.gd-pot';
const LOOK = { point: '[data-tool="stickers"]', hand: 'here to see your stickers', act: 'next' };
const SIGNS = { signs: true, text: '', pose: 'sparkle', panel: 'stickers' }; // its words: Signs.jsx
const START = { pose: 'talk', text: '*Start Focus* begins a focus session and helps your plant grow. You choose how long.',
  short: '*Start Focus* begins a focus session and helps your plant grow. Let\'s try a quick one: just *1 minute*!', point: FOCUS, needs: 'plant' };
const START_ONLY = { pose: 'talk', text: "*Start Focus* begins a focus session. You choose how long, and I'll keep you company.", point: FOCUS, needs: 'no plant' };
const GREENHOUSE = [
  { pose: 'cheer', text: 'See this little pot? It *grows while you focus*, and every plant that blooms is yours to keep!', point: PLANT, hand: 'here to see your greenhouse', act: 'greenhouse', needs: 'plant' },
  { pose: 'wave', text: `This is your greenhouse. *Collect all of your plants here!* There are ${PLANTS.length} to discover.`, point: '.gd-back', hand: 'here to go back to your desk', act: 'desk', low: true, clear: true, needs: 'no gift' },
  // Nobody starts with an empty greenhouse: Mugzy gives the first plant (Andy 1-1).
  { pose: 'cheer', text: 'This is your greenhouse. It looks a little empty, so *this one is a gift from me!*', point: '[data-gift]', hand: "here, it's yours!", act: 'gift', low: true, clear: true, below: true, needs: 'gift' },
];
// A plant that fits the room they picked.
const GIFTS = { cozykawaii: 'happy-daisy', lofi: 'dj-cactus' };
const END = { pose: 'wave', text: "That's everything! I'll be right over there. *Start Focus* is ready whenever you are.", button: "Let's go!" };
const END_FIRST = { ...END, text: "That's everything! Finish one session and *a new plant blooms*. There are more to discover. I'll be right over there.", needs: 'first plant',
  short: "That's everything! Press *Start Focus*, and in just 1 minute *you'll grow your own plant*. I'll be right over there." };
const END_LATER = { ...END, needs: 'no first plant' };
const LINES = {
  hello: [
    { pose: 'talk', text: "Oh, hello! I'm *Mugzy*. Welcome to your new desk!" },
    { pose: 'talk', text: 'You can *drag* everything on your desk. Want to see your *stickers*?', phone: '*Swipe* to look around. *Tap* a thing first, then drag it. Want to see your *stickers*?', ...LOOK, if: 'decorated' },
    { pose: 'talk', text: 'This desk is all yours to fill, and you can *drag* everything around. Want to see your *stickers*?', phone: 'This desk is all yours to fill! *Tap* a thing first, then drag it. Want to see your *stickers*?', ...LOOK, if: 'empty' },
    SIGNS, START, START_ONLY, ...GREENHOUSE, END_FIRST, END_LATER,
  ],
  help: [
    { pose: 'talk', text: 'Stickers, notes, music, sounds and your saved desks all live in *these buttons*.', point: TOOLS },
    { pose: 'sparkle', text: 'You can *drag* everything on your desk. A sticker you press can also turn and change its size.', phone: 'To move something, *tap it first*, then drag. You can also turn it and change its size.', ...LOOK },
    SIGNS, START, START_ONLY, ...GREENHOUSE, END_FIRST, END_LATER,
  ],
  news: [
    { pose: 'wave', text: "You're back! I tidied up while you were away. Your desk is *right where you left it*." },
    { pose: 'talk', text: 'The long sidebar is gone. *Start Focus* has its own place now, and everything else lives in *these buttons*.', point: TOOLS },
    ...GREENHOUSE, END_FIRST, END_LATER,
  ],
};

export default function Story({ world, onGift, paused, touring, phone, isNew, empty, setBusy, greenhouse, onGreenhouse, onPanel }) {
  const [scene, setScene] = useState(() => (touring ? (isNew ? 'hello' : 'help') : newsDue() ? 'news' : null));

  // Settings > "Show me around"
  const wasTouring = useRef(touring);
  useEffect(() => {
    if (touring && !wasTouring.current) setScene('help');
    wasTouring.current = touring;
  }, [touring]);

  useEffect(() => {
    setBusy(!!scene);
    document.body.classList.toggle('cozy-talking', !!scene);
    return () => document.body.classList.remove('cozy-talking');
  }, [scene]); // eslint-disable-line react-hooks/exhaustive-deps

  const { shown: plant, first, have } = useGarden(), none = !have.length;
  // Chosen once, when he starts to talk. The plant is switched off in Settings: he doesn't talk about it.
  const lines = useMemo(() => LINES[scene]?.filter((l) => (!l.needs || [plant ? 'plant' : 'no plant', plant && first ? 'first plant' : 'no first plant', plant && (none ? 'gift' : 'no gift')].includes(l.needs)) && (!l.if || l.if === (empty ? 'empty' : 'decorated'))).map((l) => (phone && l.phone ? { ...l, text: l.phone } : l.short && timerStore.getState().short ? { ...l, text: l.short } : l)), [scene]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!scene) return null;
  const close = (end) => () => { onGreenhouse(false); end(); setScene(null); };
  const done = { hello: close(finishTour), help: close(endTour), news: close(markNewsSeen) }[scene];
  const skip = { hello: close(skipTour), help: close(endTour), news: close(markNewsSeen) }[scene];
  const open = (on) => { if (on) garden.giveGift(GIFTS[world] || GIFTS.cozykawaii); onGreenhouse(on); };
  return <TalkBox key={scene} paused={paused} lines={lines} phone={phone} greenhouse={greenhouse} onGreenhouse={open} onPlace={onGift} onPanel={onPanel} onDone={done} onSkip={skip} />;
}
