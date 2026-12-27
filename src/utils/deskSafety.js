// Everything that helps people not lose their desks (all desks live in the browser).
// Used by components/DeskCards.jsx. Every read/write is safe if storage is blocked.
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } };
const DAY = 86400000;
const today = () => new Date().toDateString();

// Safari erases a site's saved data after 7 days of Safari use without a visit (WebKit ITP).
// An installed app window (Add to Dock) is not a normal Safari tab, so it is left out.
export function inSafariTab() {
  const ua = navigator.userAgent;
  const safari = /Safari\//.test(ua) && /Version\//.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Android/.test(ua);
  return safari && !window.matchMedia?.('(display-mode: standalone)').matches;
}

// Ask the browser not to clear our data by itself. Firefox would show a permission box, so skip it there.
export async function keepStorage() {
  try {
    if (/firefox/i.test(navigator.userAgent) || !navigator.storage?.persist) return;
    if (!(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch { /* not supported */ }
}

// Count the different days someone has used CozyDesk: { last, n }
const days = () => { try { return JSON.parse(get('cozydesk_days')) || { n: 0 }; } catch { return { n: 0 }; } };
export function bumpDays() {
  const d = days();
  if (d.last !== today()) set('cozydesk_days', JSON.stringify({ last: today(), n: (d.n || 0) + 1 }));
}

// Remind on the 3rd day (2nd in Safari), only with a real desk, then not again for a month (2 weeks in Safari).
export function backupDue(itemCount) {
  const safari = inSafariTab();
  if ((days().n || 0) < (safari ? 2 : 3) || itemCount < 4) return false;
  const last = Number(get('cozydesk_backup_last')) || 0;
  const snoozed = Number(get('cozydesk_backup_snooze')) || 0;
  return Date.now() - last > (safari ? 14 : 30) * DAY && Date.now() > snoozed;
}
export const snoozeBackup = () => set('cozydesk_backup_snooze', String(Date.now() + 14 * DAY));

// One-time cards. The fullscreen one keeps its old key, so nobody sees it twice.
const TIP = { safari: ['cozydesk_tip_safari', 'seen'], fullscreen: ['cozydesk_fullscreen_tip_seen', 'yes'] };
export const seen = (name) => get(TIP[name][0]) === TIP[name][1];
export const later = (name) => set(TIP[name][0], TIP[name][1]);
