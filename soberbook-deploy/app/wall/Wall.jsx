'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { browserClient } from '../../lib/supabase-browser';
import { tap } from '../../lib/tap';
import Thread from './Thread';
import BrandName from '../components/BrandName';
import InlineReply from './InlineReply';
import PostMenu from './PostMenu';
import PhotoUpload from '../components/PhotoUpload';
import { openPhoto } from '../components/photoBig';
import StreamVideo from '../components/StreamVideo';
import { Body, Player } from '../components/Linked';
import EmojiPicker from '../friends/EmojiPicker';
import { fetchPreviews } from '../../lib/previews';
import { fetchDrops } from '../../lib/drops';
import { fetchTags, attachTags } from '../../lib/tags';
import { fetchBroadcasts } from '../../lib/highlights';
import { buildIndex, findMentions, activeQuery, suggest, saysHighlight } from '../../lib/mentions';
import { mixFeed } from '../../lib/mix';
/* 📌 0191 — the team's pinned note. Renders nothing when there isn't one. */
import ContentCard from '../components/ContentCard';
/* 🔴 The wall's post list is fetched in ONE place now — see lib/feed-posts.js.
   These three client re-fetches used to be plain limit(60) queries, which
   silently threw away the celebrations and the ads on the first refresh. */
import { fetchFeedPosts } from '../../lib/feed-posts';
import DropCard from '../components/DropCard';
import DropSheet from './DropSheet';
import PushAsk from '../components/PushAsk';
import InviteAsk from './InviteAsk';
import Pledge from '../components/Pledge';
import Gratitude from '../components/Gratitude';
import QuietNudge from '../components/QuietNudge';
import WaitingOnYou from '../components/WaitingOnYou';
import MilestoneCard from './MilestoneCard';
import { markLabel } from '../../lib/milestones';
import ArtistCheck from '../components/ArtistCheck';
import CoinRow from './CoinRow';
import CoinSheet from '../components/CoinSheet';
import CoinList from '../components/CoinList';
import { applyCoin, myCoin } from '../../lib/coins';
import StatStrip from './StatStrip';
import Banner from '../components/Banner';
import { observeSeen, videoHandlers } from '../../lib/watch';

function ago(iso) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return mins + 'm';
  const h = Math.floor(mins / 60);
  if (h < 24) return h + 'h';
  return Math.floor(h / 24) + 'd';
}

const TWO_HOURS = 2 * 60 * 60 * 1000;

/* The sizing rule. The second clause is the important one: an unanswered
   post gets BIGGER.

   ⚠️ BUT ONLY ONE AT A TIME, AND THAT LIMIT IS THE WHOLE MECHANIC.

   The first version grew EVERY unanswered post over two hours old. On a
   busy wall that's rare and it works. On a wall with six posts and two
   members, almost nothing has a reply yet — so three quarters of the
   page turned into full-width acid slabs and the special state became
   the ordinary one.

   A signal that fires constantly is not a signal. It's wallpaper. And
   worse than wallpaper here: a wall of giant unanswered posts reads as
   "this place is dead", which is the exact opposite of what the rule
   was built to say.

   So exactly one post is ever promoted for being ignored — the one that
   has been waiting LONGEST. Not the newest: the promise is "nobody
   posts into silence", and the person who has been sitting there
   unanswered the longest is the one that promise is about.

   Milestones are exempt from the cap. They're rare by nature, and a
   celebration and a plea should never compete for the same slot. */
function weight(p, isLoneliest) {
  if (p.milestone_days) return 'poster';
  if (isLoneliest) return 'poster';
  if (p.comment_count > 0) return 'card';
  return p.body.length < 90 ? 'scrap' : 'card';
}

/* Which single post has been waiting longest with nobody answering.
   Returns an id, or null when the wall is fully answered — which is the
   state we actually want and the one where nothing shouts at all. */
function loneliest(list) {
  const now = Date.now();
  const waiting = list.filter(
    (p) => !p.milestone_days
        /* 🔴 AN ADVERT IS NEVER THE LONELY POST (0164). Without this line an
           ad with no replies after two hours gets promoted by the one
           mechanic this wall has — "nobody's answered this one yet" printed
           over a poster. That sentence exists for a person who wrote
           something hard and heard nothing back, and spending it on a
           business is the single most grotesque thing this file could do. */
        && !p.content_item_id
        && p.comment_count === 0
        && now - new Date(p.created_at).getTime() > TWO_HOURS
  );
  if (!waiting.length) return null;
  return waiting.reduce((oldest, p) =>
    new Date(p.created_at) < new Date(oldest.created_at) ? p : oldest
  ).id;
}

/* A SEPARATE question from weight(): is this big because it's a milestone,
   or big because nobody answered?

   They look identical on screen and they mean opposite things — one is a
   celebration, the other is a person being ignored. We only ever say the
   second one out loud, and only to other people. */
/* ⭐ 9 Nov 2026 — put one extra node into a rendered list at position
   `at` (or at the end if the list is shorter). Used to draw the artists
   strip inside the feed rather than above it. */
function spliceIn(list, at, node) {
  if (!node) return list;
  const i = Math.min(at, list.length);
  return [...list.slice(0, i), node, ...list.slice(i)];
}

function unanswered(p) {
  return !p.milestone_days
    /* 🔴 And never an advert — same reason as loneliest() above (0164).
       The two are separate questions and BOTH have to be guarded: one
       chooses the promoted post, this one prints the sentence. Guarding
       only one leaves the wall silently saying it about an ad. */
    && !p.content_item_id
    && p.comment_count === 0
    && Date.now() - new Date(p.created_at).getTime() > TWO_HOURS;
}

/* The name on a post, linked to that person's page — or NOT linked, which
   is the part that matters.

   `author_handle` comes out of feed_posts nulled on exactly the same
   condition as author_id: anonymous post, no handle. So this function
   cannot accidentally build a link to an anonymous author even if someone
   later changes the markup around it — there is simply nothing to link
   with.

   Doing it the obvious way — linking `/u/${p.display_name}` — would have
   been a disaster in two directions at once. For an anonymous post,
   display_name is a per-thread alias, so the link would be broken AND
   would announce that an alias maps to a real address. For an open member
   it's their real name, which isn't their handle, so the link would 404
   for everyone with a space in their name. The rule is: never build an
   identity link out of a display string. */
const OFFICIAL_HANDLE = 'SoberBook';
function who(p) {
  if (!p.author_handle) return p.display_name;
  return (
    <>
      <Link href={`/u/${p.author_handle}`} className="wholink">
        {/* 0199: a name that IS the handle shows as @handle. */}
        {/* 21 Dec — our own daily-post account wears the screen's name:
            Sober Book on the web, Recovery Belongs in the beta app
            (Jesse, 18 Dec: the new name is beta-only until launch). */}
        {p.author_handle === OFFICIAL_HANDLE ? <BrandName />
          : String(p.display_name || '').toLowerCase() === String(p.author_handle).toLowerCase()
          ? '@' + p.author_handle : p.display_name}
      </Link>
      {/* Gold checkmark for verified artists. Keyed on author_handle,
          which is NULL on anonymous posts — see ArtistCheck. */}
      <ArtistCheck handle={p.author_handle} />
    </>
  );
}

/* ⭐ 8 Nov 2026 — SHORT POSTS SHOW BIG (type.css, .bd.big). Ty approved
   the "30 days today. Didn't think I'd make it." card in the refined type
   prototype. Short means one line of plain words: 70 characters or fewer,
   no line break, no link (a link becomes a player, and a giant URL is not
   a moment), and no photo or video (the picture is the moment then). */
function isShortPost(p) {
  const t = (p.body || '').trim();
  if (!t || t.length > 70 || /\n/.test(t) || /https?:\/\/|www\./i.test(t)) return false;
  if (p.photo_url || (p.photo_urls && p.photo_urls.length) || p.video_url || p.stream_uid) return false;
  return true;
}

/* `me` defaults rather than being required, so this component still
   renders if it's ever mounted without it — a missing name should cost
   you a greeting, never a blank page. */
