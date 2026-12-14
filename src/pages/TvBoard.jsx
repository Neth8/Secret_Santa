import React, { useState, useEffect } from 'react';
import { Gift, ArrowLeft } from 'lucide-react';
import { fireFestiveConfetti } from '../lib/santaLogic';
import { playCountdownTick, playRevealFanfare } from '../lib/festiveAudio';

export default function TvBoard({
  event,
  participants,
  gifts,
  onBack,
  refreshAll,
}) {
  const [countdown, setCountdown] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => {
      refreshAll();
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const active = participants.filter((p) => p.is_active);
  const officeFactory = active.filter((p) => p.work_mode !== 'REMOTE');
  const remotes = active.filter((p) => p.work_mode === 'REMOTE');

  const collectedCount = officeFactory.filter((p) => {
    if (p.absent_approved) return true;
    const g = gifts.find((gift) => gift.recipient_id === p.id);
    return Boolean(g?.received_at);
  }).length;

  const remoteReadyCount = remotes.filter(
    (p) => p.remote_verified || p.absent_approved
  ).length;

  const triggerCountdown = () => {
    setCountdown(3);
    playCountdownTick(false);
    const step = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(step);
          playRevealFanfare();
          fireFestiveConfetti(true);
          return 0;
        }
        const nextVal = prev - 1;
        playCountdownTick(nextVal === 1);
        return nextVal;
      });
    }, 1000);
  };

  return (
    <div className="tv-screen animate-pop-in">
      <div className="tv-header">
        <div>
          <div className="brand-top">SOFTCREATION / CHRISTMAS 2026</div>
          <h1 className="tv-title festive-gradient-text">
            {event.grand_reveal_unlocked
              ? 'THE GRAND REVEAL IS LIVE!'
              : event.gift_id_unlocked
              ? 'DIGITAL GIFT HUNT'
              : 'PROJECT SANTA 26'}
          </h1>
        </div>
        <button className="btn btn-outline" onClick={onBack}>
          <ArrowLeft size={16} /> Back
        </button>
      </div>

      {countdown !== null && countdown > 0 && (
        <div key={countdown} className="countdown-banner animate-zoom-beat">
          {countdown}
        </div>
      )}

      <div className="tv-stats-grid">
        <div className="tv-stat-card accent-card-1">
          <div className="tv-number">{active.length}</div>
          <div className="tv-label">Participants</div>
        </div>
        <div className="tv-stat-card accent-card-2">
          <div className="tv-number">
            {collectedCount}/{officeFactory.length}
          </div>
          <div className="tv-label">Office & Factory Collected</div>
        </div>
        <div className="tv-stat-card accent-card-3">
          <div className="tv-number">
            {remoteReadyCount}/{remotes.length}
          </div>
          <div className="tv-label">Remote Ready</div>
        </div>
      </div>

      <div className="tv-center-stage rainbow-border">
        <div className="animate-wobble" style={{ display: 'inline-block' }}>
          <Gift size={76} color="#FFD166" />
        </div>
        <h2>
          {event.grand_reveal_unlocked
            ? 'Check your phones now to meet your Secret Santa!'
            : event.gift_id_unlocked
            ? 'Open your app, check your Gift ID, and find your gift under the tree!'
            : 'Get ready! Secret Gift IDs will unlock shortly.'}
        </h2>
        <p className="muted">
          Zero Cost • Equal Appreciation • Maximum Surprise
        </p>
        <button className="btn btn-gold btn-shimmer" onClick={triggerCountdown}>
          Run 3-2-1 Stage Countdown
        </button>
      </div>
    </div>
  );
}
