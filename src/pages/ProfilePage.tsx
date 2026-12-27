import { useRef, useState } from 'react';
import { AtSign, Camera, CheckCircle2, MailWarning, Save } from 'lucide-react';
import type { UserProfile } from '../types/sheetcraft';
import { claimUsername, normalizeHandle } from '../lib/firebase';

interface ProfilePageProps {
  user: UserProfile;
  emailVerified: boolean;
  onResendVerification: () => void;
  onSaveProfile: (next: UserProfile) => Promise<void>;
  onToast: (tone: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function ProfilePage({
  user,
  emailVerified,
  onResendVerification,
  onSaveProfile,
  onToast,
}: ProfilePageProps) {
  const [displayName, setDisplayName] = useState(user.displayName || '');
  const [username, setUsername] = useState(user.username || '');
  const [profession, setProfession] = useState(user.profession || '');
  const [organization, setOrganization] = useState(user.organization || '');
  const [location, setLocation] = useState(user.location || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [bio, setBio] = useState(user.bio || '');
  const [avatarDataUrl, setAvatarDataUrl] = useState(user.avatarDataUrl || '');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const initials = (displayName || 'U')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 160 * 1024) {
      onToast('error', 'Image too large', 'Please pick an avatar image under 160 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setAvatarDataUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let claimed = user.username;
      const cleaned = normalizeHandle(username);
      if (cleaned && cleaned !== user.username) {
        claimed = await claimUsername(user.uid, displayName.trim() || user.displayName, cleaned, user.username);
      }
      await onSaveProfile({
        ...user,
        displayName: displayName.trim() || user.displayName,
        username: claimed,
        profession: profession.trim(),
        organization: organization.trim(),
        location: location.trim(),
        phone: phone.trim(),
        bio: bio.trim(),
        avatarDataUrl,
      });
      onToast('success', 'Profile saved', 'Updated your SheetCraft account profile.');
    } catch (err: unknown) {
      onToast('error', 'Could not save profile', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[780px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="sc-type-title font-bold tracking-tight text-[var(--sc-text)]">Profile</h1>
        <p className="sc-type-body text-[var(--sc-text-muted)]">
          Manage your identity, unique sharing handle, and email verification status.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-6 space-y-6">
        <div className="flex flex-wrap items-center gap-4 pb-6 border-b border-[var(--sc-border)]">
          <div className="relative w-16 h-16 rounded-full bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] flex items-center justify-center sc-type-title font-bold overflow-hidden shrink-0">
            {avatarDataUrl ? (
              <img
                src={avatarDataUrl}
                alt={displayName}
                width={64}
                height={64}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            ) : (
              initials
            )}
          </div>
          <div className="flex-1 min-w-0 space-y-1">
            <div className="sc-type-body font-bold text-[var(--sc-text)] truncate">{displayName || 'Your name'}</div>
            <div className="sc-type-caption text-[var(--sc-text-muted)] truncate">{user.email}</div>
            <div className="inline-flex items-center gap-1 sc-type-caption font-medium">
              {emailVerified ? (
                <span className="text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Verified email
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onResendVerification}
                  className="text-amber-600 dark:text-amber-400 inline-flex items-center gap-1 underline cursor-pointer"
                >
                  <MailWarning className="w-4 h-4" /> Unverified (resend link)
                </button>
              )}
            </div>
          </div>
          <input ref={fileRef} type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="h-10 px-4 rounded-full border border-[var(--sc-border-strong)] sc-type-caption font-semibold text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] inline-flex items-center gap-2 cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            Upload avatar
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="block sc-type-caption font-semibold text-[var(--sc-text)]">Display name</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full h-10 px-4 rounded-xl border border-[var(--sc-border-strong)] bg-[var(--sc-bg)] sc-type-body font-sans text-[var(--sc-text)]"
            />
          </div>
          <div className="space-y-1">
            <label className="block sc-type-caption font-semibold text-[var(--sc-text)]">Unique @username</label>
            <div className="relative">
              <AtSign className="w-4 h-4 text-[var(--sc-text-subtle)] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(normalizeHandle(e.target.value))}
                className="w-full h-10 pl-10 pr-4 rounded-xl border border-[var(--sc-border-strong)] bg-[var(--sc-bg)] sc-type-body font-sans text-[var(--sc-text)]"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="block sc-type-caption font-semibold text-[var(--sc-text)]">Profession</label>
            <input
              type="text"
              value={profession}
              onChange={(e) => setProfession(e.target.value)}
              placeholder="Analyst, Designer, Student..."
              className="w-full h-10 px-4 rounded-xl border border-[var(--sc-border-strong)] bg-[var(--sc-bg)] sc-type-body font-sans text-[var(--sc-text)]"
            />
          </div>
          <div className="space-y-1">
            <label className="block sc-type-caption font-semibold text-[var(--sc-text)]">Organization</label>
            <input
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              className="w-full h-10 px-4 rounded-xl border border-[var(--sc-border-strong)] bg-[var(--sc-bg)] sc-type-body font-sans text-[var(--sc-text)]"
            />
          </div>
          <div className="space-y-1">
            <label className="block sc-type-caption font-semibold text-[var(--sc-text)]">Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full h-10 px-4 rounded-xl border border-[var(--sc-border-strong)] bg-[var(--sc-bg)] sc-type-body font-sans text-[var(--sc-text)]"
            />
          </div>
          <div className="space-y-1">
            <label className="block sc-type-caption font-semibold text-[var(--sc-text)]">Phone (private)</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-10 px-4 rounded-xl border border-[var(--sc-border-strong)] bg-[var(--sc-bg)] sc-type-body font-sans text-[var(--sc-text)]"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="block sc-type-caption font-semibold text-[var(--sc-text)]">Bio</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-xl border border-[var(--sc-border-strong)] bg-[var(--sc-bg)] px-4 py-2 sc-type-body font-sans text-[var(--sc-text)] resize-none"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="sc-type-caption text-[var(--sc-text-muted)]">
            Active plan: <strong className="text-[var(--sc-text)] capitalize">{user.plan}</strong>
          </span>
          <button
            type="submit"
            disabled={saving}
            className="h-10 px-6 rounded-full bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] sc-type-body font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
