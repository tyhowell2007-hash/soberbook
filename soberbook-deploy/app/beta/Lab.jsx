'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { browserClient } from '../../lib/supabase-browser';
import { isIosApp } from '../../lib/is-ios-app';
import { isPhone, isIPhoneBrowser } from '../../lib/is-phone';
import GetApp from './GetApp';
import { track, setActiveMission, refreshBetaStatus } from '../../lib/track';
import { setActive as setCoachMission, loadGuide, BETA_LOOK, BETA_DAYS, missionDay } from '../../lib/beta-guide';
import BrandName from '../components/BrandName';

/* =====================================================================
   BETA LAB — Kenny's plan and Kenny's words, 0206, 15 Nov 2026.
   Written by Kenny's Claude, restyled in the app's look by Ty's Claude.
   Order: three quick questions (current members) → the agreement →
   missions, a quick check, the weekly check-in, Report it, and the
   switch to stop sharing usage data. Nothing is counted before "I agree".
   ===================================================================== */
const SKIP_REASONS = [
  ['not_comfortable', 'Not comfortable sharing that'],
  ['no_time', 'Didn’t have time'],
  ['confusing', 'Couldn’t figure it out'],
  ['not_useful', 'Not useful to me'],
];

function ctx() {
  let s = null;
  try { s = sessionStorage.getItem('sb_session'); } catch { /* fine */ }
  return { session: s, v: process.env.NEXT_PUBLIC_APP_VERSION || 'web', ios: isIosApp(), screen: '/beta' };
}

