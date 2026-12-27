import { redirect } from 'next/navigation';
import Link from 'next/link';
import { serverClient, assertReadable } from '../../lib/supabase-server';
import { milestoneToday, dayCount } from '../../lib/milestones';
import { signPhotoPaths, collectPaths } from '../../lib/sign-photos';
import { fetchPreviews } from '../../lib/previews';
import { fetchTags } from '../../lib/tags';
import { fetchBroadcasts } from '../../lib/highlights';
import Wall from './Wall';
import FeedRefresh from '../components/FeedRefresh';
import OpenRoom from './OpenRoom';
import LiveTalks from './LiveTalks';
/* 🌦️ What season are you in — the picker and the room's weather.
   ⚠️ Default import only. Every export of a 'use client' module becomes
   a client REFERENCE, so a named one lands on the server as a proxy and
   throws — that took /wall down for every member on 2 Sept with a green
   build. Anything both sides need lives in lib/seasons.js. */
/* 📖 The story rail. A client component imported by DEFAULT into this
   server page — the supported way across that boundary, and the same
   rule Shot.jsx spells out. Never reach for a named export here. */
import StoryRail from '../components/StoryRail';
import ArtistStrip from '../components/ArtistStrip';
import Seasons from './Seasons';
import Doors from './Doors';
import StartHere from './StartHere';
import BetaToday from './BetaToday';
/* ⭕ The way in to your circle. ⚠️ Default import only — a named one
   out of a 'use client' module lands on the server as a proxy and throws. */
/* CircleCard is not rendered on Home since 9 Nov 2026 — see `community` below. */
/* 🔴 pickRoom comes from lib/, NOT from OpenRoom.jsx. That file is
   'use client', and a named export of a client module arrives here as a
   client reference rather than a function — calling it threw a
   server-side exception on every wall load. See lib/open-room.js. */
import { pickRoom } from '../../lib/open-room';
/* 🔴 The wall's post list, fetched in one place for both runtimes.
   ⚠️ A NAMED import is safe because lib/feed-posts.js is not a 'use client'
   module (checked, not assumed — that is the 2 Sept bug that took /wall
   down for every member with a green build). */
import { fetchFeedPosts } from '../../lib/feed-posts';
import Wordmark from '../components/Wordmark';
import BetaInviteCard from '../components/BetaInviteCard';
import ForYouNudge from '../components/ForYouNudge';
import ToolNudge from '../components/ToolNudge';

export const dynamic = 'force-dynamic';

