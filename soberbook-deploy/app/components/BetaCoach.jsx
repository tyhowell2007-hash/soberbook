'use client';

/* =====================================================================
   THE BETA COACH.  21 Dec 2026 (Ken: "really guide the experience with
   noticeable prompts… not something that will ever be in the style of
   the regular app").

   Two pieces, both TESTER-ONLY (beta app + agreed), both gone after the
   beta:
     · the Day pill, bottom right on every screen, opens the Beta Lab;
     · the coach bar, top of the screen while a mission is under way,
       says what the mission is and brings the tester back to rate it
       and answer the day's question.

   ⭐ 21 Dec, later (Ken: "when they complete a mission a prompt is ready
   to fire… to take them right to surveying"). The coach also WATCHES for
   today's mission happening — a post, a message, the pledge, the clock,
   time spent in a Room — and the moment it does, a small sheet slides up:
   "That's today's mission! Two taps and you're done." It fires once per
   mission per visit, and works even if they never tapped Let's go.
   ===================================================================== */
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { loadGuide, getActive, setActive, BETA_LOOK, BETA_DAYS } from '../../lib/beta-guide';
import { track } from '../../lib/track';

export default function BetaCoach({ on }) {
  const pathname = usePathname() || '';
  const router = useRouter();
  const [guide, setGuide] = useState(null);
  const [active, setAct] = useState(null);
  const [ready, setReady] = useState(null);   // the mission that just happened

  /* What "done" looks like, by day. beat = an app event; secs = time on
     a matching screen. Days 7, 8, 11, 13 and 14 live in the Lab. */
  const DONE = {
    1: { secs: 40 },
    2: { beat: ['pledge_said'] },
    3: { beat: ['post_sent'] },
    4: { secs: 120, on: ['/room', '/friends'] },
    5: { beat: ['message_sent'] },
    6: { beat: ['clock_saved'], secs: 45, on: ['/me'] },
    9: { secs: 30, on: ['/now', '/plan'] },
    10: { beat: ['locked.tap'] },
    12: { secs: 60 },
  };
  const firedRef = useRef(false);
  function fire(m) {
    if (!m || firedRef.current) return;
    try { if (sessionStorage.getItem('rb_beta_fired_' + m.id)) return; sessionStorage.setItem('rb_beta_fired_' + m.id, '1'); } catch {}
    firedRef.current = true;
    track('coach.ready', { mission: m.id });
    setReady(m);
  }

  const target = guide && !guide.allDoneToday && !guide.finished ? guide.today : null;
  const rule = target ? DONE[target.day] : null;

  useEffect(() => {
    firedRef.current = false;
    if (!on || !rule || pathname.startsWith('/beta')) return;
    const onBeat = (e) => { if (rule.beat && rule.beat.includes(e.detail)) fire(target); };
    window.addEventListener('rb:beat', onBeat);
    let t;
    if (rule.secs && (!rule.on || rule.on.some((p) => pathname.startsWith(p)))) {
      t = setTimeout(() => fire(target), rule.secs * 1000);
    }
    return () => { window.removeEventListener('rb:beat', onBeat); clearTimeout(t); };
  }, [on, pathname, target && target.id]);

  useEffect(() => {
    if (!on) return;
    let live = true;
    loadGuide().then((g) => { if (live) setGuide(g); });
    setAct(getActive());
    return () => { live = false; };
  }, [on, pathname]);

  if (!on || !guide) return null;
  const onLab = pathname.startsWith('/beta');
  const showBar = active && !onLab;

  return (
    <>
      {ready && (
        <div role="dialog" aria-label="Today's activity is done" style={{
          position: 'fixed', left: 10, right: 10, bottom: 'calc(env(safe-area-inset-bottom, 0px) + 84px)', zIndex: 9999,
          background: '#fff', color: '#1b1040', borderRadius: 20, padding: '16px 16px 14px',
          boxShadow: '0 12px 40px rgba(40,20,120,.35)', border: '2px solid #5b2bd9',
          font: '500 15px/1.35 system-ui, -apple-system, sans-serif', maxWidth: 500, margin: '0 auto',
        }}>
          <div style={{ fontSize: 26, lineHeight: 1 }} aria-hidden="true">🎉</div>
          <div style={{ fontWeight: 800, fontSize: 18, margin: '6px 0 2px' }}>That&rsquo;s today&rsquo;s activity!</div>
          <div style={{ color: '#4a4170', marginBottom: 12 }}>Two quick taps and day {ready.day} is done.</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={() => {
              track('coach.ready_go', { mission: ready.id });
              const id = ready.id; setReady(null);
              router.push('/beta?done=' + encodeURIComponent(id));
            }} style={{ flex: 1, background: BETA_LOOK.grad, color: '#fff', border: 0, borderRadius: 999,
              padding: '11px 14px', font: '800 15px system-ui' }}>Answer now</button>
            <button type="button" onClick={() => { track('coach.ready_later', { mission: ready.id }); setReady(null); }}
              style={{ background: 'transparent', color: '#5b2bd9', border: '1.5px solid #5b2bd9', borderRadius: 999,
                padding: '11px 14px', font: '700 15px system-ui' }}>Later</button>
          </div>
        </div>
      )}

      {showBar && !ready && (
        <div role="region" aria-label="Your beta activity" style={{
          position: 'fixed', top: 'calc(env(safe-area-inset-top, 0px) + 6px)', left: 8, right: 8, zIndex: 9998,
          background: BETA_LOOK.grad, color: BETA_LOOK.ink, borderRadius: 16, padding: '10px 12px',
          boxShadow: '0 6px 22px rgba(40,20,120,.35)', display: 'flex', gap: 10, alignItems: 'center',
          font: '600 14px/1.25 system-ui, -apple-system, sans-serif',
        }}>
          <span aria-hidden="true" style={{ fontSize: 22 }}>🧪</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 11, letterSpacing: '.06em', textTransform: 'uppercase', color: BETA_LOOK.soft }}>
              Day {active.day} activity
            </span>
            <span style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {String(active.title || '').replace(/^Day \d+ · /, '')}
            </span>
          </span>
          <button type="button" onClick={() => {
            track('coach.done_tap', { mission: active.id });
            router.push('/beta?done=' + encodeURIComponent(active.id));
          }} style={{
            background: '#fff', color: '#3b1aa8', border: 0, borderRadius: 999, padding: '8px 12px',
            font: '800 13px system-ui', whiteSpace: 'nowrap',
          }}>I did it ✓</button>
          <button type="button" aria-label="Hide activity bar" onClick={() => { setActive(null); setAct(null); }}
            style={{ background: 'transparent', color: BETA_LOOK.soft, border: 0, fontSize: 18, padding: 2 }}>✕</button>
        </div>
      )}

      {!onLab && (
        <button type="button" onClick={() => { track('coach.pill_tap'); router.push('/beta'); }}
          aria-label={`Beta Lab, day ${guide.dayNow} of ${BETA_DAYS}`}
          style={{
            position: 'fixed', right: 12, bottom: 'calc(env(safe-area-inset-bottom, 0px) + 86px)', zIndex: 9997,
            background: BETA_LOOK.grad, color: BETA_LOOK.ink, border: '2px solid #fff', borderRadius: 999,
            padding: '9px 14px 9px 11px', boxShadow: '0 6px 18px rgba(40,20,120,.35)',
            font: '800 14px system-ui, -apple-system, sans-serif', display: 'flex', alignItems: 'center', gap: 6,
          }}>
          <span aria-hidden="true">🧪</span>
          {guide.finished ? 'Beta done' : `Day ${guide.dayNow}`}
          {!guide.allDoneToday && (
            <span aria-label="activity waiting" style={{
              width: 9, height: 9, borderRadius: 9, background: '#ffd84d', boxShadow: '0 0 0 2px #fff',
            }} />
          )}
        </button>
      )}
    </>
  );
}
