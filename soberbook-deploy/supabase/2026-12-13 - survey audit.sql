-- =====================================================================
-- Survey audit, 13 Dec 2026 (Jesse Heffernan, "Beta Lab: Survey Audit
-- and Rebuild", 9 Dec). Run once in the SQL editor.
--
-- 1. Mood survey off. Answers would be stored with member_id, which is
--    watching one person; 0 answers exist, so nothing is lost.
-- 2. Quick pulse off (15 questions a week per tester). Re-enable with
--    `update beta_surveys set active=true where kind='pulse';` if Ken
--    prefers sampling it.
-- 3. Belonging rebuilt: asks about behavior, never group membership,
--    so no answer can stand in for gender or sexuality. B2 shows only
--    after "No" on B1 (showIf, app/beta/Lab.jsx).
--    Reporting rule from the audit: no count under 5 is shown, and
--    Belonging answers are never cross-tabbed with other surveys.
-- =====================================================================
begin;

update beta_surveys set active = false where kind in ('mood', 'pulse');

update beta_surveys set questions = '[
  {"id":"b1_shared","type":"choice","prompt":"In the last 2 weeks, did you share anything here? This could be a post, a message, or something in a Room.","options":["Yes","No","Prefer not to say"]},
  {"id":"b2_held_back","type":"multi","showIf":{"q":"b1_shared","score":1},"prompt":"What held you back? Pick any.","options":["Nothing to share right now","It didn''t feel private enough","I wasn''t sure people like me were here","I worried about being judged","I didn''t know how","Something else"]},
  {"id":"b3_looked","type":"choice","prompt":"In the last month, did you look for a meeting or group for a certain community? Examples: women''s, LGBTQ+, young people, veterans, parents.","options":["Yes, and I found one","Yes, but I didn''t find one","No","Prefer not to say"]},
  {"id":"b4_held_story","type":"choice","prompt":"Have you ever held back part of your story here because of who might see it?","options":["Often","Sometimes","Never","Prefer not to say"]},
  {"id":"b5_welcome","type":"text","prompt":"Think of a time you felt welcome here, or not welcome. What happened?"},
  {"id":"b6_anything","type":"text","prompt":"Anything else you want us to know?"}
]'::jsonb
where kind = 'feature' and feature = 'belong';

select kind, feature, active, jsonb_array_length(questions::jsonb) from beta_surveys order by kind;
commit;
