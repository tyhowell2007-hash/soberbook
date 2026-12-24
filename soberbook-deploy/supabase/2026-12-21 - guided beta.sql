-- =====================================================================
-- THE GUIDED BETA. 21 Dec 2026 (Ken, with Jesse's Dec 9 plan and
-- Patti's Dec 20 note). Run once in the SQL editor, AFTER the app code
-- that reads it is live (app/beta/Lab.jsx: one mission a day + its
-- question).
--
-- What it does:
--   1. Retires the old missions (several pointed at grayed-out features),
--      the old intake and the weekly check-in (the daily question
--      replaces it; Jesse's survey-fatigue rule).
--   2. Adds a new 4-tap intake: recovery stage, path, joining as
--      (peer / professional / both / family), and an optional "whose
--      voices should we hear" (Patti: communities none of us are in).
--   3. Adds 14 missions, track 'both', one per day. Week 1 guided,
--      week 2 mostly free days so we see what people open unprompted.
--   4. Gives each mission ONE short question (kind 'mission',
--      feature = mission id). Day 7 uses the existing Belonging survey.
--   5. Day 14 is the wrap-up: the once-only 0-10, what keeps you,
--      what to cut, what to lead with at launch, and a professional
--      lens that only shows for professionals.
--
-- Reporting rules (Jesse): no count under 5 is shown; Belonging answers
-- are never cross-tabbed with other surveys.
-- =====================================================================
begin;

update beta_missions set active = false where active;
update beta_surveys set active = false where kind in ('intake', 'weekly');

insert into beta_surveys (kind, feature, active, questions) values ('intake', 'guided', true, $j$[
 {"id":"stage","type":"choice","prompt":"Where are you in recovery?","options":["First 90 days","3 to 12 months","1 to 5 years","5+ years","Supporting someone I love","Prefer not to say"]},
 {"id":"path","type":"multi","prompt":"What's your path? Pick any.","options":["12-step","SMART or other secular groups","Faith-based","Medication (MOUD)","Harm reduction","My own way","Prefer not to say"]},
 {"id":"role","type":"choice","prompt":"Are you joining as…","options":["A person in recovery","A professional (treatment, peer support, an RCO)","Both","Family or ally"]},
 {"id":"voices","type":"text","prompt":"Optional: is there a community you're part of that you'd want us to hear from? (Only the team sees this.)"}
]$j$::jsonb);

with m (week, sort, title, blurb, link_path) as (values
 (1,1,'Day 1 · Look around','Open the app like it''s your first time. Just notice where you go first.','/wall'),
 (1,2,'Day 2 · Pledge and read','Take today''s pledge in your own words, then read today''s reading.','/wall'),
 (1,3,'Day 3 · Say something','Post a check-in, a win or a hard day on the Wall. A sentence is plenty.','/wall'),
 (1,4,'Day 4 · Sit in a Room','Drop into a Room for five minutes. Talk or just listen.','/friends'),
 (1,5,'Day 5 · Reach one person','Send a message to one person. A hello counts.','/chat'),
 (1,6,'Day 6 · Your clock','Set your clock, or choose not to count. Both are fine.','/me'),
 (1,7,'Day 7 · Belonging check-in','Six quick taps about feeling at home here. Skip anything you like.','/beta'),
 (2,1,'Day 8 · Free day','No task today. Use the app if you want to, or don''t.',null),
 (2,2,'Day 9 · A hard moment','Look at Right Now and Your plan. You don''t have to fill anything in.','/now'),
 (2,3,'Day 10 · Pick a "Soon"','Tap the grayed-out feature you''d want first.','/more'),
 (2,4,'Day 11 · Free day','No task. Just live with it.',null),
 (2,5,'Day 12 · Through someone else''s eyes','Picture someone you know in early recovery. Look through the app as them.','/wall'),
 (2,6,'Day 13 · Free day','No task. Open it only if you feel like it.',null),
 (2,7,'Day 14 · Wrap-up','Five quick questions about the two weeks. Thank you.','/beta')
), ins as (
 insert into beta_missions (week, sort, track, active, title, blurb, link_path)
 select week, sort, 'both', true, title, blurb, link_path from m
 returning id, week, sort
), q (week, sort, questions) as (values
 (1,1,$j$[{"id":"first","type":"choice","prompt":"Where did you go first?","options":["The Wall","Messages","Rooms","Pledge or reading","My profile or clock","Something grayed out","I wasn't sure where to go"]},
         {"id":"clear","type":"choice","prompt":"How clear was it where to start?","options":["Very clear","Clear enough","A little lost","Lost"],"comment":true}]$j$),
 (1,2,$j$[{"id":"fit","type":"choice","prompt":"Did the pledge and reading feel written for someone like you?","options":["Yes","Mostly","Not really","Prefer not to say"]},
         {"id":"word","type":"text","prompt":"Optional: any word you'd change?"}]$j$),
 (1,3,$j$[{"id":"posted","type":"choice","prompt":"How did posting go?","options":["Easy","Fine","I hesitated","I didn't post"]},
         {"id":"why","type":"multi","showIf":{"q":"posted","score":2},"prompt":"What made you hesitate? Pick any.","options":["Privacy","Worried about being judged","Nothing to say","Didn't know how","Something else"]},
         {"id":"whynot","type":"multi","showIf":{"q":"posted","score":3},"prompt":"What held you back? Pick any.","options":["Privacy","Worried about being judged","Nothing to say","Didn't know how","Something else"]}]$j$),
 (1,4,$j$[{"id":"welcome","type":"choice","prompt":"Did you feel welcome in the Room?","options":["Yes, right away","After a minute","Not really","Nobody was there"],"comment":true}]$j$),
 (1,5,$j$[{"id":"reply","type":"choice","prompt":"Did you hear back?","options":["Yes, within the hour","Yes, later","Not yet","I didn't send one"]},
         {"id":"matter","type":"choice","prompt":"How much did that connection matter today?","options":["A lot","Some","A little","Not at all"]}]$j$),
 (1,6,$j$[{"id":"count","type":"choice","prompt":"Counting days, for you, is…","options":["Helpful","Complicated","Not for me","New to me"]},
         {"id":"open_for","type":"choice","prompt":"Would you open the app just to see your clock or a milestone?","options":["Yes","Maybe","No"]}]$j$),
 (2,1,$j$[{"id":"opened","type":"yesno","prompt":"Did you open the app today without a reminder?"},
         {"id":"what","type":"choice","showIf":{"q":"opened","score":1},"prompt":"What did you open it for?","options":["The Wall","Messages","A Room","Pledge or reading","My clock","Just to check in"]}]$j$),
 (2,2,$j$[{"id":"reach","type":"choice","prompt":"On a hard night, would you reach for this app?","options":["Yes, first","Yes, after other things","No","Not sure"],"comment":true}]$j$),
 (2,3,$j$[{"id":"soon","type":"multi","prompt":"Which would you unlock first? Pick up to three.","options":["Meetings","Find care near me","Gratitude","The Library","Talks (live audio)","Resources","Something else"],"comment":true}]$j$),
 (2,4,$j$[{"id":"opened","type":"yesno","prompt":"Did you open the app today without a reminder?"},
         {"id":"what","type":"choice","showIf":{"q":"opened","score":1},"prompt":"What did you open it for?","options":["The Wall","Messages","A Room","Pledge or reading","My clock","Just to check in"]}]$j$),
 (2,5,$j$[{"id":"help","type":"choice","prompt":"Would this app help that person?","options":["Yes","Some","No","Not sure"]},
         {"id":"missing","type":"text","prompt":"What would they need that isn't here?"}]$j$),
 (2,6,$j$[{"id":"opened","type":"yesno","prompt":"Did you open the app today without a reminder?"},
         {"id":"what","type":"choice","showIf":{"q":"opened","score":1},"prompt":"What did you open it for?","options":["The Wall","Messages","A Room","Pledge or reading","My clock","Just to check in"]}]$j$),
 (2,7,$j$[{"id":"nps","type":"nps","prompt":"How likely are you to recommend Recovery Belongs to someone in recovery? (0 to 10)"},
         {"id":"keep","type":"text","prompt":"What would keep you using it after the beta?"},
         {"id":"cut","type":"text","prompt":"One thing we should cut or simplify?"},
         {"id":"lead","type":"choice","prompt":"What should we lead with when we launch?","options":["The Wall","Messages","Rooms","Pledge and readings","The clock and milestones","Privacy and anonymity"],"comment":true},
         {"id":"as","type":"choice","prompt":"Are you answering mainly as…","options":["A person in recovery","A professional","Both","Family or ally"]},
         {"id":"org","type":"text","showIf":{"q":"as","score":1},"prompt":"Would your organization recommend or use this? What would it need?"},
         {"id":"org2","type":"text","showIf":{"q":"as","score":2},"prompt":"Would your organization recommend or use this? What would it need?"},
         {"id":"call","type":"yesno","prompt":"Open to a 45-minute group call to talk it through?"}]$j$)
)
insert into beta_surveys (kind, feature, active, questions)
select 'mission', ins.id::text, true, q.questions::jsonb
from ins join q using (week, sort);

-- 6. (23 Dec) THE GUIDED START DATE. The day count used to start from
--    beta_agreed_at, so testers who agreed in November would see all 14
--    days at once. beta_guided_start is when THIS guided round began
--    for a tester; my_beta_lab now reports it as agreed_at (falling back
--    to the real consent date when it is empty). Consent itself is
--    untouched. Everyone already in the beta starts today, on Day 1.
--    To restart one tester: update profiles set beta_guided_start = now()
--    where handle = '...';
alter table profiles add column if not exists beta_guided_start timestamptz;
do $patch$
declare d text; n int; old text := 'select beta_agreed_at from profiles';
begin
  d := pg_get_functiondef('public.my_beta_lab'::regproc);
  n := (length(d) - length(replace(d, old, ''))) / length(old);
  if n <> 1 then raise exception 'my_beta_lab: expected 1 consent-date lookup, found %. Nothing changed.', n; end if;
  execute replace(d, old, 'select coalesce(beta_guided_start, beta_agreed_at) from profiles');
end $patch$;
update profiles set beta_guided_start = now() where beta_agreed_at is not null and beta_guided_start is null;

select m.week, m.sort, m.title, (s.id is not null) has_question
from beta_missions m left join beta_surveys s on s.kind = 'mission' and s.feature = m.id::text
where m.active order by m.week, m.sort;
commit;
