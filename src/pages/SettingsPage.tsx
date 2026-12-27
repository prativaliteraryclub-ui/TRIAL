import { useMemo, useState } from 'react';
import {
  Bell,
  Download,
  HardDrive,
  LifeBuoy,
  Moon,
  Palette,
  RefreshCw,
  RotateCcw,
  Shield,
  Sun,
  Trash2,
  User,
} from 'lucide-react';
import type { DashboardPalette, DataDumpItem, ThemeMode, UserProfile, WorkbookProject } from '../types/sheetcraft';
import { getUserPlanFromCloud } from '../lib/firebase';
import { computeStorageBytes, formatStorageSize } from '../lib/activity';

interface SettingsPageProps {
  user: UserProfile;
  theme: ThemeMode;
  palette: DashboardPalette;
  projects: WorkbookProject[];
  dataDumps: DataDumpItem[];
  onThemeChange: (mode: ThemeMode) => void;
  onPaletteChange: (palette: DashboardPalette) => void;
  onCurrencyChange: (currency: string) => void;
  onResetPreferences: () => void;
  onOpenSupport: () => void;
  onOpenPrivacy: () => void;
  onOpenDeleteAccount: () => void;
  onOpenProfile: () => void;
  onToast: (tone: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

type SettingsTab = 'profile' | 'appearance' | 'notifications' | 'storage' | 'security';

const SETTINGS_TABS: { id: SettingsTab; label: string; icon: typeof User }[] = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'storage', label: 'Storage', icon: HardDrive },
  { id: 'security', label: 'Security', icon: Shield },
];

