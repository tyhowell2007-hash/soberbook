import { redirect, notFound } from 'next/navigation';
import { serverClient } from '../../../lib/supabase-server';
import Review from './Review';

export const dynamic = 'force-dynamic';

/* =====================================================================
   COMMUNITY RESOURCE REVIEW  (/admin/resources) — 31 Dec 2026.

   The Illinois ROSC listings arrive as 'review'. Nothing shows on the
   map until someone here marks it Live. Fix a name, category or phone,
   then Live or Hide. Saving also sets "last checked" to today.

   ⚠️ 404 for everyone but admins, same as /admin/listings. The real lock
   is in the database: community_review_list() and community_review_set()
   each run is_moderator() themselves.
   ===================================================================== */
export default async function ResourcesPage() {
  const supabase = serverClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: mod } = await supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle();
  if (!mod?.is_admin) notFound();
  const { data, error } = await supabase.rpc('community_review_list');
  return <Review initial={data || []} failed={!!error} />;
}
