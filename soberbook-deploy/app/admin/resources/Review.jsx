'use client';

import { useMemo, useState } from 'react';
import { browserClient } from '../../../lib/supabase-browser';
import { CATS, catLabel } from '../../../lib/rm/community';

const box = { border: '1px solid rgba(127,127,127,.3)', borderRadius: 12, padding: 12, display: 'grid', gap: 6 };
const inp = { width: '100%', padding: '6px 8px', borderRadius: 8, border: '1px solid rgba(127,127,127,.4)', background: 'transparent', color: 'inherit' };

export default function Review({ initial, failed }) {
  const [rows, setRows] = useState(initial);
  const [edit, setEdit] = useState({});
  const [busy, setBusy] = useState(null);
  const [err, setErr] = useState(failed ? 'The list didn’t load. Refresh to try again.' : '');
  const [show, setShow] = useState('review');
  const [council, setCouncil] = useState('all');
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');

  const councils = useMemo(() => [...new Set(rows.map((r) => r.council).filter(Boolean))], [rows]);
  const list = rows.filter((r) => (show === 'all' || r.status === show) && (council === 'all' || r.council === council)
    && (cat === 'all' || r.category === cat) && (!q || (r.name + ' ' + (r.city || '')).toLowerCase().includes(q.toLowerCase())));
  const tally = (s) => rows.filter((r) => r.status === s).length;

  async function save(r, status) {
    const e = edit[r.id] || {};
    setBusy(r.id); setErr('');
    const { error } = await browserClient().rpc('community_review_set', { p_id: r.id, p_status: status, p_name: e.name ?? null, p_category: e.category ?? null, p_phone: e.phone ?? null });
    setBusy(null);
    if (error) { setErr('That didn’t save. Try again.'); return; }
    setRows((all) => all.map((x) => (x.id === r.id ? { ...x, ...Object.fromEntries(Object.entries(e).filter(([, v]) => v)), status } : x)));
    setEdit((m) => { const n = { ...m }; delete n[r.id]; return n; });
  }
  async function liveAll() {
    const ids = list.filter((r) => r.status === 'review');
    if (!ids.length || !window.confirm(`Make ${ids.length} listings live on the map?`)) return;
    for (const r of ids) await save(r, 'live');
  }
  const set = (id, k, v) => setEdit((m) => ({ ...m, [id]: { ...(m[id] || {}), [k]: v } }));

  return (
    <main style={{ maxWidth: 900, margin: '0 auto', padding: 16, display: 'grid', gap: 12 }}>
      <h1 style={{ fontSize: 24 }}>Community resources: review</h1>
      <p style={{ opacity: 0.8 }}>Illinois ROSC council listings. Nothing is on the map until it’s Live. In review {tally('review')} · Live {tally('live')} · Hidden {tally('hidden')}</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <select style={{ ...inp, width: 'auto' }} value={show} onChange={(e) => setShow(e.target.value)}><option value="review">In review</option><option value="live">Live</option><option value="hidden">Hidden</option><option value="all">All</option></select>
        <select style={{ ...inp, width: 'auto' }} value={council} onChange={(e) => setCouncil(e.target.value)}><option value="all">All councils</option>{councils.map((c) => <option key={c}>{c}</option>)}</select>
        <select style={{ ...inp, width: 'auto' }} value={cat} onChange={(e) => setCat(e.target.value)}><option value="all">All categories</option>{Object.keys(CATS).map((k) => <option key={k} value={k}>{catLabel(k)}</option>)}</select>
        <input style={{ ...inp, width: 200 }} placeholder="Search name or town" value={q} onChange={(e) => setQ(e.target.value)} />
        <button onClick={liveAll} disabled={!!busy}>Make all shown Live</button>
      </div>
      {err && <p role="alert" style={{ color: '#e66' }}>{err}</p>}
      <p style={{ opacity: 0.7 }}>{list.length} shown</p>
      {list.map((r) => {
        const e = edit[r.id] || {};
        return (
          <div key={r.id} style={box}>
            <input style={{ ...inp, fontWeight: 600 }} defaultValue={r.name} onChange={(ev) => set(r.id, 'name', ev.target.value)} aria-label="Name" />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <select style={{ ...inp, width: 'auto' }} defaultValue={r.category} onChange={(ev) => set(r.id, 'category', ev.target.value)} aria-label="Category">{Object.keys(CATS).map((k) => <option key={k} value={k}>{catLabel(k)}</option>)}</select>
              <input style={{ ...inp, width: 160 }} defaultValue={r.phone || ''} placeholder="Phone" onChange={(ev) => set(r.id, 'phone', ev.target.value)} aria-label="Phone" />
            </div>
            <small style={{ opacity: 0.8 }}>
              {r.hotline_only ? 'Hotline only (DV): no address or pin shown' : (r.address || r.city || 'No address')}
              {r.geo_source ? ` · pin: ${r.geo_source === 'address' ? 'exact' : 'approximate'}` : ' · no pin'}
              {r.same_as_center ? ' · already on map as a SAMHSA listing' : ''}
              {r.schedule ? ` · ${r.schedule}` : ''}
            </small>
            {r.details && <small style={{ opacity: 0.7 }}>{r.details.slice(0, 240)}</small>}
            <small style={{ opacity: 0.6 }}>{r.council} council list · status: {r.status}{r.url ? <> · <a href={r.url} target="_blank" rel="noreferrer">website</a></> : null}</small>
            <div style={{ display: 'flex', gap: 8 }}>
              <button disabled={busy === r.id} onClick={() => save(r, 'live')}>{Object.keys(e).length ? 'Save + Live' : 'Live'}</button>
              <button disabled={busy === r.id} onClick={() => save(r, 'hidden')}>Hide</button>
              {Object.keys(e).length > 0 && <button disabled={busy === r.id} onClick={() => save(r, r.status)}>Save only</button>}
            </div>
          </div>
        );
      })}
    </main>
  );
}
