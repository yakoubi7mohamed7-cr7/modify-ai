import React, { useState } from 'react';
import { Bell, LogOut, Moon, Shield, Sun, User } from 'lucide-react';
import { UserProfile } from '../types';

interface SettingsPageProps {
  profile: UserProfile | null;
  isAuthenticated: boolean;
  theme: 'dark' | 'light';
  onToggleTheme: (next: 'dark' | 'light') => void;
  onSaveProfile: (updates: Partial<UserProfile>) => Promise<void>;
  onSignOut: () => Promise<void>;
  onRequireAuth: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  profile,
  isAuthenticated,
  theme,
  onToggleTheme,
  onSaveProfile,
  onSignOut,
  onRequireAuth,
}) => {
  const [username, setUsername] = useState(profile?.username || '');
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    profile?.notificationsEnabled ?? true
  );
  const [dailyReportTime, setDailyReportTime] = useState(
    profile?.dailyReportTime || '21:00'
  );
  const [privacySaveHistory, setPrivacySaveHistory] = useState(
    profile?.privacySaveHistory ?? true
  );
  const [privacyAllowPersonalization, setPrivacyAllowPersonalization] = useState(
    profile?.privacyAllowPersonalization ?? true
  );
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [pushStatus, setPushStatus] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  if (!isAuthenticated || !profile) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-12 text-center max-w-xl mx-auto my-12">
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Profile &amp; Preferences
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
          Sign in to customize your account details, daily notification schedule, theme,
          and privacy controls.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="mt-6 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(null);
    try {
      await onSaveProfile({
        username: username.trim() || profile.username,
        theme,
        notificationsEnabled,
        dailyReportTime,
        privacySaveHistory,
        privacyAllowPersonalization,
      });
      setSavedBanner('Settings saved to your account.');
      setTimeout(() => setSavedBanner(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  const requestPushPermission = async () => {
    if (typeof Notification === 'undefined') {
      setPushStatus('unsupported');
      return;
    }
    const perm = await Notification.requestPermission();
    setPushStatus(perm);
    if (perm === 'granted') {
      new Notification('MOODIFY AI Alerts Enabled', {
        body: 'You will receive browser alerts when your daily musical mood report is ready.',
      });
    }
  };

  return (
    <div className="max-w-3xl space-y-6 pb-12">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          User Profile &amp; Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Manage your profile, theme, scheduled daily report notifications, and privacy
        </p>
      </div>

      {savedBanner && (
        <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300">
          {savedBanner}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Account Information */}
        <section className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <User className="w-4 h-4 text-violet-500" />
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Account Information
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <img
              src={
                profile.avatarUrl ||
                '/src/assets/images/avatar_listener_default_1796586733925.jpg'
              }
              alt={profile.username}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-full object-cover border border-slate-200 dark:border-white/15"
            />
            <div>
              <p className="font-medium text-slate-900 dark:text-white">{profile.username}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{profile.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090812] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={profile.email}
                disabled
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.03] text-sm text-slate-500"
              />
            </div>
          </div>
        </section>

        {/* Appearance */}
        <section className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            {theme === 'dark' ? (
              <Moon className="w-4 h-4 text-violet-500" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500" />
            )}
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Theme Settings
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onToggleTheme('dark')}
              className={`px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 border transition-colors cursor-pointer ${
                theme === 'dark'
                  ? 'bg-violet-600 border-violet-600 text-white'
                  : 'border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark Mode (Default)</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleTheme('light')}
              className={`px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 border transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'bg-violet-600 border-violet-600 text-white'
                  : 'border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light Mode</span>
            </button>
          </div>
        </section>

        {/* Notifications */}
        <section className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-cyan-500" />
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Notification Preferences
            </h2>
          </div>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Daily AI Mood Report Notifications
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Automatically generate and notify you with an end-of-day musical listening summary
              </p>
            </div>
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={(e) => setNotificationsEnabled(e.target.checked)}
              className="w-4 h-4 accent-violet-600"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Scheduled Daily Report Time (UTC)
              </label>
              <input
                type="time"
                value={dailyReportTime}
                onChange={(e) => setDailyReportTime(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090812] text-xs font-mono"
              />
            </div>

            <button
              type="button"
              onClick={requestPushPermission}
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 hover:border-cyan-500 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              {pushStatus === 'granted'
                ? 'Browser Push Alerts Active'
                : pushStatus === 'unsupported'
                ? 'Browser Push Unsupported'
                : 'Enable Browser Push Alerts'}
            </button>
          </div>
        </section>

        {/* Privacy */}
        <section className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#110F1D] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-emerald-500" />
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Privacy Settings
            </h2>
          </div>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Save Listening History
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Record played songs and listening duration for your daily mood analytics
              </p>
            </div>
            <input
              type="checkbox"
              checked={privacySaveHistory}
              onChange={(e) => setPrivacySaveHistory(e.target.checked)}
              className="w-4 h-4 accent-violet-600"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Allow Mood-Based Recommendations
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Use your analyzed track characteristics to tailor song recommendations
              </p>
            </div>
            <input
              type="checkbox"
              checked={privacyAllowPersonalization}
              onChange={(e) => setPrivacyAllowPersonalization(e.target.checked)}
              className="w-4 h-4 accent-violet-600"
            />
          </label>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="px-4 py-2.5 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </form>
    </div>
  );
};
