import './globals.css';
import './wall.css';

/* ⭐ THE NIGHT ROOM, and unlike theme-green.css this one IS safe in the
   root layout. Every rule in it is scoped to [data-theme="black"], so
   with no attribute on <html> the file matches nothing at all — the
   scoping does the job theme-green had to do with its import location.

   🔴 IMPORTED AFTER wall.css ON PURPOSE. It is an override layer and
   loses to anything that comes later at equal specificity. */
import './theme-black.css';
/* Artist profiles (19 Sept): the gold checkmark shows on the wall,
   replies, profiles and the story rail, so its rules load everywhere. */
import './artists.css';
/* Mobile pull-to-refresh is global, but its component renders only for a
   signed-in member. Keeping its small visual layer here means every room
   gets the same gesture and status indicator. */
import './pull-to-refresh.css';
/* 0195 — recovery coins show on the wall, posts, profiles and the bell. */
import './coins.css';
/* 🌿 THE POLISH (4 Nov 2026, Ty's "Version 2"). Re-dresses cards, buttons,
   the masthead and the floating tab bar on the green theme. Remove this
   one line to undo it. See the header of app/polish.css. */
import './polish.css';
/* 🔤 8 Nov 2026 — our fonts: SB Breaker (the name) + SB Text (everything
   people read and tap). Imported LAST so it sits on top. See the note at
   the top of type.css before touching the Google Fonts link below. */
import './type.css';
/* 0201 — the 988 card and the "Who can message you" setting. Own cs-/dmf-/fo- classes only. */
import './crisis-sheet.css';
/* ⭐ 13 Nov 2026 — Recovery Belongs inside the iPhone app only. Every
   rule hangs off html[data-brand="rb"]; on the web it matches nothing.
   Imported last so it wins over type.css. See lib/brand.js. */
import './brand.css';
/* ⭐ 18 Nov 2026 — Jesse's brand guide across the whole beta app (colours +
   fonts), Ty: "Make the colors and fonts consistent throughout the whole app."
   Every rule hangs off html[data-brand="rb"], so the website is untouched.
   Generated; see the header of app/rb-look.css. Remove this line to undo. */
import './rb-look.css';
import { serverClient } from '../lib/supabase-server';
import { serverBrand } from '../lib/brand-server';
import { BrandProvider } from './components/BrandProvider';

/* ⚠️ theme-green.css IS DELIBERATELY NOT IMPORTED HERE. DO NOT ADD IT BACK.

   Ty's call, Aug 15 evening: "The only grunge part is when they sign in
   in the beginning. The rest of it is supposed to look different."

   Grunge is the DOOR. Green is the ROOM. This file is the root layout, so
   anything imported here paints both — including /login and /reset, which
   are supposed to stay black-and-acid. theme-green restyles .mast and .bar,
   and those are on the sign-in screen too, so importing it here turns the
   door green and destroys the whole contrast.

   Instead each room imports it for itself:
     app/wall/layout.jsx · app/me/layout.jsx
     app/welcome/layout.jsx · app/u/layout.jsx

   Those four files are the entire green theme. Delete them and the app is
   grunge again, intact — theme-green.css and every rule under it is a pure
   override layer that touches no markup and no logic. */

import RegisterSW from './components/RegisterSW';
/* 31 Oct 2026 — iPhone-app alerts: opening the right screen when one is
   tapped, and keeping this phone's Apple token current. Renders nothing,
   and does nothing outside the iPhone app. */
import NativePush from './components/NativePush';
/* ⭐ 9 Nov 2026 — home-screen card, the one alert question, and clearing
   the red number on the icon. See components/PhoneSetup.jsx. */
import PhoneSetup from './components/PhoneSetup';
/* 11 Nov 2026 — Apple Guideline 1.2: every member agrees to the Rules once. */
import RulesGate from './components/RulesGate';
/* 0201, 13 Nov 2026 — "You're not alone tonight": the 988 card for somebody
   whose own words read like a crisis. Renders nothing until then. */
import CrisisSheet from './components/CrisisSheet';
/* ⚠️ IN THE ROOT LAYOUT ON PURPOSE, unlike theme-green.css above. It has
   to see the FIRST tap anybody makes, and for most people that tap is on
   the sign-in screen — several screens before they ever reach a profile.
   Mounting it under /u would be too late to be worth having. It renders
   nothing and paints nothing, so it doesn't touch the door/room split. */
import AudioUnlock from './components/AudioUnlock';
/* ⭐ EVERYTHING ELSE — the drawer. Mounted here and nowhere else: all 24
   mastheads in this app are written by their own pages, and 14 already
   put a back arrow in the right-hand slot, so a per-page button would
   have collided on most of the app AND been 24 chances to miss one.
   Renders nothing when signed out, so the grunge door is untouched. */
