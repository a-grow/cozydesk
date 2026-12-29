// "What's new" from Mugzy, once, for people who already had a desk (components/story/Story.jsx).
const KEY = 'cozydesk_tip_v2';
export const markNewsSeen = () => { try { localStorage.setItem(KEY, 'seen'); } catch { /* storage blocked */ } };
export const newsDue = () => { try { return localStorage.getItem(KEY) !== 'seen'; } catch { return false; } };
