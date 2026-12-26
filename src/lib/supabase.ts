import { authFetch } from './firebase';
import type {
  CommunityReport,
  EmergencyEvent,
  InfrastructureIssue,
  JourneySession,
  PrivacyPreferences,
  ReportStatus,
  SavedPlace,
  TrustedContact,
  UserRole,
  VehicleVerificationRecord,
} from '../types/nightpulse';

async function safeJson(res: Response): Promise<any> {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

export async function ensureUserProfile(): Promise<{ role: UserRole; error?: string }> {
  try {
    const res = await authFetch('/api/v1/db/profile/ensure', { method: 'POST' });
    const data = await safeJson(res);
    if (!res.ok) {
      return { role: 'traveller', error: data.error || 'Database unavailable.' };
    }
    return { role: (data.role as UserRole) || 'traveller' };
  } catch (err) {
    return {
      role: 'traveller',
      error: err instanceof Error ? err.message : 'Unable to reach NightPulse database API.',
    };
  }
}

export async function loadPrivateSettings(): Promise<PrivacyPreferences | null> {
  try {
    const res = await authFetch('/api/v1/db/settings');
    if (!res.ok) return null;
    const data = await safeJson(res);
    return (data.settings as PrivacyPreferences) || null;
  } catch {
    return null;
  }
}

export async function savePrivateSettings(prefs: PrivacyPreferences): Promise<void> {
  const res = await authFetch('/api/v1/db/settings', {
    method: 'PUT',
    body: JSON.stringify(prefs),
  });
  if (!res.ok) {
    const data = await safeJson(res);
    console.warn('Failed to save private settings:', data.error || res.status);
  }
}

export async function loadWorkspaceData(): Promise<{
  contacts: TrustedContact[];
  journeys: JourneySession[];
  vehicles: VehicleVerificationRecord[];
  places: SavedPlace[];
  emergencyEvents: EmergencyEvent[];
  reports: CommunityReport[];
  issues: InfrastructureIssue[];
}> {
  try {
    const res = await authFetch('/api/v1/db/workspace-data');
    if (!res.ok) {
      return {
        contacts: [],
        journeys: [],
        vehicles: [],
        places: [],
        emergencyEvents: [],
        reports: [],
        issues: [],
      };
    }
    const data = await safeJson(res);
    return {
      contacts: Array.isArray(data.contacts) ? data.contacts : [],
      journeys: Array.isArray(data.journeys) ? data.journeys : [],
      vehicles: Array.isArray(data.vehicles) ? data.vehicles : [],
      places: Array.isArray(data.places) ? data.places : [],
      emergencyEvents: Array.isArray(data.emergencyEvents) ? data.emergencyEvents : [],
      reports: Array.isArray(data.reports) ? data.reports : [],
      issues: Array.isArray(data.issues) ? data.issues : [],
    };
  } catch {
    return {
      contacts: [],
      journeys: [],
      vehicles: [],
      places: [],
      emergencyEvents: [],
      reports: [],
      issues: [],
    };
  }
}

export async function persistTrustedContact(contact: TrustedContact): Promise<void> {
  await authFetch('/api/v1/db/contacts', {
    method: 'POST',
    body: JSON.stringify(contact),
  });
}

export async function deleteTrustedContact(id: string): Promise<void> {
  await authFetch(`/api/v1/db/contacts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function persistJourney(journey: JourneySession): Promise<void> {
  await authFetch('/api/v1/db/journeys', {
    method: 'POST',
    body: JSON.stringify(journey),
  });
}

export async function persistVehicleRecord(record: VehicleVerificationRecord): Promise<void> {
  await authFetch('/api/v1/db/vehicles', {
    method: 'POST',
    body: JSON.stringify(record),
  });
}

export async function persistCommunityReport(report: CommunityReport): Promise<void> {
  await authFetch('/api/v1/db/reports', {
    method: 'POST',
    body: JSON.stringify(report),
  });
}

export async function updateCommunityReportStatus(
  id: string,
  status: ReportStatus
): Promise<void> {
  await authFetch(`/api/v1/db/reports/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function persistInfrastructureIssue(issue: InfrastructureIssue): Promise<void> {
  await authFetch('/api/v1/db/issues', {
    method: 'POST',
    body: JSON.stringify(issue),
  });
}

export async function persistEmergencyEvent(event: EmergencyEvent): Promise<void> {
  await authFetch('/api/v1/db/emergency-events', {
    method: 'POST',
    body: JSON.stringify(event),
  });
}

export async function persistSavedPlace(place: SavedPlace): Promise<void> {
  await authFetch('/api/v1/db/places', {
    method: 'POST',
    body: JSON.stringify(place),
  });
}

export async function deleteSavedPlace(id: string): Promise<void> {
  await authFetch(`/api/v1/db/places/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function purgeUserHistoryInSupabase(): Promise<void> {
  await authFetch('/api/v1/db/history/purge', {
    method: 'POST',
  });
}