/* The full-size picture viewer. ⚠️ Root layout, not a per-page import —
   photos are tappable on the wall, in replies, in DMs, in the room and on
   both profile pages, and the overlay has to be able to sit on top of any
   of them. It renders null until somebody taps a picture. */
import PhotoBig from './components/PhotoBig';
/* "Opened the app today" — one date-only mark per member per day, for
   /admin/growth. See components/DayMark and migration 0176. */
import DayMark from './components/DayMark';
/* 0203, 13 Nov 2026 — once a day, a scrambled device code so a suspended
   person coming back on a new account gets flagged for Ty and Kenny.
   Renders nothing. See components/AccountMark.jsx. */
import AccountMark from './components/AccountMark';
/* One guarded touch listener for every signed-in screen. It only claims a
   downward gesture when the document is already at the top. */
import PullToRefresh from './components/PullToRefresh';
import BetaTracker from './components/BetaTracker';
import BetaFive from './components/BetaFive';
import BetaCoach from './components/BetaCoach';
import RightMoment from './components/RightMoment';

export const metadata = {
  title: 'Sober Book',
  description: 'You never have to explain yourself here.',

  /* Next.js finds app/manifest.js on its own and links it from here. */
  manifest: '/manifest.webmanifest',

  appleWebApp: {
    /* iOS reads this instead of the manifest — Safari has never
       supported `display: standalone` from a web manifest, so without
       these three lines an iPhone install still opens inside Safari
       with the address bar showing, which is exactly the thing people
       install an app to get away from. */
    capable: true,
    title: 'Sober Book',
    /* 'default' keeps the black-on-white status bar. Not
       'black-translucent' — that draws the page UNDER the clock and
       battery, and the masthead would sit behind them. */
    statusBarStyle: 'default',
  },

  icons: {
    icon: '/icon-192.png',
    apple: '/apple-touch-icon.png',
  },

  /* ⚠️ Stops iOS turning day counts and phone-like numbers into blue
     tappable "call" links. On a page whose main feature is a big number,
     that misfires constantly and looks broken. */
  formatDetection: { telephone: false },
};

export const viewport = {
  themeColor: '#1329B0',
  width: 'device-width',
  initialScale: 1,
  /* ⚠️ NOT `maximumScale: 1` and NOT `userScalable: false`. Locking zoom
     is the standard trick for making a web app feel native and it takes
     pinch-to-zoom away from anyone who needs it to read. A recovery app
     is used by people of every age, at 2am, in bad light. Native feel is
     not worth somebody not being able to read the words. */
  viewportFit: 'cover',
};

/* 🔴 READ ON THE SERVER, AND THAT IS THE WHOLE POINT.

   A theme flipped in the browser paints the cream page first and swaps
   after hydration. On a phone in a dark room that is a white flash in
   the face of somebody who chose black specifically so that wouldn't
   happen — the feature failing at the one moment it exists for.

   ⚠️ Fails soft, deliberately. A signed-out stranger, an expired
   session or a database hiccup all end at `null`, which renders no
   attribute and gives everybody the cream theme. The failure mode of a
   theme lookup must never be a page that won't load.

   ⚠️ Reads `theme` and nothing else. This runs on EVERY route in the
   app, including the door, so it is the most-executed query here —
   it has no business selecting a whole profile row. */
/* ⚠️ RETURNS TWO THINGS NOW, FROM THE ONE LOOKUP IT ALREADY DID. The
   drawer needs to know whether anybody is signed in, and this function
   was already asking. A second getUser() here would have run on every
   route in the app — see NavBar's note on one row, not three queries. */
async function chosenThemeAndUser() {
  try {
    const supabase = serverClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { theme: null, signedIn: false };
    const { data } = await supabase
      .from('profiles').select('theme').eq('id', user.id).maybeSingle();
    return { theme: data?.theme || null, signedIn: true };
  } catch {
    /* Fails soft, same as before: no theme, and no menu rather than a
       menu over a page that may not have loaded. */
    return { theme: null, signedIn: false };
  }
}

