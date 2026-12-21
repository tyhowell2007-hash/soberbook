'use client';

/* =====================================================================
   THE BETA FIVE.  13 Dec 2026 (Ken + Jesse, Dec 9).

   Beta testers in the phone APP (iPhone and Android, 21 Dec) see the whole app, but only the five
   features under test are open. Everything else is grayed out with
   "Coming soon". The web, Android and non-testers are untouched.

   The five: the Wall, Messages, Rooms, Daily readings with the pledge,
   and your clock with milestones (You).

   🔴 SAFETY AND HOUSEKEEPING ARE NEVER LOCKED: Right Now (/now, the
   crisis page — two testers hit "Coming soon" there, fixed 21 Dec), the safety plan,
   hotlines, the crisis sheet, rules, privacy, reporting, support,
   notifications, the beta lab and surveys. A tester on a hard night
   must never hit "Coming soon".

   ⭐ Every tap on a locked feature is logged (locked.tap + path) for
   testers who agreed to tracking. That is free demand data: which
   "coming soon" features people reach for most.
   ===================================================================== */
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { isBetaApp } from '../../lib/is-beta-app';
import { browserClient } from '../../lib/supabase-browser';
import { track } from '../../lib/track';

const OPEN = [
  '/wall', '/chat', '/friends', '/room', '/readings', '/checkin', '/me', '/u',
  // never locked
  '/now', '/crisis', '/find-care', '/plan', '/help', '/rules', '/privacy', '/report', '/support', '/tickets',
  '/notifications', '/beta', '/survey', '/login', '/welcome', '/reset',
  '/delete-account', '/admin', '/more', '/auth', '/unsub',
];

function isOpen(path) {
  if (!path || !path.startsWith('/')) return true;          // outside links
  const p = path.split(/[?#]/)[0];
  if (p === '/') return true;
  return OPEN.some((o) => p === o || p.startsWith(o + '/'));
}

let toastTimer;
function toast() {
  let el = document.getElementById('b5-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'b5-toast';
    el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);'
      + 'background:#111;color:#fff;padding:10px 16px;border-radius:999px;'
      + 'font:600 14px/1.2 system-ui;z-index:99999;box-shadow:0 4px 18px rgba(0,0,0,.3)';
    document.body.appendChild(el);
  }
  el.textContent = 'Coming soon. Thanks for testing the five that are open!';
  el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2200);
}

function mark() {
  document.querySelectorAll('a[href]').forEach((a) => {
    const locked = !isOpen(a.getAttribute('href'));
    if (locked) a.setAttribute('data-b5-locked', '');
    else a.removeAttribute('data-b5-locked');
  });
}

export default function BetaFive({ on }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!on || !isBetaApp()) return;
    let obs; let live = true;
    function onClick(e) {
      const a = e.target.closest && e.target.closest('a[data-b5-locked]');
      if (!a) return;
      e.preventDefault(); e.stopPropagation();
      try { track('locked.tap', { path: a.getAttribute('href') }); } catch {}
      toast();
    }
    browserClient().rpc('my_beta_status').then(({ data }) => {
      if (!live || !(data && data.agreed)) return;
      document.documentElement.setAttribute('data-beta5', '');
      mark();
      obs = new MutationObserver(mark);
      obs.observe(document.body, { childList: true, subtree: true });
      document.addEventListener('click', onClick, true);
    }).catch(() => {});
    return () => {
      live = false;
      if (obs) obs.disconnect();
      document.removeEventListener('click', onClick, true);
    };
  }, [on]);

  /* Somebody who arrives on a locked page by a push or an old link is
     sent home rather than left on a page the beta isn't testing. */
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (document.documentElement.hasAttribute('data-beta5') && !isOpen(pathname)) {
      toast();
      router.replace('/wall');
    }
  }, [pathname, router]);

  return null;
}
