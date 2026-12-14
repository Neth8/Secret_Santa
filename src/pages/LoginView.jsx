import React, { useState } from 'react';
import { Gift, Sparkles } from 'lucide-react';
import { playSparkleChime } from '../lib/festiveAudio';

export default function LoginView({ participants, onLogin, onOpenTv, onOpenAdmin }) {
  const [nameInput, setNameInput] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = nameInput.trim().toLowerCase();
    if (!cleaned) {
      setError('Please enter or select your name.');
      return;
    }
    const found = participants.find(
      (p) => p.is_active && p.display_name.trim().toLowerCase() === cleaned
    );
    if (!found) {
      setError('Name not found in the active participant list. Check spelling or ask Admin.');
      return;
    }
    setError('');
    playSparkleChime();
    onLogin(found);
  };

  return (
    <div className="screen-center">
      <div className="phone-card rainbow-border animate-pop-in">
        <div className="brand-top">
          <Sparkles size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} />
          SECRET SANTA
        </div>
        <div className="brand-sub">SOFTCREATION 2026</div>

        <div className="gift-hero animate-float">
          <Gift size={56} color="#FFD166" strokeWidth={2} />
        </div>

        <h1 className="hero-title festive-gradient-text">Welcome, Santa!</h1>
        <p className="hero-subtitle">Your Christmas adventure starts here</p>

        <form onSubmit={handleSubmit} className="stack">
          <label className="field">
            <span>Your Name</span>
            <input
              type="text"
              list="participant-names"
              placeholder="Type or select your name..."
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              autoComplete="off"
            />
            <datalist id="participant-names">
              {participants
                .filter((p) => p.is_active)
                .map((p) => (
                  <option key={p.id} value={p.display_name} />
                ))}
            </datalist>
          </label>

          {error && <div className="error-box animate-shake">{error}</div>}

          <button type="submit" className="btn btn-gold btn-shimmer">
            Sign in
          </button>
        </form>

        <p className="footer-note">Private • One match per person • Rs. 0 Contribution</p>

        <div className="quick-links">
          <button type="button" className="link-btn" onClick={onOpenTv}>
            TV Live Board
          </button>
          <span>•</span>
          <button type="button" className="link-btn" onClick={onOpenAdmin}>
            Admin Center
          </button>
        </div>
      </div>
    </div>
  );
}
