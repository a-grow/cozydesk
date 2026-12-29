import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import audioManager from '../../utils/audioManager';
import { ambienceManager, mySounds } from '../../utils/ambienceManager';
import { ownSongs } from '../../utils/ownSongs';
import { soundManager } from '../../utils/soundManager';
import { timerStore } from '../../utils/timerStore';
import Icon from './icons';
import Switch from './Switch';

const useRedraw = (thing) => { const [, set] = useState(0); useEffect(() => thing.subscribe(() => set((n) => n + 1)), [thing]); };
const Slider = ({ label, value, onChange }) => (
  <input type="range" className="cd-slide" min="0" max="1" step="0.02" value={value} aria-label={label} style={{ '--v': `${value * 100}%` }} onChange={(e) => onChange(+e.target.value)} />
);

function Player() {
  useRedraw(audioManager);
  const s = audioManager.getState();
  const own = useSyncExternalStore((fn) => ownSongs.subscribe(fn), () => ownSongs.list());
  const file = useRef(null);
  const [note, setNote] = useState('');
  useEffect(() => { ownSongs.load(); }, []);
  const add = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    const n = await ownSongs.add(files);
    setNote(n > 0 ? '' : n < 0 ? 'Your browser has no room for that song.' : 'That file is not a song I can play.');
  };
  return (
    <div className="cd-player">
      <div className="cd-song" aria-live="polite"><strong>{s.song?.title || 'No songs yet'}</strong><span>{s.song?.by || (s.from === 'own' ? 'Add a few of your own' : '')}</span></div>
      <div className="cd-keys">
        <button type="button" aria-label="Last song" onClick={() => audioManager.prev()}><Icon name="prev" size={22} /></button>
        <button type="button" className="cd-play" aria-label={s.isPlaying ? 'Pause the music' : 'Play music'} onClick={() => (s.isPlaying ? audioManager.pause() : audioManager.play())}><Icon name={s.isPlaying ? 'pause' : 'play'} size={26} /></button>
        <button type="button" aria-label="Next song" onClick={() => audioManager.next()}><Icon name="next" size={22} /></button>
      </div>
      <div className="cd-vol">
        <button type="button" aria-label={s.isMuted ? 'Sound on' : 'Mute'} onClick={() => audioManager.toggleMute()}><Icon name={s.isMuted ? 'mute' : 'loud'} size={20} /></button>
        {s.canSetVolume
          ? <Slider label="Music volume" value={s.isMuted ? 0 : s.volume} onChange={(v) => audioManager.setVolume(v)} />
          : <span className="cd-vol-tip">{s.isMuted ? 'Music is muted' : 'Use the volume buttons on your device'}</span>}
      </div>
      <div className="cd-from" role="radiogroup" aria-label="Which songs">
        {[['world', 'This world'], ['all', 'All my worlds'], ['own', 'My songs']].map(([id, name]) => (
          <button key={id} type="button" role="radio" aria-checked={s.from === id} onClick={() => audioManager.setFrom(id)}>{name}</button>
        ))}
      </div>
      {s.from === 'own' && (
        <div className="cd-own">
          {own.map((x) => <div key={x.id}><span>{x.title}</span><button type="button" aria-label={`Remove ${x.title}`} onClick={() => ownSongs.remove(x.id)}><Icon name="close" size={16} /></button></div>)}
          <button type="button" className="cd-add" onClick={() => file.current.click()}>Add songs from my {/Mobi|Android|iPad|iPhone/.test(navigator.userAgent) ? 'device' : 'computer'}</button>
          <input ref={file} type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac" multiple hidden onChange={add} />
          <p>{note || 'They stay on this device. Nothing is uploaded.'}</p>
        </div>
      )}
    </div>
  );
}

function Around() {
  useRedraw(ambienceManager);
  const mix = ambienceManager.shown();
  return (
    <div className="cd-around">
      {mySounds().map(({ id, name }) => {
        const on = mix[id] > 0;
        return (
          <div key={id} className={on ? 'cd-sound cd-sound-on' : 'cd-sound'}>
            <button type="button" aria-pressed={on} onClick={() => ambienceManager.set(id, on ? 0 : 0.5)}><Icon name={id} size={22} /><span>{name}</span></button>
            {on && <Slider label={`${name}, volume`} value={mix[id]} onChange={(v) => ambienceManager.set(id, Math.max(0.02, v))} />}
          </div>
        );
      })}
    </div>
  );
}

export default function MusicPanel() {
  useRedraw(timerStore);
  const [sfx, setSfx] = useState(soundManager.enabled);
  return (
    <>
      <Player />
      <h3>Sounds around you</h3>
      <Around />
      <hr />
      <Switch label="Start Focus starts the music" on={timerStore.getState().music} onChange={(v) => timerStore.choose('music', v)} />
      <Switch label="Sound effects" hint="Clicks, the bell and Mugzy's voice" on={sfx} onChange={(v) => { soundManager.setEnabled(v); setSfx(v); }} />
    </>
  );
}
