import React from 'react';

const ITEMS = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${(i * 3.6 + (i % 4) * 1.5) % 100}%`,
  duration: `${7 + (i % 7) * 1.6}s`,
  delay: `-${(i * 1.1) % 9}s`,
  size: `${5 + (i % 4) * 2.5}px`,
  opacity: 0.3 + (i % 5) * 0.12,
  isStar: i % 5 === 0,
}));

export default function SnowfallOverlay() {
  return (
    <div className="snow-container" aria-hidden="true">
      {/* Festive glowing Christmas light string across the top */}
      <div className="fairy-lights">
        {Array.from({ length: 16 }, (_, idx) => (
          <span key={idx} className={`fairy-bulb bulb-${idx % 4}`} />
        ))}
      </div>

      {ITEMS.map((f) => (
        <span
          key={f.id}
          className={f.isStar ? 'starflake' : 'snowflake'}
          style={{
            left: f.left,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: f.duration,
            animationDelay: f.delay,
          }}
        />
      ))}
    </div>
  );
}
