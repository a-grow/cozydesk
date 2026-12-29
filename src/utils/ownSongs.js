// ownSongs.js: people's own music. The files stay in this browser (IndexedDB "cozydesk-music"). Nothing is uploaded,
// and they are not in the backup file (far too big): people still have the originals.
const DB = 'cozydesk-music', STORE = 'songs';
let songs = [];   // [{ id, title, url }]
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn(songs));

const open = () => new Promise((ok, no) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
async function act(mode, fn) {
  const db = await open();
  try {
    return await new Promise((ok, no) => {
      const tx = db.transaction(STORE, mode);
      const r = fn(tx.objectStore(STORE));
      tx.oncomplete = () => ok(r?.result);
      tx.onerror = tx.onabort = () => no(tx.error);
    });
  } finally { db.close(); }
}
const nice = (name) => name.replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' ').trim() || 'My song';
const show = (row) => ({ id: row.id, title: row.name, url: URL.createObjectURL(row.file) });

export const ownSongs = {
  list: () => songs,
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  // Read once, when someone opens the music window or plays their own songs.
  load: (() => { let once; return () => (once ??= act('readonly', (s) => s.getAll()).then((rows) => { songs = rows.map(show); emit(); }).catch(() => { /* not available, e.g. a private window */ })); })(),
  // Returns how many were added, or -1 when the browser has no room.
  async add(files) {
    await this.load();
    let n = 0;
    for (const file of files) {
      if (!file.type.startsWith('audio/') && !/\.(mp3|m4a|aac|wav|ogg|opus|flac)$/i.test(file.name)) continue;
      const row = { name: nice(file.name), file };
      try { row.id = await act('readwrite', (s) => s.add(row)); } catch { return n || -1; }
      songs = [...songs, show(row)];
      n += 1;
    }
    emit();
    return n;
  },
  async remove(id) {
    const gone = songs.find((s) => s.id === id);
    songs = songs.filter((s) => s.id !== id);
    emit();
    try { await act('readwrite', (s) => s.delete(id)); } catch { /* already gone */ }
    if (gone) setTimeout(() => URL.revokeObjectURL(gone.url), 3000);
  },
};
