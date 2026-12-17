import { Check, Lock, Pencil, Smile, Target, Timer, Trash2, Upload } from 'lucide-react';
import { type ChangeEvent, useEffect, useState } from 'react';
import { AppAlert } from '@/components/AppAlert';
import { FormRow, MainContent, Page, PageLoading, Subtitle } from '@/components/layout';
import { Button } from '@/components/ui/button';
import { Input as FileInput } from '@/components/ui/input';
import { currentLang, useI18n } from '@/i18n';
import { invalidateAvatarCache } from '@/lib/avatars';
import { cn } from '@/lib/utils';
import AdminNav from '../../components/AdminNav';
import { Input, IntegerInput } from '../../components/Input';
import { useAuth } from '../../context/AuthContext';
import { useDialog } from '../../context/DialogContext';
import { useAuthFetch } from '../../hooks/useAuthFetch';
import type { AppConfig } from '../../types';
import { SettingsFieldGroup, SettingsSection, SettingsToggle } from './components/SettingsSection';

const NAV_SECTIONS = [
  { id: 'branding', label: 'Branding', icon: Pencil },
  { id: 'gameplay', label: 'Gameplay', icon: Timer },
  { id: 'scoring', label: 'Scoring', icon: Target },
  { id: 'avatars', label: 'Avatars', icon: Smile },
  { id: 'security', label: 'Security', icon: Lock },
] as const; // labels translated at render time

function computeSpeedBonus(position: number, totalPlayers: number, max: number, min: number) {
  if (totalPlayers <= 1) return max;
  return Math.max(Math.round(max - (max - min) * (position / (totalPlayers - 1))), min);
}

