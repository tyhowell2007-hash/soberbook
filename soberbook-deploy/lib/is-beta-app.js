/* =====================================================================
   AM I THE BETA APP?  21 Dec 2026.

   The beta is the phone app on BOTH platforms: TestFlight on iPhone and
   the Android APK Ty sent on 19 Dec. Each app adds a marker to its user
   agent (SoberBookiOS / SoberBookAndroid / RecoveryBelongs). The website
   in a browser is never the beta.

   ⚠️ isIosApp() stays as it is: it guards Apple's donation rule, which is
   iPhone-only. Use THIS for anything that means "the beta app".
   ===================================================================== */
const MARKS = ['SoberBookiOS', 'SoberBookAndroid', 'RecoveryBelongs'];

export function isBetaApp() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return MARKS.some((m) => ua.includes(m));
}

export function appPlatform() {
  if (typeof navigator === 'undefined') return 'server';
  const ua = navigator.userAgent || '';
  if (ua.includes('SoberBookAndroid')) return 'android';
  if (ua.includes('SoberBookiOS') || ua.includes('RecoveryBelongs')) return 'ios';
  return 'web';
}

/* The beta five plus the pages that are never locked. Moved here from
   BetaFive.jsx on 27 Dec so the nudge engine (lib/right-moment.js) can
   stop suggesting tools a tester can't open — the Resume builder kept
   being pitched and then showing "Coming soon" ("Resume whyyyy"). */
const OPEN = [
  '/wall', '/chat', '/friends', '/room', '/readings', '/checkin', '/me', '/u',
  // never locked
  // 30 Dec: the resource map (RecoveryMap) opens in the beta. Jesse: it's the
  // strongest reason for the Illinois ROSC councils to test the app.
  '/rm',
  '/now', '/crisis', '/find-care', '/plan', '/help', '/rules', '/privacy', '/report', '/support', '/tickets',
  '/notifications', '/beta', '/survey', '/login', '/welcome', '/reset',
  '/delete-account', '/admin', '/more', '/auth', '/unsub',
];

export function isBetaOpen(path) {
  if (!path || !path.startsWith('/')) return true;          // outside links
  const p = path.split(/[?#]/)[0];
  if (p === '/') return true;
  return OPEN.some((o) => p === o || p.startsWith(o + '/'));
}