export default async function RootLayout({ children }) {
  const { theme, signedIn } = await chosenThemeAndUser();
  const brand = serverBrand().key;          // 'rb' only inside the iPhone app
  return (
    /* ⚠️ Only 'black' is written out. `theme` already allows eight values
       in the database and seven of them have no stylesheet — rendering
       data-theme="sunset" would put an attribute on the page that
       nothing answers, which is how a half-built feature starts looking
       like a bug. When a theme gets a file, it gets added here. */
    /* ⚠️ data-menu is what pads the masthead across for a button it does
       not contain (globals.css). Absent when signed out, so the door's
       wordmark stays exactly where it is. */
    <html lang="en" data-theme={theme === 'black' ? 'black' : undefined}
          data-brand={brand === 'rb' ? 'rb' : undefined}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          /* Fraunces and Space Grotesk are the warm door (app/door.css).
             They're declared here with the rest because this is one CSS
             request either way — a browser only downloads the woff2 for a
             family a page actually uses, so the grunge pages don't pay for
             the serif and the warm door doesn't pay for Anton.

             ---------------------------------------------------------------
             ⭐ ARCHIVO IS DELIBERATELY ABSENT — 31 Aug, Ty's call after we
             looked at what Facebook actually does.

             Facebook uses THREE typefaces, and two of them are proprietary
             (Facebook Sans for the wordmark, Optimistic for the wider Meta
             brand — both Dalton Maag, neither available). The third is the
             one that matters: **the entire feed is set in the reader's own
             system font.** San Francisco on iPhone, Roboto on Android,
             Segoe UI on Windows. That is why it reads as an app rather than
             a website on a phone.

             ⭐ THE FIX EDITED NO CSS AT ALL, AND THAT IS WORTH NOTICING.
             Archivo is declared in 50+ places across theme-green.css,
             wall.css and globals.css — and every single one was written as
             `'Archivo', system-ui, sans-serif`. Because the fallback chain
             was correct from the day it was typed, deleting the family from
             THIS URL makes all fifty rules resolve to the device font on
             their own. **A well-written fallback is a switch you didn't know
             you'd installed.**

             ⚠️ It is all-or-nothing: Archivo carried buttons and labels as
             well as body copy, so those move too. That is still what
             Facebook does, but it is wider than "body text".

             ⚠️ Anton, Courier Prime, Fraunces, Permanent Marker and Space
             Grotesk all stay. The character of this app lives in the Anton
             masthead and the Courier Prime timestamps, not in Archivo — and
             looking like Facebook is the opposite of the thing that makes
             somebody show it to a friend.


             ---------------------------------------------------------------
             ⭐ PLUS JAKARTA SANS added 7 Oct, Ty's call after looking at
             another recovery app's feed. It sets the POSTS on /wall only —
             app/wall-ridge.css names it explicitly on the handful of
             elements that use it. It is NOT a body default, so nothing
             outside the wall moves, and the device font still carries the
             rest of the app exactly as the note above describes.

             🔴 REVERTING IS PUTTING THE FAMILY BACK IN THIS ONE LINE.
             Nothing else has to change.

             ---------------------------------------------------------------
             ⭐ 4 NOV 2026 — PLUS JAKARTA SANS IS NOW THE APP'S FONT. Ty's
             call off the font tester: one font for everything people read
             (posts, buttons, names, labels), Anton kept for the big
             headlines. Every 'Archivo' and every 'Courier Prime' in the CSS
             (207 + 12 declarations, 28 files) now names Plus Jakarta Sans,
             and the wide typewriter letter-spacing on those labels was
             tightened to .03em. door.css (the sign-in page) was left alone.
             Courier Prime stays in this URL only because door.css uses it. */
          href="https://fonts.googleapis.com/css2?family=Anton&family=Courier+Prime:wght@400;700&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;1,9..144,400&family=Permanent+Marker&family=Space+Grotesk:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <BrandProvider brand={brand}>
        {children}
        {/* Registers the service worker after the page has loaded. Renders
            nothing. Without it Chrome will not offer to install the app. */}
        {/* ⭐ 9 Nov 2026 — the ☰ drawer (MastMenu) no longer mounts. It listed
            the same rows as the More tab, so members had two ways to the same
            list. Its 988 row moved to the top of /more (CrisisRow). */}
        <PhotoBig />
        <DayMark on={signedIn} />
        <AccountMark on={signedIn} />
        {/* 0206 — beta usage tracking. Sends nothing unless the server says
            this member is a tester who agreed. See lib/track.js. */}
        <BetaTracker on={signedIn} />
        {/* 13 Dec 2026 — app-only beta: five features open, the rest grayed. */}
        <BetaFive on={signedIn} />
        {/* 21 Dec — guided beta: Day pill + mission coach bar, testers only. */}
        <BetaCoach on={signedIn} />
        {/* 27 Nov, drop 3 — the "Right moment resources" pop-up. */}
        <RightMoment on={signedIn} />
        <PullToRefresh on={signedIn} />
        <RegisterSW />
        <NativePush />
        <PhoneSetup />
        <RulesGate />
        <CrisisSheet />
        {/* Blesses the shared audio element on the first tap, so profile
            songs can start on their own afterwards. See lib/song-audio.js
            for why this is the only thing that works on a phone. */}
        <AudioUnlock />
        </BrandProvider>
      </body>
    </html>
  );
}