export default async function WallPage() {
  const supabase = serverClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  /* display_name and avatar are read here so the welcome line and the
     "posting as" chip can say your name rather than your handle.

     ⚠️ This is YOUR OWN row, read straight from `profiles`, which is the
     one place that's always allowed — RLS scopes it to auth.uid(). It is
     never used to render anybody else; every other name on this page
     comes through the feed_posts view, which is what nulls the identity
     on anonymous posts. Two different sources on purpose. */
  const { data: profile } = await supabase
    .from('profiles')
    .select('handle, sober_since, display_name, avatar, milestones_answered, is_admin, season')
    .eq('id', user.id).maybeSingle();
  if (!profile) redirect('/welcome');

  /* RULE 1: reads go through the view. assertReadable() makes the rule
     visible here as well as enforced in the database.

     🔴 ONE FETCH, AND IT IS SHARED WITH THE BROWSER — lib/feed-posts.js.
     The wall is not simply "the newest sixty posts": a milestone card and a
     pinned ad have to be in the array even when they have slid out of that
     window, or they go dark on a timer nobody set (the 3 Sept pin bug).

     ⭐ IT LIVES IN lib/ BECAUSE WRITING IT HERE ONLY FIXED HALF THE APP.
     Wall.jsx re-fetches the same list in three places, and all three were
     still plain limit(60) queries — measured on the live wall, seven ads
     rendered as posts on the server pass and two after the first client
     refresh. Both runtimes call the same function now, so they cannot
     drift again. Read that file before changing the window. */
  const { posts, error } = await fetchFeedPosts(supabase, assertReadable('feed_posts'));

  /* ⭐ 9 Nov 2026 — SOMEBODY NEW JUST SPOKE (Kenny). The single most
     valuable thing on this page is a reply to somebody's first post, and
     it was left to chance: "Hi! I am new here…" sat second on the wall
     with nothing pointing at it.

     Picks the newest post from the last three days that is its author's
     FIRST post on the wall, has fewer than two replies, and isn't yours,
     anonymous, a milestone or an ad. Wall.jsx draws one "New here — say hi"
     card for it under the say-it card.

     ⚠️ Anonymous posts are never picked: "new here" would be a fact about
     a person who chose not to be one.
     ⚠️ Failure is silent, like openRoom below — Home can lose this card,
     it must never lose the wall. */
  const newcomerP = (async () => { let newcomer = null; try {
    const DAY = 24 * 60 * 60 * 1000;
    const recent = (posts || []).filter((p) => !p.is_mine && !p.is_anonymous
      && p.author_id && p.author_handle && !p.milestone_days && !p.content_item_id
      && (p.comment_count || 0) < 2
      && Date.now() - new Date(p.created_at).getTime() < 3 * DAY);
    if (recent.length) {
      const ids = [...new Set(recent.map((p) => p.author_id))];
      const { data: firsts } = await supabase
        .from(assertReadable('feed_posts'))
        .select('id, author_id, created_at')
        .in('author_id', ids)
        .order('created_at', { ascending: true })
        .limit(1000);
      const firstOf = {};
      for (const r of firsts || []) if (!(r.author_id in firstOf)) firstOf[r.author_id] = r.id;
      const p = recent.find((x) => firstOf[x.author_id] === x.id);
      if (p) newcomer = { id: p.id, handle: p.author_handle, name: p.display_name || p.author_handle };
    }
  } catch { newcomer = null; } return newcomer; })();

  /* Every photo on the page signed in ONE round trip, before render.
     ⚠️ Done here on the server rather than in the browser on purpose: a
     client-side pass would paint the wall, then fetch links, then pop the
     pictures in afterwards — the layout jumping under somebody's thumb
     while they read. Signed up front, a post arrives whole. */
  const photoUrlsP = signPhotoPaths(supabase, collectPaths(posts));

  /* Is anybody holding a room right now? Read here, on the server, so the
     card is in the first paint rather than dropped in afterwards.

     ⚠️ Failure is deliberately silent — `?.data` and a null fall-through.
     If this view ever errors, Home loses a card. It must never lose the
     wall. Same stance as signPhotoPaths degrading to no-photos rather
     than 500ing the page.

     ⚠️ The view already hides rooms the viewer has blocked either way,
     and since 0111 it only contains rooms somebody is actually in — so
     there is no staleness rule to restate here. */
  const openRoomsP = supabase
    .from(assertReadable('open_meeting_rooms'))
    .select('room_key, title, host_name, is_mine, people, created_at');

  /* The last couple of replies under each post, fetched here rather than
     in the browser — same reason as the photos above. Loading them client
     side would paint the wall, then push every answered post downwards as
     its conversation appeared underneath, moving the page under somebody's
     thumb while they read it.

     ⚠️ ONE round trip for the whole page, not one per post. The obvious
     build asks per post as each card renders, which on a full wall is 60
     requests racing each other — and the first thing to break would be
     the wall of the person with the most conversation on it. */
  const previewsP = fetchPreviews(supabase, (posts || []).map((p) => p.id));

  /* Who's tagged on each post (0067). Same one-round-trip-for-the-page
     shape as the photos and the previews above — and fetched on the
     server for the same reason: names appearing a beat after the post
     would shift the page under somebody's thumb. */
  const tagsP = fetchTags(supabase, (posts || []).map((p) => p.id));

  /* ⭐ Which of these posts genuinely announced themselves to the room
     (0139). Fetched here, on the server, for the same reason the tags
     above are: a confirmation appearing a beat after the post would
     shift the page under somebody's thumb.

     🔴 THIS IS THE DATABASE'S ANSWER, NOT A READING OF THE WORDS. Nine
     posts on the live wall contain "@highlight" and only eight of them
     ever broadcast. Drawing the pill from the text would put "this
     reached everybody" on the one that reached nobody. */
  const broadcastP = fetchBroadcasts(supabase, (posts || []).map((p) => p.id));

  /* Something to look at, mixed in with what people wrote (0057).

     ⚠️ Read through feed_content, never content_items — the view is what
     drops hidden items and switched-off sources. Reading the base table
     would put something Ty pulled down straight back on the wall.

     Ordering and interleaving happen in lib/mix.js, not here: a plain
     `order by published_at` hands the whole wall to whichever channel
     uploads most, which the first real pull demonstrated within minutes.

     ---------------------------------------------------------------------
     🔴 TWO QUERIES, AND THE SECOND ONE IS A BUG FIX — 3 Sept.

     This used to be ONE query: newest 60 by published_at, pins and clips
     together. Ty had six posters pinned and only TWO of them were on the
     wall. Not a rendering fault and not mix.js — the other four never
     arrived. The feeds pull about nine YouTube items a day, so a 60-item
     recency window covers roughly the last week, and everything pinned
     before 27 Aug had simply been pushed out the bottom by clips.

     ⭐ THE SHAPE OF IT IS WHAT MAKES IT NASTY: a pin has no expiry and
     nothing anywhere says it stopped showing. Ty pinned OCAAR, BrightView,
     Operation Lean On Me and the Mohican convention on purpose, one row at
     a time, and they disappeared on a timer nobody set. The convention is
     an EVENT — 14 September — and it went dark eleven days before it.

     ⚠️ THE RULE: A RECENCY WINDOW AND A HAND-PLACED ITEM CANNOT SHARE A
     QUERY. Recency is the feed choosing; a pin is Ty choosing. The moment
     they compete for the same 60 slots, the thing that uploads twelve
     times a week wins — which is the exact argument fairOrder() already
     makes one layer down, arriving here from a direction nobody checked.

     So: pins are fetched on their own with no limit, and the recency query
     now EXCLUDES them (`.is('pinned_at', null)`). The exclusion isn't
     tidiness — without it the two newest pins come back in both lists and
     mix.js would place the same poster twice. */
  const contentP = Promise.all([
    /* 🔴 EVERY COLUMN THE CARD READS HAS TO BE NAMED HERE, TWICE.

       The dose band shipped, the view returned `dose`, ContentCard read
       `item.dose` — and nothing appeared on the wall, because these two
       explicit select lists never asked for it. Nothing errored: a missing
       key in JS is `undefined`, and `undefined` renders as nothing. That is
       0086 exactly, where a migration quietly dropped two columns the
       Community row rendered and every milestone chip silently stopped
       appearing.

       ⚠️ AND IT IS TWO LISTS, NOT ONE. They were split on 3 Sept so pins
       could escape the 60-row recency window; adding a column to one of
       them and not the other would make the same feature work on ordinary
       cards and not on pinned ones, which is the worse version of this bug
       because it looks intermittent. */
    supabase
      .from('feed_content')
      .select('id, title, url, embed_id, thumb_path, published_at, source_label, category, source_id, event_at, place, pinned_at, dose')
      .is('pinned_at', null)
      .order('published_at', { ascending: false })
      .limit(60),
    supabase
      .from('feed_content')
      .select('id, title, url, embed_id, thumb_path, published_at, source_label, category, source_id, event_at, place, pinned_at, dose')
      .not('pinned_at', 'is', null)
      .order('pinned_at', { ascending: false }),
  ]);

  /* ⚠️ Still one array, because mixFeed() takes one array and pulls the
     pins back out itself with pickPins(). Splitting the fetch must not
     turn into splitting the RULE — mix.js stays the only place that
     decides where a pin goes. */

  /* 📌 0191 — the team's pinned note, if there is one.

     🔴 DELIBERATELY TOLERANT OF THE VIEW NOT EXISTING, and that is not
     defensive programming for its own sake — it is the 23 Oct lesson
     written into the code. The profile-photos change shipped with page
     selects that named a column by name; the migration had failed on an
     error nobody read, and because the select could not tolerate a
     missing column, /me sent every member to /welcome and every profile
     404'd. The feature and the whole screen went down together.

     ⭐ Here the worst case is that the card does not appear. `error` is
     swallowed and `teamUpdate` stays null, so this file is safe to
     deploy before the migration, after it, or without it ever running.
     A wall with no notice on it is a working wall.

     ⚠️ maybeSingle(), because the view is `limit 1` — it returns one row
     or none, and single() would treat none as an error. */
  const teamUpdateP = (async () => {
    try {
      const { data: tu } = await supabase
        .from('live_team_update').select('id, body, created_at').maybeSingle();
      return tu || null;
    } catch { return null; /* see above — a missing view must never cost the wall */ }
  })();

  /* ⚡ 27 Dec 2026 — EVERYTHING ABOVE RUNS AT ONCE. Testers' cold start
     was 2 s typical and 6 s+ for the slowest tenth, because these nine
     reads waited on each other one by one. None of them needs another's
     answer, so they start together and we wait once. Each one still
     fails soft exactly as before. The bell read joins them; the extra
     posts and drops below DO depend on these, so they stay in order. */
  const bellP = supabase
    .from(assertReadable('my_notifications'))
    .select('id').eq('unread', true).in('kind', ['reply', 'mention', 'friend']).limit(1);
  const [newcomer, photoUrls, { data: openRooms }, previews, tags, broadcast,
    [{ data: clips }, { data: pinned }], teamUpdate, { data: bellRows }] = await Promise.all([
    newcomerP, photoUrlsP, openRoomsP, previewsP, tagsP, broadcastP, contentP, teamUpdateP, bellP]);
  const openRoom = pickRoom(openRooms);
  const content = [...(pinned || []), ...(clips || [])];

  /* 0179: the posts that carry these exact cards (hearts + replies on
     podcasts and ads). fetchFeedPosts above ran before the cards were
     known, so fill in any it didn't find. Plain posts are untouched. */
  if (Array.isArray(posts) && content.length) {
    const have = new Set(posts.map((p) => p.content_item_id).filter(Boolean));
    const missing = content.map((c) => c.id).filter((id) => !have.has(id));
    if (missing.length) {
      const { data: extra } = await supabase
        .from(assertReadable('feed_posts')).select('*').in('content_item_id', missing);
      if (extra && extra.length) posts.push(...extra);
    }
  }

  /* A member's own record (0058), keyed by post id.

     ⚠️ Read through feed_drops, never the `drops` table — the view is
     what returns media_path as NULL before the release time and withholds
     the outbound link during the exclusive window. Reading the base table
     would hand an unreleased master's file path to every browser on the
     wall, which is the one thing this whole feature promises not to do. */
  const { data: dropRows } = await supabase
    .from('feed_drops')
    .select('post_id, artist, title, kind, art_path, release_at, exclusive_hours, is_out, is_exclusive_now, exclusive_until, external_url, media_path')
    .in('post_id', (posts || []).map((p) => p.id));

  const drops = Object.fromEntries((dropRows || []).map((d) => [d.post_id, d]));

  /* Signed in the same pass as the photos. ⚠️ Only paths the VIEW handed
     back are here — an unreleased track never reaches this array, so it
     cannot accidentally be signed. */
  const dropUrls = await signPhotoPaths(
    supabase,
    (dropRows || []).flatMap((d) => [d.media_path, d.art_path]).filter(Boolean)
  );

  /* The public base for thumbnails. ⭐ Our bucket, not Google's — the
     puller copies every picture so a member's browser never calls
     i.ytimg.com just by scrolling. */
  const thumbBase =
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/content-thumbs`;

  /* ⚠️ This used to be its own line of date maths right here:
     Math.floor((Date.now() - new Date(sober_since)) / 86400000). It looked
     harmless and it was a second implementation of dayCount() — no clamp,
     so a member whose sober date is in the future had "day -130" printed
     across the top of the wall. Ask the library; don't restate it. */
  const days = dayCount(profile.sober_since);

  /* IS TODAY A MILESTONE, AND HAVE WE ALREADY ASKED?

     Decided on the SERVER, for one reason: the day boundary. dayCount and
     milestoneToday both work in UTC midnight, and doing this on the
     client would hand the answer to whatever timezone the phone is set
     to. Somebody in Ohio opening the app at 9pm would be told about
     tomorrow's milestone tonight — and having been told, would never be
     told again, because the offer only lands once.

     ⚠️ Nothing here has a branch for a broken streak, and that absence is
     the feature. milestoneToday() either finds a mark or returns null;
     there is no third case and there must never be one. */
  let mark = null;
  /* Does the bell need a dot? Read through my_notifications, never the
     `notifications` table — 0080 revoked that from members because the
     table carries actor_id even for an ANONYMOUS reply, and the view is
     what resolves that to 'Someone'.

     ⚠️ Only 'reply' and 'mention', which is exactly what the bell page
     marks read. Including 'message' would light a dot the bell can never
     put out, because a message is Chat's to clear, in the thread, where
     the words actually are.

     ⚠️ limit(1) and a boolean. There is no count here on purpose. */
  /* (bell rows are read with the others above — 27 Dec) */
  const bell = !!(bellRows && bellRows.length);

  if (profile.sober_since) {
    const mk = milestoneToday(profile.sober_since);
    const answered = profile.milestones_answered || [];
    if (mk && !answered.includes(mk.key)) {
      mark = { key: mk.key, full: mk.full, days: dayCount(profile.sober_since) };
    }
  }

  return (
    <>
      <div className="mast">
        <Wordmark />
        {/* The ♫ used to open a shared playlist — a page listing everyone's
            song. That was the wrong container: a song isn't a row in a
            directory, it's what's playing when you walk into someone's
            room. So it now opens YOUR page, where your song lives, and
            everyone else's lives on theirs. */}
        <Link href={`/u/${profile.handle}`} className="songlink"
              aria-label="Your page">♫</Link>
          {/* ⚠️ NOT A FIFTH TAB. The bottom bar opens with a note about why
              there are so few tabs, and search isn't a daily act — it's the
              thing you do once, when you've met somebody and want to find
              them again. It sits in the masthead with the other small links. */}
          <Link href="/find" className="songlink findlink"
                aria-label="Find someone">🔍</Link>
        {/* 🔴 THE BELL — the way in to what you missed, built 30 Aug.

            ⚠️ NOT a seventh tab. Six is the ceiling for a bar of words
            and a seventh cannot be solved by shrinking type again. It is
            also the right shape: this is somewhere you glance, not a room
            you live in.

            The dot means "somebody answered you" and nothing else. It is
            a dot and never a number — my_nav_dots asks exists(), so there
            is no count anywhere in the system to accidentally render, and
            a count would be a small pressure gauge on how much you are
            being talked to. */}
        <Link href="/notifications" className="bell"
              aria-label={bell ? 'What you missed — something new' : 'What you missed'}>
          🔔
          {bell && <span className="dot" aria-hidden="true" />}
        </Link>
        {/* The day count was already here doing nothing. Making it the way
            into your own page means no new chrome on the masthead — the
            thing you look at anyway becomes the thing you tap. */}
        <Link href="/me" className="rt melink">
          {days !== null ? `day ${days}` : profile.handle} ›
        </Link>
      </div>
      {/* 🔴 THE TWO DOORS — 7 Sept, Ty's option A off a mockup.

          They are HERE, in the strip under the masthead, and not in the
          masthead itself, because the masthead is FULL. Measured with
          the real Archivo at 375px: the logo is 138px, the three icons
          120, the day count 53, padding 30 — 341 of 375, leaving 34px
          of slack. The two pills need 151. The first mockup showed them
          up there and was undrawable; the header had been simplified in
          the sketch and the icons left out.

          ⚠️ WHAT THIS COSTS: the strip used to read "No steps to prove ·
          no gaps to explain". That is Ty's line and this was his call to
          spend it — a tagline is read once, and these are used daily.

          ⚠️ NOT A SEVENTH AND EIGHTH TAB. Six is the ceiling for a bar
          of words (22 Aug) and a seventh cannot be solved by shrinking
          type again. This is the same shape as the bell: somewhere you
          reach for, not a room you live in.

          🔴 "Right now" is FIRST and it is the clay one. Somebody
          opening this app in trouble should not have to read past a
          check-in to find the door marked for them. */}
      {/* ⭐ SAGE IS THE THIRD DOOR, AND IT IS ON THE WALL BECAUSE /me WAS
          NOT GOOD ENOUGH. Ty: "it's too hard to find. It needs to be on
          the home feed where it's accessible." He is right, and the
          reasoning is the posting cliff: the person who needs a help desk
          is stuck on THIS screen about to close the app, not browsing
          their own settings. A door nobody walks past is a door nobody
          opens — twelve instances of that in this file's history.

          🔴 IT GOES THIRD, AND THAT ORDER IS NOT NEGOTIABLE. "Right now"
          stays first for the reason written above: somebody opening this
          app in trouble must not read past anything to reach it. A help
          desk never outranks the crisis door.

          ⚠️ No new colour. It reuses --gt on --gl, measured 10.80, which
          is exactly what "Check in" beside it already uses — so the only
          thing marking it out is the ◆, the same mark Sage wears
          everywhere else. Three unmeasured contrast figures went into
          comments this week and two were failures; the safest new colour
          is no new colour. */}
      {/* ⭐ 9 Nov 2026 — ONE ROW NOW: Right now · ◆ Ask Sage · More for today.
          The two rows that were here (seven doors before hello) live in
          Doors.jsx as one row plus a daily-tools drawer. Check in and
          Gratitude left this bar because they are tabs on the "say it"
          card. The notes above and below still explain why each door
          exists; Doors.jsx explains the new shape. */}
      <BetaToday />
      <StartHere />
      <Doors />
      {/* 0206 — Kenny's beta invite. Renders nothing unless Ty or Kenny
          invited this member from /admin/beta and they haven't answered. */}
      <BetaInviteCard />
      {/* 27 Nov — "Did you know?" For You card. Shows only to members who
          have never opened For You, on at most two days a week. */}
      <ForYouNudge />
      {/* 27 Nov, drop 3 — once For You has been opened, the same slot
          introduces one untried tool (resume first), same two-a-week cap.
          It also hands today's milestone to the Right moment pop-up. */}
      <ToolNudge days={Number.isFinite(days) ? days : null} mark={mark ? mark.days : null} />
      {/* 🔴 THE SECOND ROW, 20 SEPT — THE DOORS NOBODY COULD FIND.
          Counted over 30 days, out of 339 members: Check in, which is
          one tap above this line, 114 people. Gratitude, Tenth step and
          Your plan, which lived only behind an unlabelled ☰, 20, 9 and 2.
          Same app, same members; the only difference is whether the door
          is on this screen. Thirteenth instance of "everything built
          except the way in".

          ⚠️ IT GOES UNDER THE DOORS, NOT AMONG THEM. "Right now" stays
          first and alone in its row for the reason written above — the
          crisis door is never one of four daily habits, and a person in
          trouble must not read past a gratitude prompt to reach it.

          ⚠️ No new colour: var(--gt) on the bar's --gl, the 10.80 pair
          already proven by "Check in" beside it. */}
      {/* Renders nothing. Keeps the podcast feed fresh when the Vercel
          cron doesn't fire — which, as of 29 Aug, is most days. */}
      <FeedRefresh />
      {/* 🔴 Somebody is in a meeting RIGHT NOW. Fetched on the server so
          it is in the first paint — a card that arrives after the wall
          has drawn pushes every post down under a thumb that is already
          reading, which is why the photos and reply previews are fetched
          up here too. Renders nothing at all when no room is open. */}
      {/* 🔴 NO WRAPPER DIV. It was `<div className="pad">…</div>` and `.pad`
          is `padding: 20px 16px 90px` — that 90px is the nav spacer — so
          with no room open the page carried a 110px EMPTY BAND at the top
          of Home, measured on the live site. OpenRoom returns null most of
          the time by design, and a wrapper renders its padding around
          nothing. The card carries its own margins in openroom.css instead.

          ⚠️ Do NOT "fix" this by making the wrapper conditional on
          `openRoom` — the component polls, so a room opened mid-session
          could then never appear. The component must always mount and
          decide for itself. */}
      {/* 1 Nov 2026 — 🔴 a live Talk Room, while one is on. Null otherwise. */}
      <LiveTalks />
      <OpenRoom initial={openRoom} />
      {/* 🔴 IN THE FEED, NOT IN SETTINGS. Ty asked for it here by name.
          Thirteen times since August this app has built something and hidden
          the way in — delete-your-post, the bell, the log out, the season
          picker behind a pencil would have been the fourteenth.
          ⚠️ No wrapper div. The card carries its own margin matching
          .composer; a .pad around a component left a 110px empty band at
          the top of Home on 2 Sept. */}
      {/* 📖 THE STORY RAIL, FIRST ON THE PAGE (0171). Ty's call, made
          against the numbers rather than a hunch.

          🔴 IT HAS NOW BEEN IN THREE PLACES AND THE FIRST TWO WERE
          MEASURED WRONG. Inside Wall.jsx above the composer it landed at
          1,646px — 2.2 screens down. Moved to the top of Wall.jsx it was
          still 882px, because Wall.jsx does not start the page: this file
          does, and the doors bar, OpenRoom, Seasons and CircleCard all
          render above it. "First thing in the component" is not the same
          claim as "first thing on the page", and only the page tells you
          which.

          ⚠️ ABOVE Seasons, BELOW OpenRoom, and that order is deliberate.
          OpenRoom renders nothing almost always — but when it renders,
          somebody is in a meeting RIGHT NOW, and nothing outranks that.
          A ring does not.

          ⚠️ No wrapper div, for the reason stated twice above: a `.pad`
          around a component that returns null leaves a 110px empty band
          at the top of Home. The rail carries its own padding. */}
      <StoryRail />
      {/* ⭐ 9 NOV 2026 — THE HOME SCREEN AS ONE PATH (Kenny + Ty).
          Seasons, your circle and the artists strip used to sit HERE, above
          "Welcome home". Measured on the live site that put the greeting,
          the pledge and the composer two screens down: the same "first in
          the component is not first on the page" trap the story rail note
          above describes. They now render inside Wall, after the day's
          check-in (pledge + gratitude) and before the composer, so the page
          reads in the order a visit goes: hello -> today's check-in -> where
          everyone is -> say something -> the room.
          ⚠️ NOTHING IS HIDDEN OR REMOVED. Every card still renders on this
          screen; only the order changed. The doors and the today row stay
          exactly where they were. */}
      {error
        ? <div className="pad"><div className="err">Couldn&apos;t load the wall: {error.message}</div></div>
        : <Wall
            initial={posts || []}
            me={{ name: profile.display_name || null, avatar: profile.avatar || null,
                  handle: profile.handle }}
            mark={mark}
            photoUrls={photoUrls}
            previews={previews}
            tags={tags}
            broadcast={broadcast}
            content={content || []}
            thumbBase={thumbBase}
            /* ⚠️ Passed as a plain boolean, not the profile row. The
               component only needs to know whether to render a control;
               handing it the whole profile invites it to start making
               other decisions from data it shouldn't be reading. */
            canHide={!!profile.is_admin}
            drops={drops}
            dropUrls={dropUrls}
            teamUpdate={teamUpdate}
            newcomer={newcomer}
            /* ⭐ 9 Nov 2026 — Artists moved INTO the feed, after the first
               few posts, instead of sitting above it (Kenny). */
            artists={<ArtistStrip />}
            community={<>
              <Seasons initialSeason={profile.season || null} />
              {/* ⭐ 9 Nov 2026 — THE CIRCLE CARD IS OFF HOME (Kenny). It was the
                  dark slab near the top of the feed, made loud on purpose (Ty,
                  11 Sept) so the page could be found. Kenny didn't want it
                  holding a top spot over the room. /circle still works and is
                  still on More ("⭕ Your circle"), and CircleCard.jsx is left in
                  place: putting `<CircleCard />` back here (and its import at
                  the top) is the whole undo. */}
              {/* Artists on Sober Book (19 Sept) — hideable, renders nothing until
                  there is at least one verified artist to show. ⭐ 9 Nov 2026:
                  now handed to Wall as `artists` and drawn inside the feed. */}
            </>}
          />}
    </>
  );
}
