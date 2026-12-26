import React, { useState } from 'react';
import {
  Activity,
  Building,
  Download,
  Lock,
  MapPin,
  ShieldCheck,
  Trash2,
  UserCog,
} from 'lucide-react';
import type {
  AuditLogEntry,
  PrivacyPreferences,
  SavedPlace,
  UserRole,
} from '../../types/nightpulse';

interface PrivacyAdminViewProps {
  role: UserRole;
  onChangeRole: (role: UserRole) => void;
  prefs: PrivacyPreferences;
  onSavePrefs: (prefs: PrivacyPreferences) => void;
  places: SavedPlace[];
  onAddPlace: (place: SavedPlace) => void;
  onDeletePlace: (id: string) => void;
  ownerId: string;
  auditLogs: AuditLogEntry[];
  onExportJson: () => void;
  onPurgeHistory: () => void;
  onNotify: (tone: 'success' | 'warning' | 'info' | 'error', message: string) => void;
}

export function PrivacyAdminView({
  role,
  onChangeRole,
  prefs,
  onSavePrefs,
  places,
  onAddPlace,
  onDeletePlace,
  ownerId,
  auditLogs,
  onExportJson,
  onPurgeHistory,
  onNotify,
}: PrivacyAdminViewProps) {
  const [campusMode, setCampusMode] = useState(false);
  const [placeLabel, setPlaceLabel] = useState('');
  const [placeAddr, setPlaceAddr] = useState('');
  const [healthStatus, setHealthStatus] = useState<{
    status: string;
    firebaseAuthConfigured: boolean;
    geminiConfigured: boolean;
    mapsConfigured: boolean;
    supabaseConfigured: boolean;
    supabaseServerReady: boolean;
  } | null>(null);

  const checkHealth = async () => {
    try {
      const res = await fetch('/api/v1/health');
      const data = await res.json();
      setHealthStatus({
        status: data.status,
        firebaseAuthConfigured: Boolean(data.capabilities?.firebaseAuthConfigured),
        geminiConfigured: Boolean(data.capabilities?.geminiConfigured),
        mapsConfigured: Boolean(data.capabilities?.mapsConfigured),
        supabaseConfigured: Boolean(data.capabilities?.supabaseConfigured),
        supabaseServerReady: Boolean(data.capabilities?.supabaseServerReady),
      });
      onNotify('success', 'Backend capability check completed.');
    } catch {
      onNotify('error', 'Failed to check backend health.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Privacy Center, Saved Places & Governance
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
            Manage consent toggles, Campus Safety Mode, saved corridors, JSON export, and role-based governance views.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCampusMode((v) => !v)}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            campusMode
              ? 'bg-violet-600 text-white'
              : 'bg-white dark:bg-[#17152F] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200'
          }`}
        >
          <Building className="h-4 w-4" />
          {campusMode ? 'Campus Safety Mode: Active' : 'Enable Campus Safety Mode'}
        </button>
      </div>

      {campusMode && (
        <div className="rounded-2xl border border-violet-500/35 bg-violet-500/10 p-4 text-xs text-violet-900 dark:text-violet-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <strong className="text-sm block">Campus Late-Evening Transit Mode Active</strong>
            Prioritizing university shuttle stops, campus security desk contact (080-2293-0000), and well-lit gate corridors.
          </div>
          <span className="font-mono font-bold text-violet-600 dark:text-violet-300">
            Campus Security Desk Ready
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Privacy & Data Export/Purge */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#17152F] p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Lock className="h-4 w-4 text-teal-400" />
            Privacy & Consent Controls
          </h2>

          <div className="space-y-3 text-xs">
            <label className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-[#0D0B1A] p-3 border border-slate-200 dark:border-white/10 cursor-pointer">
              <span className="font-medium text-slate-800 dark:text-slate-200">
                Allow revocable trip sharing with Trusted Circle
              </span>
              <input
                type="checkbox"
                checked={prefs.locationSharingEnabled}
                onChange={(e) => onSavePrefs({ ...prefs, locationSharingEnabled: e.target.checked })}
                className="accent-teal-500"
              />
            </label>
            <label className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-[#0D0B1A] p-3 border border-slate-200 dark:border-white/10 cursor-pointer">
              <span className="font-medium text-slate-800 dark:text-slate-200">
                Allow AI route explanation context
              </span>
              <input
                type="checkbox"
                checked={prefs.aiPersonalizationEnabled}
                onChange={(e) => onSavePrefs({ ...prefs, aiPersonalizationEnabled: e.target.checked })}
                className="accent-teal-500"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 px-3.5 py-2 text-xs font-bold text-slate-950"
            >
              <Download className="h-3.5 w-3.5" /> Export My Data (JSON)
            </button>
            <button
              type="button"
              onClick={onPurgeHistory}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 px-3.5 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear Local History
            </button>
          </div>

          {/* Saved Places */}
          <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-teal-400" /> Saved Places ({places.length})
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={placeLabel}
                onChange={(e) => setPlaceLabel(e.target.value)}
                placeholder="Label (e.g. Hostel)"
                className="w-1/3 rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0D0B1A] px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={placeAddr}
                onChange={(e) => setPlaceAddr(e.target.value)}
                placeholder="Address / Area"
                className="flex-1 rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0D0B1A] px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (!placeLabel.trim() || !placeAddr.trim()) return;
                  onAddPlace({
                    id: `sp-${Date.now()}`,
                    ownerId,
                    label: placeLabel.trim(),
                    address: placeAddr.trim(),
                    lat: 12.9716,
                    lng: 77.5946,
                    category: 'other',
                    createdAt: new Date().toISOString(),
                  });
                  setPlaceLabel('');
                  setPlaceAddr('');
                }}
                className="rounded-xl bg-violet-600 px-3 py-1.5 text-xs font-bold text-white"
              >
                Save
              </button>
            </div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {places.map((pl) => (
                <div
                  key={pl.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-[#0D0B1A] px-3 py-2 text-xs border border-slate-200 dark:border-white/10"
                >
                  <div>
                    <strong className="text-slate-900 dark:text-white">{pl.label}</strong>{' '}
                    <span className="text-slate-500 dark:text-slate-400">· {pl.address}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeletePlace(pl.id)}
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Role Switcher, Health & Audit Logs */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#17152F] p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <UserCog className="h-4 w-4 text-teal-400" />
            Role-Based View Switcher & Governance
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Preview UI workflows across stakeholder perspectives. Backend API routes verify Firebase ID tokens and enforce role and ownership permissions on Supabase PostgreSQL.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            {(
              [
                ['traveller', 'Traveller'],
                ['trusted_contact', 'Trusted Contact'],
                ['moderator', 'Moderator'],
                ['campus_security', 'Campus Security'],
                ['civic_authority', 'Civic Authority'],
                ['admin', 'Admin'],
              ] as Array<[UserRole, string]>
            ).map(([r, label]) => (
              <button
                key={r}
                type="button"
                onClick={() => onChangeRole(r)}
                className={`rounded-xl px-3 py-2 font-semibold transition ${
                  role === r
                    ? 'bg-teal-500 text-slate-950'
                    : 'bg-slate-50 dark:bg-[#0D0B1A] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Activity className="h-4 w-4 text-teal-400" /> Platform Capability Check
              </span>
              <button
                type="button"
                onClick={checkHealth}
                className="rounded-lg border border-slate-300 dark:border-white/15 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Run Check
              </button>
            </div>
            {healthStatus && (
              <div className="rounded-xl bg-slate-50 dark:bg-[#0D0B1A] p-3 text-xs font-mono space-y-1 border border-slate-200 dark:border-white/10">
                <div>Server: {healthStatus.status}</div>
                <div>Firebase Auth: {healthStatus.firebaseAuthConfigured ? 'Configured' : 'Missing'}</div>
                <div>Supabase DB URL/Anon: {healthStatus.supabaseConfigured ? 'Configured' : 'Missing'}</div>
                <div>Supabase Server Key: {healthStatus.supabaseServerReady ? 'Ready' : 'Add SUPABASE_SERVICE_ROLE_KEY'}</div>
                <div>Gemini API Key: {healthStatus.geminiConfigured ? 'Configured' : 'Not configured'}</div>
                <div>Maps API Key: {healthStatus.mapsConfigured ? 'Configured' : 'Fallback schematic'}</div>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2">
            <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-teal-400" /> Security Audit Log
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-[#0D0B1A] px-3 py-2 text-[11px] font-mono border border-slate-200 dark:border-white/10"
                >
                  <span className="text-slate-700 dark:text-slate-200">
                    [{log.actorRole}] {log.action} → {log.target}
                  </span>
                  <span className={log.outcome === 'allowed' ? 'text-emerald-500' : 'text-rose-500'}>
                    {log.outcome}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
