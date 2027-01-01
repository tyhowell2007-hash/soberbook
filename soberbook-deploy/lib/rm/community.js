/* =====================================================================
   COMMUNITY RESOURCES — 31 Dec 2026 (Jesse's ROSC ask).

   Listings from the Illinois ROSC council resource lists: meetings,
   food, housing, libraries, first responders and the rest, beside the
   SAMHSA treatment listings. Each one says where it came from and when
   it was last checked, the same as every SAMHSA listing now does.

   🔴 Only rows a moderator approved (status 'live') are ever returned,
   by rm_community() in the database. Rows marked hotline_only come back
   with no address and no pin. Domestic violence shelters are listed
   in full (decision 31 Dec 2026).
   ===================================================================== */
export const CATS = {
  meetings: ['Recovery meetings', 'Reuniones de recuperación'],
  treatment: ['Treatment', 'Tratamiento'],
  moud: ['Medication (MOUD)', 'Medicamentos (MOUD)'],
  recovery_housing: ['Recovery housing', 'Vivienda de recuperación'],
  harm_reduction: ['Harm reduction and naloxone', 'Reducción de daños y naloxona'],
  mental_health: ['Mental health', 'Salud mental'],
  healthcare: ['Health care', 'Atención médica'],
  crisis_hotline: ['Crisis lines', 'Líneas de crisis'],
  peer_support: ['Peer support', 'Apoyo de pares'],
  recovery_support: ['Recovery support', 'Apoyo a la recuperación'],
  food: ['Food', 'Comida'],
  housing: ['Housing and shelter', 'Vivienda y refugio'],
  legal_justice: ['Legal and justice', 'Legal y justicia'],
  education: ['Education and jobs', 'Educación y empleo'],
  library: ['Libraries', 'Bibliotecas'],
  first_responders: ['Police, fire and EMS', 'Policía, bomberos y EMS'],
  schools: ['Schools', 'Escuelas'],
  parks: ['Parks and places', 'Parques y lugares'],
  civic: ['Civic groups', 'Grupos cívicos'],
  community: ['Community services', 'Servicios comunitarios'],
};
export const catLabel = (k, L = 'en') => (CATS[k] ? CATS[k][L === 'es' ? 1 : 0] : k);

export function checkedLine(d, L = 'en') {
  if (!d) return '';
  const dt = new Date(String(d).slice(0, 10) + 'T12:00:00Z');
  const s = dt.toLocaleDateString(L === 'es' ? 'es-US' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  return (L === 'es' ? 'Revisado ' : 'Checked ') + s;
}
export const WHEEL = { yes: ['Wheelchair accessible', 'Accesible en silla de ruedas'], limited: ['Partly wheelchair accessible', 'Parcialmente accesible'], no: ['Not wheelchair accessible', 'No accesible en silla de ruedas'] };
