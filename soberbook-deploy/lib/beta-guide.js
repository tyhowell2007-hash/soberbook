/* =====================================================================
   THE GUIDED BETA, SHARED STATE.  21 Dec 2026 (Ken).

   One place that answers "what is this tester's mission today?" for the
   Wall card, the floating Day pill, the coach bar and the Beta Lab.

   ⚠️ TESTER-ONLY LAYER. Everything that reads this renders nothing unless
   the page is the beta app (iPhone or Android) AND the member agreed to
   the beta. It is scaffolding for 14 days, not part of the product's
   look, and it is meant to be removed after the beta.
   ===================================================================== */
import { browserClient } from './supabase-browser';
import { isBetaApp } from './is-beta-app';

export const BETA_DAYS = 14;
const ACTIVE_KEY = 'rb_beta_active_mission';

let cache = null;
let inflight = null;

export function dayOf(lab, m) {
  const same = (lab.missions || []).filter((x) => x.week === m.week);
  return (m.week - 1) * 7 + 1 + same.findIndex((x) => x.id === m.id);
}

export function guideFrom(lab) {
  if (!lab || !lab.agreed_at) return null;
  const dayNow = Math.max(1, Math.floor((Date.now() - new Date(lab.agreed_at).getTime()) / 86400000) + 1);
  const missions = (lab.missions || []).map((m) => ({ ...m, day: dayOf(lab, m) }));
  if (!missions.length) return null;
  const open = missions.filter((m) => m.day <= dayNow);
  const waiting = open.filter((m) => !m.done && !m.skipped);
  /* Today's card: the oldest open mission not yet done, so a missed day
     is caught up rather than lost; when all are done, today's own. */
  const today = waiting[0] || open[open.length - 1] || missions[0];
  const doneCount = missions.filter((m) => m.done || m.skipped).length;
  return {
    dayNow: Math.min(dayNow, BETA_DAYS), finished: dayNow > BETA_DAYS && !waiting.length,
    today, allDoneToday: !waiting.length, missions, doneCount, total: missions.length,
  };
}

export async function loadGuide(force = false) {
  if (typeof window === 'undefined' || !isBetaApp()) return null;
  if (cache && !force && Date.now() - cache.at < 60000) return cache.guide;
  if (!inflight || force) {
    inflight = browserClient().rpc('my_beta_lab').then(({ data }) => {
      const guide = guideFrom(data);
      cache = { at: Date.now(), guide, lab: data };
      return guide;
    }).catch(() => null).finally(() => { inflight = null; });
  }
  return inflight;
}

/* The mission the tester tapped "Let's go" on, so the coach bar can
   follow them to the Room or the Wall and bring them back. */
export function setActive(m) {
  try {
    if (m) sessionStorage.setItem(ACTIVE_KEY, JSON.stringify({ id: m.id, title: m.title, blurb: m.blurb, day: m.day }));
    else sessionStorage.removeItem(ACTIVE_KEY);
  } catch {}
}
export function getActive() {
  try { return JSON.parse(sessionStorage.getItem(ACTIVE_KEY) || 'null'); } catch { return null; }
}

export const BETA_LOOK = {
  grad: 'linear-gradient(135deg, #5b2bd9 0%, #1fa6a0 100%)',
  ink: '#ffffff',
  soft: 'rgba(255,255,255,.82)',
};

/* A "beat": something a tester just did (posted, sent a message, saved
   their clock, said the pledge, tapped a locked feature). The coach
   listens and, when it matches today's mission, offers the day's
   question right away. Fires nothing anyone else can see. */
export function beat(name) {
  try { window.dispatchEvent(new CustomEvent('rb:beat', { detail: name })); } catch {}
}