function ordinal(n: number): string {
  if (currentLang() !== 'en') return `${n}e`; // Dutch: 1e, 2e
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function SpeedBonusPreview({ max, min }: { max: number; min: number }) {
  const { t } = useI18n();
  const examples = [5, 10, 20];
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-4 mt-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
        {t('Speed bonus preview')}
      </p>
      <div className="flex flex-wrap gap-4 text-sm">
        {examples.map((n) => (
          <div key={n} className="flex flex-col gap-0.5">
            <strong>{t('{n} players', { n })}</strong>
            {Array.from({ length: Math.min(n, 5) }, (_, i) => {
              const bonus = computeSpeedBonus(i, n, max, min);
              return (
                // biome-ignore lint/suspicious/noArrayIndexKey: stable list based on player count
                <span key={i}>
                  {ordinal(i + 1)} = {bonus}
                  {i < Math.min(n, 5) - 1 ? ', ' : ''}
                </span>
              );
            })}
            {n > 5 && (
              <span className="text-muted-foreground">
                {' '}
                … {ordinal(n)} = {computeSpeedBonus(n - 1, n, max, min)}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function BrandingPreview({ appName, appSubtitle }: { appName: string; appSubtitle: string }) {
  const { t } = useI18n();
  const name = appName.trim();
  const logo = name ? t('{name} by ⚡ Quizz', { name }) : '⚡ Quizz';

  return (
    <div className="rounded-lg border border-border bg-muted/30 p-4 mt-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
        {t('Join screen preview')}
      </p>
      <div className="py-4 text-center">
        <div className="text-xl font-extrabold bg-gradient-to-br from-brand-strong to-brand bg-clip-text text-transparent">
          {logo}
        </div>
        {appSubtitle.trim() && (
          <p className="text-sm font-medium text-foreground mt-2">{appSubtitle.trim()}</p>
        )}
      </div>
    </div>
  );
}

export default function Settings() {
  const { t, tn } = useI18n();
  const { isSuperAdmin, logout } = useAuth();
  const { alert, confirm } = useDialog();
  const api = useAuthFetch();
  const [cfg, setCfg] = useState<Partial<AppConfig> | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [adminUsername, setAdminUsername] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [uploadingAvatars, setUploadingAvatars] = useState(false);
  const [avatarUploadMessage, setAvatarUploadMessage] = useState<string | null>(null);
  const [availableAvatars, setAvailableAvatars] = useState<string[] | null>(null);
  const [avatarsError, setAvatarsError] = useState<string | null>(null);
  const [deletingAvatar, setDeletingAvatar] = useState<string | null>(null);
  const [dbAdmins, setDbAdmins] = useState<
    { id: number; username: string; created_at: string; last_password_change: string | null }[]
  >([]);
  const [resetPasswords, setResetPasswords] = useState<Record<number, string>>({});
  const [resettingId, setResettingId] = useState<number | null>(null);

  useEffect(() => {
    api.get<AppConfig>('/api/admin/config').then(({ ok, data }) => {
      if (ok && data) setCfg(data);
    });

    api.get<{ username?: string }>('/api/admin/me').then(({ ok, data }) => {
      if (ok && data?.username) setAdminUsername(data.username);
    });

    fetch('/api/avatars')
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load avatars');
        return r.json();
      })
      .then((urls: string[]) => {
        setAvailableAvatars(urls);
        setAvatarsError(null);
      })
      .catch(() => {
        setAvailableAvatars([]);
        setAvatarsError('Could not load current avatars.');
      });

    if (isSuperAdmin) {
      api
        .get<{ admins?: typeof dbAdmins }>('/api/admin/admins')
        .then(({ ok, data }) => {
          if (ok && data?.admins) setDbAdmins(data.admins);
        })
        .catch(() => {});
    }
  }, [api, isSuperAdmin]);

  async function changePassword() {
    if (!currentPassword) {
      await alert({ message: t('Please enter your current password') });
      return;
    }
    if (!newPassword && !newUsername) {
      await alert({ message: t('Please enter a new password or username to change') });
      return;
    }

    setChangingPassword(true);
    try {
      const body: Record<string, string> = { currentPassword };
      if (newPassword) body.newPassword = newPassword;
      if (newUsername && newUsername !== adminUsername) body.newUsername = newUsername;

      const { ok, data } = await api.post<{ error?: string }>('/api/admin/change-password', body);

      if (!ok) {
        await alert({ message: t(data?.error || 'Failed to change password') });
        return;
      }

      await alert({
        title: t('Password changed'),
        message: t('Please log in again.'),
      });
      await logout();
      window.location.href = '/login';
    } catch (error) {
      console.error('Password change failed:', error);
      await alert({ message: t('Failed to change password') });
    } finally {
      setChangingPassword(false);
      setCurrentPassword('');
      setNewPassword('');
      setNewUsername('');
    }
  }

  async function save() {
    if (!cfg) return;
    setSaving(true);
    const { ok } = await api.put('/api/admin/config', { ...cfg });
    setSaving(false);
    if (!ok) {
      await alert({ message: t('Failed to save settings') });
      return;
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  async function handleAvatarBulkUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setAvatarUploadMessage(null);
    setUploadingAvatars(true);

    try {
      const toDataUrl = (file: File) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(new Error('Failed to read file'));
          reader.readAsDataURL(file);
        });

      const dataUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const url = await toDataUrl(files[i] as File);
        dataUrls.push(url);
      }

      const { ok, data: payload } = await api.post<{ error?: string; urls?: string[] }>(
        '/api/admin/avatars/bulk',
        { dataUrls },
      );

      if (!ok) {
        throw new Error(payload?.error || 'Upload failed');
      }

      const urls = Array.isArray(payload?.urls) ? payload.urls : [];
      const created = urls.length;

      if (urls.length > 0) {
        setAvailableAvatars((prev) => [...(prev ?? []), ...urls]);
      }

      setAvatarUploadMessage(
        created > 0
          ? tn(
              created,
              'Uploaded {count} new avatar. It will appear in the avatar picker.',
              'Uploaded {count} new avatars. They will appear in the avatar picker.',
            )
          : t('Upload completed, but no new avatars were created.'),
      );
    } catch (err) {
      console.error(err);
      setAvatarUploadMessage(
        t('Could not upload avatars. Please try again with valid image files.'),
      );
    } finally {
      setUploadingAvatars(false);
      e.target.value = '';
    }
  }

  async function handleDeleteAvatar(url: string) {
    const ok = await confirm({
      title: t('Delete avatar?'),
      message: t('Players who picked this avatar will keep it until they change it.'),
      confirmText: t('Delete'),
      variant: 'danger',
    });
    if (!ok) return;

    setDeletingAvatar(url);
    setAvatarUploadMessage(null);
    const { ok: deleted, data } = await api.delete<{ error?: string }>('/api/admin/avatars', {
      url,
    });
    setDeletingAvatar(null);

    if (!deleted) {
      setAvatarUploadMessage(t(data?.error ?? 'Could not delete avatar.'));
      return;
    }

    setAvailableAvatars((prev) => (prev ?? []).filter((u) => u !== url));
    invalidateAvatarCache();
    setAvatarUploadMessage(t('Avatar deleted.'));
  }

  function update<K extends keyof AppConfig>(key: K, value: AppConfig[K]) {
    setCfg((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  if (!cfg) {
    return <PageLoading nav={<AdminNav />} />;
  }

  const streakEnabled = cfg.streakBonusEnabled ?? true;

  return (
    <Page>
      <AdminNav />
      <MainContent>
        <header className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div>
            <h1>{t('Settings')}</h1>
            <Subtitle>{t('Configure branding, gameplay, scoring, and admin access')}</Subtitle>
          </div>
          <Button type="button" onClick={save} disabled={saving} size="lg">
            {saving ? (
              t('Saving…')
            ) : saved ? (
              <span className="flex items-center gap-1.5">
                <Check className="size-4" /> {t('Saved!')}
              </span>
            ) : (
              t('Save changes')
            )}
          </Button>
        </header>

        {saved && <AppAlert variant="success">{t('Settings saved successfully.')}</AppAlert>}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[200px_1fr]">
          <nav
            className="flex gap-1 overflow-x-auto lg:sticky lg:top-20 lg:flex-col lg:self-start"
            aria-label={t('Settings sections')}
          >
            {NAV_SECTIONS.map(({ id, label, icon: Icon }) => (
              <a
                key={id}
                href={`#${id}`}
                className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <Icon className="size-4" aria-hidden />
                {t(label)}
              </a>
            ))}
          </nav>

          <div className="flex min-w-0 flex-col gap-6">
            <SettingsSection
              id="branding"
              icon={Pencil}
              title={t('Branding')}
              description={t('Customise how the app appears on the player join screen.')}
            >
              <Input
                label={t('Organisation / event name')}
                placeholder={t('e.g. Scaleway (leave blank for default)')}
                value={cfg.appName ?? ''}
                onChange={(e) => update('appName', e.target.value)}
                hint={t('Shown as "Your Name by ⚡ Quizz" — leave blank to show just ⚡ Quizz')}
              />
              <Input
                label={t('Join page subtitle')}
                placeholder={t('e.g. Quizz of the day — Cloud Edition')}
                value={cfg.appSubtitle ?? ''}
                onChange={(e) => update('appSubtitle', e.target.value)}
                noMargin
                hint={t('Displayed below the logo on the join screen. Leave blank to hide.')}
              />
              <BrandingPreview appName={cfg.appName ?? ''} appSubtitle={cfg.appSubtitle ?? ''} />
              <Input
                label={t('Public URL')}
                placeholder={t('e.g. https://quiz.example.com')}
                value={cfg.publicUrl ?? ''}
                onChange={(e) => update('publicUrl', e.target.value)}
                noMargin
                hint={t(
                  'Address phones use for join links and QR codes. Leave blank to use the host’s browser address.',
                )}
              />
            </SettingsSection>

            <SettingsSection
              id="gameplay"
              icon={Timer}
              title={t('Gameplay')}
              description={t('Default timing and session limits for new games.')}
            >
              <FormRow>
                <IntegerInput
                  label={t('Question time (seconds)')}
                  min={5}
                  max={120}
                  value={cfg.questionTimeSec ?? 20}
                  onValueChange={(value) => update('questionTimeSec', value)}
                />
                <IntegerInput
                  label={t('Reading time (seconds)')}
                  min={0}
                  max={30}
                  value={cfg.questionReadSec ?? 5}
                  onValueChange={(value) => update('questionReadSec', value)}
                  hint={t('Question shown alone before the choices and timer appear. 0 = off.')}
                />
                <IntegerInput
                  label={t('Max players per session')}
                  min={2}
                  max={500}
                  value={cfg.maxPlayersPerSession ?? 50}
                  onValueChange={(value) => update('maxPlayersPerSession', value)}
                />
              </FormRow>

              <SettingsFieldGroup
                title={t('Results screen')}
                description={t(
                  'How long to show results before auto-advancing. Set to 0 for manual-only (admin clicks Next).',
                )}
              >
                <IntegerInput
                  id="results-auto-advance-sec"
                  label={t('Duration (seconds)')}
                  min={0}
                  max={60}
                  value={cfg.resultsAutoAdvanceSec ?? 5}
                  onValueChange={(value) => update('resultsAutoAdvanceSec', value)}
                  noMargin
                />
              </SettingsFieldGroup>
            </SettingsSection>

            <SettingsSection
              id="scoring"
              icon={Target}
              title={t('Scoring')}
              description={t('Points awarded for correct answers, speed, and streaks.')}
            >
              <SettingsFieldGroup title={t('Base score')}>
                <IntegerInput
                  label={t('Default base score per question')}
                  min={0}
                  step={50}
                  value={cfg.defaultBaseScore ?? 500}
                  onValueChange={(value) => update('defaultBaseScore', value)}
                  noMargin
                />
              </SettingsFieldGroup>

              <SettingsFieldGroup
                title={t('Speed bonus')}
                description={t(
                  'Extra points for correct answers based on answer order. 1st correct gets max, last gets min.',
                )}
              >
                <FormRow>
                  <IntegerInput
                    label={t('Max bonus (1st correct)')}
                    min={0}
                    step={10}
                    value={cfg.speedBonusMax ?? 200}
                    onValueChange={(value) => update('speedBonusMax', value)}
                    noMargin
                  />
                  <IntegerInput
                    label={t('Min bonus (last correct)')}
                    min={0}
                    step={5}
                    value={cfg.speedBonusMin ?? 10}
                    onValueChange={(value) => update('speedBonusMin', value)}
                    noMargin
                  />
                </FormRow>
                <SpeedBonusPreview max={cfg.speedBonusMax ?? 200} min={cfg.speedBonusMin ?? 10} />
              </SettingsFieldGroup>

              <SettingsFieldGroup
                title={t('Streak bonus')}
                description={t('Reward players who answer correctly multiple times in a row.')}
              >
                <SettingsToggle
                  id="streakEnabled"
                  label={t('Enable streak bonus')}
                  description={t('Adds bonus points on consecutive correct answers')}
                  checked={streakEnabled}
                  onChange={(checked) => update('streakBonusEnabled', checked)}
                />
                <FormRow>
                  <IntegerInput
                    label={t('Streak starts at')}
                    min={2}
                    max={10}
                    value={cfg.streakMinimum ?? 2}
                    onValueChange={(value) => update('streakMinimum', value)}
                    disabled={!streakEnabled}
                    hint={t('Minimum consecutive correct answers before bonus kicks in')}
                  />
                  <IntegerInput
                    label={t('Bonus per streak level')}
                    min={0}
                    step={10}
                    value={cfg.streakBonusBase ?? 50}
                    onValueChange={(value) => update('streakBonusBase', value)}
                    disabled={!streakEnabled}
                    hint={t('e.g. 50 → 3-streak: +50, 4-streak: +100…')}
                    noMargin
                  />
                </FormRow>
              </SettingsFieldGroup>
            </SettingsSection>

            <SettingsSection
              id="avatars"
              icon={Smile}
              title={t('Avatar library')}
              description={t('Upload emoji-style images for players to pick as avatars.')}
            >
              <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/20 p-8 transition hover:border-brand/50 hover:bg-muted/40">
                <FileInput
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleAvatarBulkUpload}
                  disabled={uploadingAvatars}
                  className="hidden"
                />
                <Upload className="size-10 text-muted-foreground" aria-hidden />
                <span className="font-semibold">
                  {uploadingAvatars ? t('Uploading…') : t('Click to upload avatars')}
                </span>
                <span className="text-center text-xs text-muted-foreground">
                  {t('PNG, JPG, GIF, SVG, or WebP — square images around 128×128 work best')}
                </span>
              </label>

              {avatarUploadMessage && (
                <AppAlert variant="info" className="mt-4">
                  {avatarUploadMessage}
                </AppAlert>
              )}

              <SettingsFieldGroup title={t('Available avatars')}>
                {availableAvatars === null && !avatarsError && (
                  <p className="text-sm text-muted-foreground">{t('Loading current avatars…')}</p>
                )}
                {avatarsError && <p className="text-sm text-muted-foreground">{t(avatarsError)}</p>}
                {availableAvatars && availableAvatars.length === 0 && !avatarsError && (
                  <p className="text-sm text-muted-foreground">
                    {t('No avatars yet. Upload some above to populate the library.')}
                  </p>
                )}
                {availableAvatars && availableAvatars.length > 0 && (
                  <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
                    {availableAvatars.map((url) => (
                      <div
                        key={url}
                        className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-muted"
                      >
                        <img src={url} alt="" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          aria-label={t('Delete avatar')}
                          disabled={deletingAvatar === url}
                          onClick={() => handleDeleteAvatar(url)}
                          className={cn(
                            'absolute right-1 top-1 flex size-7 items-center justify-center rounded-md border border-border bg-background/90 text-muted-foreground opacity-0 shadow-sm transition hover:bg-destructive hover:text-destructive-foreground group-hover:opacity-100 focus-visible:opacity-100',
                            deletingAvatar === url && 'opacity-100',
                          )}
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </SettingsFieldGroup>
            </SettingsSection>

            <SettingsSection
              id="security"
              icon={Lock}
              title={t('Security')}
              description={
                isSuperAdmin
                  ? t('Manage database admin accounts.')
                  : t('Update your admin username and password.')
              }
            >
              {isSuperAdmin ? (
                <>
                  <AppAlert variant="warn" className="mb-4">
                    {t('You are logged in as super admin. Your password is managed via the')}{' '}
                    <code>ADMIN_PASSWORD</code> {t('environment variable.')}
                  </AppAlert>

                  {dbAdmins.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      {t('No database admins found.')}
                    </p>
                  ) : (
                    <div className="flex flex-col gap-4">
                      {dbAdmins.map((admin) => (
                        <div
                          key={admin.id}
                          className="grid grid-cols-1 items-end gap-3 rounded-lg border border-border bg-muted/20 p-4 sm:grid-cols-[1fr_1fr_auto]"
                        >
                          <div className="pb-2 font-semibold text-sm sm:pb-0">{admin.username}</div>
                          <Input
                            label={t('New password')}
                            type="password"
                            autoComplete="new-password"
                            placeholder={t('Enter new password')}
                            value={resetPasswords[admin.id] || ''}
                            onChange={(e) =>
                              setResetPasswords((prev) => ({
                                ...prev,
                                [admin.id]: e.target.value,
                              }))
                            }
                            noMargin
                          />
                          <Button
                            type="button"
                            size="sm"
                            disabled={resettingId === admin.id || !resetPasswords[admin.id]}
                            onClick={async () => {
                              setResettingId(admin.id);
                              try {
                                const { ok, data: err } = await api.post<{ error?: string }>(
                                  `/api/admin/admins/${admin.id}/reset-password`,
                                  { newPassword: resetPasswords[admin.id] },
                                );
                                if (ok) {
                                  await alert({
                                    message: t('Password reset for {name}', {
                                      name: admin.username,
                                    }),
                                  });
                                  setResetPasswords((prev) => ({ ...prev, [admin.id]: '' }));
                                } else {
                                  await alert({ message: t(err?.error || 'Reset failed') });
                                }
                              } catch {
                                await alert({ message: t('Reset failed') });
                              } finally {
                                setResettingId(null);
                              }
                            }}
                          >
                            {resettingId === admin.id ? t('Resetting…') : t('Reset')}
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="mb-4 rounded-lg border border-border bg-muted/30 p-4">
                    <p className="mb-1 text-xs text-muted-foreground">{t('Current username')}</p>
                    <p className="text-lg font-semibold">{adminUsername || '…'}</p>
                  </div>

                  <Input
                    label={t('Current password')}
                    type="password"
                    autoComplete="off"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder={t('Required to make changes')}
                  />
                  <Input
                    label={t('New username')}
                    autoComplete="off"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder={adminUsername || 'admin'}
                    hint={t('Leave blank to keep current username')}
                  />
                  <Input
                    label={t('New password')}
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t('Leave blank to keep current password')}
                    noMargin
                  />

                  <Button
                    type="button"
                    onClick={changePassword}
                    disabled={changingPassword}
                    className="mt-4"
                  >
                    {changingPassword ? t('Updating…') : t('Update credentials')}
                  </Button>

                  <AppAlert variant="warn" className="mt-4">
                    {t(
                      'After changing credentials, you’ll be logged out and need to sign in again.',
                    )}
                  </AppAlert>
                </>
              )}
            </SettingsSection>
          </div>
        </div>
      </MainContent>
    </Page>
  );
}
