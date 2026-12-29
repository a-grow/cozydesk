// Simple line icons for the desk buttons. They take the colour of the text around them.
const P = {
  mini: <><path d="M20 11V5H4v14h7" /><rect x="13" y="14" width="8" height="6" rx="1.2" fill="currentColor" /></>,
  worlds: <><path d="M4 11 12 4l8 7v9H4z" /><path d="M10 20v-6h4v6" /></>,
  stickers: <path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" />,
  notes: <><path d="M5 4h14v10l-5 6H5z" /><path d="M14 20v-6h5M8.5 9h7" /></>,
  music: <><path d="M9 18V6l11-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="17.5" cy="16" r="2.5" /></>,
  desks: <><path d="M5 4h11l3 3v13H5z" /><path d="M8.5 4v5h6V4M8.5 20v-6h7v6" /></>,
  settings: <><path d="M4 7h9M18 7h2M4 17h2M11 17h9" /><circle cx="15.5" cy="7" r="2.5" /><circle cx="8.5" cy="17" r="2.5" /></>,
  undo: <><path d="M8 5 4 9l4 4" /><path d="M4 9h10a5.5 5.5 0 0 1 0 11h-4" /></>,
  redo: <><path d="m16 5 4 4-4 4" /><path d="M20 9H10a5.5 5.5 0 0 0 0 11h4" /></>,
  full: <path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" />,
  exitFull: <path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5" />,
  play: <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />,
  pause: <path d="M8.5 6v12M15.5 6v12" strokeWidth="4" />,
  prev: <><path d="M18 6v12l-8.5-6z" fill="currentColor" /><path d="M6 6v12" /></>,
  next: <><path d="M6 6v12l8.5-6z" fill="currentColor" /><path d="M18 6v12" /></>,
  loud: <><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" /><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /></>,
  mute: <><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" /><path d="m16 9.5 5 5M21 9.5l-5 5" /></>,
  rain: <><path d="M7 14a4 4 0 0 1 .5-8 5 5 0 0 1 9.3 1.2A3.5 3.5 0 0 1 17 14z" /><path d="M8.5 17.5 7.5 20M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5" /></>,
  fire: <path d="M12 3c1 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2 .8-3.3 2-4.5.3 1.5 1 2.3 2 2.5C10 9 10.5 5.5 12 3z" />,
  waves: <path d="M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />,
  wind: <path d="M3 9h11a2.7 2.7 0 1 0-2.7-2.7M3 13h15a2.8 2.8 0 1 1-2.8 2.8M3 17h7" />,
  crickets: <path d="M19.5 14.5A8 8 0 1 1 10 4.5a6.5 6.5 0 0 0 9.5 10z" />,
  garden: <><path d="M12 20v-9" /><path d="M12 12c0-4 2.5-6.5 7-6.5 0 4.5-2.5 6.5-7 6.5zM12 15c0-3-2-5-6-5 0 3.5 2 5 6 5z" /></>,
  ship: <><path d="M12 3c3.5 2.5 5 6 4.5 11h-9C7 9 8.5 5.5 12 3z" /><circle cx="12" cy="9.5" r="1.6" /><path d="M7.5 12 5 16.5h3M16.5 12l2.5 4.5h-3M12 17v3.5" /></>,
  deep: <path d="M4 12h2M8 9v6M12 6v12M16 9v6M20 12h-2" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  hide: <path d="m14 6-6 6 6 6" />,
  show: <path d="m10 6 6 6-6 6" />,
  flip: <><path d="M12 4v16" strokeDasharray="1.5 3.6" /><path d="M8.5 7v10L3 17z" fill="currentColor" /><path d="M15.5 7v10L21 17z" /></>,
  trash: <path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  inFront: <><path d="M14 5.5V4H4v10h1.5" /><rect x="9" y="9" width="11" height="11" rx="2" fill="currentColor" /></>,
  behind: <><rect x="4" y="4" width="11" height="11" rx="2" /><path d="M19 9.5h1V20H9.5v-1" fill="none" /><path d="M18.5 10v8.5H10" strokeWidth="4" /></>,
  edit: <path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z" />,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
};
export default function Icon({ name, size = 26 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{P[name]}</svg>
  );
}