export default function Lab() {
  const [lab, setLab] = useState(undefined);
  const [msg, setMsg] = useState('');
  const [skipIntake, setSkipIntake] = useState(false);
  const [belongSent, setBelongSent] = useState(false);
  const [asking, setAsking] = useState(null);   // 21 Dec: mission question open
  const [doneFor, setDoneFor] = useState(null);  // 21 Dec: ?done=<mission> from the coach bar
  const [showPast, setShowPast] = useState(false);
  useEffect(() => {
    try { const d = new URLSearchParams(window.location.search).get('done'); if (d) setDoneFor(d); } catch {}
  }, []);
  useEffect(() => {
    if (!doneFor || !lab || !lab.missions) return;
    const m = lab.missions.find((x) => x.id === doneFor);
    if (m && !m.link && !m.done) {
      browserClient().rpc('beta_mission_update', { p_mission: m.id, p_action: 'done', p_ease: null, p_reason: null })
        .then(() => { setCoachMission(null); setAsking(m.id); setDoneFor(null); load(); loadGuide(true); });
    }
  }, [doneFor, lab]);
  const [phone, setPhone] = useState(true);

  async function load() {
    const { data } = await browserClient().rpc('my_beta_lab');
    setLab(data ?? null);
  }
  useEffect(() => {
    if (!isPhone()) { setPhone(false); return; }   // phones only (Ty, 15 Nov)
    load().catch(() => setLab(null));
  }, []);

  if (!phone) return (
    <div className="bl-card"><h3>Beta Lab is on your phone</h3>
      <p style={{ margin: 0 }}>Open the app on your phone to see your activities and check-ins.</p></div>
  );

  if (lab === undefined) return <p className="bl-small" style={{ padding: 12 }}>One second…</p>;
  if (lab === null) return (
    <div className="bl-card"><h3>This page isn&rsquo;t available.</h3>
      <p style={{ margin: 0 }}>Beta Lab is only open to members taking part in the beta.</p></div>
  );

  if (!lab.agreed_at) {
    // 16 Nov: on an iPhone browser, first get them into the app (Ty's join flow).
    if (isIPhoneBrowser()) return <GetApp />;
    const intake = (lab.surveys || []).find((s) => s.kind === 'intake');   // 21 Dec: every tester
    if (intake && !lab.intake_done && !skipIntake) return (
      <>
        <SurveyCard title="Welcome in" lede="Four quick taps first. The last one is optional." survey={intake}
          onDone={() => load()} onSkip={() => setSkipIntake(true)} />
      </>
    );
    return <Agreement onDone={() => { refreshBetaStatus(); load(); }} />;
  }

  const pulse = (lab.surveys || []).find((s) => s.kind === 'pulse');
  const weekly = (lab.surveys || []).find((s) => s.kind === 'weekly');
  /* 25 Nov (Kenny): belonging survey, women & LGBTQ+ support. Counts only. */
  const belong = (lab.surveys || []).find((s) => s.kind === 'feature' && s.feature === 'belong');
  /* 21 Dec 2026 — THE GUIDED BETA (Ken, Jesse, Patti). 14 days, one small
     mission a day, unlocked one per day from the day the tester agreed.
     Each mission may carry ONE short question (a beta_surveys row with
     kind 'mission' and feature = the mission's id), shown right after
     "I did it". Week 1 is guided; week 2 is mostly free days, so we can
     see what people open without being asked. */
  /* 28 Dec: fitted to the days left before the beta closes 14 Jan. */
  const dayNow = missionDay(lab.agreed_at);
  /* my_beta_lab sends missions ordered by week then sort, without the
     sort number, so a mission's day is its place within its week. */
  const dayOf = (m) => (m.week - 1) * 7 + 1
    + (lab.missions || []).filter((x) => x.week === m.week).findIndex((x) => x.id === m.id);
  const opened = (lab.missions || []).filter((m) => dayOf(m) <= dayNow);
  const askFor = (m) => (lab.surveys || []).find((s) => s.kind === 'mission' && s.feature === m.id);


  async function mission(m, action, extra = {}) {
    await browserClient().rpc('beta_mission_update', {
      p_mission: m.id, p_action: action, p_ease: extra.ease ?? null, p_reason: extra.reason ?? null,
    });
    track('mission.' + action, { mission: m.id });
    setActiveMission(action === 'start' ? m.id : null);
    if (action !== 'start') load();
  }

  return (
    <>

      {(() => {
        /* 21 Dec — THE GUIDED LAYOUT. Today's mission big at the top; the
           days already done fold away under "Earlier days". */
        const waiting = opened.filter((m) => !m.done && !m.skipped);
        const today = (doneFor && opened.find((m) => m.id === doneFor)) || waiting[0] || null;
        const past = opened.filter((m) => !today || m.id !== today.id);
        const row = (m, big) => (
          <div key={m.id}>
            <MissionRow m={{ ...m, day: dayOf(m) }} big={big} autoRate={doneFor === m.id} onAction={async (mm, action, extra) => {
              await mission(mm, action, extra);
              if (action !== 'start') { setCoachMission(null); setDoneFor(null); loadGuide(true); }
              if (action === 'done' && askFor(mm)) setAsking(mm.id);
            }} />
          </div>
        );
        return (
          <>
            <div style={{ background: BETA_LOOK.grad, color: BETA_LOOK.ink, borderRadius: 20, padding: '16px 16px 14px', margin: '0 0 12px',
              font: '600 15px/1.35 system-ui, -apple-system, sans-serif', boxShadow: '0 6px 20px rgba(40,20,120,.25)' }}>
              <div style={{ fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase', color: BETA_LOOK.soft }}>
                🧪 Your beta · day {Math.min(dayNow, BETA_DAYS)} of {BETA_DAYS}
              </div>
              <div style={{ display: 'flex', gap: 4, margin: '8px 0 10px' }} aria-hidden="true">
                {(lab.missions || []).map((m) => (
                  <span key={m.id} style={{ flex: 1, height: 6, borderRadius: 6,
                    background: m.done || m.skipped ? '#fff' : dayOf(m) === dayNow ? '#ffd84d' : 'rgba(255,255,255,.3)' }} />
                ))}
              </div>
              <div style={{ fontSize: 15 }}>
                {today ? 'Here’s today. About five minutes, and skipping is always fine.'
                  : dayNow > BETA_DAYS ? 'You finished. Thank you for every answer.'
                  : 'You’re all caught up. Tomorrow’s activity opens tomorrow.'}
              </div>
            </div>
            {msg && <p className="bl-ok" role="status">{msg}</p>}
            {asking && askFor({ id: asking }) && (
              <SurveyCard title="One quick question" survey={askFor({ id: asking })}
                onDone={() => { setAsking(null); setMsg('Thank you! That’s today done. See you tomorrow.'); }}
                onSkip={() => setAsking(null)} />
            )}
            {today && !asking && <div className="bl-card" style={{ border: '2px solid #5b2bd9' }}>{row(today, true)}</div>}
            {past.length > 0 && (
              <>
                <button type="button" className="bl-link" onClick={() => setShowPast((v) => !v)}
                  style={{ background: 'none', border: 0, padding: '4px 2px 10px', font: 'inherit' }}>
                  {showPast ? 'Hide earlier days' : `Earlier days (${past.length}) ›`}
                </button>
                {showPast && <div className="bl-card">{past.map((m) => row(m, false))}</div>}
              </>
            )}
          </>
        );
      })()}

      {pulse && <SurveyCard title="Quick check (30 seconds)" survey={pulse} onDone={() => setMsg('Thanks!')} />}
      {weekly && <SurveyCard title="Weekly check-in (2 minutes)" survey={weekly} onDone={() => setMsg('Thanks!')} />}
      {belong && dayNow >= 7 && !lab.belong_done && !belongSent && <SurveyCard title="Help us make room for everyone (1 minute)" lede="We want this to feel like home for everyone in recovery, whoever you are. Your answers help us decide what to build. Skip anything you like." survey={belong} onDone={() => { setBelongSent(true); setMsg('Thank you!'); }} />}

      <div className="bl-card">
        <h3>Found a problem or have an idea?</h3>
        <Link href="/report" className="bl-link" onClick={() => track('beta.report_open')}>Report it ›</Link>
      </div>

      <div className="bl-card">
        <h3>Your settings</h3>
        <label className="bl-tick">
          <input type="checkbox" checked={!lab.tracking_off}
            onChange={async (e) => {
              await browserClient().rpc('beta_set_tracking', { p_on: e.target.checked });
              refreshBetaStatus(); load();
            }} />
          Share my usage data with the team
        </label>
      </div>
    </>
  );
}

function MissionRow({ m, onAction, big = false, autoRate = false }) {
  /* 23 Dec: free days have nothing to rate, so they skip "how easy?". */
  const [rating, setRating] = useState(autoRate && !!m.link);
  const [skipping, setSkipping] = useState(false);
  const cls = 'bl-ms' + (m.done ? ' done' : m.skipped ? ' skip' : '');
  return (
    <div className={cls}>
      <span className="bl-dot" aria-hidden="true">{m.done ? '✓' : m.skipped ? '–' : ''}</span>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="bl-t" style={big ? { fontSize: 19 } : undefined}>{m.title}</div>
        {!m.done && !m.skipped && m.blurb && <div className="bl-b">{m.blurb}</div>}
        {!m.done && !m.skipped && (
          <div className="bl-mini">
            {!rating && !skipping && <>
              {m.link && <Link href={m.link} className="g" onClick={() => { setCoachMission(m); onAction(m, 'start'); }}>Let&rsquo;s go</Link>}
              {m.link ? <button type="button" onClick={() => setRating(true)}>I did it</button>
                : <button type="button" onClick={() => onAction(m, 'done')}>Answer today&rsquo;s question</button>}
              <button type="button" onClick={() => setSkipping(true)}>Skip</button>
            </>}
            {rating && <>
              <span className="bl-small" style={{ alignSelf: 'center' }}>Nice! How easy was that? (1 hard, 5 easy)</span>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => onAction(m, 'done', { ease: n })}>{n}</button>
              ))}
            </>}
            {skipping && <>
              {SKIP_REASONS.map(([k, label]) => (
                <button key={k} type="button" onClick={() => onAction(m, 'skip', { reason: k })}>{label}</button>
              ))}
              <button type="button" onClick={() => onAction(m, 'skip')}>Just skip</button>
            </>}
          </div>
        )}
      </div>
    </div>
  );
}

