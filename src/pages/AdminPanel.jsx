import React, { useState } from 'react';
import {
  Users,
  Shuffle,
  Gift,
  PackageCheck,
  Unlock,
  Sparkles,
  Plus,
  Trash2,
  ArrowLeft,
  Check,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  generateDerangement,
  generateUniqueGiftCode,
  recommendFromCatalog,
} from '../lib/santaLogic';

export default function AdminPanel({
  event,
  participants,
  assignments,
  suggestions,
  catalog,
  gifts,
  onBack,
  refreshAll,
}) {
  const [unlockedAdmin, setUnlockedAdmin] = useState(false);
  const [passInput, setPassInput] = useState('');
  const [passError, setPassError] = useState('');
  const [tab, setTab] = useState('participants');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  // Add Participant state
  const [newName, setNewName] = useState('');
  const [newMode, setNewMode] = useState('OFFICE');

  // Add Catalog state
  const [sku, setSku] = useState('');
  const [itemName, setItemName] = useState('');
  const [itemCat, setItemCat] = useState('Useful Accessories');
  const [itemPrice, setItemPrice] = useState('');

  // Event settings state
  const [liveUrl, setLiveUrl] = useState(event.live_call_url || '');
  const [minBudget, setMinBudget] = useState(event.min_budget || 3000);
  const [maxBudget, setMaxBudget] = useState(event.max_budget || 5000);

  const handleAdminAuth = async (e) => {
    e.preventDefault();
    const { data } = await supabase
      .from('secretsanta_settings')
      .select('admin_passcode')
      .eq('id', 1)
      .maybeSingle();

    const expected = data?.admin_passcode || 'santa2026';
    if (passInput.trim() === expected) {
      setUnlockedAdmin(true);
      setPassError('');
    } else {
      setPassError('Incorrect admin passcode (default: santa2026).');
    }
  };

  const logAction = async (action, details = {}) => {
    await supabase.from('secretsanta_audit_logs').insert({
      event_id: event.id,
      actor_label: 'Admin',
      action,
      details,
    });
  };

  if (!unlockedAdmin) {
    return (
      <div className="screen-center">
        <div className="phone-card">
          <div className="badge-gold">RESTRICTED ADMIN</div>
          <h2>Admin Center</h2>
          <p className="muted small">Enter the coordinator passcode to manage the event.</p>
          <form onSubmit={handleAdminAuth} className="stack">
            <input
              type="password"
              placeholder="Passcode (default: santa2026)"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
            />
            {passError && <div className="error-box">{passError}</div>}
            <button type="submit" className="btn btn-gold">
              Enter Admin Center
            </button>
          </form>
          <button className="link-btn top-gap" onClick={onBack}>
            <ArrowLeft size={14} /> Back to Login
          </button>
        </div>
      </div>
    );
  }

  // Add Participant
  const handleAddParticipant = async (e) => {
    e.preventDefault();
    if (!newName.trim() || busy) return;
    setBusy(true);
    setMsg('');
    const { error } = await supabase.from('secretsanta_participants').insert({
      event_id: event.id,
      display_name: newName.trim(),
      work_mode: newMode,
    });
    if (error) setMsg(error.message);
    else {
      setNewName('');
      await logAction('ADD_PARTICIPANT', { name: newName.trim(), mode: newMode });
      await refreshAll();
    }
    setBusy(false);
  };

  const handleRemoveParticipant = async (id) => {
    if (assignments.length > 0) {
      setMsg('Reset the draw before deleting participants.');
      return;
    }
    await supabase.from('secretsanta_participants').delete().eq('id', id);
    await refreshAll();
  };

  // Run Random Draw + Pre-create Gift IDs for every recipient
  const handleRunDraw = async () => {
    if (busy) return;
    setBusy(true);
    setMsg('');
    try {
      const pairs = generateDerangement(participants);
      const rows = pairs.map((p) => ({
        event_id: event.id,
        picker_id: p.picker_id,
        recipient_id: p.recipient_id,
      }));

      const { error: drawErr } = await supabase
        .from('secretsanta_assignments')
        .insert(rows);
      if (drawErr) throw drawErr;

      // Generate unique GFT-XXX codes for every recipient
      const usedCodes = new Set(gifts.map((g) => g.random_gift_id));
      const giftRows = pairs.map((p) => ({
        event_id: event.id,
        recipient_id: p.recipient_id,
        random_gift_id: generateUniqueGiftCode(usedCodes),
      }));

      const { error: giftErr } = await supabase
        .from('secretsanta_gifts')
        .upsert(giftRows, { onConflict: 'recipient_id' });
      if (giftErr) throw giftErr;

      await supabase
        .from('secretsanta_events')
        .update({ phase: 'DRAW_OPEN', updated_at: new Date().toISOString() })
        .eq('id', event.id);

      await logAction('RUN_DRAW', { count: pairs.length });
      setMsg(`Draw completed for ${pairs.length} participants!`);
      await refreshAll();
    } catch (err) {
      setMsg(err.message);
    }
    setBusy(false);
  };

  const handleResetDraw = async () => {
    if (!window.confirm('Reset all assignments, suggestions, and gift IDs?')) return;
    setBusy(true);
    await supabase.from('secretsanta_gifts').delete().eq('event_id', event.id);
    await supabase.from('secretsanta_assignments').delete().eq('event_id', event.id);
    await supabase
      .from('secretsanta_events')
      .update({
        phase: 'DRAW_OPEN',
        gift_id_unlocked: false,
        grand_reveal_unlocked: false,
      })
      .eq('id', event.id);
    await logAction('RESET_DRAW');
    setMsg('Draw reset.');
    await refreshAll();
    setBusy(false);
  };

  // Add Catalog Item
  const handleAddCatalog = async (e) => {
    e.preventDefault();
    if (!sku.trim() || !itemName.trim()) return;
    setBusy(true);
    await supabase.from('secretsanta_catalog').insert({
      event_id: event.id,
      sku: sku.trim(),
      item_name: itemName.trim(),
      category: itemCat,
      price: Number(itemPrice) || 0,
      in_stock: true,
    });
    setSku('');
    setItemName('');
    setItemPrice('');
    await refreshAll();
    setBusy(false);
  };

  // Approve Gift Item for Recipient
  const handleApproveGift = async (recipientId, catalogId, note, cost) => {
    await supabase
      .from('secretsanta_gifts')
      .update({
        approved_catalog_id: catalogId || null,
        custom_gift_note: note,
        approved_cost: Number(cost) || 0,
      })
      .eq('recipient_id', recipientId);
    await logAction('APPROVE_GIFT', { recipientId, catalogId, note, cost });
    await refreshAll();
  };

  // Toggle Packed
  const handleTogglePacked = async (gift) => {
    await supabase
      .from('secretsanta_gifts')
      .update({ packed_at: gift.packed_at ? null : new Date().toISOString() })
      .eq('id', gift.id);
    await refreshAll();
  };

  // Toggle Remote Verified
  const handleToggleRemoteVerified = async (participant) => {
    await supabase
      .from('secretsanta_participants')
      .update({ remote_verified: !participant.remote_verified })
      .eq('id', participant.id);
    await logAction('REMOTE_VERIFY', {
      name: participant.display_name,
      verified: !participant.remote_verified,
    });
    await refreshAll();
  };

  // Update Courier Tracking
  const handleSaveTracking = async (giftId, tracking) => {
    await supabase
      .from('secretsanta_gifts')
      .update({ courier_tracking: tracking })
      .eq('id', giftId);
    await refreshAll();
  };

  // Event Phase Controls
  const handleUpdateEventFlags = async (updates, actionLabel) => {
    setBusy(true);
    await supabase
      .from('secretsanta_events')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', event.id);
    await logAction(actionLabel, updates);
    await refreshAll();
    setBusy(false);
  };

  // Readiness Check for Grand Reveal
  const active = participants.filter((p) => p.is_active);
  const allReady =
    active.length >= 2 &&
    active.every((p) => {
      if (p.absent_approved) return true;
      if (p.work_mode === 'REMOTE') return p.remote_verified;
      const g = gifts.find((item) => item.recipient_id === p.id);
      return Boolean(g?.received_at);
    });

  const packedCount = gifts.filter((g) => g.packed_at).length;

  return (
    <div className="admin-layout">
      <div className="admin-topbar">
        <div>
          <div className="badge-gold">RESTRICTED ADMIN DASHBOARD</div>
          <h2>{event.title}</h2>
        </div>
        <button className="btn btn-outline" onClick={onBack}>
          <ArrowLeft size={16} /> Exit Admin
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-val">{active.length}</div>
          <div className="kpi-lbl">Participants</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-val">
            {assignments.length}/{active.length}
          </div>
          <div className="kpi-lbl">Draw Done</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-val">
            {packedCount}/{active.length}
          </div>
          <div className="kpi-lbl">Packed</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-val">{event.phase}</div>
          <div className="kpi-lbl">Current Phase</div>
        </div>
      </div>

      {msg && <div className="info-banner">{msg}</div>}

      {/* Navigation Tabs */}
      <div className="tab-bar">
        <button
          className={`tab-btn ${tab === 'participants' ? 'active' : ''}`}
          onClick={() => setTab('participants')}
        >
          <Users size={16} /> 1. Staff & Draw
        </button>
        <button
          className={`tab-btn ${tab === 'catalog' ? 'active' : ''}`}
          onClick={() => setTab('catalog')}
        >
          <Gift size={16} /> 2. Catalogue & Suggestions
        </button>
        <button
          className={`tab-btn ${tab === 'packing' ? 'active' : ''}`}
          onClick={() => setTab('packing')}
        >
          <PackageCheck size={16} /> 3. Packing & Gift IDs
        </button>
        <button
          className={`tab-btn ${tab === 'live' ? 'active' : ''}`}
          onClick={() => setTab('live')}
        >
          <Sparkles size={16} /> 4. Live Event & Reveal
        </button>
      </div>

      {/* TAB 1: STAFF & DRAW */}
      {tab === 'participants' && (
        <div className="admin-card">
          <h3>Manage Staff List</h3>
          <form onSubmit={handleAddParticipant} className="inline-form">
            <input
              type="text"
              placeholder="Employee Display Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <select value={newMode} onChange={(e) => setNewMode(e.target.value)}>
              <option value="OFFICE">OFFICE</option>
              <option value="FACTORY">FACTORY</option>
              <option value="REMOTE">REMOTE</option>
            </select>
            <button type="submit" className="btn btn-gold" disabled={busy}>
              <Plus size={16} /> Add
            </button>
          </form>

          <div className="action-row">
            {assignments.length === 0 ? (
              <button
                className="btn btn-gold"
                onClick={handleRunDraw}
                disabled={busy || active.length < 2}
              >
                <Shuffle size={16} /> Freeze List & Run Random Draw
              </button>
            ) : (
              <button className="btn btn-danger" onClick={handleResetDraw}>
                Reset Draw
              </button>
            )}
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Work Mode</th>
                <th>Box Opened</th>
                <th>Suggestion</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {participants.map((p) => {
                const asg = assignments.find((a) => a.picker_id === p.id);
                return (
                  <tr key={p.id}>
                    <td>{p.display_name}</td>
                    <td>
                      <span className="pill">{p.work_mode}</span>
                    </td>
                    <td>{asg?.box_opened_at ? 'Yes' : 'No'}</td>
                    <td>{asg?.suggestion_submitted_at ? 'Submitted' : 'Pending'}</td>
                    <td>
                      <button
                        className="icon-btn"
                        onClick={() => handleRemoveParticipant(p.id)}
                        title="Remove"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: CATALOGUE & SUGGESTIONS */}
      {tab === 'catalog' && (
        <div className="stack">
          <div className="admin-card">
            <h3>Approved Gift Catalogue & Budget</h3>
            <div className="inline-form">
              <label className="field">
                <span>Min Budget (Rs.)</span>
                <input
                  type="number"
                  value={minBudget}
                  onChange={(e) => setMinBudget(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Max Budget (Rs.)</span>
                <input
                  type="number"
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(e.target.value)}
                />
              </label>
              <button
                className="btn btn-outline"
                onClick={() =>
                  handleUpdateEventFlags(
                    { min_budget: Number(minBudget), max_budget: Number(maxBudget) },
                    'UPDATE_BUDGET'
                  )
                }
              >
                Save Budget
              </button>
            </div>

            <form onSubmit={handleAddCatalog} className="inline-form top-gap">
              <input
                type="text"
                placeholder="SKU (e.g. SKU-101)"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
              />
              <input
                type="text"
                placeholder="Item Name"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
              />
              <select value={itemCat} onChange={(e) => setItemCat(e.target.value)}>
                <option>Useful Accessories</option>
                <option>Technology</option>
                <option>Personal Care</option>
                <option>Food Hamper</option>
                <option>Other</option>
              </select>
              <input
                type="number"
                placeholder="Price (Rs.)"
                value={itemPrice}
                onChange={(e) => setItemPrice(e.target.value)}
              />
              <button type="submit" className="btn btn-gold">
                <Plus size={16} /> Add Item
              </button>
            </form>

            <div className="pill-row top-gap">
              {catalog.map((c) => (
                <span key={c.id} className="pill">
                  {c.sku}: {c.item_name} (Rs. {c.price})
                </span>
              ))}
            </div>
          </div>

          <div className="admin-card">
            <h3>Recipient Suggestions & Smart Catalogue Shortlist</h3>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Recipient</th>
                  <th>Secret Suggestion</th>
                  <th>Smart Shortlist (In Budget)</th>
                  <th>Approved Gift</th>
                </tr>
              </thead>
              <tbody>
                {active.map((recipient) => {
                  const asg = assignments.find((a) => a.recipient_id === recipient.id);
                  const sug = asg
                    ? suggestions.find((s) => s.assignment_id === asg.id)
                    : null;
                  const gift = gifts.find((g) => g.recipient_id === recipient.id);
                  const recs = recommendFromCatalog({
                    suggestion: sug,
                    catalog,
                    minBudget,
                    maxBudget,
                  });

                  return (
                    <tr key={recipient.id}>
                      <td>
                        <strong>{recipient.display_name}</strong>
                        <div className="muted small">{recipient.work_mode}</div>
                      </td>
                      <td>
                        {sug ? (
                          sug.is_skipped ? (
                            <span className="muted">Skipped by Santa</span>
                          ) : (
                            <div>
                              <span className="badge-gold">{sug.category}</span>
                              <div>{sug.suggestion_text}</div>
                            </div>
                          )
                        ) : (
                          <span className="muted">Waiting...</span>
                        )}
                      </td>
                      <td>
                        {recs.length > 0 ? (
                          <div className="stack-xs">
                            {recs.map((r) => (
                              <button
                                key={r.id}
                                className="mini-btn"
                                onClick={() =>
                                  handleApproveGift(
                                    recipient.id,
                                    r.id,
                                    r.item_name,
                                    r.price
                                  )
                                }
                              >
                                Pick: {r.item_name} (Rs. {r.price})
                              </button>
                            ))}
                          </div>
                        ) : (
                          <span className="muted small">Add items in budget</span>
                        )}
                      </td>
                      <td>
                        {gift?.custom_gift_note ? (
                          <span className="status-ok">
                            <Check size={14} /> {gift.custom_gift_note} (Rs.{' '}
                            {gift.approved_cost})
                          </span>
                        ) : (
                          <span className="muted">Not approved yet</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PACKING & RANDOM GIFT IDS */}
      {tab === 'packing' && (
        <div className="admin-card">
          <h3>Secret Packing & Tag Verification</h3>
          <p className="muted small">
            Write ONLY the Random Gift ID on the outside tag. Never write recipient or sender names.
          </p>
          <table className="data-table">
            <thead>
              <tr>
                <th>Gift ID Tag</th>
                <th>Recipient (Internal Only)</th>
                <th>Approved Item</th>
                <th>Packed</th>
                <th>Remote Courier Tracking</th>
              </tr>
            </thead>
            <tbody>
              {gifts.map((g) => {
                const rec = participants.find((p) => p.id === g.recipient_id);
                return (
                  <tr key={g.id}>
                    <td>
                      <strong className="gift-tag-pill">{g.random_gift_id}</strong>
                    </td>
                    <td>
                      {rec?.display_name} ({rec?.work_mode})
                    </td>
                    <td>{g.custom_gift_note || 'Pending approval'}</td>
                    <td>
                      <button
                        className={`btn ${g.packed_at ? 'btn-gold' : 'btn-outline'}`}
                        onClick={() => handleTogglePacked(g)}
                      >
                        {g.packed_at ? 'Packed ✓' : 'Mark Packed'}
                      </button>
                    </td>
                    <td>
                      {rec?.work_mode === 'REMOTE' ? (
                        <input
                          type="text"
                          placeholder="Post-event tracking #"
                          defaultValue={g.courier_tracking || ''}
                          onBlur={(e) => handleSaveTracking(g.id, e.target.value)}
                        />
                      ) : (
                        <span className="muted small">Office pickup</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: LIVE EVENT & GRAND REVEAL */}
      {tab === 'live' && (
        <div className="stack">
          <div className="admin-card">
            <h3>Live Event & Countdown Controls</h3>

            <div className="inline-form">
              <input
                type="url"
                placeholder="Google Meet / Zoom Link for Remote Staff"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
              />
              <button
                className="btn btn-outline"
                onClick={() =>
                  handleUpdateEventFlags(
                    { live_call_url: liveUrl.trim() },
                    'SET_LIVE_CALL_URL'
                  )
                }
              >
                Save Call Link
              </button>
            </div>

            <div className="control-grid top-gap">
              <div className="control-box">
                <h4>Step 1: Unlock Gift IDs</h4>
                <p className="muted small">
                  Reveals each employee&apos;s secret Gift ID on their phone so they can find their gift under the tree.
                </p>
                <button
                  className="btn btn-gold"
                  disabled={event.gift_id_unlocked || gifts.length === 0}
                  onClick={() =>
                    handleUpdateEventFlags(
                      { phase: 'GIFT_UNLOCKED', gift_id_unlocked: true },
                      'UNLOCK_GIFT_IDS'
                    )
                  }
                >
                  <Unlock size={16} />{' '}
                  {event.gift_id_unlocked ? 'Gift IDs Unlocked ✓' : 'Unlock Gift IDs Now'}
                </button>
              </div>

              <div className="control-box">
                <h4>Step 2: Grand Reveal</h4>
                <p className="muted small">
                  Unlocks who picked whom across all employee phones simultaneously.
                </p>
                <button
                  className="btn btn-gold"
                  disabled={event.grand_reveal_unlocked || !event.gift_id_unlocked}
                  onClick={() => {
                    if (
                      !allReady &&
                      !window.confirm(
                        'Not all participants are marked received/verified yet. Override and start Grand Reveal anyway?'
                      )
                    ) {
                      return;
                    }
                    handleUpdateEventFlags(
                      { phase: 'REVEALED', grand_reveal_unlocked: true },
                      'TRIGGER_GRAND_REVEAL'
                    );
                  }}
                >
                  <Sparkles size={16} />{' '}
                  {event.grand_reveal_unlocked
                    ? 'Grand Reveal Active ✓'
                    : allReady
                    ? 'Start Grand Reveal!'
                    : 'Override & Start Grand Reveal'}
                </button>
              </div>
            </div>
          </div>

          <div className="admin-card">
            <h3>Live Collection & Remote Verification Status</h3>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Participant</th>
                  <th>Mode</th>
                  <th>Gift ID</th>
                  <th>Status / Action</th>
                </tr>
              </thead>
              <tbody>
                {active.map((p) => {
                  const g = gifts.find((item) => item.recipient_id === p.id);
                  return (
                    <tr key={p.id}>
                      <td>{p.display_name}</td>
                      <td>{p.work_mode}</td>
                      <td>{g?.random_gift_id || '-'}</td>
                      <td>
                        {p.work_mode === 'REMOTE' ? (
                          <button
                            className={`btn ${
                              p.remote_verified ? 'btn-gold' : 'btn-outline'
                            }`}
                            onClick={() => handleToggleRemoteVerified(p)}
                          >
                            {p.remote_verified
                              ? 'Reserved & Verified ✓'
                              : 'Verify Remote Gift on Camera'}
                          </button>
                        ) : g?.received_at ? (
                          <span className="status-ok">Collected ✓</span>
                        ) : (
                          <span className="muted">Waiting for pickup...</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
