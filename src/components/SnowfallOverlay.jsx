import React from 'react';

const FLAKES = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  left: `${(i * 4.2 + (i % 3) * 2) % 100}%`,
  duration: `${8 + (i % 7) * 1.8}s`,
  delay: `-${(i * 1.3) % 9}s`,
  size: `${4 + (i % 4) * 2}px`,
  opacity: 0.22 + (i % 5) * 0.1,
}));

export default function SnowfallOverlay() {
  return (
    <div className="snow-container" aria-hidden="true">
      {FLAKES.map((f) => (
        <span
          key={f.id}
          className="snowflake"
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