export default function Wall({ initial, me = { name: null, avatar: null, handle: null }, mark = null,
                               photoUrls = {}, previews = {}, tags: tags0 = {},
                               broadcast: broadcast0 = [],
                               content = [], thumbBase = '',
                               drops = {}, dropUrls = {}, canHide = false,
                               /* 📌 0191 — null on a quiet week, and the
                                  card draws nothing at all for null. */
                               teamUpdate = null,
                               /* ⭐ 9 Nov 2026 — Seasons, Circle and Artists,
                                  handed in by page.jsx and drawn after the
                                  day's check-in. See the note there. */
                               community = null,
                               /* ⭐ 9 Nov 2026 — { id, handle, name } of a
                                  first post that needs a hello, or null. */
                               newcomer = null,
                               /* ⭐ 9 Nov 2026 — the artists strip, drawn
                                  inside the feed after the first posts. */
                               artists = null }) {
  const router = useRouter();
  const supabase = browserClient();
  /* The milestone landing today, if there is one and it hasn't been
     answered. Server decides whether to send it; this only renders it. */
  const [offer, setOffer] = useState(mark);
  const [posts, setPosts] = useState(initial);
  /* The last couple of replies under each post, keyed by post id. Handed
     down from the server for first paint, then re-read here whenever the
     conversation actually changes. */
  const [convo, setConvo] = useState(previews);
  /* 🔴 The records, as STATE rather than a prop. As a prop it only moved
     when the whole server page re-rendered, which races with the client
     re-reading posts — so a record you just put out appeared as a post
     with no poster on it. That was the "it never showed up" bug. */
  const [recs, setRecs] = useState(drops);
  /* ⚠️ STATE, not a prop. The drops bug: a prop only refreshes when
     the whole server page re-renders, so a tag added a second ago
     wouldn't appear until a full reload. */
  const [tags, setTags] = useState(tags0);
  /* ⭐ WHICH POSTS ACTUALLY ANNOUNCED THEMSELVES (0139), in state for the
     same reason tags are: a prop only changes when the whole server page
     re-renders, so an announcement made a second ago would show no
     confirmation until a full reload — which is the precise bug that made
     Ty send the same announcement twice on 31 Aug.

     ⚠️ An ARRAY in transit, a Set at the point of use. React cannot
     serialise a Set from a server component to a client one. */
  const [bcast, setBcast] = useState(broadcast0);
  const didBroadcast = new Set(bcast);
  const [text, setText] = useState('');

  /* ⭐ 26 Sept — SEEDED FROM THE READINGS PAGE, and from nowhere else.
     "Say something about this" on /readings puts the passage reference
     in sessionStorage and comes here; this picks it up once and the key
     is gone immediately after.

     ⚠️ ONE SHOT, AND IT IS NOT A DRAFT STORE. It is a handoff between
     two pages. If the member never arrives, the key dies with the tab.

     ⚠️ It only fires when the box is EMPTY. Somebody who is halfway
     through writing something and taps back to the wall does not get
     their sentence replaced by a Bible reference.

     ⚠️ Nothing is posted. The composer is seeded and the member still
     has to write and send it themselves. */
  /* 5 Nov 2026 — remember that this phone belongs to a member, so the
     sign-in page opens on "Sign in" next time (see app/login/page.jsx). */
  useEffect(() => { try { window.localStorage.setItem('sb_seen', '1'); } catch (e) { /* storage blocked */ } }, []);

  useEffect(() => {
    let seed = null;
    try {
      seed = window.sessionStorage.getItem('sb_wall_seed');
      if (seed) window.sessionStorage.removeItem('sb_wall_seed');
    } catch (e) {
      /* private mode or blocked storage: nothing to seed, carry on */
    }
    if (seed) setText((t) => (t ? t : seed));
  }, []);
  const [anon, setAnon] = useState(false);
  /* 'open' | 'friends'. Resets to open after every post — a sticky
     audience is how somebody posts to four people believing they
     posted to the room, or the reverse, which is worse. */
  const [audience, setAudience] = useState('open');

  /* ---- the photo OR video on the post being written (0022, 0029) ----
     { path, preview, isVideo } or null. `path` is what the database
     stores; `preview` is a local object URL so it appears the instant
     it's chosen rather than after a round trip.

     ⚠️ ONE piece of state, still — but now a LIST (0065).

     It used to be a single slot because `one_medium_per_post` meant a post
     carried a photo or a video and never both. Ty dropped that rule, so a
     post can now hold up to ten photos and a video together.

     ⭐ It stays ONE variable rather than becoming `photos` + `video`. The
     principle that made it one slot before still applies: the interface
     must not be able to offer a combination the database refuses, and the
     surest way to guarantee that is to have a single thing to reason
     about. The split into photo paths and a video path happens once, at
     the moment of posting, right next to the insert that cares. */
  const [media, setMedia] = useState([]);   // [{ path, preview, isVideo }]

  /* The caps, written once. ⚠️ MAX_PHOTOS must match photo_paths_ok() in
     0065 — the database refuses an eleventh, and a UI that lets somebody
     pick eleven is a UI that produces a constraint error at Post time,
     several minutes after the choice was made. */
  /* ---- tagging a friend (0067) ----

     ⭐ Ty, after seeing the first version: "I don't want the names to pop
     up underneath. I just want you to be able to put the @ sign and their
     handle. Once it recognizes the handle it should light up blue, meaning
     that it will work."

     So there is NO picker. You type @handle into the post the way you
     would anywhere else, and the app tells you whether it landed.

     ⚠️ The friend list is still loaded — it is just never shown as a menu.
     It is what turns a typed handle blue, and loading it once beats asking
     the database on every keystroke.

     ⚠️ It remains a convenience. The lock is mentions_guard() in the
     database; this list is not what makes the rule true. */
  const [friends, setFriends] = useState([]);

  /* Taking your own name off somebody else's post.

     ⚠️ Optimistic, unlike block (which deliberately waits for the
     database, because a block that only LOOKS like it worked is
     dangerous). This is the milder case — the worst outcome of being
     wrong is a name reappearing on the next refresh, and the person is
     standing right there watching. Making them wait on a round trip to
     remove their own name from a post reads as the button not working.

     🔴 remove_my_tag() takes only a post id. There is no "who"
     parameter, so it can only ever remove YOUR tag. */
  /* An edit coming back from the menu (0070).

     ⚠️ Applied to state directly rather than re-reading the wall. The
     drops lesson: waiting on a server round trip is how a change looks
     like it did nothing for a second and a half, and the person who just
     made it is the one person who cannot see it worked.

     ⚠️ edited_at is set here only when there ARE replies, matching what
     the database does. Two places computing it is the drift this codebase
     keeps getting bitten by — but the database is authoritative and the
     next real load corrects anything this gets wrong. */
  function applyEdit(postId, body, audience) {
    setPosts((list) => list.map((p) => (p.id !== postId ? p : {
      ...p, body, audience,
      edited_at: p.comment_count > 0 ? new Date().toISOString() : p.edited_at,
    })));
  }

  async function untag(postId) {
    setTags((t) => ({
      ...t,
      [postId]: (t[postId] || []).filter((x) => !x.is_me),
    }));
    await supabase.rpc('remove_my_tag', { p_post: postId });
  }

  /* 🔴 THIS ONE LINE WAS THE WHOLE TAGGING BUG, 31 Aug.

     It used to call my_friends(). That was right when friendship was how
     this app worked — and then 0087 removed friend requests and made the
     Front Room "everybody talks to each other", and this kept its own
     private copy of who counts as reachable.

     Measured before the fix: **86 of 126 members had zero friends, so @
     opened an empty menu and tagged nobody.** Zero mentions had ever been
     recorded in the app's entire life. Nothing was broken — the write
     path (tag_friend → mentions_guard) never checked friendship at all,
     and the database has had an explicit "friends land approved,
     everyone else lands pending" branch since 0081. Only the list the
     menu reads was stale.

     ⭐ Same shape as 0046 → 0047 → 0049 and the 28 Aug renamed field: a
     rule expressed in two places, and the second one drifted when the
     first one changed. The variable is still called `friends` because
     buildIndex and the menu don't care what the people are to you —
     ⚠️ but each row now carries is_friend, which is what puts your
     actual friends at the top and marks them. */
  useEffect(() => {
    let alive = true;
    supabase.rpc('taggable_members').then(({ data }) => { if (alive) setFriends(data || []); });
    return () => { alive = false; };
  }, []);

  /* Where the caret is, so the @menu knows what is being typed AT it
     rather than anywhere in the box. */
  const [caret, setCaret] = useState(0);
  const [pick, setPick] = useState(0);        // highlighted row in the menu
  const [emoji, setEmoji] = useState(false);  // the emoji sheet (5 Sept)
  const boxRef = useRef(null);

  /* ⭐ 9 Nov 2026 — "Say it on the wall?" on the pledge card drops the
     member's own line into this composer. Nothing posts until they do. */
  useEffect(() => {
    const onCompose = (e) => {
      const line = String(e.detail || '').slice(0, 2000);
      if (!line) return;
      setText((t) => (t ? t : line));
      setTab('post');
      requestAnimationFrame(() => {
        const el = boxRef.current;
        if (!el) return;
        try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus(); } catch { /* fine */ }
      });
    };
    window.addEventListener('sb:compose', onCompose);
    return () => window.removeEventListener('sb:compose', onCompose);
  }, []);

  /* ⭐ 9 Nov 2026 — THE "SAY IT" CARD (Kenny). Post, Check in and Grateful
     used to be three cards stacked down the page, so the composer sat a
     full screen below hello. Now they are three tabs on ONE card.

     🔴 TABS, NOT ONE BOX, BECAUSE THE PRIVACY IS DIFFERENT. A pledge's
     why is private forever (see Pledge.jsx); a post goes on the wall.
     Folding them into one text box would put the most private line in
     the app one tap from the most public place. Each tab keeps its own
     component and its own rules — this only changes where they sit.

     ⚠️ WHICH TAB OPENS. Check in is the most-used thing on Home (114 of
     339 members in 30 days), so the card opens on Check in until today's
     pledge is said, and on Post after that. `null` means "not decided
     yet": it shows Post, and the pledge's answer only moves it if the
     member hasn't touched the card or started typing.

     ⚠️ All three stay MOUNTED and inactive ones are `hidden`, so switching
     tabs never loses a half-written post or pledge. */
  /* ⭐ 9 Nov 2026 — "Not now" on the New-here card hides it for THAT post
     on this phone. Wrapped: storage can throw or come back empty. */
  const [hiNo, setHiNo] = useState(null);
  useEffect(() => {
    try { setHiNo(window.localStorage.getItem('sb_hi_no')); } catch { /* storage blocked */ }
  }, []);
  function notNowHi(id) {
    setHiNo(id);
    try { window.localStorage.setItem('sb_hi_no', id); } catch { /* storage blocked */ }
  }
  const newPost = newcomer && newcomer.id !== hiNo
    ? posts.find((x) => x.id === newcomer.id) || null : null;
  const hiLogged = useRef(false);
  useEffect(() => {
    if (newPost && !hiLogged.current) { hiLogged.current = true; tap('hi_shown'); }
  }, [!!newPost]); // eslint-disable-line react-hooks/exhaustive-deps

  const [tab, setTab] = useState(null);           // null | 'post' | 'checkin' | 'grateful'
  const [pledgeOpen, setPledgeOpen] = useState(false);  // today's pledge not said yet
  const tabTouched = useRef(false);
  const shownTab = tab || 'post';
  function pickTab(t) { tabTouched.current = true; setHint(-1); setTab(t); tap('tab_' + t); }

  /* ⭐ 9 Nov 2026 — SHOW THAT THERE ARE THREE (Kenny). Before the member
     touches the card, a soft highlight steps across the three tabs, two
     rounds at ~0.9s, then stops for good.

     ⚠️ IT HIGHLIGHTS, IT NEVER SWITCHES. Kenny's idea was the selected tab
     alternating; actually switching would swap the pledge, gratitude and
     composer in and out underneath somebody who is reading or about to
     type. The outline moves; the content stays still.
     ⚠️ Two rounds, not forever: motion that won't stop on a recovery app's
     front door is noise (and WCAG 2.2.2). Any touch on the card stops it,
     reduced-motion skips it, and it only plays on a member's first three
     visits (localStorage, wrapped). */
  const [hint, setHint] = useState(-1);
  useEffect(() => {
    let seen = 0;
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
      seen = Number(window.localStorage.getItem('sb_tab_hint') || 0);
      if (seen >= 3) return undefined;
      window.localStorage.setItem('sb_tab_hint', String(seen + 1));
    } catch { /* storage blocked — still play once */ }
    let step = 0;
    const start = setTimeout(() => {
      tap('hint_played');
      setHint(0);
      const t = setInterval(() => {
        step += 1;
        if (step >= 6 || tabTouched.current) { clearInterval(t); setHint(-1); return; }
        setHint(step % 3);
      }, 900);
      stopHint.current = () => { clearInterval(t); setHint(-1); };
    }, 1200);
    return () => { clearTimeout(start); stopHint.current(); };
  }, []);
  const stopHint = useRef(() => {});
  /* ⭐ 9 Nov 2026 — insights: one 'home_view' per load (the denominator
     for every other tap), and which tab the card opened on by itself. */
  useEffect(() => { tap('home_view'); }, []);
  const openedLogged = useRef(false);
  useEffect(() => {
    if (openedLogged.current || !tab || tabTouched.current) return;
    openedLogged.current = true;
    tap('opened_' + tab);
  }, [tab]);
  const TAB_ORDER = ['post', 'checkin', 'grateful'];
  const hinted = hint >= 0 ? TAB_ORDER[hint] : null;
  function onPledgeStatus(saidToday) {
    setPledgeOpen(!saidToday);
    if (tabTouched.current) return;
    setTab((cur) => (cur ? cur : (saidToday || boxRef.current?.value ? 'post' : 'checkin')));
  }
  /* The "Check in" doors (/wall#pledge from More, #pledge on the bar)
     must open the Check in tab, or they land on a hidden card. A click
     on an anchor that is already the current hash fires no hashchange,
     hence the click listener as well. */
  useEffect(() => {
    const toCheckin = () => {
      tabTouched.current = true;
      setTab('checkin');
      requestAnimationFrame(() => {
        try { document.getElementById('pledge')?.scrollIntoView({ block: 'start' }); } catch { /* fine */ }
      });
    };
    if (window.location.hash === '#pledge') { tabTouched.current = true; setTab('checkin'); }
    const onHash = () => { if (window.location.hash === '#pledge') toCheckin(); };
    const onClick = (e) => {
      const a = e.target && e.target.closest && e.target.closest('a[href="#pledge"], a[href="/wall#pledge"]');
      if (a) toCheckin();
    };
    window.addEventListener('hashchange', onHash);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('hashchange', onHash);
      document.removeEventListener('click', onClick);
    };
  }, []);

  /* ⭐ A LOOKUP, NOT A REGEX. A name has spaces and there is no way to
     tell from the text where "@Nic Rossiter and I" stops being a name.
     So we match against the names we actually know — see lib/mentions.js.
     One shared implementation, so the menu, the blue and the tag that
     gets written can never disagree about who was meant. */
  const index = buildIndex(friends);
  /* ⚠️ Defaults on the destructure as well as inside findMentions. The
     white screen came from unmatched being undefined on an empty box —
     one guard is a fix, two is a fix that survives somebody editing the
     other file. */
  const { found: mentions = [], ambiguous = [], unmatched: allUnmatched = [] } =
    findMentions(text, index) || {};
  /* ⚠️ Computed AFTER `q`, because it depends on what is being typed. */
  const unmatched = allUnmatched;   // narrowed below, once `q` is known

  /* 🔴 WHY an @word didn't tag — the thing that was missing.
     Ty typed @jordancruz and got silence. Two different reasons look
     identical on screen unless we separate them: a typo, and somebody
     real who simply isn't a friend. Telling him which one saves a
     conversation he shouldn't have to have with a database. */
  const [strangers, setStrangers] = useState({});   // handle -> true if real
  useEffect(() => {
    const need = unmatched.filter((h) => !(h in strangers));
    if (!need.length) return;
    let alive = true;
    supabase.from('public_profiles').select('handle').in('handle', need)
      .then(({ data }) => {
        if (!alive) return;
        const real = new Set((data || []).map((r) => r.handle.toLowerCase()));
        setStrangers((s) => {
          const next = { ...s };
          for (const h of need) next[h] = real.has(h.toLowerCase());
          return next;
        });
      });
    return () => { alive = false; };
  }, [unmatched.join('|')]);
  const tagged = mentions.map((m) => m.handle);

  /* ⭐ @highlight — one post, everybody hears it. Ty's call, 31 Aug, made
     after being shown the argument for gating it to the owner: every
     member gets this.

     🔴 THIS COMMENT USED TO END "three a day each" AND THAT RULE IS GONE
     (0138, 5 Sept — Ty asked for it removed entirely, the same call he
     made about the tagging cap hours earlier). There is now NOTHING
     limiting how often anybody can push a notification to every member.
     Said here as well as in the migration because this is the file
     somebody reads when they wonder why the room got shouted at.

     ⚠️ IT IS A RESERVED WORD, NOT A MEMBER. There is no profile with the
     handle "highlight", so findMentions correctly fails to match it and
     it would otherwise land in `unmatched` and be reported as a typo —
     "nobody here goes by that" — while actually working. Two true
     sentences that together are a lie, which is the exact shape of the
     mid-word bug already fixed below. So it is recognised here and
     filtered out of the warning.

     ⚠️ \b after the word, so "@highlighted" and "@highlightreel" are not
     it. And no anonymous broadcast — the database refuses one too, but
     asking is worse than not asking. */
  const wantsHighlight = !anon && saysHighlight(text);

  /* The Facebook menu — null most of the time, which is the point. */
  const q = anon ? null : activeQuery(text, caret);

  /* 🔴 DON'T CORRECT SOMEBODY MID-WORD.
     Typing "@ni" put the menu up offering Nic Rossiter AND printed
     "nobody here goes by that — check the spelling" underneath at the
     same time. Both were technically true; together they tell a person
     they're wrong while they are halfway through being right.

     So the @word being typed RIGHT NOW is excluded from the complaints.
     It isn't finished yet, and an unfinished word is not a mistake. */
  const inFlight = q ? (q.typed || '').toLowerCase() : null;
  /* ⚠️ 'highlight' filtered out as well as the word being typed. It is a
     reserved word, not a member, so it can never match — and reporting
     "nobody here goes by that" about the one thing that reaches everybody
     is the worst possible wrong answer. */
  const shownUnmatched = unmatched.filter(
    (u) => u.toLowerCase() !== inFlight && u.toLowerCase() !== 'highlight');
  /* ---- the menu now offers everybody, not only friends (0082) ----

     ⭐ Ty: "it need to work like facebook tagging." Tagging used to be
     friends-only, so a friends-only menu was the whole truth. 0082 lets
     anyone tag anyone — a friend's tag shows at once, a stranger's waits
     for the tagged person to approve it — so a menu that still only
     listed friends would be hiding the very people the change was for.

     ⚠️ Friends are held in memory and searched instantly; everyone else
     is looked up as you type. That split is deliberate: your friends are
     who you tag ninety-nine times out of a hundred, and they must never
     wait on a network round trip. A stranger is the rare case and can.

     ⚠️ Debounced, and every in-flight reply is dropped if the query moved
     on (`alive`). Without that, a slow answer for "@da" can land after a
     fast answer for "@dan" and repopulate the menu with the wrong people
     under a caret that has already moved. */
  const [dir, setDir] = useState([]);
  useEffect(() => {
    const t = (q && q.typed || '').trim();
    if (anon || t.length < 1) { setDir([]); return; }
    let alive = true;
    const timer = setTimeout(() => {
      supabase.from('public_profiles')
        .select('handle, display_name')
        .or(`handle.ilike.${t}%,display_name.ilike.${t}%`)
        .limit(8)
        .then(({ data }) => { if (alive) setDir(data || []); });
    }, 180);
    return () => { alive = false; clearTimeout(timer); };
  }, [q && q.typed, anon]);

  /* Friends first, then everybody else, deduped by handle.

     ⚠️ The friend copy WINS on a collision — it carries isFriend, and the
     menu uses that to say whether the tag lands straight away or has to be
     asked for. Letting the directory row win would silently relabel a
     friend as a stranger. */
  const options = (() => {
    if (!q) return [];
    const mine = suggest(friends.map((f) => ({ ...f, isFriend: true })), q.typed);
    const seen = new Set(mine.map((f) => f.handle.toLowerCase()));
    const rest = suggest(
      dir.filter((d) => !seen.has(d.handle.toLowerCase()))
         .map((d) => ({ ...d, isFriend: false })),
      q.typed);
    return [...mine, ...rest].slice(0, 6);
  })();

  /* Replace "@part" at the caret with the chosen person's name. */
  function choose(f) {
    if (!q) return;
    const label = f.display_name || f.handle;
    const next = text.slice(0, q.at) + '@' + label + ' ' + text.slice(caret);
    setText(next);
    const pos = q.at + 1 + label.length + 1;
    setPick(0);
    /* ⚠️ Put the caret back after the name. Without this it jumps to the
       end of the box, so tagging somebody mid-sentence throws you to the
       end of what you were writing. */
    requestAnimationFrame(() => {
      const el = boxRef.current;
      if (el) { el.focus(); el.setSelectionRange(pos, pos); setCaret(pos); }
    });
  }

  const MAX_PHOTOS = 10;
  const photos = media.filter((m) => !m.isVideo);
  const video  = media.find((m) => m.isVideo) || null;
  const canAddPhoto = photos.length < MAX_PHOTOS;
  const canAddVideo = !video;

  /* Links for photos uploaded during THIS session, merged over the ones
     signed on the server at page load. Without this a new post appears
     with an empty frame until the next full refresh — the poster is the
     one person who can't see what they just posted, which reads as the
     upload having failed. */
  const [freshUrls, setFreshUrls] = useState({});
  const urlFor = (p) => (p ? (freshUrls[p] || photoUrls[p] || null) : null);

  /* ⚠️ TURNING ANONYMITY ON DROPS THE PHOTO, AND SAYS SO.

     0022 makes it impossible for an anonymous post to carry a photo — the
     database rejects the insert outright. So without this, tapping the
     anonymous chip with a picture attached produces a raw constraint
     error at Post time, which is both ugly and far too late: the choice
     was made several seconds earlier.

     Removing it silently would be worse still. Somebody would post
     anonymously believing the photo went with it, and only the absence of
     a complaint would ever tell them otherwise.

     So: it goes, and the composer says it went and why. The rule is
     enforced in the database and EXPLAINED in the interface. */
  const [photoDropped, setPhotoDropped] = useState(false);

  /* ---- putting out a record (0058) ----
     `rec` holds what DropSheet collected; the sheet itself writes nothing.
     ⚠️ ONE post() creates both rows, so a drop takes the identical insert
     path as every other post — audience, anonymity and all — instead of a
     second code path that would drift from the first. */
  const [rec, setRec] = useState(null);
  const [sheet, setSheet] = useState(false);
  const [recDropped, setRecDropped] = useState(false);

  /* Shown under the composer when a post fails. */
  const [postErr, setPostErr] = useState('');

  /* ⚠️ The composer has TWO busy states and they are not the same thing.
     `busy` is "a post is being sent"; this one is "a photo is still
     uploading". Without it the Post button stays live during the upload,
     so a fast thumb posts before the photo has finished landing — and the
     picture is silently dropped. */
  const [uploading, setUploading] = useState(false);

  function toggleAnon() {
    const next = !anon;
    if (next && media.length) { setMedia([]); setPhotoDropped(true); }
    else setPhotoDropped(false);
    /* 🔴 THE TAGS GO TOO, and this is the sharpest of the three.
       0067 refuses a tag on an anonymous post outright — "@handle was
       using last night" from an account with no name attached is the
       worst thing this app could carry. Without this the chips would
       merely HIDE while the handles stayed in state, and the tag attempt
       would fail seconds after the choice was made. */
    /* ⚠️ NOTHING TO CLEAR ANY MORE. The handles live inside the words
       now, and deleting somebody's text out from under them because they
       tapped anonymous would be far ruder than the tag not landing. The
       chips below simply stop being blue, the note explains why, and the
       post() call skips tagging entirely when anon. */
    /* ⚠️ THE RECORD GOES TOO, and for the same reason the photo does.
       0058 refuses an anonymous drop outright — a release is credited work
       by definition. Without this the chip merely HIDES while `rec` stays
       in state, and the post fails at the database several seconds after
       the choice was made, with a constraint error nobody can act on.

       Silently keeping it would be worse: somebody would post anonymously
       believing their record went with it. */
    if (next && rec) setRecDropped(true); else setRecDropped(false);
    if (next) setRec(null);
    setAnon(next);
  }

  /* After the client re-reads the feed, the rows carry photo PATHS and no
     links — the server signed the previous batch, not this one.

     ⚠️ Without this, posting made everyone else's photos disappear until
     router.refresh() came back: `posts` updates immediately, `photoUrls`
     is a prop and doesn't. Pictures blinking out because you posted
     something reads as your post having broken the page.

     Only paths we don't already hold are asked for, so the common case —
     posting into a wall that's already loaded — costs nothing. */
  async function signMissing(rows) {
    const need = [];
    for (const r of rows || []) {
      /* ⚠️ Spread photo_urls in (0065). Miss it and a post's second
         through tenth pictures are never signed — they render as broken
         frames rather than raising anything, so nobody reports it. */
      for (const p of [...(Array.isArray(r.photo_urls) ? r.photo_urls : []),
                       r.photo_url, r.video_url, r.display_avatar_photo]) {
        if (p && !freshUrls[p] && !photoUrls[p]) need.push(p);
      }
    }
    if (!need.length) return;
    try {
      const res = await fetch('/api/photo/sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paths: [...new Set(need)] }),
      });
      const { urls } = await res.json();
      if (urls) setFreshUrls((u) => ({ ...u, ...urls }));
    } catch {
      /* Swallowed on purpose. A photo that doesn't appear is a worse
         page; an error banner about signing URLs on top of somebody's
         wall is a broken app. The text is all still there. */
    }
  }

  /* =====================================================================
     🔴 A DEAD SIGNED URL NOW REPAIRS ITSELF. 5 Sept.

     Ty, on a phone tab: "I can't see any of the photos." Broken-image
     icons, not empty frames — the browser fetched each one and was
     REFUSED. That distinction is the whole diagnosis.

     THREE CORRECT DECISIONS MEETING BADLY:
       - a signed URL lives one hour (TTL, lib/sign-photos.js)
       - 0078 REUSES a cached URL for up to fifty of those minutes, so we
         stop minting a new one per render. That fix was real: cached
         egress had hit 7.963 GB of a 5 GB tier, 159%, because a URL the
         browser has never seen can never be served from its cache.
       - post photos are loading="lazy", so they are NOT fetched when the
         page renders. They are fetched when you scroll to them.

     So: open the wall, get handed a URL with ten minutes left on it,
     don't scroll, come back later, scroll — and every picture below the
     fold is dead. ⭐ Avatars are NOT lazy. They fetch instantly while the
     token is fresh, which is exactly why they kept working while post
     photos didn't, and why this looked like "photos are broken" rather
     than "old links expire".

     ⚠️ signMissing() could not help. It only asks for paths it holds NO
     url for. An expired url is present and dead, so its condition is
     false and it walks straight past the broken picture.

     ⭐ Everything needed already existed — the endpoint, the freshUrls
     state, and urlFor() preferring fresh over stale. Nothing connected a
     failed image to any of it.

     🔴 ONE RETRY PER PATH, EVER. Without the ref, an image that fails for
     any OTHER reason — a deleted file, a genuine 404 — asks for a new
     url, fails again, and asks again, forever. A photo that stays broken
     is a small bug. A browser hammering the sign endpoint in a loop is an
     outage, and it would be OUR outage, at 200 members.
     ===================================================================== */
  const retriedPaths = useRef(new Set());
  async function reSign(path) {
    if (!path || retriedPaths.current.has(path)) return;
    retriedPaths.current.add(path);
    try {
      const res = await fetch('/api/photo/sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paths: [path] }),
      });
      const { urls } = await res.json();
      if (urls && urls[path]) setFreshUrls((u) => ({ ...u, [path]: urls[path] }));
    } catch {
      /* Same reasoning as signMissing: a missing picture beats an error
         banner over somebody's wall. */
    }
  }

  /* ⚠️ ONE EFFECT, NOT THREE CALL SITES.

     The feed is re-read in three places — refresh(), the milestone share,
     and post() — and a fourth will exist eventually. Calling signMissing
     from each is the obvious version and it is wrong in a specific way:
     the day somebody adds a fifth re-read and forgets, photos silently
     stop appearing on that one path only. That bug is invisible in review
     and miserable to reproduce.

     Watching `posts` instead means the rule is "whenever the feed
     changes, make sure its pictures have links" — which is the actual
     requirement, stated once.

     It terminates because signMissing only sets state when something is
     genuinely missing, and what it fetches is exactly what was missing.
     Second pass finds nothing and stops. */
  useEffect(() => { signMissing(posts); /* eslint-disable-line */ }, [posts]);


  /* 🔴🔴 THIS USED TO MARK EVERY REPLY READ ON MOUNT, AND IT IS THE
     MECHANISM BEHIND THE QUIETEST DAY THIS APP HAS HAD.

     The removed code ran `notifications_mark_read('reply')` in an effect
     here, under the note "the Home dot clears here, because this is
     where the reply is." That was true in the sense that the reply
     exists somewhere on this page. It was false in the sense that
     matters: the wall is sixty-six posts sorted by recency, you land at
     the top, and the post somebody answered is wherever it happens to
     be. So **opening the app destroyed the evidence that anybody had
     answered you, before you had any chance to see it.**

     Measured 30 Aug: 114 members, 20 notifications fired in 24 hours to
     14 people, eleven of whom had a real reply waiting. Almost none of
     them knew. Ty: "in one night everybody was so excited... and today
     it was pretty much crickets." The room was never quiet. The signal
     was being deleted on arrival.

     ⭐ The bell (/notifications) now owns clearing a reply, because the
     bell is the first surface that actually SHOWS you one — who
     answered, and an excerpt of the post they answered. A surface may
     mark read exactly what it displayed the contents of. This one
     displayed a feed.

     ⚠️ So the Home dot now stays lit until the bell is opened. That is
     the dot telling the truth for the first time. */

  const [busy, setBusy] = useState(false);
  /* 🔴 THE NOTIFICATION CARD. Was a boolean set only by post(); now holds
     the two sentences to show, or null — 5 Oct, and the reason is a
     number.

     Measured: 422 members, 26 ever asked, 20 said yes. **A 77% yes rate,
     offered to 6% of the room.** 286 members qualify today and have never
     been asked once, because the only trigger on this page was a
     successful post and 362 of 422 have never posted. The gate was never
     the problem — push_ask_due() has qualified "somebody answered you"
     since 0099. The ask was behind the one behaviour the silent majority
     never performs.

     So it is now set from two places, and they need different sentences:

       post()        -> "That's up there now."    / the wall's question
       on mount      -> "Somebody answered you."  / wording B

     ⚠️ WHICH SENTENCE IS NOT THIS COMPONENT'S CALL. push_ask_reason()
     (0167) says 'answered' or 'posted' and this picks accordingly. On
     'posted' at mount there is NO honest line — "that's up there now"
     about a post from last Tuesday is nonsense, and "somebody answered
     you" when nobody did is a claim the app has no business making — so
     it shows nothing and waits for their next post. Measured 5 Oct: 0 of
     the 286 are in that branch. It is here for the first person who is.

     ⚠️ Still null until something sets it, so a member who is not due
     sees no card and nothing renders differently from today. */
  const [askPush, setAskPush] = useState(null);   // null | { intro, question }

  /* 🔴 ASK ON ARRIVAL — BUT ONLY WHEN SOMEBODY HAS ACTUALLY ANSWERED.
     5 Oct. This is the whole change, and it is deliberately narrow.

     ⚠️ Rows.jsx says, about 31 Aug: "It did NOT move to 'on arrival',
     which was the obvious fix and the wrong one. On day one the honest
     answer to 'notify me about what?' is nothing." That note is right and
     this does not overrule it. push_ask_reason() returns 'answered' only
     when a reply, mention or message is already sitting there waiting —
     so the question has a true answer before it is asked. On 'posted',
     and on anything else, nothing renders.

     ⭐ The one thing the bell has that this doesn't: there, the reply is
     on screen UNDER the card. Here the evidence is in the sentence
     instead of in the pixels. That is a real difference and it is the
     weakest part of this change — flagged to Ty rather than buried.

     ⚠️ ASKS ON MOUNT, LIKE InviteAsk, NOT LIKE THE POST HANDLER. The
     wall holds a flag for the post card because it witnesses the post.
     "Somebody answered you" happened at some other time on somebody
     else's phone; there is no event here to hang it off. Same reasoning,
     same shape — copied from InviteAsk on purpose.

     ⚠️ `=== 'answered'` on purpose, not a truthy check. A failed RPC
     returns undefined, and a function that ever came back with a row or
     an unexpected string would sail through a truthy test and put a card
     in front of somebody who was never due it.

     ⚠️ Fails silently. If this RPC errors the wall loses a card. It must
     never lose the wall — the same stance as InviteAsk, the open-room
     read, and signPhotoPaths degrading to no-photos rather than 500ing.

     ⚠️ `[]`, so it runs once per mount and never again. It must not
     become a dependency on `posts`, which is replaced on every like. */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data: reason } = await supabase.rpc('push_ask_reason');
        if (!alive || reason !== 'answered') return;
        /* ⚠️ `(prev) => prev || …` for the same reason as in post():
           whichever sentence got there first stays. */
        setAskPush((prev) => prev || {
          intro: 'Somebody answered you.',
          question: 'Want to know when that happens?',
        });
      } catch { /* no card, and the wall is fine */ }
    })();
    return () => { alive = false; };
  }, []);
  const [open, setOpen] = useState(null);     // the post whose thread is open
  /* 0195 — the post a coin is being sent to, and your own post whose coins
     are open. Two separate pieces of state: one is a sheet you act in, the
     other a list you read. */
  const [coinFor, setCoinFor] = useState(null);
  const [coinsOf, setCoinsOf] = useState(null);
  /* 0196 — count a text/photo post as SEEN once it has sat half on screen
     for 1.5s. Re-armed whenever the list changes; only numbers ever come
     back out (lib/watch.js). */
  useEffect(() => observeSeen(supabase), [posts]); // eslint-disable-line react-hooks/exhaustive-deps
  const [menu, setMenu] = useState(null);     // the post whose ⋯ menu is open
  // post ids with a like request in the air. Without this, an impatient
  // double-tap fires insert AND delete at once and the heart ends up
  // disagreeing with the database.
  const [pending, setPending] = useState(() => new Set());

  // Re-read the wall so the reply count updates — and with it, which post
  // carries the acid edge. Answering somebody literally takes the mark off
  // their post and moves it to whoever has been waiting next longest.
  // The layout is the promise.
  async function refresh() {
    const { posts: data } = await fetchFeedPosts(supabase, 'feed_posts', content.map((c) => c.id));
    if (data) {
      setPosts(data);
      setOpen((o) => (o ? data.find((p) => p.id === o.id) || o : o));
      /* ⚠️ The previews are re-read HERE and nowhere else, and that is a
         deliberately narrow choice. refresh() runs when a reply is added
         or somebody is blocked — the only two things that change what's
         underneath a post.

         The tidier-looking build is an effect watching `posts`, the way
         signMissing does. It would be wrong: `posts` is also replaced on
         every LIKE, so tapping a heart would re-fetch every conversation
         on the page. A heart is optimistic precisely because it must
         cost nothing. */
      setConvo(await fetchPreviews(supabase, data.map((p) => p.id)));
      setTags(await fetchTags(supabase, data.map((p) => p.id)));
      setBcast(await fetchBroadcasts(supabase, data.map((p) => p.id)));
      const freshDrops = await fetchDrops(supabase, data.map((p) => p.id));
      setRecs(freshDrops);
      signMissing(Object.values(freshDrops).map((d) => ({
        photo_url: d.media_path, video_url: d.art_path })));
    }
  }

  /* LIKE — optimistic.

     The heart flips BEFORE the database is asked. A like that waits ~300ms
     for a round trip feels broken, and people tap it again, which is how
     you get double-fires. So: move the UI now, send the request, and put
     it back only if the request actually failed.

     The trade is that for a moment the screen shows something that isn't
     true yet. That's fine for a heart. It would NOT be fine for anything
     with consequences — a post, a payment, a sign-out. */
  /* ⭐ SUPPORT / STRENGTH. Migration 0149-0150.

     ⚠️ GOES THROUGH THE RPC, NOT A TABLE WRITE — unlike like() above,
     which inserts into `likes` directly. Members hold NO grant on
     post_reactions on purpose, so who reacted is unreachable rather
     than merely unlisted, and react_to_post() is the only door. It also
     asks feed_posts whether the post is visible instead of restating
     that rule here (0056).

     🔴 THE PENDING KEY IS post+kind, not post. You can tap Support and
     Strength on the same post, and keying on the post alone would make
     the second tap a no-op that looks like the button is broken. */
  async function react(p, kind) {
    const key = `${p.id}:${kind}`;
    if (pending.has(key)) return;
    const isSup = kind === 'support';
    const nowOn = !(isSup ? p.supported_by_me : p.strengthed_by_me);
    const bump  = (x) => isSup
      ? { ...x, supported_by_me: nowOn,  support_count:  (x.support_count  || 0) + (nowOn ? 1 : -1) }
      : { ...x, strengthed_by_me: nowOn, strength_count: (x.strength_count || 0) + (nowOn ? 1 : -1) };
    const undo  = (x) => isSup
      ? { ...x, supported_by_me: !nowOn,  support_count:  (x.support_count  || 0) + (nowOn ? -1 : 1) }
      : { ...x, strengthed_by_me: !nowOn, strength_count: (x.strength_count || 0) + (nowOn ? -1 : 1) };

    setPending((s) => new Set(s).add(key));
    setPosts((list) => list.map((x) => (x.id === p.id ? bump(x) : x)));
    try {
      const { error } = await supabase.rpc('react_to_post',
        { p_post: p.id, p_kind: kind });
      if (error) throw error;
    } catch (e) {
      setPosts((list) => list.map((x) => (x.id === p.id ? undo(x) : x)));
    } finally {
      setPending((s) => { const n = new Set(s); n.delete(key); return n; });
    }
  }

  async function like(p) {
    if (pending.has(p.id)) return;                 // already in flight
    const nowLiked = !p.liked_by_me;

    setPending((s) => new Set(s).add(p.id));
    setPosts((list) => list.map((x) => x.id === p.id
      ? { ...x, liked_by_me: nowLiked, like_count: x.like_count + (nowLiked ? 1 : -1) }
      : x));

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = nowLiked
        ? await supabase.from('likes').insert({ post_id: p.id, user_id: user.id })
        /* The .eq() here is NOT the security check — RLS already refuses to
           delete anyone else's like. It answers a different question:
           "which of MY likes?" Authorisation and selection are separate
           jobs, and the database only does the first one. */
        : await supabase.from('likes').delete().eq('post_id', p.id);
      if (error) throw error;
    } catch (e) {
      // put the heart back exactly where it was
      setPosts((list) => list.map((x) => x.id === p.id
        ? { ...x, liked_by_me: !nowLiked, like_count: x.like_count + (nowLiked ? -1 : 1) }
        : x));
    } finally {
      setPending((s) => { const n = new Set(s); n.delete(p.id); return n; });
    }
  }

  /* Answering the milestone offer — share it, or don't.

     ⚠️ THE CARD DISAPPEARS FIRST, BEFORE ANY NETWORK CALL.
     Whichever they pick, the answer has been given and the app should
     stop asking immediately. Leaving it on screen spinning while a write
     completes reads as the app not accepting "no" — which is the one
     thing this whole design exists to avoid.

     ⚠️ THE POST IS WRITTEN BEFORE THE ANSWER IS RECORDED, and the order
     is deliberate. If recording the answer fails, they get asked again
     tomorrow — annoying. If the post fails but the answer is recorded,
     the celebration is silently lost and can never be offered again,
     because the milestone only lands once. Better the recoverable
     failure. */
  async function answerMilestone(share) {
    const mk = offer;
    if (!mk) return;
    setOffer(null);
    setBusy(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (share) {
        /* milestone_days carries the REAL day count, computed on the
           SERVER from sober_since and handed down in `mark`. For '1 year'
           that's 365 or 366 depending on whether a leap day fell inside
           it — the true figure, and the same one their profile shows. A
           hardcoded 365 would contradict their own counter on screen.

           ⚠️ Not recomputed here from Date.now(). The client's clock and
           timezone are not the server's, and a phone an hour ahead of UTC
           would post a day count one off from the one it just displayed. */
        const { error } = await supabase.from('posts').insert({
          author_id: user.id,
          body: `${mk.full} today.`,
          /* NEVER anonymous. A milestone post is a disclosure by
             definition — "someone hit 90 days" attached to no one is not
             a celebration, it's noise. If they want it unattached they
             can decline and write their own post. */
          is_anonymous: false,
          milestone_days: mk.days,
        });
        if (error) throw error;

        const { posts: data } = await fetchFeedPosts(supabase, 'feed_posts', content.map((c) => c.id));
        setPosts(data || []);
      }

      /* Record the answer either way. Read-then-append rather than
         overwrite, so two tabs open at once can't wipe each other's
         history. Not airtight against a true simultaneous write — the
         honest fix is a Postgres array_append in an RPC — but the failure
         mode is being asked about one old milestone again, which is
         harmless enough not to justify the extra surface tonight. */
      const { data: prof } = await supabase
        .from('profiles').select('milestones_answered').eq('id', user.id).maybeSingle();
      const seen = new Set(prof?.milestones_answered || []);
      seen.add(mk.key);
      await supabase.from('profiles')
        .update({ milestones_answered: [...seen] }).eq('id', user.id);

      router.refresh();
    } catch (e2) {
      alert(e2.message);
    } finally {
      setBusy(false);
    }
  }

  async function post(e) {
    e.preventDefault();
    const body = text.trim();
    /* ⚠️ THE BUG, Aug 17. This used to read `if (!body) return;` — so
       attaching a photo and tapping Post with no caption did NOTHING. No
       post, no error, no explanation. The Post button was greyed out too,
       and the database had `length(body) >= 1` on top.

       Three separate locks all saying "words are mandatory", written back
       when a post could only BE words. A picture is a post. */
    if (!body && !media.length && !rec) return;
    setBusy(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      /* ⚠️ `anon ? null : …` looks redundant next to the CHECK constraint
         in 0022, and it is — deliberately. The database is the wall; this
         line is so a member never MEETS the wall. Belt and braces, where
         the braces produce a readable app and the belt produces a
         guarantee. */
      /* One attachment, routed to the right column by what it IS. The
         other column goes explicitly null rather than being left out —
         `one_medium_per_post` compares two values, and "absent" and
         "null" are the same to Postgres but not to a reader. */
      /* ⚠️ Split here and nowhere else. The composer holds one list; the
         database wants an array of photos and a single video. Doing the
         split at the insert means there is exactly one line in the app
         that knows the shape the table expects. */
      const attached   = anon ? [] : media;
      const photoPaths = attached.filter((m) => !m.isVideo).map((m) => m.path);
      const vid        = attached.find((m) => m.isVideo) || {};
      const videoPath  = vid.path || null;
      /* ☁️ 10 Sept — a video may now live on Cloudflare instead of in our
         own bucket, and the two are mutually exclusive by construction:
         PhotoUpload takes exactly one of the two roads per file and fills
         in exactly one of these. 0144's CHECK refuses both at once, and
         0144's CHECK also refuses either on an anonymous post — which is
         why `attached` is already empty above when anon is true. */
      const streamUid  = vid.streamUid || null;
      /* ⚠️ Anonymous forces the audience back to open, for the same
         belt-and-braces reason as the photo above — 0045 has a CHECK that
         refuses anonymous + friends-only outright, and this line is so a
         member never meets it.

         The rule reads backwards until you sit with it: a SMALL audience
         exposes an anonymous author rather than protecting them. Everyone
         who can see a friends-only post knows the author is one of their
         own friends, and each of them knows their own friend list. With a
         handful of friends that's a name. Anonymity needs a crowd. */
      /* 🔴 THE ID IS MADE HERE, NOT READ BACK. THIS BROKE POSTING.

         The obvious version is `.insert(...).select('id').single()` — and
         it took the whole app down for everyone, not just drops, with
         "permission denied for table posts".

         RULE 1 of this schema: members read through feed_posts, NEVER the
         base table, because `posts` carries author_id on anonymous posts.
         So `authenticated` has INSERT and DELETE on posts and no SELECT —
         and .select() on an insert needs SELECT. The grant was right; my
         insert was wrong.

         ⚠️ Generating the uuid client-side is not a workaround, it's the
         correct shape: we need to KNOW the id, not to be TOLD it. A v4
         uuid from the browser is the same value the database would have
         made, and it means the drop can be attached without ever reading
         a row back. */
      const postId = (crypto.randomUUID && crypto.randomUUID())
        || (URL.createObjectURL(new Blob()).split('/').pop());

      tap('post_sent');
      const { error } = await supabase.from('posts')
        .insert({ id: postId, author_id: user.id, body, is_anonymous: anon,
                  audience: anon ? 'open' : audience,
                  /* ⚠️ photo_urls, NOT photo_url. The 0065 trigger fills in
                     the old singular column from photo_urls[1], so nothing
                     needs to write it — and writing both would be two
                     sources of truth for one fact. Send null rather than an
                     empty array: the constraint treats an empty array as
                     invalid, and "no photos" is genuinely absence. */
                  photo_urls: photoPaths.length ? photoPaths : null,
                  video_url: videoPath,
                  /* ⚠️ 0144 granted INSERT **and** SELECT on this column
                     together. Granting only one is the 0113 → 0114 outage:
                     the write path looks fine while the read path dies. */
                  stream_uid: streamUid });
      if (error) throw error;

      /* 🔴 THE DROP IS INSERTED SECOND, AND THE ORDER MATTERS. If this
         fails — the one-a-week limit, a bad claim — the post survives as
         an ordinary post and the member sees the reason. The other order
         would leave a record row pointing at nothing. */
      if (rec) {
        const { error: dErr } = await supabase.from('drops')
          .insert({ post_id: postId, ...rec });
        if (dErr) throw new Error(dErr.message);
      }

      /* 🔴 TAGS LAST, AND THEY CANNOT LOSE THE POST.
         Unlike the drop above — which throws, because a record that
         didn't attach is a broken promise — a tag that fails is a name
         that didn't stick. The post is already saved and is still worth
         having, so this reports rather than throws.
         ⚠️ anon is checked here as well as in toggleAnon: somebody can
         tag friends, then tap anonymous, and state resets are easy to
         get wrong. The database would refuse anyway; this stops us
         asking it to. */
      if (!anon && tagged.length) {
        const { refused } = await attachTags(supabase, postId, tagged);
        if (refused.length) {
          setPostErr(`Posted, but couldn’t tag ${refused.map((h) => '@' + h).join(', ')}.`);
        }
      }

      /* ⭐ @highlight LAST, AND IT CANNOT LOSE THE POST EITHER.
         Same reasoning as the tags above: by the time this runs the post
         is saved. If the database refuses — an anonymous post, or one
         that isn't yours — the post stays and the person is told why.
         Losing what somebody wrote because of the word they put at the
         end of it would be indefensible.

         ⚠️ The refusal message comes from the DATABASE, not from a copy of
         the rule here, so there is exactly one place that knows what the
         rules are. A second copy in this file is how the screen ends up
         stating a limit the database stopped enforcing — which is what
         0138 just made true of the three-a-day cap. */
      if (wantsHighlight) {
        const { data: reached, error: hErr } = await supabase
          .rpc('highlight_post', { p_post_id: postId });
        if (hErr) {
          setPostErr(`Posted. ${hErr.message}`);
        } else if (reached > 0) {
          setPostErr(`Posted, and everybody was told — ${reached} members.`);
        }
      }
      setText('');
      /* ⚠️ The box is sized by inline style, so clearing the TEXT does not
         clear the HEIGHT — without this, posting a six-line thought leaves
         a six-line empty box sitting over the feed until reload. */
      if (boxRef.current) boxRef.current.style.height = '';
      setRec(null);
      setRecDropped(false);
      setMedia([]);
      setPhotoDropped(false);
      setAudience('open');
      // re-read through the VIEW, never the base table
      const { posts: data } = await fetchFeedPosts(supabase, 'feed_posts', content.map((c) => c.id));
      setPosts(data || []);
      /* ⚠️ The record has to be re-read HERE, in the same breath as the
         posts. router.refresh() also refetches it, eventually — and
         "eventually" is what made a brand new poster invisible. */
      if (data) {
        const freshDrops = await fetchDrops(supabase, data.map((p) => p.id));
        setRecs(freshDrops);
        signMissing(Object.values(freshDrops).map((d) => ({
          photo_url: d.media_path, video_url: d.art_path })));
      }
      router.refresh();

      /* ⭐ ONE MOMENT, ONCE: was that their first post?

         The database answers, not this component — `authenticated` has no
         SELECT on `posts`, so counting them here is not merely unwise, it
         is refused. push_ask_due() is SECURITY DEFINER and returns a
         boolean, never a count (0098).

         ⚠️ Asked AFTER the post is up, never before and never on arrival.
         The browser permission is a single non-renewable resource — a
         "no" is remembered forever and iOS gives no second chance — and
         on arrival the honest answer is "notify me about what?" Ten
         seconds after putting something into a room full of strangers,
         the question answers itself.

         ⚠️ Fails silently. If this RPC errors the card simply doesn't
         appear; it must never be able to take down a successful post. */
      try {
        const { data: due } = await supabase.rpc('push_ask_due');
        /* ⚠️ `(prev) => prev || …`, not a bare set. The mount effect may
           already have put the card up with wording B; replacing it
           mid-sitting would swap the sentence under somebody's thumb
           while they were reading it. First one to arrive wins, and
           either sentence is true of a person who just posted. */
        if (due === true) setAskPush((prev) => prev || {
          intro: 'That’s up there now.',
          question: 'Want us to tell you when somebody answers?',
        });
      } catch { /* no card, and the post still went up */ }
    } catch (e2) {
      /* ⚠️ Was alert(). On a phone an alert covers the screen and tells you
         nothing you can act on. Worse, the failure that actually happened
         tonight produced NO alert at all, because the function returned
         before it ever tried. An error you can see beats an error that is
         technically well-handled somewhere you aren't looking. */
      setPostErr(e2.message || "That didn't post. Try again.");
    } finally {
      setBusy(false);
    }
  }

  /* Worked out once per render, not per post — otherwise every card would
     scan the whole list to answer the same question. */
  const lonelyId = loneliest(posts);

  return (
    <>
      {/* ---- WELCOME HOME ----
          The first thing on the page, every time. It's warm on purpose:
          the moment somebody opens this app is often not a good moment,
          and the first thing they read should be a chair being pulled
          out rather than a metric.

          ⚠️ Worth revisiting once there are real members. "You made it"
          is lovely the first week and can land badly on a bad day in
          month six. The honest fix later is to retire it after a while
          or save it for milestone days — but that's a decision to make
          with real people in here, not a guess made now. */}
      <div className="home">
        <span className="blob" aria-hidden="true" />
        <h2>Welcome home{me.name ? ', ' + me.name : ''}.</h2>
        {/* 🔴 WHICH ACCOUNT AM I IN. Added 2 Sept, and Ty found it the
            hard way: he opened the survey link on his phone, landed here,
            and concluded the app had dropped him into a stranger's
            profile. It hadn't — the phone was signed into his own second
            account from 27 Aug — but nothing on screen said so.

            The masthead prints the HANDLE (or the day count); this
            greeting prints the DISPLAY NAME. When they differ, the page
            shows two names for one person and offers no relationship
            between them. "CopperFerry88" in the corner over "Welcome
            home, Randall Oakwood" reads as somebody else's wall.

            ⭐ THE OWNER OF THE APP COULD NOT TELL WHOSE ACCOUNT HE WAS
            IN. A member with two sign-ups, or a shared phone, has no
            chance — and in a room where the whole promise is control
            over what your name is attached to, "am I posting as me?" is
            not a cosmetic question.

            ⚠️ The masthead is deliberately NOT changed. It shows the day
            count when there is one, and that was a real decision — the
            thing you already look at becomes the way into your own page.
            Overwriting it with a name would delete that. One added line
            resolves the ambiguity in every case without removing
            anything: the account is named, under the greeting, always. */}
        {me.handle && <p className="whoami">Signed in as @{me.handle}</p>}
        {/* 0199 — Share my profile (the QR card). */}
        {me.handle && <p className="whoami"><Link href="/share" className="sharelink" style={{ fontWeight: 700, textDecoration: 'underline' }}>Share my profile ↗</Link></p>}
        <p>You made it. Pull up a chair.</p>
      </div>

      {/* ---- 📌 THE TEAM'S NOTE, AT THE TOP OF THE PAGE (0191) ----

          Ty: "that pin needs to go up on the wall at the very top. That
          way people can see it."

          It used to sit directly above the feed, which sounded like the
          top and was not: the composer, the milestone offer, the pledge,
          the gratitude line, the notifications ask, the invite ask and
          the tour card all render before it. On a day when two of those
          are showing, an announcement was most of a screen down and
          nobody would ever have reported it missing — they would just
          never have seen it.

          ⚠️ BELOW THE GREETING, NOT ABOVE IT, and that is the one line
          of this I did not take literally. The note above explains why
          "Welcome home" is first every time: the moment somebody opens
          this app is often not a good moment, and the first thing they
          read should be a chair being pulled out rather than an
          announcement. So the pin goes directly under it — first thing
          after hello, above everything else on the page. Say the word
          and it moves above the greeting too.

          ⚠️ It renders NOTHING when there is no note, so a quiet week
          leaves this page byte-for-byte what it was. */}
      {/* ⭐ 9 Nov 2026 — SOMEBODY IS WAITING ON YOU. Right under hello, above
          everything else on Home: a message to answer or a friend request to
          accept. Renders nothing when nobody is waiting. See WaitingOnYou.jsx
          for the numbers behind putting it first. */}
      <WaitingOnYou />

      {/* ⭐ 9 Nov 2026 — THE TEAM NOTE NO LONGER RENDERS ON HOME (Kenny + Ty).
          Part of the guided-experience pass: announcements about what the
          team changed or added are information a member has to read past
          to reach the room. Features are meant to show up where they are
          used, not be announced. TeamUpdate.jsx and /admin/update are left
          in place, unused here, so this is one line to undo. */}

      {/* ---- THE MILESTONE OFFER ----

          A CARD, NOT A MODAL. A modal on the morning you hit 90 days is
          the app demanding a response before it will let you in. This can
          be scrolled straight past, and scrolling past is a valid answer
          — it just gets asked once more next time, because scrolling is
          not the same as saying no.

          ⚠️ THE ONLY THING THIS MAY EVER SAY IS CONGRATULATIONS.
          The same arithmetic that knows somebody hit 90 days today knows
          when somebody who was at 88 is suddenly at 3. The app must never
          mention that. No "sorry to see it", no "start again", no gentle
          little note. The relapse is already the loudest thing in that
          person's life and this app's entire job that day is to be the
          one place that doesn't bring it up. The lifetime total is the
          only comment we make, and it's made without words. */}
      {offer && (
        <div className="mstone">
          <span className="mstone-coin" aria-hidden="true">🪙</span>
          <div className="mstone-body">
            <h3>You hit {offer.full} today.</h3>
            <p>Want to put it on the wall?</p>
          </div>
          <div className="mstone-acts">
            <button type="button" className="btn" disabled={busy}
                    onClick={() => answerMilestone(true)}>Share it</button>
            <button type="button" className="btn ghost" disabled={busy}
                    onClick={() => answerMilestone(false)}>Not this time</button>
          </div>
        </div>
      )}

      {/* ---- ONE MORE DAY ----
          ⚠️ ABOVE THE COMPOSER, AND THE ORDER IS THE POINT. The pledge is
          the cheapest thing anybody can do here: one tap, one line, and
          nobody reads it. 11 of 18 members had never posted when this was
          designed — a Wall post is a small performance and a pledge is
          not. So the easiest thing on the screen sits above the hardest
          one, and somebody who only ever does the easy thing still opened
          the app and still counted.

          ⚠️ It renders nothing at all once you've answered tomorrow's
          version of it — see Pledge.jsx. A card that stays after it's
          done is just furniture between you and the room. */}

      {/* ---- ONE GOOD THING ----
          🔴 DIRECTLY UNDER THE PLEDGE, AND NEVER ABOVE IT. Ty: "we want to
          keep the check-in pledge, but also add gratitude." The pledge is
          the thing 55+ members already open this app to do; anything that
          pushes it down the screen is taking from the one feature that is
          working to pay for a new one.

          ⭐ ONE COMPONENT, TWO MOUNTS — the same file renders on
          /gratitude. Not a copy. A rule restated in two places drifts; a
          component rendered in two places cannot, because there is only
          one of it (0046 -> 0047 -> 0049).

          ⚠️ It returns null until the server answers, so it cannot flash
          the ask at somebody who already wrote this morning — and once
          they have, it becomes a two-line record rather than more
          furniture between them and the room. */}
      {/* ⭐ 9 Nov 2026 — THE PLEDGE AND GRATITUDE CARDS ARE NOW TABS on the
          "say it" card below (Post · Check in · Grateful), so the composer
          is no longer a screen down. The two notes above still hold for
          what each card IS; only where it sits changed. See `tab` near the
          top of this file. */}

      {/* ---- THE COMPOSER, MOVED TO THE TOP ----
          It used to sit under the wall. Two reasons it belongs here:

          1. On a phone you land at the top, and the thing this app most
             needs people to do is post. A composer you have to scroll
             past everyone else's words to reach is a composer that asks
             you to lose your nerve first.
          2. The anonymous switch now lives INSIDE it, on the line that
             says who you're posting as. That used to be a separate
             floating toggle, which meant the most consequential choice
             on the screen was made somewhere other than where you were
             typing. Decide how brave you're being at the moment you're
             being it. */}
      {/* Above the composer, so choosing one never covers what you wrote. */}
      <EmojiPicker open={emoji} onClose={() => setEmoji(false)} onPick={(ch) => {
        /* ⚠️ Inserts at the CARET, not the end — the Wall keeps its own
           caret state, so this mirrors what TagBox.insertEmoji does for
           the other three boxes. When Wall.jsx moves onto the shared hook
           (task 274) this goes with it. */
        const el = boxRef.current;
        const at = el && el.selectionStart != null ? el.selectionStart : text.length;
        const to = el && el.selectionEnd != null ? el.selectionEnd : at;
        setText(text.slice(0, at) + ch + text.slice(to));
        const pos = at + ch.length;
        requestAnimationFrame(() => {
          if (!el) return;
          el.focus();
          try { el.setSelectionRange(pos, pos); } catch { /* older browsers */ }
          setCaret(pos);
        });
      }} />

      <section className="saybox" aria-label="Post, check in, or say one good thing"
               onPointerDown={() => { tabTouched.current = true; stopHint.current(); }}
               onFocus={() => { stopHint.current(); }}>
        <div className="saybox-tabs" role="tablist">
          <button type="button" role="tab" id="saytab-post" aria-controls="saypane-post"
                  aria-selected={shownTab === 'post'}
                  className={'saybox-tab' + (shownTab === 'post' ? ' on' : '') + (hinted === 'post' && shownTab !== 'post' ? ' hint' : '')}
                  onClick={() => pickTab('post')}>
            {/* ⭐ 9 Nov 2026 — each tab says WHO SEES IT, not just what it is.
                The three tabs differ most in privacy, and that was the one
                thing the old one-word labels didn't show. The lines match
                the promises each card already makes ("Only you ever see
                this", "Nobody sees whose they are"). */}
            <span className="saybox-ico" aria-hidden="true">💬</span>
            <span className="saybox-lbl">Post</span>
            <span className="saybox-sub">To the wall</span>
          </button>
          <button type="button" role="tab" id="saytab-checkin" aria-controls="saypane-checkin"
                  aria-selected={shownTab === 'checkin'}
                  className={'saybox-tab' + (shownTab === 'checkin' ? ' on' : '') + (hinted === 'checkin' && shownTab !== 'checkin' ? ' hint' : '')}
                  onClick={() => pickTab('checkin')}>
            <span className="saybox-ico" aria-hidden="true">🌱</span>
            <span className="saybox-lbl">Check in</span>
            <span className="saybox-sub">Only you see it</span>
            {/* A quiet dot, not a number or a badge: "not done yet today",
                nothing more. Gone the moment the pledge is said. */}
            {pledgeOpen && shownTab !== 'checkin' && <span className="saybox-dot" aria-label="(not yet today)" />}
          </button>
          <button type="button" role="tab" id="saytab-grateful" aria-controls="saypane-grateful"
                  aria-selected={shownTab === 'grateful'}
                  className={'saybox-tab' + (shownTab === 'grateful' ? ' on' : '') + (hinted === 'grateful' && shownTab !== 'grateful' ? ' hint' : '')}
                  onClick={() => pickTab('grateful')}>
            <span className="saybox-ico" aria-hidden="true">🙏</span>
            <span className="saybox-lbl">Grateful</span>
            <span className="saybox-sub">No names shown</span>
          </button>
        </div>

        <div className="saybox-pane" role="tabpanel" id="saypane-checkin"
             aria-labelledby="saytab-checkin" hidden={shownTab !== 'checkin'}>
          <Pledge onStatus={onPledgeStatus} />
        </div>
        <div className="saybox-pane" role="tabpanel" id="saypane-grateful"
             aria-labelledby="saytab-grateful" hidden={shownTab !== 'grateful'}>
          <Gratitude />
        </div>
        <div className="saybox-pane" role="tabpanel" id="saypane-post"
             aria-labelledby="saytab-post" hidden={shownTab !== 'post'}>
      <form className="composer" onSubmit={post}>
        <div className="ctop">
          {/* 📝 12 Sept — THIS WAS AN <input> UNTIL A MEMBER REPORTED IT.
              "When you post in the news feed, you can't see any of the
              text." Exactly right, and the cause was structural, not
              colour: a single-line <input> carrying maxLength 5000. Text
              in an input does not wrap — it scrolls sideways out of view,
              so on a phone about 27 characters were visible and the rest
              was gone. No wrap, no scrollback, no way to read your own
              post before sending it.
              ⭐ SIXTEENTH "everything built except the way in": posting,
              tagging, photos and video all worked. The box was never
              sized for a post.
              ⚠️ ENTER NOW MAKES A NEWLINE, and that falls out of the tag
              rather than needing code — inside a <form>, Enter on an
              <input> submits, on a <textarea> it does not. The @menu's
              Enter-to-pick is UNAFFECTED because that branch returns
              early while options are open. Ty's call, told to him first:
              you cannot write a paragraph if Enter fires the post.
              ⚠️ Its own class, never `.composer textarea` — PhotoUpload
              renders a file input inside this same form, and the Aug 16
              `.composer` collision is why every selector here is narrow. */}
          <textarea ref={boxRef} value={text} maxLength={5000} rows={3} className="cbox"
                 aria-label="Write something for the wall"
                 /* ⚠️ The caret is read on EVERY interaction, not just on
                    change. Tapping into the middle of what you already
                    wrote moves the caret without changing a character —
                    and the @menu has to follow the caret, not the text. */
                 /* ⚠️ The box grows to fit what you wrote, then STOPS at
                    150px (~6 lines) and scrolls inside itself. Uncapped,
                    a long post would push the feed off the top of the
                    screen — the composer is position:fixed at the bottom,
                    so it grows UPWARD over the conversation.
                    ⚠️ height must be reset to 'auto' BEFORE reading
                    scrollHeight, or the box can only ever get taller:
                    scrollHeight of an already-tall box includes the
                    height we set last time, so deleting text would never
                    shrink it back. */
                 /* 🔴 12 Sept — THE CAP IS NOT WRITTEN HERE, AND THAT IS THE
                    WHOLE POINT. This used to say Math.min(scrollHeight, 150)
                    while the stylesheet ALSO said max-height. Two copies of
                    one rule, and the moment the CSS was raised to 40vh the
                    box still stopped at 150 — because the JS, which sets the
                    height, had never heard about it. Measured live: the CSS
                    rule read 375.6px and the box was 150px.
                    ⭐ The 0046 → 0049 lesson, in CSS this time: write the
                    rule ONCE. The JS now asks for exactly the height the
                    content needs, and `max-height` in wall.css is the only
                    thing that says no. */
                 onChange={(e) => {
                   setText(e.target.value); setCaret(e.target.selectionStart); setPick(0);
                   e.target.style.height = 'auto';
                   /* 🔴 THE BORDER HAS TO BE ADDED BACK, AND IT IS NOT A
                      FUDGE FACTOR. `box-sizing: border-box` means `height`
                      sets the OUTER box, while `scrollHeight` reports the
                      CONTENT height — so height = scrollHeight leaves the
                      border eating into the text, and the last line stays
                      clipped. Measured live: scrollHeight 262, clientHeight
                      256, hidden by exactly 6px = the 3px acid border top
                      and bottom. Read from computed style, never hardcoded,
                      so changing the border in CSS cannot silently re-break
                      this. */
                   const bs = getComputedStyle(e.target);
                   const edge = parseFloat(bs.borderTopWidth) + parseFloat(bs.borderBottomWidth);
                   e.target.style.height = (e.target.scrollHeight + edge) + 'px';
                 }}
                 onKeyUp={(e) => setCaret(e.target.selectionStart)}
                 onClick={(e) => setCaret(e.target.selectionStart)}
                 onBlur={() => setTimeout(() => setCaret(-1), 150)}
                 onKeyDown={(e) => {
                   if (!options.length) return;
                   /* ⚠️ Enter and Tab pick; they must not submit the form
                      or jump to the Post button while a menu is open. */
                   if (e.key === 'ArrowDown') { e.preventDefault(); setPick((i) => (i + 1) % options.length); }
                   else if (e.key === 'ArrowUp') { e.preventDefault(); setPick((i) => (i - 1 + options.length) % options.length); }
                   else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); choose(options[pick]); }
                   else if (e.key === 'Escape') { setCaret(-1); }
                 }}
                 /* Once a photo is attached the same box becomes the caption,
                    and it says so. Nothing changes underneath — a post is a
                    body and an optional picture — but "add a caption" tells
                    you the words are now OPTIONAL, which is the part that
                    was impossible to guess while the Post button sat grey. */
                 placeholder={rec ? 'Say something about it… (optional)'
                                    : media.length ? 'Add a caption… (or leave it blank)'
                                    : anon ? 'Nobody will see who wrote this…'
                                    : 'Share something with people who get it…'} />
          {/* ⚠️ NOT DISABLED WHEN ANONYMOUS — ABSENT.

              The old comment here said a control that does nothing is
              worse than a missing one. That still holds, and it applies
              just as much to a greyed-out camera: a disabled button is an
              invitation to work out how to enable it, and the answer
              would be "stop being anonymous". Nobody should be nudged
              toward that trade by a piece of chrome. When you're
              anonymous the camera simply isn't part of the composer, and
              one plain line below says why. */}
          {/* ⚠️ The camera DISAPPEARS at the cap rather than greying out —
              same reasoning as the anonymous case just above. A disabled
              button is an invitation to work out how to enable it, and
              here there is no answer except "remove one", which the ×
              buttons below already say more clearly.

              ⚠️ It also disappears when there is a video AND ten photos,
              because at that point there is genuinely nothing left to
              add. */}
          {!anon && !rec && (canAddPhoto || canAddVideo) && (
            /* ONE button, both media. A separate 🎥 next to the 📷 was the
               obvious build and it's worse: two controls that do the same
               job, on the narrowest row in the app, forcing a decision
               ("which button do I want?") the file picker is about to ask
               again anyway. The picker already knows the difference. */
            <PhotoUpload kind="post" disabled={busy} className="camera"
                         /* ⚠️ Narrow the picker once a video is attached —
                            only one video per post, and letting somebody
                            choose a second means uploading a file we are
                            about to refuse. Cheaper to not offer it. */
                         /* ☁️ 10 Sept — WIDENED FROM `video/mp4,video/quicktime`
                            TO `video/*`. That narrow pair was the file
                            picker refusing to even SHOW somebody their own
                            work: an .mkv, an .avi, an .mxf, a ProRes export
                            named anything unusual — all greyed out, with no
                            message, which reads as "my file is broken".
                            Cloudflare takes anything ffmpeg understands, so
                            the picker no longer has to have an opinion. */
                         /* ☁️ The Wall is the ONE composer wired for Cloudflare
                            tonight: it reads the 4th onDone argument and writes
                            stream_uid. Every other composer leaves this off and
                            keeps the old road until it is wired on purpose. */
                         allowStream
                         accept={canAddVideo ? 'image/*,video/*' : 'image/*'}
                         /* 12 Sept - THE WORDS MOVED INSIDE THE BUTTON.
                            Ty: "we just need one box for media that takes
                            care of videos and pictures." It already WAS one
                            picker, but the words lived in a separate span
                            sitting beside the icon, so it read as two
                            controls - and that span was one of the things
                            crushing the text box on a phone.
                            The sentence is KEPT, not dropped: video has worked
                            since 18 Aug and the 5 Sept finding was that nobody
                            knew, which is why the caption exists at all. One
                            control, still saying what it takes. */
                         label={media.length ? `+${media.length}` : '📷 Photo or video'}
                         onBusy={setUploading}
                         onDone={(path, preview, isVideo, streamUid) => {
                           setMedia((m) => {
                             /* ⚠️ Guard here as well as in the picker. The
                                upload is async — two quick taps can both
                                pass the check above and land here, and the
                                database would refuse the eleventh with a
                                raw constraint error. */
                             if (isVideo && m.some((x) => x.isVideo)) return m;
                             if (!isVideo && m.filter((x) => !x.isVideo).length >= MAX_PHOTOS) return m;
                             return [...m, { path, preview, isVideo, streamUid }];
                           });
                           /* ⚠️ A Cloudflare video has NO path — it is not in
                              our storage and there is nothing to sign. Writing
                              `{ null: '' }` into freshUrls would put a literal
                              "null" key in the map that urlFor() could later
                              match against, which is the quiet kind of bug
                              that shows up as somebody else's picture. */
                           if (path) setFreshUrls((u) => ({ ...u, [path]: preview }));
                           setPostErr('');
                         }} />
          )}
          {/* 🔴 VIDEO HAS WORKED SINCE 18 AUGUST AND NOBODY KNEW.
              Ty, 5 Sept: "I want people to be able to post videos up on
              the home feed." It was already built — bucket, GPS strip,
              the picker accepts mp4 and mov, five members have posted
              one. The button is a bare 📷 and NOTHING anywhere said video
              was allowed, so almost nobody tried. Fourteenth
              "everything built except the way in" in this log.

              ⚠️ Two words, not a second 🎥 button. The comment above
              explains why one control is right — the file picker already
              knows the difference and asking twice is worse. What was
              missing was never a control, it was a SENTENCE.

              ⚠️ It disappears the moment anything is attached: by then
              the tray below shows exactly what you picked, and a hint
              that keeps telling you what you have already done is
              wallpaper. */}
          {/* 🙂 Ty, 5 Sept: emoji in every box. The rooms and chat have had
              this since August; the Wall — the box most people type in
              first — never did.
              ⚠️ type="button". Inside a <form>, a button with no type IS a
              submit button, so opening the picker would post the message.
              That trap has now bitten three files; this is the fourth
              place it is written down. */}
          <button type="button" className="cemo" aria-label="Open emoji"
                  aria-expanded={emoji} onClick={() => setEmoji((v) => !v)}>🙂</button>
          {/* ⚠️ `!text.trim() && !photo` — NOT `!text.trim()`. A photo on its
              own is a post. The old version left this button dead while a
              picture sat attached above it, with nothing on screen saying
              why. A disabled button gives no reason; it just doesn't work. */}
          <button type="submit" className="send"
                  disabled={busy || uploading || (!text.trim() && !media.length && !rec)}
                  aria-label="Post">
            {busy ? '…' : uploading ? '…' : 'Post'}
          </button>
        </div>

        {/* ⚠️ Every attachment gets its OWN × (0065). The old single slot
            only ever needed one. With ten of them, a single "clear" would
            mean losing nine good pictures to remove one bad one — and the
            bad one is usually the reason you looked. */}
        {media.map((m, i) => (
          /* ⚠️ IDENTITY IS `path OR streamUid`. A Cloudflare video has no
             path, so keying on `m.path` alone would give every one of them
             the key `null` — React would reuse the wrong tile, and the ×
             below (which removes by the same value) would take off the
             wrong attachment. */
          <div className="cphoto" key={m.path || m.streamUid}>
            {m.isVideo && !m.preview ? (
              /* ☁️ No local preview, and that is not a gap — the browser
                 may be physically unable to draw a frame of this file
                 (ProRes, DNxHD, anything an editor exports). Saying so is
                 better than an empty black box that looks like a failure.
                 The real thing is on Cloudflare and will play for
                 everybody once it has finished encoding. */
              <div className="cvidcloud">
                <span className="cvidtick" aria-hidden="true">☁️</span>
                <span>Video ready to post</span>
              </div>
            ) : m.isVideo ? (
              /* ⚠️ `controls` and nothing else. No autoplay on the preview —
                 this is the thing you are about to say to people, and it
                 should not start talking at you in a quiet room while
                 you're deciding whether to send it. `playsInline` stops
                 iOS from throwing it fullscreen the moment it's touched,
                 which loses you the composer you were standing in.

                 ⚠️ preload="metadata" HERE AND NOWHERE ELSE. `m.preview` is
                 a LOCAL object URL — the file is already on this phone, so
                 reading its first frame costs no bandwidth. Every other
                 <video> in the app points at Supabase and uses "none".

                 ⚠️ Aug 26: a blind find-and-replace changed this one too
                 while fixing the egress problem. Build stayed green and it
                 silently removed the first frame from the thing you check
                 before posting. A mechanical edit does not know what a
                 string MEANS. */
              <video src={m.preview} controls playsInline preload="metadata" />
            ) : (
              <img src={m.preview}
                   alt={media.length > 1
                     ? `Photo ${i + 1} of ${media.filter((x) => !x.isVideo).length} you're about to post`
                     : "The photo you're about to post"} />
            )}
            <button type="button" className="cphoto-x"
                    aria-label={m.isVideo ? 'Take the video off' : `Take photo ${i + 1} off`}
                    disabled={busy}
                    /* ⚠️ Remove by PATH, not by index. Indexes shift the
                       moment anything else is removed, so a second tap on
                       a stale render would take off the wrong picture. */
                    onClick={() => setMedia((s) => s.filter(
                      (x) => (x.path || x.streamUid) !== (m.path || m.streamUid)))}>×</button>
          </div>
        ))}

        {/* Only once there is more than one — a count over a single photo
            is noise. ⚠️ It says what is left rather than what is used,
            because "3 of 10" invites you to fill it and this is not a
            scoreboard. */}
        {photos.length > 1 && (
          <p className="canon-note">
            {photos.length} photos{video ? ' and a video' : ''}
            {canAddPhoto ? '' : ' · that’s the limit'}
          </p>
        )}

        {/* ---- tagging, the Facebook way (0067, revised) ----

            ⭐ Ty asked for two things that sound contradictory: "I don't
            want the names to pop up underneath" and then "it should work
            like Facebook." They aren't in conflict. What he refused was a
            full friend list sitting open BEFORE he'd typed anything.
            Facebook shows a short filtered list only after an @, only
            while you're inside the word, and it vanishes the moment you
            move on. `options` is empty almost always — that emptiness is
            the whole difference. */}
        {options.length > 0 && (
          <div className="atmenu" role="listbox" aria-label="Tag a friend">
            {options.map((f, i) => (
              <button type="button" key={f.handle} role="option"
                      aria-selected={i === pick}
                      className={'atopt' + (i === pick ? ' on' : '')}
                      /* ⚠️ onMouseDown, not onClick. A click fires after
                         blur, and blur closes the menu — so the button
                         would be gone before the click ever landed. */
                      onMouseDown={(e) => { e.preventDefault(); choose(f); }}>
                <b>{f.display_name || f.handle}</b>
                {/* ⚠️ Said HERE, before the tag is made, not afterwards.
                    A stranger's tag waits for them to approve it (0082) —
                    somebody choosing a name should know that at the moment
                    they choose, not discover later that their post never
                    showed the name they put on it. */}
                <span>{f.isFriend === false
                  ? 'not a friend — they’ll be asked first'
                  : '@' + f.handle}</span>
              </button>
            ))}
          </div>
        )}

        {/* Who this post will actually tag. ⚠️ Only shown once there is
            something to say — no empty chrome sitting under the box. */}
        {(mentions.length > 0 || ambiguous.length > 0 || shownUnmatched.length > 0
          || wantsHighlight) && (
          <div className="ctags">
            {/* 🔴 THE CHIP THAT WAS MISSING, AND TY PAID FOR IT WITHIN THE
                HOUR. @highlight worked from the moment it shipped — but
                nothing on screen said so, so he posted it, saw no
                confirmation, assumed it had failed, and posted again.
                **128 people got the same announcement twice.**

                ⭐ The feature was fine; the feedback was absent. That is
                the twelfth "everything built except the way in" in this
                log, wearing its opposite face: not a thing you cannot
                reach, a thing you cannot tell you have reached.

                ⚠️ First in the row, and visually louder than a name chip,
                because it is the one that reaches 126 people rather than
                one. */}
            {wantsHighlight && (
              <span className="taghi">@highlight · everybody</span>
            )}
            {mentions.map((m) => (
              <span className="tagok" key={m.handle}>@{m.label}</span>
            ))}
            {ambiguous.map((a) => (
              <span className="tagno" key={'amb-' + a}>@{a}</span>
            ))}
            {shownUnmatched.map((u) => (
              <span className="tagno" key={'un-' + u}>@{u}</span>
            ))}
            <span className="tagwhy">
              {anon
                ? 'an anonymous post can’t tag anyone'
                : ambiguous.length
                  ? 'more than one friend has that name — use their @handle'
                  : shownUnmatched.length
                    /* ⚠️ Two different failures, said differently. "Not a
                       friend" is a thing you can fix by sending a request;
                       "nobody by that name" is a typo. Collapsing them into
                       one message makes both unactionable. */
                    /* ⚠️ THIS LINE USED TO SAY "you can only tag friends"
                       AND IT IS NO LONGER TRUE (0082). A real member who
                       isn't a friend CAN now be tagged — their name simply
                       waits for them to approve it. Leaving the old wording
                       would have told people a rule the database stopped
                       enforcing tonight, which is exactly the kind of stale
                       claim that cost us "verified, real people". */
                    ? (shownUnmatched.some((u) => strangers[u])
                        ? 'they’ll be asked before their name shows'
                        : 'nobody here goes by that — check the spelling')
                    : 'will be tagged'}
            </span>
          </div>
        )}

        {uploading && <p className="canon-note">Adding it…</p>}
        {postErr && <p className="phserr" role="alert">{postErr}</p>}

        {/* ⭐ 9 Nov 2026 — ONE LINE OF CHOICES (Kenny + Ty, guided experience).
            "Posting as", "Who sees it" and "Putting out" used to be three
            labelled rows, each with a "tap to…" hint: six lines of reading
            before anyone typed. They are now three chips on one line. Every
            choice is still here and still one tap; the label and hint moved
            into each chip's aria-label and tooltip. The hiding rules below
            (audience and record hidden while anonymous) are unchanged. */}
        <div className="cas cas-one">
          <button type="button" className={'asme' + (anon ? ' anon' : '')}
                  aria-pressed={anon}
                  aria-label={anon ? 'Posting anonymously. Tap to use your name.' : 'Posting with your name. Tap to post anonymously.'}
                  title={anon ? 'tap to use your name' : 'tap to post anonymously'}
                  onClick={toggleAnon}>
            {anon ? '🤫 anonymous' : '🌱 ' + (me.name || 'you')}
          </button>

        {/* Who can see it. Hidden entirely while anonymous — not disabled,
            hidden. A greyed-out "Friends only" next to the anonymous chip
            reads as a thing you're being denied, and invites people to
            turn anonymity off to reach it. When it can't apply it isn't
            part of the composer. Same call as the camera above. */}
        {!anon && (
            <button type="button"
                    className={'asme' + (audience === 'friends' ? ' fr' : '')}
                    aria-pressed={audience === 'friends'}
                    aria-label={audience === 'friends' ? 'Only your people see it. Tap to open it to everyone.' : 'Everyone sees it. Tap to keep it to friends.'}
                    title={audience === 'friends' ? 'tap to open it up' : 'tap to keep it to friends'}
                    onClick={() => setAudience(audience === 'friends' ? 'open' : 'friends')}>
              {audience === 'friends' ? '👋 your people' : '🌍 everyone'}
            </button>
        )}

        {/* ---- PUTTING OUT A RECORD — the second option ----

            Ty: "put it in post, but as a second option." It sits with
            "Posting as" and "Who sees it" because that row is already
            where you say WHAT KIND of post this is, and a record is a kind
            of post rather than a rival action.

            ⚠️ "tap if you made something" — NOT "for musicians". Nobody
            should have to identify as an artist to use it; the person this
            most matters to may be putting up the first thing they've made
            in ten years, and they will not tap a button labelled for
            musicians.

            ⚠️ Hidden while anonymous, like the camera and the audience
            chip. A drop is credited work — 0058 refuses an anonymous one
            outright — so offering it here would be offering something the
            database will reject. */}
        {!anon && (
            <button type="button" className={'asme rec' + (rec ? ' on' : '')}
                    aria-pressed={!!rec}
                    aria-label={rec ? `Putting out ${rec.title}. Tap to take it off.` : 'Putting out a record. Tap if you made something.'}
                    title={rec ? 'tap to take it off' : 'tap if you made something'}
                    onClick={() => (rec ? setRec(null) : setSheet(true))}>
              {rec ? `♪ ${rec.title}` : '♪ a record'}
            </button>
        )}
        </div>

        {/* The explanation, and only when it's relevant. A permanent note
            about anonymous photo rules on a composer nobody is using
            anonymously is noise; the same sentence at the moment it
            applies is an answer. */}
        {anon && (
          <p className="canon-note">
            {photoDropped
              ? (recDropped
                  ? 'Your record was taken off — putting one out means putting your name on it. Anonymous posts are words only.'
                  : 'Taken off — anonymous posts are words only. A face in a mirror or a street sign through a window is the quickest way to stop being anonymous by accident, and a video adds your voice and whatever the room behind you is saying.')
              : 'Anonymous posts are words only.'}
          </p>
        )}
      </form>
        </div>
      </section>

      {/* ⭐ 20 Nov 2026 — Jesse's banner test (0208): the question banner,
          UNDER the posting box, never over it. Renders nothing unless the
          member has it to see. See components/Banner.jsx for the rules. */}
      <Banner page="home" kind="prompt" />

      {/* ⭐ 9 Nov 2026 — NEW HERE: SAY HI (Kenny). Somebody's first post,
          picked by page.jsx, with a one-tap way into its replies. It sits
          straight under the say-it card because a first reply is the most
          useful thing anybody can do on this page, and the post itself is
          usually a screen or two down.
          ⚠️ Gone once it has two replies (page.jsx), after three days, or
          when this member taps Not now. Never for an anonymous post. */}
      {newPost && (
        <div className="hi-new">
          <p className="hi-new-top"><span aria-hidden="true">👋</span> New here</p>
          <p className="hi-new-what">
            <b>{newcomer.name}</b> just posted for the first time.
          </p>
          {newPost.body && (
            <p className="hi-new-body">“{newPost.body.length > 120 ? newPost.body.slice(0, 117).trimEnd() + '…' : newPost.body}”</p>
          )}
          <div className="hi-new-acts">
            <button type="button" className="hi-new-go" onClick={() => { tap('hi_sayhi'); setOpen(newPost); }}>
              Say hi
            </button>
            <button type="button" className="hi-new-no" onClick={() => { tap('hi_notnow'); notNowHi(newcomer.id); }}>
              Not now
            </button>
          </div>
        </div>
      )}

      {/* ⚠️ OUTSIDE the <form>, immediately under it. Inside, its buttons
          would be submit buttons by default and "Not now" would re-post.
          Under it rather than over it because the eye is already there —
          it is the reply to the thing they just did, and it reads as one.

          Only ever rendered when push_ask_due() came back true, which is
          once, on a first post. */}
      {askPush && (
        <PushAsk
          intro={askPush.intro}
          question={askPush.question}
          onDone={() => setAskPush(null)}
        />
      )}

      {/* ⭐ BRING ONE PERSON. Renders NOTHING unless invite_ask_due()
          comes back true, so there is no state here to keep in step with
          it — the walkthrough card's shape, not PushAsk's. PushAsk hangs
          off an action the wall witnesses (you just posted); a reply
          arrived at some other time on somebody else's phone, so there is
          no event here to hang this off.

          ⚠️ Sits below PushAsk deliberately. On the rare render where a
          member is due both, the notification ask is the one that has to
          land — it is what makes the NEXT reply reach them at all. */}
      <InviteAsk hold={!!askPush} />

      {/* ---- WHERE EVERYONE IS · YOUR CIRCLE · ARTISTS (9 Nov 2026) ----
          After the "say it" card above, the room: who else is here and in
          what season, your circle, artists. Rendered by page.jsx. */}
      {/* ⭐ 9 Nov 2026 — one quiet friend, one tap to say hi. Renders
          nothing unless you have a friend who's been quiet two weeks. */}
      <QuietNudge />

      {community}




      {/* ⭐ THE WALKTHROUGH CARD. Above the wall, below the composer.
          It decides for itself whether to render — it asks the server
          on mount and returns null unless the answer is a definite yes,
          so there is no state here to keep in step with it and no way
          for this file to show it to somebody who already said no.

          ⚠️ It sits ABOVE the posts on purpose. 106 of 146 members have
          never posted or replied; they are here for about four seconds
          and never scroll. Below the fold is the same as not existing
          for exactly the people this is for. */}
      {/* ⭐ 9 Nov 2026 — the walkthrough card is gone from Home, and "Take
          the tour" from More (Kenny + Ty, guided experience). The app should
          lead people to things by where it puts them, not by a film about
          them. /tour itself still exists so links in old emails work. */}

      <div className="wall">
        {posts.length === 0 && (
          <div className="empty">
            <div className="h">Nothing on the wall yet.</div>
            <div className="p">
              Put something up. Nobody posts into silence here —<br />
              whatever you write, someone answers.
            </div>
          </div>
        )}

        {/* DOM order is reading order: newest first. Position is CSS only.

            ⚠️ The list is now posts AND content, interleaved by lib/mix.js.
            The rules that protect the wall's promise live in that file, not
            here — chiefly that a card never sits directly above the post
            the wall has singled out for being unanswered. */}
        {/* ⭐ 9 Nov 2026 — the artists strip is spliced in after the first
            three rows (spliceIn) instead of sitting above the wall. */}
        {/* ⭐ 20 Nov 2026 — the partner banner (0208) goes after the 2nd
            row: a whole card, never between a post and its replies. */}
        {spliceIn(spliceIn(mixFeed(posts, content, { lonelyId }).map((row) => {
          if (row.type === 'content') {
            /* ⚠️ `pinned` is passed, not derived from item.pinned_at.
               Several items can be pinned; only ONE is shown as the pin,
               and the mixer is what decides which. Reading pinned_at here
               would be a second implementation of that choice, and the
               second one drifts (0046 → 0049 → 0072). */
            return <ContentCard key={'c' + row.item.id} item={row.item}
                                thumbBase={thumbBase} canHide={canHide}
                                pinned={!!row.pinned} />;
          }
          const p = row.post;
          /* 📌 AN AD ARRIVES AS A POST ROW CARRYING ITS ITEM (0164). The
             mixer decides WHERE it sits — this only decides what is drawn
             inside it. Everything else on the article below (header, ⋯,
             reactions, replies) is the ordinary post chrome, untouched,
             which is the entire reason an ad was made a post. */
          const adItem = row.item || null;
          const w = weight(p, p.id === lonelyId);
          return (
            <article
              key={p.id}
              data-seen-id={!p.is_mine && !p.video_url && !p.stream_uid ? p.id : undefined}
              className={
                'item ' + w +
                (p.is_anonymous ? ' screened' : '') +
                (p.id === posts[0]?.id ? ' newest' : '')
              }
            >
              {/* NAME AND FACE ON ONE ROW.

                  `display_avatar` comes out of the view nulled on exactly
                  the same condition as the handle, so an anonymous post
                  physically cannot carry its author's real face — there's
                  nothing here to leak. The 🤫 is the fallback, and it's
                  the fallback because the column is empty, not because
                  the markup chose to hide something. */}
              <div className="hd">
                {/* Three conditions had to be true in the view before a
                    real face reaches this line — not anonymous post, not
                    anonymous profile, and the member actually chose the
                    photo option. All three live in feed_posts, so there is
                    nothing for this markup to decide. It renders whatever
                    it was given, and what it was given is already safe. */}
                {/* 🔴 THE FACE IS A DOOR NOW (8 Sept). Ty: *"you should be
                    able to tap on the person's face or emoji and go
                    directly to their page profile… the only way you can
                    get to their profile now is if they post something at
                    home in the feed."*

                    ⚠️ THE GATE IS `p.author_handle`, THE SAME EXPRESSION
                    who() ALREADY USES — not a new test of my own. An
                    anonymous post has no handle, so its face stays inert
                    for free, and if the anonymity rule ever moves, it
                    moves in one place and both the name and the face
                    follow it. A second condition that MEANT the same
                    thing today is exactly how the two drift apart later.

                    ⚠️ aria-hidden stays on the picture and the label goes
                    on the link, or a screen reader announces a link with
                    no name. */}
                {(() => {
                  const face = (!p.is_anonymous && urlFor(p.display_avatar_photo)) ? (
                    <img className="pa pa-photo" src={urlFor(p.display_avatar_photo)}
                         onError={() => reSign(p.display_avatar_photo)}
                         alt="" aria-hidden="true" />
                  ) : (
                    <span className="pa" aria-hidden="true">
                      {p.is_anonymous ? '🤫' : (p.display_avatar || '🌱')}
                    </span>
                  );
                  if (!p.author_handle) return face;
                  return (
                    <Link href={`/u/${p.author_handle}`} className="palink"
                          aria-label={`${p.display_name}’s page`}>
                      {face}
                    </Link>
                  );
                })()}
                <span className="hw">
                  <span className="nm">
                    {who(p)}
                    {/* ⚠️ markLabel, NEVER the raw integer. This used to read
                        "🪙 1096 days" beside a card that now says "3 years" —
                        two different names for one milestone, eight lines
                        apart, on the one screen where that stings most. The
                        label is written once in lib/milestones.js and both
                        call it. */}
                    {p.milestone_days ? (
                      <span className="mbadge">🪙 {markLabel(p.milestone_days)}</span>
                    ) : null}
                  </span>
                  <span className="mt">
                    {/* ⭐ 0199 — the @handle, Ty's call (1 Nov). Only when the
                        post has a handle (never on anonymous posts) and the
                        name above isn't already the handle. */}
                    {p.author_handle && String(p.display_name || '').toLowerCase() !== String(p.author_handle).toLowerCase()
                      ? `@${p.author_handle} · ` : ''}
                    {ago(p.created_at)}
                    {p.is_anonymous ? ' · anonymous' : ''}
                  </span>
                </span>
              </div>

              {/* The rule, explained at the one moment it's visible.

                  ⚠️ NEVER on your own post. You'd be reading "nobody
                  answered you" in 26px about the thing you just worked up
                  the nerve to share. The post still grows for everyone else
                  — that's the point — you just don't get told why. */}
              {w === 'poster' && unanswered(p) && !p.is_mine && (
                <div className="waiting">
                  Nobody&apos;s answered this one yet
                </div>
              )}

              {/* ⭐ A MEMBER'S RECORD (0058). When a post carries a drop the
                  poster IS the post — it replaces the body, the photo and
                  the link player, because a release is one object and
                  stacking a caption, a picture and a poster makes three.

                  ⚠️ The post header, footer, replies, ⋯ menu and every
                  audience rule above and below are untouched. A drop is a
                  post with a record attached, not a new kind of thing —
                  which is why none of that had to be rebuilt. */}
              {recs[p.id] && (
                <DropCard
                  drop={recs[p.id]}
                  artUrl={urlFor(recs[p.id].art_path) || dropUrls[recs[p.id].art_path] || null}
                  mediaUrl={urlFor(recs[p.id].media_path) || dropUrls[recs[p.id].media_path] || null}
                />
              )}

              {/* 📌 THE AD ITSELF. Same move as the drop above: the card IS
                  the post, so the body is suppressed rather than stacked on
                  top of it. ⚠️ `pinned` is passed from the mixer, never read
                  off item.pinned_at — several items are pinned and only one
                  opens the feed; reading the column here would be a second
                  implementation of that choice (0046 → 0049 → 0072). */}
              {adItem && (
                <ContentCard item={adItem} thumbBase={thumbBase}
                             canHide={canHide} pinned={!!row.pinned} />
              )}

              {/* A photo-only post has an empty body. Rendering the empty
                  paragraph anyway leaves a blank gap above the picture that
                  looks like text failed to load. */}
              {p.body && !recs[p.id] && !adItem ? <p className={'bd' + (isShortPost(p) ? ' big' : '')}><Body text={p.body} tags={tags[p.id]} hl={didBroadcast.has(p.id)} /></p> : null}

              {/* ⭐ Aug 23. A member posted his music and the link came out
                  as plain text you had to copy and leave for. It plays
                  here now. ⚠️ Nothing loads until somebody taps — see
                  components/Linked.jsx. */}
              {p.body && !recs[p.id] && !adItem ? <Player text={p.body} /> : null}

              {/* ---- who's tagged (0067) ----
                  ⚠️ "with" rather than "tagged": the word tagged belongs
                  to a scrapbook. This line usually means somebody was
                  there, and reading "with Nic and Dave" is how a person
                  would actually say it.
                  🔴 The × only appears on YOUR OWN tag — is_me comes from
                  the view, so this component never compares ids. */}
              {(tags[p.id] || []).length > 0 && (
                <p className="ptags">
                  <span className="ptagw">with</span>
                  {(tags[p.id] || []).map((t) => (
                    <span className="ptag" key={t.handle}>
                      <Link href={`/u/${t.handle}`}>@{t.handle}</Link>
                      {t.is_me && (
                        <button type="button" aria-label="Take my name off this post"
                                title="Take my name off this post"
                                onClick={() => untag(p.id)}>×</button>
                      )}
                    </span>
                  ))}
                </p>
              )}

              {/* ⚠️ `p.photo_url` is null on every anonymous post because
                  feed_posts nulls it — this does not need, and must not
                  grow, its own `!p.is_anonymous` check. A second copy of
                  the rule here would be a second place to forget to
                  update, and the copy that goes stale is always the one
                  nobody is reading.

                  alt="" is correct rather than lazy: a photo somebody
                  attached to a post has no description we can honestly
                  give, and inventing one for a screen reader is worse
                  than admitting the picture is decorative to the text. */}
              {(() => {
                /* ⚠️ Read photo_urls, fall back to photo_url (0065). The
                   fallback is not belt-and-braces — a page rendered from a
                   cached payload during the deploy has only the old column,
                   and without it those posts render with no picture at all. */
                const shots = (Array.isArray(p.photo_urls) && p.photo_urls.length
                  ? p.photo_urls
                  : (p.photo_url ? [p.photo_url] : [])).filter((s) => urlFor(s));
                if (!shots.length) return null;

                /* ⭐ ONE PHOTO LOOKS EXACTLY AS IT ALWAYS DID. Most posts
                   carry one, and making them all become a grid to support
                   the rare ten would change every existing post on the wall
                   to solve a problem none of them have. */
                /* ⭐ TAP IT AND SEE IT WHOLE (18 Sept). Ty: "just like
                   Facebook... click on it and see the bigger picture at
                   its fullity." The group travels with the tap, so the
                   arrows in the viewer walk this post's other pictures
                   rather than dead-ending on the one that was pressed.
                   ⚠️ The PATH goes too, not just the url — a signed link
                   is an hour old at most and 0078 hands out a cached one
                   for fifty minutes of that, so a photo sitting on a wall
                   somebody left open is often tapped after its link died.
                   See components/photoBig.js. */
                const big = shots.map((s) => ({ path: s, url: urlFor(s) }));

                if (shots.length === 1) {
                  return (
                    <div className="pphoto">
                      {/* ⚠️ onError STAYS DIRECTLY AFTER loading="lazy".
                          check-lazy-images.py finds the repair path with
                          `<img[^>]*loading="lazy"[^>]*>`, and the `>` inside
                          an `=>` ends that match — so an arrow-function
                          handler placed above onError hides it from the
                          checker and the guard silently stops guarding. */}
                      <img src={urlFor(shots[0])} alt="" loading="lazy"
                           onError={() => reSign(shots[0])}
                           className="pzoom" role="button" tabIndex={0}
                           onClick={() => openPhoto(big, 0)}
                           onKeyDown={(e) => {
                             if (e.key === 'Enter' || e.key === ' ') {
                               e.preventDefault(); openPhoto(big, 0);
                             }
                           }} />
                    </div>
                  );
                }

                /* ⚠️ data-n drives the grid in CSS rather than inline
                   styles, so two, three and four-plus can each have their
                   own shape without this component knowing about any of
                   them. Capped at 4 in the attribute — beyond that they all
                   lay out the same way. */
                return (
                  <div className="pgrid" data-n={Math.min(shots.length, 4)}>
                    {shots.map((s, i) => (
                      /* onError directly after loading="lazy" — see above. */
                      <img key={s} src={urlFor(s)} loading="lazy"
                           onError={() => reSign(s)}
                           className="pzoom" role="button" tabIndex={0}
                           onClick={() => openPhoto(big, i)}
                           onKeyDown={(e) => {
                             if (e.key === 'Enter' || e.key === ' ') {
                               e.preventDefault(); openPhoto(big, i);
                             }
                           }}
                           /* ⚠️ alt="" everywhere else, but with several
                              pictures a screen reader otherwise hears
                              nothing at all where sighted people see six
                              things. The position is the only honest thing
                              we know about them. */
                           alt={`Photo ${i + 1} of ${shots.length}`} />
                    ))}
                  </div>
                );
              })()}

              {/* ⚠️ NO autoplay, and this is a decision rather than an
                  oversight. Every feed on earth plays video at you the
                  moment it scrolls past, because it lifts the numbers.
                  Here a video is somebody talking about the worst thing
                  that ever happened to them, and it should not start
                  playing to a room because a thumb moved.

                  (0014 does autoplay a song on a profile — different
                  thing. You went to ONE person's page on purpose, and the
                  off switch sits under the song. This is a feed you're
                  moving through.)

                  🔴 `preload="none"` — CHANGED FROM "metadata" ON Aug 26.
                  Cached egress hit 159% of the free tier: 8GB served from
                  113MB of files. "metadata" made every browser fetch the
                  header of every video on the wall on every load, and
                  because the signed URL was different each time, none of it
                  was ever cached.

                  ⚠️ The honest cost: no first frame and no duration until
                  somebody presses play — a black rectangle with controls.
                  That is a real downgrade and it is worth it. A video nobody
                  watches should cost nothing at all.

                  `playsInline` keeps it in the feed on iOS instead of
                  hijacking the whole screen. */}
              {p.video_url && urlFor(p.video_url) && (
                <div className="pphoto pvideo">
                  <video src={urlFor(p.video_url)} controls playsInline
                         onError={() => reSign(p.video_url)}
                         {...videoHandlers(supabase, p.id, p.is_mine)}
                         preload="none" />
                </div>
              )}

              {/* ☁️ THE SAME RESTRAINT, A DIFFERENT HOUSE (0144/0145).

                  A video that went to Cloudflare is played by their
                  iframe — but only after a tap, for the reason above and
                  one more: an iframe fires on RENDER, so mounting it here
                  would tell a third party that this member's browser was
                  on this page before a single frame played. That is the
                  23 Aug rule about song embeds, and it matters more for a
                  recovery app than it did for Spotify.

                  ⚠️ The two are mutually exclusive on a row — 0144's CHECK
                  sees to that — so this never renders alongside the one
                  above. Both are listed anyway rather than an if/else,
                  because an if/else would quietly hide the day that
                  constraint is ever relaxed. */}
              {p.stream_uid && <StreamVideo uid={p.stream_uid} postId={p.id} mine={p.is_mine} />}

              {/* 🎬 0197 — piece 3: the same video in the full-screen
                  player, where coins land at a moment. A plain link: it
                  loads nothing from the video host until a tap there. */}
              {(p.stream_uid || p.video_url) && (
                <Link href={`/videos?v=${p.id}`} className="vfull">⤢ Full screen · drop a coin at a moment</Link>
              )}

              {/* 🏅 THE MILESTONE CELEBRATION — the only gold in the app.

                  It's the actual object: the thing people carry in a
                  pocket and turn over with a thumb. Nobody has ever
                  screenshotted a progress bar; people have photographed
                  that coin on a kitchen table for seventy years.

                  ⚠️ IT RENDERS ONLY WHEN milestone_days IS SET, and the only
                  thing that sets it is a deliberate tap — the app asks
                  first and takes no for an answer (0015). So gold appears
                  on this wall because somebody CHOSE to put it there, never
                  because the app noticed a date and announced it.

                  🔴 THE COMMENT THAT USED TO SIT HERE SAID "nothing sets it
                  yet — sharing a milestone is a deliberate tap that hasn't
                  been built." That was false: the ask ships above (see the
                  milestone offer in this same file) and two posts already
                  carry one. A note claiming a feature does not exist is the
                  most expensive kind to get wrong, because it stops the next
                  person looking — the same mistake as the "there is no
                  /p/<post> route" line corrected on 1 Sept.

                  ⚠️ POSITION IS THE DESIGN. It sits after the member's own
                  words and media and BEFORE the reactions and the replies,
                  so the order reads: they said it · here is the medal ·
                  now answer them. Support and Strength are directly
                  underneath, which is the ask — so this card deliberately
                  carries no button and no second prompt of its own. */}
              {/* 🎉 16 SEPT — THE CARD NOW CARRIES WHOSE DAY IT IS.

                  It floats to the top of the wall the day somebody accepts
                  their milestone (pickCelebrations in lib/mix.js), and at
                  the top of a feed the post header is no longer doing the
                  work of saying who: a reader arriving at a medal above
                  everything else needs the name ON it.

                  ⚠️ display_avatar, NEVER display_avatar_photo. A signed
                  photo URL dies after an hour and this is the first thing
                  on the page, so a stale one would be the first broken
                  image anybody sees — the 5 Sept expiry bug, landing in
                  the worst possible spot. The emoji cannot expire.

                  ⚠️ A milestone post is never anonymous (0015 refuses it in
                  answerMilestone), so display_name here is always a real
                  handle or display name — there is no alias case to
                  handle, and adding a branch for one would be a rule this
                  file invents that the database already forbids. */}
              {p.milestone_days ? (
                <MilestoneCard
                  days={p.milestone_days}
                  name={p.display_name}
                  face={p.display_avatar}
                />
              ) : null}

              {/* ---- THE CONVERSATION, ON THE WALL ----

                  Aug 23. Ty: "allow other users to see the replies. it
                  will allow others to see the convo and join in."

                  ⚠️ NOT WRAPPED IN A BUTTON, and that's a real constraint
                  rather than a style choice. Replies can contain links —
                  <Body> renders anchors — and an <a> inside a <button> is
                  invalid HTML that browsers resolve differently from each
                  other. So the preview is static text, and the way in
                  stays the footer button underneath it, which is a proper
                  control with a real focus ring.

                  ⚠️ Rendered from `convo`, which comes from feed_comments,
                  so an anonymous reply arrives already carrying its
                  per-thread alias and a null author. There is nothing for
                  this markup to hide — the same rule as the post header
                  above it. */}
              {(convo[p.id] || []).length > 0 && (
                <div className="rpv">
                  {/* Shown only when there's more than fits. Says how many
                      are ABOVE what you can see, so the number means
                      something you can act on rather than restating the
                      count already in the footer. */}
                  {p.comment_count > convo[p.id].length && (
                    <button type="button" className="rpvm" onClick={() => setOpen(p)}>
                      {p.comment_count - convo[p.id].length} earlier{' '}
                      {p.comment_count - convo[p.id].length === 1 ? 'reply' : 'replies'} ›
                    </button>
                  )}
                  {convo[p.id].map((c) => (
                    <div key={c.id}
                         className={'rpvr' + (c.is_anonymous ? ' screened' : '')}>
                      <span className="rpvw">
                        {c.display_name}{c.is_mine ? ' · you' : ''}
                      </span>
                      <span className="rpvb"><Body text={c.body} /></span>
                    </div>
                  ))}
                </div>
              )}

              {/* ---------------- RECOVERY COINS (0195) ----------------
                  Ty, 31 Oct: "Instead of likes, we do coins, like recovery coins."
                  Four coins replace Support and Strength. Old Support is drawn as
                  "I see you" and old Strength as "Keep going" — nothing was
                  rewritten in the database. CoinRow keeps the two rules the boxes
                  had: never show a zero, and on your own post it is the count, not
                  a button to send. react() below is no longer reachable from here
                  and is kept, like like(), so this is reversible. */}
              <StatStrip post={p} onCoins={() => setCoinsOf(p)} />
              <CoinRow post={p} onSend={() => setCoinFor(p)} />

              {/* 💬 THE INVITATION IS A REAL FIELD NOW.

                  "Join in" used to make somebody tap, wait for the sheet,
                  and then find the place to type. The field below sends a
                  text reply without leaving the wall, which is the Facebook
                  shape Will asked for.

                  ⚠️ It still receives the shared tag list and calls the same
                  sendComment() path as Thread. Anonymous state, mentions,
                  generated ids and @highlight therefore keep the existing
                  database rules. The + and conversation link open Thread for
                  photos, emoji, reply hearts and moderation; this does not
                  strand the capabilities that lived behind the old button. */}
              <InlineReply
                post={p}
                people={friends}
                face={me.avatar}
                onSent={refresh}
                onOpen={() => setOpen(p)}
              />

              <div className="ft">
                {/* 🔴 THE OLD ♥ LIKE BUTTON WAS RETIRED HERE ON 7 SEPT, and
                    its 207 hearts were COPIED into post_reactions as
                    support (migration: the_heart_retires_into_support).

                    Ty asked for a ❤️ on Support, which put a second heart
                    two inches from this one meaning something different.
                    Two hearts under one post is the app contradicting
                    itself, so this one goes and Support owns the heart.

                    ⚠️ NOTHING WAS DELETED. The `likes` table is intact and
                    like() below still works — it is simply no longer
                    reachable from here, which makes this reversible by
                    putting the button back. 27 self-likes were NOT copied,
                    because a reaction cannot be your own, and they are
                    still in `likes` if they are ever wanted. */}
                {/* is_mine, never author_id — an anonymous post still shows
                    the author their own controls without exposing them */}
                {/* ⚠️ THE ⋯ NOW APPEARS ON YOUR OWN POSTS, and this is a bug
                    fix rather than a tidy-up. It was hidden here because
                    "there is nobody to report or block but yourself" —
                    true, and it left nowhere to put DELETE. A member told
                    Ty on Aug 19 he couldn't take his own post down. He was
                    right: the database allowed it and the API existed, and
                    the wall showed him the word "yours" with nothing to
                    tap. The menu decides what to offer from post.is_mine. */}
                {p.is_mine && <span className="mine">yours</span>}
                {/* ⚠️ Shown to EVERYONE who can see the post, not just the
                    author. A reader needs to know they're in a smaller
                    room than usual before they answer — replying to what
                    you think is a public post, in front of four people,
                    is a different act than you thought you were doing. */}
                {p.audience === 'friends' && (
                  <span className="mine aud">friends only</span>
                )}
                {/* ⭐ The mark, and it only ever appears on a post whose
                    replies came BEFORE the edit. A badge on every edited
                    post would make the badge meaningless, and then the one
                    that matters would be invisible too. */}
                {p.edited_at && <span className="mine edited">edited</span>}
                <button className="dots"
                        aria-label={p.is_mine ? 'Edit or delete this post' : 'Report or block'}
                        onClick={() => setMenu(p)}>⋯</button>
              </div>
            </article>
          );
        }), 3, artists && <div key="artists-in-feed" className="wall-artists">{artists}</div>), 2, posts.length >= 2 && <Banner key="bnr-feed" page="feed" kind="partner" />)}
      </div>

      {/* The composer and the anonymous toggle used to live down here.
          Both moved to the top of the page — see the note up there. */}

      {coinFor && (
        <CoinSheet
          postId={coinFor.id}
          to={coinFor.display_name}
          current={myCoin(coinFor)}
          allowWords={coinFor.coin_words !== false}
          onClose={() => setCoinFor(null)}
          onDone={(kind) => {
            /* Only after the database said yes (CoinSheet waits), so this
               is a confirmed change being drawn, not a guess. */
            const was = myCoin(coinFor);
            const id = coinFor.id;
            setPosts((list) => list.map((x) => (x.id === id ? applyCoin(x, was, kind) : x)));
            setCoinFor(null);
          }}
        />
      )}
      {coinsOf && <CoinList postId={coinsOf.id} onClose={() => setCoinsOf(null)} />}

      {open && (
        <Thread
          post={open}
          onClose={() => setOpen(null)}
          onCountChange={refresh}
        />
      )}

      {sheet && (
        <DropSheet
          defaultArtist={me.name || me.handle || ''}
          onClose={() => setSheet(false)}
          onDone={(cfg) => { setRec(cfg); setSheet(false); setPostErr(''); }}
        />
      )}

      {menu && (
        <PostMenu
          post={menu}
          onClose={() => setMenu(null)}
          onBlocked={refresh}
          onEdited={applyEdit}
        />
      )}
    </>
  );
}
