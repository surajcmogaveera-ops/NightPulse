import express from 'express';
import { requireFirebaseAuth, type AuthRequest } from '../middleware/auth.ts';
import { getSupabaseAdmin, isSupabaseServerReady } from '../lib/supabase-admin.ts';

const ADMIN_EMAIL = 'chandrachandan16@gmail.com';
const STAFF_ROLES = new Set(['moderator', 'campus_security', 'civic_authority', 'admin']);
const VALID_LANGS = new Set(['en', 'hi', 'kn']);
const VALID_PRIORITIES = new Set(['primary', 'secondary', 'campus']);
const VALID_CONTACT_STATUS = new Set(['active', 'pending', 'paused']);
const VALID_SEVERITIES = new Set(['low', 'medium', 'high', 'critical']);
const VALID_REPORT_STATUS = new Set([
  'submitted',
  'pending_moderation',
  'under_review',
  'community_corroborated',
  'verified_by_moderator',
  'forwarded_to_authority',
  'resolved',
  'rejected',
  'expired',
]);

function str(val: unknown, maxLen = 400): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function sendDbError(res: express.Response, context: string, err: unknown) {
  console.error(`[Supabase DB] ${context}:`, err);
  return res.status(500).json({ error: 'Database request failed. Please try again later.' });
}

function ensureConfigured(res: express.Response): boolean {
  if (!isSupabaseServerReady()) {
    res.status(503).json({
      error:
        'Supabase server connection requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server environment secrets.',
      code: 'SUPABASE_SERVER_UNCONFIGURED',
    });
    return false;
  }
  return true;
}

async function resolveOrCreateProfile(req: AuthRequest) {
  const supabase = getSupabaseAdmin();
  const uid = req.user!.uid;
  const email = str(req.user!.email || '', 200);
  const displayName = str(
    req.user!.name || (email ? email.split('@')[0] : 'NightPulse User'),
    120
  );
  const photoUrl = str(req.user!.picture || '', 500);

  const { data: existing, error: selErr } = await supabase
    .from('profiles')
    .select('id, role, display_name, email, photo_url')
    .eq('id', uid)
    .maybeSingle();

  if (selErr) throw selErr;
  if (existing) return existing;

  const assignedRole = email.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'traveller';
  const { data: inserted, error: insErr } = await supabase
    .from('profiles')
    .upsert(
      {
        id: uid,
        display_name: displayName,
        email,
        photo_url: photoUrl,
        role: assignedRole,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    )
    .select('id, role, display_name, email, photo_url')
    .single();

  if (insErr) throw insErr;
  return inserted;
}

export const dbRouter = express.Router();

// Every route requires a cryptographically verified Firebase ID token.
dbRouter.use(requireFirebaseAuth);

// 1. Ensure & return authenticated user profile and server-enforced role
dbRouter.post('/profile/ensure', async (req: AuthRequest, res) => {
  if (!ensureConfigured(res)) return;
  try {
    const profile = await resolveOrCreateProfile(req);
    return res.json({ role: profile.role, profile });
  } catch (err) {
    return sendDbError(res, 'profile/ensure', err);
  }
});

// 2. Private User Settings
dbRouter.get('/settings', async (req: AuthRequest, res) => {
  if (!ensureConfigured(res)) return;
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('private_settings')
      .select('*')
      .eq('owner_id', req.user!.uid)
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.json({ settings: null });
    return res.json({
      settings: {
        preferredLanguage: VALID_LANGS.has(data.preferred_language) ? data.preferred_language : 'en',
        locationSharingEnabled: Boolean(data.location_sharing_enabled),
        aiPersonalizationEnabled: Boolean(data.ai_personalization_enabled),
        accessibilityNeeds: data.accessibility_needs || '',
        emergencyMessage:
          data.emergency_message ||
          'I am requesting a quick safety check-in on my current NightPulse route.',
        phone: data.phone || '',
      },
    });
  } catch (err) {
    return sendDbError(res, 'GET /settings', err);
  }
});

