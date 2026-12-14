import React, { useState, useEffect } from 'react';
import { Gift, Lock, CheckCircle2, Sparkles, Video, LogOut } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { fireFestiveConfetti } from '../lib/santaLogic';
import {
  playSparkleChime,
  playCountdownTick,
  playRevealFanfare,
  playJingleBellsMelody,
} from '../lib/festiveAudio';

const CATEGORIES = [
  'Useful Accessories',
  'Technology',
  'Personal Care',
  'Food Hamper',
  'Other',
];

const BOX_STYLES = [
  'box-crimson',
  'box-emerald',
  'box-sapphire',
  'box-berry',
];

export default function EmployeeFlow({
  user,
  event,
  participants,
  onLogout,
  refreshAll,
}) {
  const [assignment, setAssignment] = useState(null);
  const [suggestion, setSuggestion] = useState(null);
  const [myGift, setMyGift] = useState(null);
  const [mySantaName, setMySantaName] = useState(null);
  const [selectedBox, setSelectedBox] = useState(0);
  const [openingBox, setOpeningBox] = useState(false);
  const [category, setCategory] = useState('Useful Accessories');
  const [suggestionText, setSuggestionText] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [revealCountdown, setRevealCountdown] = useState(null);
  const [showRevealAnim, setShowRevealAnim] = useState(false);

  const loadEmployeeState = async () => {
    setLoading(true);
    const { data: asg } = await supabase
      .from('secretsanta_assignments')
      .select('*')
      .eq('event_id', event.id)
      .eq('picker_id', user.id)
      .maybeSingle();

    setAssignment(asg || null);

    if (asg) {
      const { data: sug } = await supabase
        .from('secretsanta_suggestions')
        .select('*')
        .eq('assignment_id', asg.id)
        .maybeSingle();
      setSuggestion(sug || null);
      if (sug) {
        setCategory(sug.category || 'Useful Accessories');
        setSuggestionText(sug.suggestion_text || '');
      }
    }

    const { data: giftRow } = await supabase
      .from('secretsanta_gifts')
      .select('id, recipient_id, random_gift_id, packed_at, received_at')
      .eq('event_id', event.id)
      .eq('recipient_id', user.id)
      .maybeSingle();

    setMyGift(giftRow || null);

    if (event.grand_reveal_unlocked) {
      const { data: incoming } = await supabase
        .from('secretsanta_assignments')
        .select('picker_id')
        .eq('event_id', event.id)
        .eq('recipient_id', user.id)
        .maybeSingle();

      if (incoming) {
        const santa = participants.find((p) => p.id === incoming.picker_id);
        setMySantaName(santa ? santa.display_name : 'A Secret Colleague');
      }
    } else {
      setMySantaName(null);
    }

    setLoading(false);
  };

  useEffect(() => {
    loadEmployeeState();
  }, [user.id, event.id, event.phase, event.gift_id_unlocked, event.grand_reveal_unlocked]);

  const recipient = assignment
    ? participants.find((p) => p.id === assignment.recipient_id)
    : null;

  const handleOpenBox = async () => {
    if (!assignment || assignment.box_opened_at || submitting) return;
    setSubmitting(true);
    setOpeningBox(true);
    playSparkleChime();

    await new Promise((r) => setTimeout(r, 800));

    await supabase
      .from('secretsanta_assignments')
      .update({ box_opened_at: new Date().toISOString() })
      .eq('id', assignment.id)
      .is('box_opened_at', null);

    playJingleBellsMelody();
    fireFestiveConfetti(false);
    setOpeningBox(false);
    await loadEmployeeState();
    setSubmitting(false);
  };

  const handleSaveSuggestion = async (isSkipped = false) => {
    if (!assignment || submitting) return;
    setSubmitting(true);

    const payload = {
      assignment_id: assignment.id,
      category: isSkipped ? 'Other' : category,
      suggestion_text: isSkipped
        ? ''
        : suggestionText.trim().slice(0, event.max_suggestion_chars || 200),
      is_skipped: isSkipped,
      submitted_at: new Date().toISOString(),
    };

    await supabase
      .from('secretsanta_suggestions')
      .upsert(payload, { onConflict: 'assignment_id' });

    await supabase
      .from('secretsanta_assignments')
      .update({ suggestion_submitted_at: new Date().toISOString() })
      .eq('id', assignment.id);

    playSparkleChime();
    fireFestiveConfetti(false);
    await loadEmployeeState();
    await refreshAll();
    setSubmitting(false);
  };

  const handleConfirmReceived = async () => {
    if (!myGift || myGift.received_at || submitting) return;
    setSubmitting(true);
    await supabase
      .from('secretsanta_gifts')
      .update({ received_at: new Date().toISOString() })
      .eq('id', myGift.id)
      .is('received_at', null);

    playJingleBellsMelody();
    fireFestiveConfetti(false);
    await loadEmployeeState();
    await refreshAll();
    setSubmitting(false);
  };

  const handleStartRevealCountdown = () => {
    if (revealCountdown !== null) return;
    setRevealCountdown(3);
    playCountdownTick(false);

    const timer = setInterval(() => {
      setRevealCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setRevealCountdown(null);
          setShowRevealAnim(true);
          playRevealFanfare();
          fireFestiveConfetti(true);
          return null;
        }
        const nextVal = prev - 1;
        playCountdownTick(nextVal === 1);
        return nextVal;
      });
    }, 750);
  };

  if (loading) {
    return (
      <div className="screen-center">
        <div className="phone-card rainbow-border animate-pop-in">
          <div className="gift-hero animate-float">
            <Gift size={44} color="#FFD166" />
          </div>
          <p className="muted">Loading your Santa dashboard...</p>
        </div>
      </div>
    );
  }

  // GRAND REVEAL SCREEN
  if (event.grand_reveal_unlocked) {
    return (
      <div className="screen-center">
        <div className="phone-card rainbow-border reveal-glow animate-pop-in">
          <div className="brand-top">SECRET SANTA 2026</div>
          <h1 className="hero-title festive-gradient-text">The Grand Reveal</h1>
          <p className="hero-subtitle">The person who picked your name</p>

          {revealCountdown !== null ? (
            <div className="reveal-countdown-box">
              <div key={revealCountdown} className="reveal-count-num animate-zoom-beat">
                {revealCountdown}
              </div>
              <p className="muted small">Get ready...</p>
            </div>
          ) : !showRevealAnim ? (
            <div className="stack" style={{ marginTop: 24 }}>
              <div className="gift-hero animate-wobble">
                <Sparkles size={56} color="#FFD166" />
              </div>
              <button
                className="btn btn-gold btn-shimmer"
                onClick={handleStartRevealCountdown}
              >
                Tap to Reveal Your Secret Santa!
              </button>
            </div>
          ) : (
            <div className="reveal-box animate-flip-reveal">
              <div className="avatar-circle animate-pop-in">
                {(mySantaName || 'S').charAt(0).toUpperCase()}
              </div>
              <h2 className="santa-name festive-gradient-text">{mySantaName || 'Secret Santa'}</h2>
              <div className="badge-gold">Your Secret Santa</div>
              <p className="reveal-copy">
                Your Secret Santa is <strong>{mySantaName}</strong>. Your gift was
                specially prepared and funded by <strong>SoftCreation</strong>.
              </p>
              <p className="merry-text">Merry Christmas!</p>
            </div>
          )}

          <button className="link-btn top-gap" onClick={onLogout}>
            <LogOut size={14} /> Switch User
          </button>
        </div>
      </div>
    );
  }

  // BEFORE DRAW IS RUN
  if (!assignment) {
    return (
      <div className="screen-center">
        <div className="phone-card rainbow-border animate-pop-in">
          <div className="brand-top">SECRET SANTA 2026</div>
          <h2 className="hero-title festive-gradient-text">Hi, {user.display_name}!</h2>
          <div className="gift-hero animate-float">
            <Gift size={52} color="#FFD166" />
          </div>
          <p className="hero-subtitle">
            Waiting for Admin to start the Secret Santa draw. Check back soon!
          </p>
          <button className="btn btn-outline" onClick={loadEmployeeState}>
            Refresh Status
          </button>
          <button className="link-btn top-gap" onClick={onLogout}>
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </div>
    );
  }

  // STEP 1: MYSTERY BOX SELECTION
  if (!assignment.box_opened_at) {
    return (
      <div className="screen-center">
        <div className="phone-card rainbow-border animate-pop-in">
          <div className="brand-top">SECRET SANTA</div>
          <div className="brand-sub">SOFTCREATION 2026</div>
          <h2 className="hero-title festive-gradient-text">Choose your mystery box</h2>
          <p className="hero-subtitle">Tap one box to reveal your match</p>

          <div className="box-grid">
            {BOX_STYLES.map((styleClass, idx) => (
              <button
                key={idx}
                type="button"
                className={`mystery-box ${styleClass} ${
                  selectedBox === idx ? 'box-selected' : ''
                } ${openingBox && selectedBox === idx ? 'box-opening' : ''}`}
                onClick={() => {
                  if (!openingBox) {
                    setSelectedBox(idx);
                    playSparkleChime();
                  }
                }}
              >
                <div className="box-ribbon-v" />
                <div className="box-ribbon-h" />
                <Gift
                  size={42}
                  color="#FFF8E7"
                  style={{ position: 'relative', zIndex: 2 }}
                />
              </button>
            ))}
          </div>

          <button
            className="btn btn-gold btn-shimmer"
            disabled={submitting}
            onClick={handleOpenBox}
          >
            {openingBox ? 'Unwrapping magic...' : 'Open selected box'}
          </button>
          <p className="footer-note">Private • One match per person</p>
        </div>
      </div>
    );
  }

  // STEP 2: RECIPIENT SHOWN -> GIFT SUGGESTION FORM
  if (!suggestion) {
    return (
      <div className="screen-center">
        <div className="phone-card rainbow-border animate-pop-in">
          <div className="brand-top">SECRET SANTA 2026</div>
          <h2 className="hero-title festive-gradient-text">Your secret recipient</h2>
          <p className="hero-subtitle">Only you can see this name</p>

          <div className="recipient-banner animate-flip-reveal">
            <div className="avatar-circle">
              {(recipient?.display_name || '?').charAt(0).toUpperCase()}
            </div>
            <div className="recipient-name">{recipient?.display_name}</div>
            <div className="muted small">{recipient?.work_mode} Team</div>
          </div>

          <div className="divider" />

          <h3 className="section-heading">Suggest a gift</h3>
          <p className="muted small">
            No payment or shopping required • Budget set by management • Your contribution: Rs. 0
          </p>

          <div className="stack">
            <label className="field">
              <span>Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>
                Gift Idea ({suggestionText.length}/{event.max_suggestion_chars || 200})
              </span>
              <textarea
                rows={3}
                maxLength={event.max_suggestion_chars || 200}
                placeholder="e.g., A reusable insulated bottle or a desk organizer..."
                value={suggestionText}
                onChange={(e) => setSuggestionText(e.target.value)}
              />
            </label>

            <button
              type="button"
              className="btn btn-gold btn-shimmer"
              disabled={submitting}
              onClick={() => handleSaveSuggestion(false)}
            >
              {submitting ? 'Submitting...' : 'Confirm & submit'}
            </button>

            <button
              type="button"
              className="btn btn-outline"
              disabled={submitting}
              onClick={() => handleSaveSuggestion(true)}
            >
              Skip / No idea (Let AI & Admin pick)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // STEP 3: MISSION COMPLETE
  if (!event.gift_id_unlocked) {
    return (
      <div className="screen-center">
        <div className="phone-card rainbow-border animate-pop-in">
          <div className="brand-top">SECRET SANTA 2026</div>
          <h2 className="hero-title festive-gradient-text">Mission complete!</h2>
          <p className="hero-subtitle">Your suggestion has been submitted</p>

          <div className="status-panel">
            <div className="animate-pulse-slow">
              <Lock size={34} color="#FFD166" />
            </div>
            <div className="locked-id">Gift ID: LOCKED</div>
            <p className="muted small">
              Something magical is coming... Wait for the live event countdown to unlock your secret Gift ID.
            </p>
            <div className="pill-row">
              <span className="pill">Matched: {recipient?.display_name}</span>
              <span className="pill">Contribution: Rs. 0</span>
            </div>
          </div>

          <button className="btn btn-outline" onClick={refreshAll}>
            Check Event Status
          </button>
          <button className="link-btn top-gap" onClick={onLogout}>
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </div>
    );
  }

  // STEP 4: REMOTE PARTICIPANT VIEW
  if (user.work_mode === 'REMOTE') {
    return (
      <div className="screen-center">
        <div className="phone-card rainbow-border animate-pop-in">
          <div className="brand-top">SECRET SANTA 2026</div>
          <h2 className="hero-title festive-gradient-text">Your gift is reserved</h2>
          <p className="hero-subtitle">Join the live event from home</p>

          <div className="gift-id-card animate-flip-reveal">
            <div className="muted small">YOUR GIFT ID</div>
            <div className="big-gift-code">
              {myGift?.random_gift_id || 'PENDING'}
            </div>
            <div className="status-tag">
              {user.remote_verified ? 'Reserved & verified' : 'Waiting for live call verification'}
            </div>
          </div>

          {event.live_call_url ? (
            <a
              href={event.live_call_url}
              target="_blank"
              rel="noreferrer"
              className="btn btn-gold btn-shimmer"
              style={{
                textDecoration: 'none',
                display: 'inline-flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Video size={18} /> Join live event
            </a>
          ) : (
            <p className="muted small">Live video call link will appear here.</p>
          )}

          <p className="footer-note">
            Courier after the event • Keep the mystery alive!
          </p>
          <button className="link-btn top-gap" onClick={onLogout}>
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </div>
    );
  }

  // STEP 4: OFFICE / FACTORY DIGITAL GIFT HUNT
  return (
    <div className="screen-center">
      <div className="phone-card rainbow-border animate-pop-in">
        <div className="brand-top">SECRET SANTA 2026</div>
        <h2 className="hero-title festive-gradient-text">
          {myGift?.received_at ? 'Gift received!' : 'Your gift is waiting!'}
        </h2>
        <p className="hero-subtitle">
          {myGift?.received_at
            ? 'Waiting for all participants before Grand Reveal'
            : 'Find your code under the Christmas tree'}
        </p>

        <div className="gift-id-card animate-flip-reveal">
          <div className="muted small">YOUR SECRET GIFT ID</div>
          <div className="big-gift-code">
            {myGift?.random_gift_id || 'PENDING'}
          </div>
          <div className="muted small">Match the exact code on the tag</div>
        </div>

        {!myGift?.received_at ? (
          <button
            className="btn btn-gold btn-shimmer"
            disabled={submitting || !myGift}
            onClick={handleConfirmReceived}
          >
            {submitting ? 'Confirming...' : 'I received my gift'}
          </button>
        ) : (
          <div className="status-panel animate-pop-in">
            <CheckCircle2 size={36} color="#06D6A0" />
            <div className="locked-id">Grand Reveal: LOCKED</div>
            <p className="muted small">
              Waiting for everyone to collect their gifts and Admin approval. Keep the mystery alive!
            </p>
          </div>
        )}

        <button className="btn btn-outline top-gap" onClick={refreshAll}>
          Refresh Progress
        </button>
        <button className="link-btn top-gap" onClick={onLogout}>
          <LogOut size={14} /> Sign out
        </button>
      </div>
    </div>
  );
}
