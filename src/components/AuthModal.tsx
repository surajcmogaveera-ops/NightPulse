import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Database, ShieldCheck, X } from 'lucide-react';
import { GoogleSignInButton } from './GoogleSignInButton';

interface AuthModalProps {
  open: boolean;
  supabaseServerReady: boolean;
  loading: boolean;
  onClose: () => void;
  onFirebaseGoogleSignIn: (includeWorkspaceScopes: boolean) => Promise<void>;
}

export function AuthModal({
  open,
  supabaseServerReady,
  loading,
  onClose,
  onFirebaseGoogleSignIn,
}: AuthModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#17152F] p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-teal-400" />
                  Sign In to NightPulse
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Secured by <strong>Firebase Authentication</strong> with data stored in{' '}
                  <strong>Supabase PostgreSQL</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!supabaseServerReady && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200 flex gap-2">
                <Database className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Firebase sign-in is ready. To persist rows to Supabase PostgreSQL from the server, add{' '}
                  <code>SUPABASE_SERVICE_ROLE_KEY</code> in Settings → Secrets and run{' '}
                  <code>supabase/migrations/002_firebase_auth_supabase_schema.sql</code> in Supabase SQL Editor.
                </span>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex justify-center">
                <GoogleSignInButton
                  onClick={() => onFirebaseGoogleSignIn(false)}
                  loading={loading}
                  label="Sign in with Google (Firebase)"
                />
              </div>

              <button
                type="button"
                onClick={() => onFirebaseGoogleSignIn(true)}
                disabled={loading}
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0D0B1A] py-2.5 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-400 transition disabled:opacity-50"
              >
                Sign in + Connect Google Workspace (Calendar, Gmail, Contacts)
              </button>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed text-center">
              Your Firebase ID token is fetched on demand and never saved in browser storage. Workspace tokens remain strictly in memory.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
