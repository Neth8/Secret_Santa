import React, { useState, useEffect } from 'react';
import { isConfigured, supabase } from './lib/supabase';
import ConfigModal from './components/ConfigModal';
import LoginView from './pages/LoginView';
import EmployeeFlow from './pages/EmployeeFlow';
import TvBoard from './pages/TvBoard';
import AdminPanel from './pages/AdminPanel';

export default function App() {
  const [view, setView] = useState('login'); // login | employee | tv | admin
  const [currentUser, setCurrentUser] = useState(null);
  const [event, setEvent] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [gifts, setGifts] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    if (!isConfigured) return;

    const { data: ev } = await supabase
      .from('secretsanta_events')
      .select('*')
      .limit(1)
      .maybeSingle();

    if (!ev) {
      setLoading(false);
      return;
    }
    setEvent(ev);

    const [pRes, aRes, sRes, cRes, gRes] = await Promise.all([
      supabase
        .from('secretsanta_participants')
        .select('*')
        .eq('event_id', ev.id)
        .order('display_name'),
      supabase.from('secretsanta_assignments').select('*').eq('event_id', ev.id),
      supabase.from('secretsanta_suggestions').select('*'),
      supabase.from('secretsanta_catalog').select('*').eq('event_id', ev.id),
      supabase.from('secretsanta_gifts').select('*').eq('event_id', ev.id),
    ]);

    const pList = pRes.data || [];
    setParticipants(pList);
    setAssignments(aRes.data || []);
    setSuggestions(sRes.data || []);
    setCatalog(cRes.data || []);
    setGifts(gRes.data || []);

    // Restore saved session user if still valid
    const savedId = sessionStorage.getItem('ss_user_id');
    if (savedId) {
      const matched = pList.find((p) => p.id === savedId);
      if (matched) {
        setCurrentUser(matched);
        if (view === 'login') setView('employee');
      }
    }

    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  if (!isConfigured) {
    return <ConfigModal />;
  }

  if (loading) {
    return (
      <div className="screen-center">
        <div className="phone-card">
          <p className="muted">Connecting to SoftCreation Secret Santa 2026...</p>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="screen-center">
        <div className="phone-card">
          <h2>Database Tables Not Found</h2>
          <p className="muted small">
            Run <code>supabase/001_secretsanta_schema.sql</code> in your Supabase SQL Editor first, then refresh this page.
          </p>
        </div>
      </div>
    );
  }

  const handleLogin = (participant) => {
    sessionStorage.setItem('ss_user_id', participant.id);
    setCurrentUser(participant);
    setView('employee');
  };

  const handleLogout = () => {
    sessionStorage.removeItem('ss_user_id');
    setCurrentUser(null);
    setView('login');
  };

  if (view === 'tv') {
    return (
      <TvBoard
        event={event}
        participants={participants}
        gifts={gifts}
        onBack={() => setView(currentUser ? 'employee' : 'login')}
        refreshAll={loadAll}
      />
    );
  }

  if (view === 'admin') {
    return (
      <AdminPanel
        event={event}
        participants={participants}
        assignments={assignments}
        suggestions={suggestions}
        catalog={catalog}
        gifts={gifts}
        onBack={() => setView(currentUser ? 'employee' : 'login')}
        refreshAll={loadAll}
      />
    );
  }

  if (view === 'employee' && currentUser) {
    return (
      <EmployeeFlow
        user={currentUser}
        event={event}
        participants={participants}
        onLogout={handleLogout}
        refreshAll={loadAll}
      />
    );
  }

  return (
    <LoginView
      participants={participants}
      onLogin={handleLogin}
      onOpenTv={() => setView('tv')}
      onOpenAdmin={() => setView('admin')}
    />
  );
}