export function SurveyCard({ title, lede, survey, onDone, onSkip }) {
  const [ans, setAns] = useState({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (id, v) => setAns((a) => ({ ...a, [id]: { ...a[id], ...v } }));

  async function submit() {
    /* "multi" questions (pick all that apply, Ty 15 Nov) send one answer row
       per choice under the same question id, so the report can count each. */
    const p_answers = Object.entries(ans).flatMap(([question_id, v]) => {
      const rows = (v.scores || []).map((n) => ({ question_id, score: n, text: null }));
      if (v.score !== undefined || v.text) rows.push({ question_id, score: v.score ?? null, text: v.text ?? null });
      return rows;
    });
    if (!p_answers.length) { setErr('Answer at least one, or skip.'); return; }
    setBusy(true); setErr('');
    const { error } = await browserClient().rpc('submit_beta_survey', { p_survey: survey.id, p_answers, p_ctx: ctx() });
    setBusy(false);
    if (error) { setErr('That didn’t send. Try again in a moment.'); return; }
    track('survey.submit', { kind: survey.kind });
    setAns({}); onDone?.();
  }

  const toggle = (q, n) => setAns((a) => {
    const cur = a[q.id]?.scores || [];
    const scores = cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n];
    return { ...a, [q.id]: { ...a[q.id], scores } };
  });
  const pickMany = (q, n, label) => (
    <button key={n} type="button" className="bl-chip" aria-pressed={(ans[q.id]?.scores || []).includes(n)}
      onClick={() => toggle(q, n)}>{label}</button>
  );
  const pick = (q, n, label) => (
    <button key={n} type="button" className="bl-chip" aria-pressed={ans[q.id]?.score === n}
      onClick={() => set(q.id, { score: n })}>{label}</button>
  );

  return (
    <div className="bl-card">
      <h3>{title}</h3>
      {lede && <p>{lede}</p>}
      {(survey.questions || [])
        /* 13 Dec — showIf: {q, score}. Jesse's Belonging B2 only shows after a No on B1. */
        .filter((q) => !q.showIf || ans[q.showIf.q]?.score === q.showIf.score)
        .map((q) => (
        <div key={q.id}>
          <div className="bl-q">{q.prompt}</div>
          {q.type === 'scale5' && <div className="bl-scale">{[1, 2, 3, 4, 5].map((n) => pick(q, n, n))}</div>}
          {q.type === 'nps' && <div className="bl-scale">{[...Array(11).keys()].map((n) => pick(q, n, n))}</div>}
          {q.type === 'yesno' && <div className="bl-chips">{['No', 'Yes'].map((l, i) => pick(q, i, l))}</div>}
          {q.type === 'choice' && <div className="bl-chips">{(q.options || []).map((o, i) => pick(q, i, o))}</div>}
          {q.type === 'multi' && <>
            <div className="bl-small" style={{ margin: '-3px 0 7px' }}>Pick as many as you like</div>
            <div className="bl-chips">{(q.options || []).map((o, i) => pickMany(q, i, o))}</div>
          </>}
          {(q.type === 'text' || q.comment) && (
            <textarea className="bl-ta" maxLength={2000} placeholder="Optional"
              value={ans[q.id]?.text || ''} onChange={(e) => set(q.id, { text: e.target.value })} />
          )}
        </div>
      ))}
      {err && <p className="bl-err">{err}</p>}
      <div className="bl-btns" style={{ marginTop: 12 }}>
        <button type="button" className="bl-go" disabled={busy} onClick={submit}>{busy ? 'Sending…' : 'Send'}</button>
        {onSkip && <button type="button" className="bl-no" onClick={onSkip}>Skip</button>}
      </div>
    </div>
  );
}

function Agreement({ onDone }) {
  const [tracking, setTracking] = useState(true);
  const [busy, setBusy] = useState(false);
  return (
    <div className="bl-card bl-ag">
      <h3>Welcome to the <BrandName /> beta</h3>
      <p><b>It&rsquo;s unfinished.</b> Things may break or change. Please tell us when they do.</p>
      <p><b>Keep it between us.</b> Please don&rsquo;t share screenshots or details of features outside the beta group until we launch.</p>
      <p><b>What we track as a tester.</b> Which screens you open, what you tap, how long you stay, and when the app has problems. Plus your survey answers.</p>
      <p><b>What we never track.</b> The words you write, what you search, your exact location, or your contacts. No outside companies or ad trackers ever see your data.</p>
      <p><b>How we look at it.</b> In groups, as counts and trends. Not to watch any one person.</p>
      <p><b>You&rsquo;re in control.</b> Turn off tracking or leave the beta any time. Beta tracking data is deleted after 12 months.</p>
      <p><b>If you&rsquo;re struggling,</b> call or text 988 any time (US).</p>
      <label className="bl-tick">
        <input type="checkbox" checked={tracking} onChange={(e) => setTracking(e.target.checked)} />
        Share my usage data with the team
      </label>
      <div className="bl-btns">
        <button type="button" className="bl-go" disabled={busy}
          onClick={async () => { setBusy(true); await browserClient().rpc('beta_agree', { p_tracking: tracking }); setBusy(false); onDone(); }}>
          I agree
        </button>
        <Link href="/wall" className="bl-no" style={{ textAlign: 'center', textDecoration: 'none' }}>Not now</Link>
      </div>
    </div>
  );
}
