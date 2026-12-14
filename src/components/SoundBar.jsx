import React, { useState } from 'react';
import { Bell, Volume2, VolumeX } from 'lucide-react';
import { isSoundMuted, setSoundMuted, playJingleBellsMelody } from '../lib/festiveAudio';

export default function SoundBar() {
  const [muted, setMuted] = useState(isSoundMuted());

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  return (
    <div className="sound-bar">
      <button
        type="button"
        className="sound-pill-btn jingle-btn"
        onClick={() => {
          if (muted) {
            setMuted(false);
            setSoundMuted(false);
          }
          playJingleBellsMelody();
        }}
        title="Play Jingle Bells"
      >
        <Bell size={15} /> Jingle Bells
      </button>
      <button
        type="button"
        className="sound-pill-btn"
        onClick={toggleMute}
        title={muted ? 'Unmute sounds' : 'Mute sounds'}
      >
        {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
      </button>
    </div>
  );
}