dbRouter.put('/settings', async (req: AuthRequest, res) => {
  if (!ensureConfigured(res)) return;
  try {
    await resolveOrCreateProfile(req);
    const supabase = getSupabaseAdmin();
    const body = req.body || {};
    const lang = VALID_LANGS.has(body.preferredLanguage) ? body.preferredLanguage : 'en';
    const { error } = await supabase.from('private_settings').upsert({
      owner_id: req.user!.uid,
      preferred_language: lang,
      location_sharing_enabled: Boolean(body.locationSharingEnabled),
      ai_personalization_enabled: Boolean(body.aiPersonalizationEnabled),
      accessibility_needs: str(body.accessibilityNeeds, 300),
      emergency_message: str(body.emergencyMessage, 600),
      phone: str(body.phone, 40),
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    return res.json({ ok: true });
  } catch (err) {
    return sendDbError(res, 'PUT /settings', err);
  }
});

// 3. Hydrate all user-scoped + permitted community data
dbRouter.get('/workspace-data', async (req: AuthRequest, res) => {
  if (!ensureConfigured(res)) return;
  try {
    const profile = await resolveOrCreateProfile(req);
    const supabase = getSupabaseAdmin();
    const uid = req.user!.uid;
    const staff = STAFF_ROLES.has(profile.role);

    const [contactsRes, journeysRes, vehiclesRes, placesRes, emergencyRes, reportsRes, issuesRes] =
      await Promise.all([
        supabase
          .from('trusted_contacts')
          .select('*')
          .eq('owner_id', uid)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('journeys')
          .select('*')
          .eq('owner_id', uid)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('vehicle_verifications')
          .select('*')
          .eq('owner_id', uid)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('saved_places')
          .select('*')
          .eq('owner_id', uid)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('emergency_events')
          .select('*')
          .eq('owner_id', uid)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('community_reports')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(40),
        supabase
          .from('infrastructure_issues')
          .select('*')
          .order('priority_score', { ascending: false })
          .limit(30),
      ]);

    for (const r of [
      contactsRes,
      journeysRes,
      vehiclesRes,
      placesRes,
      emergencyRes,
      reportsRes,
      issuesRes,
    ]) {
      if (r.error) throw r.error;
    }

    const visibleReports = (reportsRes.data || []).filter(
      (row: any) => row.status !== 'rejected' || row.author_id === uid || staff
    );

    return res.json({
      contacts: (contactsRes.data || []).map((row: any) => ({
        id: row.id,
        ownerId: row.owner_id,
        name: row.name,
        email: row.email || '',
        phone: row.phone || '',
        relationship: row.relationship || '',
        priority: row.priority || 'primary',
        shareJourney: Boolean(row.share_journey),
        emergencyAlert: Boolean(row.emergency_alert),
        status: row.status || 'active',
        availabilityNote: row.availability_note || undefined,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      })),
      journeys: (journeysRes.data || []).map((row: any) => ({
        id: row.id,
        ownerId: row.owner_id,
        originLabel: row.origin_label,
        destinationLabel: row.destination_label,
        travelMode: row.travel_mode,
        selectedRouteLabel: row.selected_route_label,
        intelligenceScore: Number(row.intelligence_score),
        confidenceLevel: row.confidence_level,
        status: row.status,
        expectedArrival: row.expected_arrival,
        milestones: Array.isArray(row.milestones) ? row.milestones : [],
        shareLinkToken: row.share_link_token || undefined,
        shareLinkExpiresAt: row.share_link_expires_at || undefined,
        notes: row.notes || undefined,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      })),
      vehicles: (vehiclesRes.data || []).map((row: any) => ({
        id: row.id,
        ownerId: row.owner_id,
        registrationNumber: row.registration_number,
        category: row.category,
        provider: row.provider || '',
        driverName: row.driver_name || '',
        pickupLocation: row.pickup_location || '',
        expectedDestination: row.expected_destination || '',
        ocrExtractedText: row.ocr_extracted_text || undefined,
        comparisonStatus: row.comparison_status,
        mismatchNotes: row.mismatch_notes || undefined,
        createdAt: row.created_at,
      })),
      places: (placesRes.data || []).map((row: any) => ({
        id: row.id,
        ownerId: row.owner_id,
        label: row.label,
        address: row.address,
        lat: Number(row.lat),
        lng: Number(row.lng),
        category: row.category || 'other',
        createdAt: row.created_at,
      })),
      emergencyEvents: (emergencyRes.data || []).map((row: any) => ({
        id: row.id,
        ownerId: row.owner_id,
        status: row.status,
        lastKnownLabel: row.last_known_label,
        deliveryChannel: row.delivery_channel,
        deliverySummary: row.delivery_summary,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      })),
      reports: visibleReports.map((row: any) => ({
        id: row.id,
        authorId: row.anonymous && row.author_id !== uid && !staff ? 'anonymous' : row.author_id,
        anonymous: Boolean(row.anonymous),
        category: row.category,
        title: row.title,
        description: row.description,
        locationLabel: row.location_label,
        lat: Number(row.lat),
        lng: Number(row.lng),
        severity: row.severity,
        status: row.status,
        corroborationCount: Number(row.corroboration_count || 1),
        aiSummary: row.ai_summary || undefined,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      })),
      issues: (issuesRes.data || []).map((row: any) => ({
        id: row.id,
        title: row.title,
        area: row.area,
        category: row.category,
        severity: row.severity,
        priorityScore: Number(row.priority_score),
        status: row.status,
        department: row.department,
        reportCount: Number(row.report_count || 1),
        resolutionNotes: row.resolution_notes || undefined,
        createdBy: row.created_by,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      })),
    });
  } catch (err) {
    return sendDbError(res, 'GET /workspace-data', err);
  }
});

// 4. Trusted Contacts (owner-scoped)
dbRouter.post('/contacts', async (req: AuthRequest, res) => {
  if (!ensureConfigured(res)) return;
  try {
    await resolveOrCreateProfile(req);
    const supabase = getSupabaseAdmin();
    const b = req.body || {};
    const id = str(b.id, 100);
    const name = str(b.name, 120);
    if (!id || !name) return res.status(400).json({ error: 'Contact id and name are required.' });

    const { error } = await supabase.from('trusted_contacts').upsert({
      id,
      owner_id: req.user!.uid,
      name,
      email: str(b.email, 200),
      phone: str(b.phone, 40),
      relationship: str(b.relationship, 80),
      priority: VALID_PRIORITIES.has(b.priority) ? b.priority : 'primary',
      share_journey: Boolean(b.shareJourney),
      emergency_alert: Boolean(b.emergencyAlert),
      status: VALID_CONTACT_STATUS.has(b.status) ? b.status : 'active',
      availability_note: b.availabilityNote ? str(b.availabilityNote, 200) : null,
      created_at: b.createdAt ? String(b.createdAt) : new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    return res.json({ ok: true });
  } catch (err) {
    return sendDbError(res, 'POST /contacts', err);
  }
});

dbRouter.delete('/contacts/:id', async (req: AuthRequest, res) => {
  if (!ensureConfigured(res)) return;
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from('trusted_contacts')
      .delete()
      .eq('id', str(req.params.id, 100))
      .eq('owner_id', req.user!.uid);
    if (error) throw error;
    return res.json({ ok: true });
  } catch (err) {
    return sendDbError(res, 'DELETE /contacts/:id', err);
  }
});

// 5. Journeys (owner-scoped)
dbRouter.post('/journeys', async (req: AuthRequest, res) => {
  if (!ensureConfigured(res)) return;
  try {
    await resolveOrCreateProfile(req);
    const supabase = getSupabaseAdmin();
    const b = req.body || {};
    const id = str(b.id, 100);
    if (!id) return res.status(400).json({ error: 'Journey id is required.' });
    const score = Math.max(0, Math.min(100, Math.round(Number(b.intelligenceScore ?? 0))));

    const { error } = await supabase.from('journeys').upsert({
      id,
      owner_id: req.user!.uid,
      origin_label: str(b.originLabel, 240),
      destination_label: str(b.destinationLabel, 240),
      travel_mode: str(b.travelMode, 40) || 'WALKING',
      selected_route_label: str(b.selectedRouteLabel, 200),
      intelligence_score: score,
      confidence_level: str(b.confidenceLevel, 40) || 'Moderate',
      status: str(b.status, 40) || 'in_progress',
      expected_arrival: str(b.expectedArrival, 80),
      milestones: Array.isArray(b.milestones) ? b.milestones.slice(0, 20) : [],
      share_link_token: b.shareLinkToken ? str(b.shareLinkToken, 120) : null,
      share_link_expires_at: b.shareLinkExpiresAt || null,
      notes: b.notes ? str(b.notes, 500) : null,
      created_at: b.createdAt ? String(b.createdAt) : new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    return res.json({ ok: true });
  } catch (err) {
    return sendDbError(res, 'POST /journeys', err);
  }
});

// 6. Vehicle Verifications (owner-scoped immutable insert)
dbRouter.post('/vehicles', async (req: AuthRequest, res) => {
  if (!ensureConfigured(res)) return;
  try {
    await resolveOrCreateProfile(req);
    const supabase = getSupabaseAdmin();
    const b = req.body || {};
    const id = str(b.id, 100);
    const reg = str(b.registrationNumber, 40);
    if (!id || !reg) return res.status(400).json({ error: 'Vehicle id and registration number required.' });

    const { error } = await supabase.from('vehicle_verifications').insert({
      id,
      owner_id: req.user!.uid,
      registration_number: reg,
      category: str(b.category, 40) || 'cab',
      provider: str(b.provider, 100),
      driver_name: str(b.driverName, 120),
      pickup_location: str(b.pickupLocation, 240),
      expected_destination: str(b.expectedDestination, 240),
      ocr_extracted_text: b.ocrExtractedText ? str(b.ocrExtractedText, 400) : null,
      comparison_status: str(b.comparisonStatus, 60) || 'entered',
      mismatch_notes: b.mismatchNotes ? str(b.mismatchNotes, 500) : null,
      created_at: b.createdAt ? String(b.createdAt) : new Date().toISOString(),
    });
    if (error) throw error;
    return res.json({ ok: true });
  } catch (err) {
    return sendDbError(res, 'POST /vehicles', err);
  }
});

// 7. Community Reports
dbRouter.post('/reports', async (req: AuthRequest, res) => {
  if (!ensureConfigured(res)) return;
  try {
    await resolveOrCreateProfile(req);
    const supabase = getSupabaseAdmin();
    const b = req.body || {};
    const id = str(b.id, 100);
    const title = str(b.title, 180);
    if (!id || !title) return res.status(400).json({ error: 'Report id and title are required.' });

    const { error } = await supabase.from('community_reports').upsert({
      id,
      author_id: req.user!.uid,
      anonymous: Boolean(b.anonymous),
      category: str(b.category, 60) || 'other',
      title,
      description: str(b.description, 1000),
      location_label: str(b.locationLabel, 240),
      lat: Number.isFinite(Number(b.lat)) ? Number(b.lat) : 12.9716,
      lng: Number.isFinite(Number(b.lng)) ? Number(b.lng) : 77.5946,
      severity: VALID_SEVERITIES.has(b.severity) ? b.severity : 'medium',
      status: VALID_REPORT_STATUS.has(b.status) ? b.status : 'submitted',
      corroboration_count: Math.max(1, Math.min(999, Math.round(Number(b.corroborationCount || 1)))),
      ai_summary: b.aiSummary ? str(b.aiSummary, 600) : null,
      created_at: b.createdAt ? String(b.createdAt) : new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    return res.json({ ok: true });
  } catch (err) {
    return sendDbError(res, 'POST /reports', err);
  }
});

dbRouter.patch('/reports/:id/status', async (req: AuthRequest, res) => {
  if (!ensureConfigured(res)) return;
  try {
    const profile = await resolveOrCreateProfile(req);
    const supabase = getSupabaseAdmin();
    const id = str(req.params.id, 100);
    const nextStatus = str(req.body?.status, 60);
    if (!VALID_REPORT_STATUS.has(nextStatus)) {
      return res.status(400).json({ error: 'Invalid report status.' });
    }

    const { data: existing, error: selErr } = await supabase
      .from('community_reports')
      .select('author_id')
      .eq('id', id)
      .maybeSingle();
    if (selErr) throw selErr;
    if (!existing) return res.status(404).json({ error: 'Report not found.' });

    const staff = STAFF_ROLES.has(profile.role);
    if (existing.author_id !== req.user!.uid && !staff) {
      return res.status(403).json({ error: 'Forbidden: Only report author or moderator/staff can update status.' });
    }

    const { error } = await supabase
      .from('community_reports')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw error;
    return res.json({ ok: true });
  } catch (err) {
    return sendDbError(res, 'PATCH /reports/:id/status', err);
  }
});

// 8. Civic Infrastructure Issues (staff roles only for create/update)
dbRouter.post('/issues', async (req: AuthRequest, res) => {
  if (!ensureConfigured(res)) return;
  try {
    const profile = await resolveOrCreateProfile(req);
    if (!STAFF_ROLES.has(profile.role)) {
      return res.status(403).json({ error: 'Forbidden: Moderator, civic authority, or admin role required.' });
    }
    const supabase = getSupabaseAdmin();
    const b = req.body || {};
    const id = str(b.id, 100);
    const title = str(b.title, 180);
    if (!id || !title) return res.status(400).json({ error: 'Issue id and title required.' });

    const { error } = await supabase.from('infrastructure_issues').upsert({
      id,
      title,
      area: str(b.area, 200),
      category: str(b.category, 80),
      severity: VALID_SEVERITIES.has(b.severity) ? b.severity : 'medium',
      priority_score: Math.max(0, Math.min(100, Math.round(Number(b.priorityScore || 50)))),
      status: str(b.status, 40) || 'assigned',
      department: str(b.department, 140),
      report_count: Math.max(1, Math.min(999, Math.round(Number(b.reportCount || 1)))),
      resolution_notes: b.resolutionNotes ? str(b.resolutionNotes, 600) : null,
      created_by: req.user!.uid,
      created_at: b.createdAt ? String(b.createdAt) : new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    return res.json({ ok: true });
  } catch (err) {
    return sendDbError(res, 'POST /issues', err);
  }
});

// 9. Emergency Events (owner-scoped)
dbRouter.post('/emergency-events', async (req: AuthRequest, res) => {
  if (!ensureConfigured(res)) return;
  try {
    await resolveOrCreateProfile(req);
    const supabase = getSupabaseAdmin();
    const b = req.body || {};
    const id = str(b.id, 100);
    if (!id) return res.status(400).json({ error: 'Emergency event id required.' });

    const { error } = await supabase.from('emergency_events').upsert({
      id,
      owner_id: req.user!.uid,
      status: str(b.status, 40) || 'prepared',
      last_known_label: str(b.lastKnownLabel, 240),
      delivery_channel: str(b.deliveryChannel, 40) || 'local_queue',
      delivery_summary: str(b.deliverySummary, 400),
      created_at: b.createdAt ? String(b.createdAt) : new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    return res.json({ ok: true });
  } catch (err) {
    return sendDbError(res, 'POST /emergency-events', err);
  }
});

// 10. Saved Places (owner-scoped)
dbRouter.post('/places', async (req: AuthRequest, res) => {
  if (!ensureConfigured(res)) return;
  try {
    await resolveOrCreateProfile(req);
    const supabase = getSupabaseAdmin();
    const b = req.body || {};
    const id = str(b.id, 100);
    const label = str(b.label, 120);
    if (!id || !label) return res.status(400).json({ error: 'Place id and label required.' });

    const { error } = await supabase.from('saved_places').upsert({
      id,
      owner_id: req.user!.uid,
      label,
      address: str(b.address, 260),
      lat: Number.isFinite(Number(b.lat)) ? Number(b.lat) : 12.9716,
      lng: Number.isFinite(Number(b.lng)) ? Number(b.lng) : 77.5946,
      category: str(b.category, 40) || 'other',
      created_at: b.createdAt ? String(b.createdAt) : new Date().toISOString(),
    });
    if (error) throw error;
    return res.json({ ok: true });
  } catch (err) {
    return sendDbError(res, 'POST /places', err);
  }
});

dbRouter.delete('/places/:id', async (req: AuthRequest, res) => {
  if (!ensureConfigured(res)) return;
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from('saved_places')
      .delete()
      .eq('id', str(req.params.id, 100))
      .eq('owner_id', req.user!.uid);
    if (error) throw error;
    return res.json({ ok: true });
  } catch (err) {
    return sendDbError(res, 'DELETE /places/:id', err);
  }
});

// 11. Purge own journey & vehicle history
dbRouter.post('/history/purge', async (req: AuthRequest, res) => {
  if (!ensureConfigured(res)) return;
  try {
    const supabase = getSupabaseAdmin();
    const uid = req.user!.uid;
    const [jRes, vRes] = await Promise.all([
      supabase.from('journeys').delete().eq('owner_id', uid),
      supabase.from('vehicle_verifications').delete().eq('owner_id', uid),
    ]);
    if (jRes.error) throw jRes.error;
    if (vRes.error) throw vRes.error;
    return res.json({ ok: true });
  } catch (err) {
    return sendDbError(res, 'POST /history/purge', err);
  }
});
