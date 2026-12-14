import React from 'react';
import { Bell, Volume2 } from 'lucide-react';
import { startContinuousJingleBells } from '../lib/festiveAudio';

export default function SoundBar() {
  return (
    <div className="sound-bar" aria-label="Festive audio always enabled">
      <button
        type="button"
        className="sound-pill-btn jingle-btn"
        onClick={() => startContinuousJingleBells()}
        title="Jingle Bells playing continuously"
      >
        <Volume2 size={15} />
        <Bell size={14} />
        <span>Jingle Bells ON</span>
      </button>
    </div>
  );
}
