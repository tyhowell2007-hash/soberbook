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
