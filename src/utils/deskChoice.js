// Decorated or empty? Every world asks once, the first time its desk is opened (components/DeskChoice.jsx).
// 'cozydesk_choice' = the worlds that don't need the question any more: answered, or already in use.
const KEY = 'cozydesk_choice';
const read = () => { try { const l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l : []; } catch { return []; } };
export const wasAsked = (world) => read().includes(world);
export function dontAsk(world) {
  const list = read();
  if (list.includes(world)) return;
  try { localStorage.setItem(KEY, JSON.stringify([...list, world])); } catch { /* storage blocked: it asks again, no harm */ }
}
