import React, { useState } from 'react';
import { saveRuntimeConfig } from '../lib/supabase';

export default function ConfigModal() {
  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');

  const handleSave = (e) => {
    e.preventDefault();
    if (!url || !key) return;
    saveRuntimeConfig(url, key);
  };

  return (
    <div className="screen-center">
      <div className="card animate-pop-in">
        <div className="badge-gold">SETUP REQUIRED</div>
        <h2>Connect Supabase</h2>
        <p className="muted">
          Enter your Supabase Project URL and Anon Public Key (or set{' '}
          <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in GitHub Actions Secrets).
        </p>
        <form onSubmit={handleSave} className="stack">
          <label className="field">
            <span>Supabase URL</span>
            <input
              type="url"
              placeholder="https://xyzcompany.supabase.co"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Supabase Anon Key</span>
            <input
              type="text"
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              value={key}
              onChange={(e) => setKey(e.target.value)}
              required
            />
          </label>
          <button type="submit" className="btn btn-gold">
            Save & Connect
          </button>
        </form>
      </div>
    </div>
  );
}
