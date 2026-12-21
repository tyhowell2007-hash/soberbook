'use client';

/* =====================================================================
   START HERE.  13 Dec 2026.

   Jesse, Dec 9: "There was a lot to explore, and I wasn't quite sure
   where to go." One small card, above the doors, naming five places to
   begin (the same five the beta tests). Dismissed with one tap, and
   remembered on this phone only.
   ===================================================================== */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { track } from '../../lib/track';
import { loadGuide } from '../../lib/beta-guide';

const KEY = 'sb_start_here_done';
const STEPS = [
  ['/wall#pledge', '🌱', 'Take today’s pledge', 'Then read today’s reading.'],
  ['/wall#saypane-post',    '✍️', 'Say something on the Wall', 'A check-in, a win, a hard day.'],
  ['/friends',     '👋', 'Sit in a Room', 'Live talk, any hour.'],
  ['/chat',        '💬', 'Message someone', 'Say hi to one person.'],
  ['/me',          '⏱️', 'Set your clock', 'Optional. Milestones get cheered.'],
];

export default function StartHere() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try { setShow(!localStorage.getItem(KEY)); } catch { setShow(false); }
    /* 21 Dec: beta testers get the guided Today card instead. */
    loadGuide().then((g) => { if (g) setShow(false); });
  }, []);
  if (!show) return null;
  function done() {
    try { localStorage.setItem(KEY, '1'); } catch {}
    track('starthere.dismiss');
    setShow(false);
  }
  return (
    <section aria-label="Start here" style={{
      border: '2px solid currentColor', borderRadius: 14, padding: '12px 14px', margin: '10px 0',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <b style={{ fontSize: 17 }}>New here? Start with these five</b>
        <button type="button" onClick={done} aria-label="Hide start here"
                style={{ background: 'none', border: 0, fontSize: 14, textDecoration: 'underline', color: 'inherit' }}>
          Got it
        </button>
      </div>
      <ol style={{ listStyle: 'none', padding: 0, margin: '8px 0 0' }}>
        {STEPS.map(([href, icon, t, s]) => (
          <li key={href} style={{ margin: '6px 0' }}>
            <Link href={href} onClick={() => track('starthere.tap', { to: href })}
                  style={{ display: 'flex', gap: 10, alignItems: 'baseline', color: 'inherit', textDecoration: 'none' }}>
              <span aria-hidden="true">{icon}</span>
              <span><b>{t}</b> <span style={{ opacity: .75 }}>{s}</span></span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