export function SettingsPage({
  user,
  theme,
  palette: _palette,
  projects,
  dataDumps,
  onThemeChange,
  onCurrencyChange,
  onResetPreferences,
  onOpenSupport,
  onOpenPrivacy,
  onOpenDeleteAccount,
  onOpenProfile,
  onToast,
}: SettingsPageProps) {
  const [tab, setTab] = useState<SettingsTab>('profile');
  const [restoring, setRestoring] = useState(false);

  const storageBytes = useMemo(() => computeStorageBytes(projects, dataDumps), [projects, dataDumps]);
  const quotaBytes = user.plan === 'premium' ? 100 * 1024 * 1024 : 10 * 1024 * 1024;
  const storagePct = Math.min(100, Math.round((storageBytes / quotaBytes) * 100));

  const initials = (user.displayName || 'U')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleRestore = async () => {
    setRestoring(true);
    try {
      const plan = await getUserPlanFromCloud(user.uid);
      onToast(
        'info',
        'Cloud plan checked',
        plan === 'premium' ? 'Active Premium plan confirmed.' : 'Account is currently on the Free USD plan.'
      );
    } finally {
      setRestoring(false);
    }
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      service: 'SheetCraft',
      owner: { displayName: user.displayName, username: user.username, plan: user.plan },
      projects,
      dataDumps,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sheetcraft-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast('success', 'Backup downloaded', 'Saved your spreadsheets and Data Bump snapshot.');
  };

  return (
    <div className="max-w-[920px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      <div>
        <h1 className="text-[24px] font-bold tracking-tight text-[#252422] dark:text-white">
          Settings
        </h1>
        <p className="text-[13px] text-[#77746F]">Manage your account and preferences.</p>
      </div>

      {/* 2-Column Settings Shell matching showcase #16 */}
      <div className="rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[360px]">
        <nav className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#E8E5DF] dark:border-[var(--sc-border)] bg-[#FAF9F6] dark:bg-[var(--sc-bg-subtle)] p-3 flex md:flex-col gap-1 overflow-x-auto">
          {SETTINGS_TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2.5 px-3 h-9 rounded-lg text-[13px] whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[var(--sc-surface)] border border-[#E8E5DF] dark:border-[var(--sc-border)] text-[#252422] dark:text-white font-semibold'
                    : 'text-[#66625D] dark:text-[var(--sc-text-muted)] hover:text-[#252422] dark:hover:text-white font-medium'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="md:col-span-8 p-6 space-y-5">
          {tab === 'profile' && (
            <div className="space-y-5">
              <h2 className="text-[15px] font-semibold text-[#252422] dark:text-white">
                Profile Settings
              </h2>
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-[#F2EDE6] dark:bg-white/10 text-[#252422] dark:text-white flex items-center justify-center text-[18px] font-bold overflow-hidden shrink-0">
                  {user.avatarDataUrl ? (
                    <img
                      src={user.avatarDataUrl}
                      alt={user.displayName}
                      width={48}
                      height={48}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    initials.slice(0, 1)
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-[#252422] dark:text-white truncate">
                    {user.displayName}
                  </p>
                  <p className="text-[12px] text-[#77746F] truncate">{user.email}</p>
                  {user.username && (
                    <p className="text-[12px] text-[#C65D38] font-mono">@{user.username}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
                <div className="p-3 rounded-lg bg-[#FAF9F6] dark:bg-[var(--sc-bg)] border border-[#E8E5DF] dark:border-[var(--sc-border)]">
                  <span className="text-[#77746F]">Profession</span>
                  <p className="mt-0.5 font-medium text-[#252422] dark:text-white">
                    {user.profession || 'Not set'}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-[#FAF9F6] dark:bg-[var(--sc-bg)] border border-[#E8E5DF] dark:border-[var(--sc-border)]">
                  <span className="text-[#77746F]">How you found us</span>
                  <p className="mt-0.5 font-medium text-[#252422] dark:text-white">
                    {user.referralSource || 'Not set'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenProfile}
                className="h-9 px-4 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] text-[12px] font-medium text-[#252422] dark:text-white hover:bg-[#FAF9F6] cursor-pointer"
              >
                Edit Profile & Photo
              </button>
            </div>
          )}

          {tab === 'appearance' && (
            <div className="space-y-5">
              <h2 className="text-[15px] font-semibold text-[#252422] dark:text-white">
                Appearance & Formatting
              </h2>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[13px] font-medium text-[#252422] dark:text-white">Color mode</div>
                  <div className="text-[12px] text-[#77746F]">Saved to local storage and your account</div>
                </div>
                <div className="inline-flex items-center p-1 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-[#FAF9F6] dark:bg-[var(--sc-bg)]">
                  <button
                    type="button"
                    onClick={() => onThemeChange('light')}
                    className={`h-8 px-3 rounded-md text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                      theme === 'light'
                        ? 'bg-white dark:bg-[var(--sc-surface)] text-[#252422] dark:text-white shadow-sm'
                        : 'text-[#77746F]'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" /> Light
                  </button>
                  <button
                    type="button"
                    onClick={() => onThemeChange('dark')}
                    className={`h-8 px-3 rounded-md text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                      theme === 'dark'
                        ? 'bg-white dark:bg-[var(--sc-surface)] text-[#252422] dark:text-white shadow-sm'
                        : 'text-[#77746F]'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" /> Dark
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E8E5DF] dark:border-[var(--sc-border)]">
                <div>
                  <div className="text-[13px] font-medium text-[#252422] dark:text-white">Default export currency</div>
                  <div className="text-[12px] text-[#77746F]">Used when exporting currency columns</div>
                </div>
                <select
                  value={user.defaultCurrency || 'USD'}
                  onChange={(e) => onCurrencyChange(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] text-[12px] font-medium text-[#252422] dark:text-white"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>

              <button
                type="button"
                onClick={onResetPreferences}
                className="h-9 px-3.5 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] text-[12px] font-medium text-[#252422] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset preferences
              </button>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="space-y-4">
              <h2 className="text-[15px] font-semibold text-[#252422] dark:text-white">
                Notifications
              </h2>
              <p className="text-[13px] text-[#77746F]">
                Workspace activity notifications appear inside the top-bar bell popover. Email digest delivery is not connected yet.
              </p>
              <button
                type="button"
                onClick={onOpenSupport}
                className="h-9 px-3.5 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] text-[12px] font-medium text-[#252422] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LifeBuoy className="w-3.5 h-3.5" />
                Contact Support
              </button>
            </div>
          )}

          {tab === 'storage' && (
            <div className="space-y-5">
              <h2 className="text-[15px] font-semibold text-[#252422] dark:text-white">
                Storage Usage
              </h2>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-medium text-[#252422] dark:text-white">
                    {formatStorageSize(storageBytes)} used
                  </span>
                  <span className="text-[#77746F]">
                    of {user.plan === 'premium' ? '100 MB' : '10 MB'} ({storagePct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#F2EDE6] dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#302A27] transition-all duration-300"
                    style={{ width: `${Math.max(storageBytes > 0 ? 4 : 0, storagePct)}%` }}
                  />
                </div>
                <p className="text-[12px] text-[#77746F]">
                  Calculated live from {projects.length} saved spreadsheets and {dataDumps.length} Data Bump items.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={restoring}
                  onClick={handleRestore}
                  className="h-9 px-3.5 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] text-[12px] font-medium text-[#252422] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${restoring ? 'animate-spin' : ''}`} />
                  {restoring ? 'Checking...' : 'Check cloud plan'}
                </button>
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="h-9 px-3.5 rounded-lg bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] text-[12px] font-medium inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export backup (.json)
                </button>
              </div>
            </div>
          )}

          {tab === 'security' && (
            <div className="space-y-4">
              <h2 className="text-[15px] font-semibold text-[#252422] dark:text-white">
                Security & Privacy
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onOpenPrivacy}
                  className="h-9 px-3.5 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] text-[12px] font-medium text-[#252422] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5" />
                  Privacy Policy
                </button>
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="h-9 px-3.5 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] text-[12px] font-medium text-[#252422] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LifeBuoy className="w-3.5 h-3.5" />
                  Support
                </button>
              </div>

              <div className="mt-6 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50/60 dark:bg-red-500/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-[13px] font-semibold text-red-700 dark:text-red-400">
                    Delete account
                  </h3>
                  <p className="text-[12px] text-[#77746F]">
                    Permanently remove your profile, @username, spreadsheets, and datasets.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenDeleteAccount}
                  className="h-9 px-4 rounded-lg bg-red-600 text-white text-[12px] font-semibold hover:bg-red-700 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
