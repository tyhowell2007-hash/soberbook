'use client';

/* =====================================================================
   TODAY'S MISSION, TOP OF THE WALL.  21 Dec 2026 (Ken: "an overlaying
   operation on top of the app for them to follow… apparent and easy to
   flow, not busy or clunky").

   TESTER-ONLY (beta app + agreed). One card: the day, a 14-dot
   progress strip, today's mission and one button. When today is done
   it shrinks to a single thank-you line, so it never nags.
   ===================================================================== */
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { loadGuide, setActive, BETA_LOOK, BETA_DAYS } from '../../lib/beta-guide';
import { track } from '../../lib/track';

export default function BetaToday() {
  const router = useRouter();
  const [g, setG] = useState(null);
  useEffect(() => { loadGuide(true).then(setG); }, []);
  if (!g) return null;

  const m = g.today;
  const title = String(m.title || '').replace(/^Day \d+ · /, '');

  if (g.finished) {
    return (
      <div style={wrap(true)}>
        <b>🧪 You finished the beta.</b> Thank you. Your answers are shaping what we build.
      </div>
    );
  }
  if (g.allDoneToday) {
    return (
      <div style={wrap(true)}>
        <b>🧪 Day {g.dayNow} done.</b> See you tomorrow for day {Math.min(g.dayNow + 1, BETA_DAYS)}.
      </div>
    );
  }

  function go() {
    track('beta_today.go', { mission: m.id });
    if (!m.link) { router.push('/beta?done=' + encodeURIComponent(m.id)); return; }   // free day: just the question
    setActive(m);
    router.push(m.link);
  }

  return (
    <section aria-label="Today's beta activity" style={wrap(false)}>
      <div style={{ fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: BETA_LOOK.soft }}>
        🧪 Your beta · day {m.day} of {BETA_DAYS}
      </div>
      <div style={{ display: 'flex', gap: 4, margin: '8px 0 10px' }} aria-hidden="true">
        {g.missions.map((x) => (
          <span key={x.id} style={{
            flex: 1, height: 5, borderRadius: 5,
            background: x.done || x.skipped ? '#fff' : x.day === m.day ? '#ffd84d' : 'rgba(255,255,255,.3)',
          }} />
        ))}
      </div>
      <div style={{ fontSize: 20, fontWeight: 800, lineHeight: 1.2 }}>{title}</div>
      {m.blurb && <div style={{ color: BETA_LOOK.soft, margin: '4px 0 12px', fontSize: 15, lineHeight: 1.35 }}>{m.blurb}</div>}
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" onClick={go} style={btn(true)}>{m.link ? 'Let’s go' : 'Answer today’s question'}</button>
        {m.link && (
          <button type="button" onClick={() => router.push('/beta?done=' + encodeURIComponent(m.id))} style={btn(false)}>
            Already did it
          </button>
        )}
      </div>
    </section>
  );
}

function wrap(small) {
  return {
    background: BETA_LOOK.grad, color: BETA_LOOK.ink, borderRadius: 18,
    padding: small ? '10px 14px' : '14px 16px', margin: '10px 0',
    boxShadow: '0 6px 20px rgba(40,20,120,.25)',
    font: `${small ? 500 : 600} ${small ? 14 : 15}px/1.35 system-ui, -apple-system, sans-serif`,
  };
}
function btn(primary) {
  return {
    flex: primary ? 1 : 'none', border: primary ? 0 : '1.5px solid rgba(255,255,255,.7)',
    background: primary ? '#fff' : 'transparent', color: primary ? '#3b1aa8' : '#fff',
    borderRadius: 999, padding: '10px 14px', font: '800 15px system-ui, -apple-system, sans-serif',
  };
}
