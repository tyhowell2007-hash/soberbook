import Link from 'next/link';
import Player from './Player';
import BrandName from '../components/BrandName';

/* =====================================================================
   THE WALKTHROUGH — soberbook.app/tour

   🔴 THIS PAGE IS PUBLIC ON PURPOSE, AND THAT IS THE WHOLE DESIGN CALL.

   It is linked from an email to 146 members. A member taps that link on
   their phone, hours or days later, quite possibly signed out. If this
   page sat behind the login they would meet a password box instead of
   the film — which is character for character the bug that made people
   try Sober Book in August, hit /login, and tell Ty "it's the old
   version" before leaving.

   Aug 19 fixed that at the front door. Aug 23 found the same wall had
   simply moved back one screen. This is the third time; the lesson is
   that ANY page a link in the outside world points at must open for a
   signed-out stranger.

   ⚠️ And there is nothing here to protect. Every screen in the film is
   rebuilt from Sober Book's own stylesheets with invented handles and
   invented posts — the rule set before a frame was rendered. No real
   member appears in it, so a members-only gate would buy exactly zero
   privacy at the cost of the people it was meant to serve.

   ⚠️ '/tour' is in the middleware's `open` list and '.mp4' is excluded
   from its matcher. BOTH are required: without the first the page
   redirects, without the second the video file itself redirects and the
   player shows a black rectangle with no error anywhere.
   ===================================================================== */
/* 🔴 THE RUNTIME IS THREE AND A HALF MINUTES, AND THIS PAGE SAID
   FOURTEEN FOR DAYS — 2 Sept.

   The film was cut from 14 minutes to 3:29 and the copy around it never
   moved. The EMAIL was correct ("three and a half minutes"), so the
   sequence for a member was: read an honest email, tap through, and be
   told by the app that it was four times longer. Ty read the app,
   believed the film was still 13–14 minutes, and concluded the length
   was scaring people off. He was right about the effect and the number
   was ours.

   ⭐ Two claims about the same fact lived in two places — the file in
   /public and the prose beside it — and only one of them got updated.
   Same shape as 0046→0049 in the database: a fact restated is a second
   implementation, and the second one drifts. There is no way to make
   prose read a duration, so the mitigation is that this is now stated
   in as FEW places as possible: here, and in the wall card. The
   seventeen chapter timestamps that also encoded it are gone entirely.

   ⚠️ "Three and a half" not "four" — 3:29 rounds down. Overstating the
   length of a thing people are avoiding because it seems long is a
   strange way to lose. */
export const metadata = {
  title: 'A walkthrough of Recovery Belongs',
  description:
    'Three and a half minutes, start to finish — what Recovery Belongs does and how to use it.',
};

export default function TourPage() {
  return (
    <div className="tourpage">
      <div className="tmast">
        <span className="tlg"><BrandName mark /></span>
      </div>

      <div className="tpad">
        <h1 className="th">Everything you can do in <BrandName /></h1>
        <p className="tsub">Three and a half minutes. Start to finish.</p>

        <Player />

        {/* ⚠️ BOTH doors, and the new one first — the Aug 29 landing-page
            lesson. A stranger doesn't know they're allowed in; a member
            knows they have an account and will go looking. Guessing which
            one somebody is, and showing only that, is what bounced
            everybody in the first place. */}
        <div className="tgo">
          <Link href="/login" className="tbtn">Go in ›</Link>
          <p className="tfine">
            Already a member? <Link href="/login">Sign in</Link>
          </p>
        </div>

        {/* No claim here that isn't true today. Notably absent: any
            number of members (it moves), and anything about verification
            (nobody is verified — that claim was cut from the whole app on
            Aug 15 and must never come back). */}
        <p className="tfoot">
          No ads. Nobody sells your info. It&apos;s free.
        </p>
      </div>
    </div>
  );
}
