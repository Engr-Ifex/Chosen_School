import { useEffect, useState } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { useAdminSession } from '../../components/admin/SessionGate';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { fetchAdminSettings, updateSettings, type AdminSettings as Settings } from '../../lib/admin-api';
import { formatInstant } from '../../lib/dates';

/**
 * Settings — FR-034, FR-035, API_SPEC §4.10, DATA_MODEL §12.
 *
 * Contact details and social links appear on the public site only after
 * saving, and only the ones filled in: leave a field empty until the school
 * confirms it. The academic session here is the one new admission
 * applications are filed under (closes ARCHITECTURE §15 Q17).
 */

const PLATFORMS = [
  { value: 'facebook', label: 'Facebook' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'x', label: 'X (Twitter)' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'linkedin', label: 'LinkedIn' },
];

type School = Settings['school'];

export default function AdminSettings() {
  const session = useAdminSession();
  const [school, setSchool] = useState<Record<keyof School, string> | null>(null);
  const [social, setSocial] = useState<Array<{ platform: string; url: string }>>([]);
  const [sessions, setSessions] = useState('');
  const [currentSession, setCurrentSession] = useState('');
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  function apply(settings: Settings) {
    setSchool({
      name: settings.school.name,
      shortName: settings.school.shortName ?? '',
      address: settings.school.address ?? '',
      phone: settings.school.phone ?? '',
      email: settings.school.email ?? '',
      whatsapp: settings.school.whatsapp ?? '',
      mapUrl: settings.school.mapUrl ?? '',
    });
    setSocial(settings.social);
    setSessions(settings.placement.academicSessions.join('\n'));
    setCurrentSession(settings.placement.currentSession);
    setUpdatedAt(settings.updatedAt);
  }

  useEffect(() => {
    void fetchAdminSettings().then((result) => {
      if (result.ok) apply(result.data);
      else setNotice({ tone: 'danger', text: result.message });
    });
  }, []);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!session || !school) return;
    setBusy(true);
    setNotice(null);
    setErrors({});
    const sessionList = sessions
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const result = await updateSettings(
      {
        school: {
          name: school.name.trim(),
          shortName: school.shortName.trim() || null,
          address: school.address.trim() || null,
          phone: school.phone.trim() || null,
          email: school.email.trim() || null,
          whatsapp: school.whatsapp.trim() || null,
          mapUrl: school.mapUrl.trim() || null,
        },
        social: social.filter((entry) => entry.url.trim()).map((entry) => ({ platform: entry.platform, url: entry.url.trim() })),
        placement: { academicSessions: sessionList, currentSession },
      },
      session.csrfToken,
    );
    setBusy(false);
    if (result.ok) {
      apply(result.data);
      setNotice({ tone: 'success', text: 'Saved. The public site shows the new details.' });
    } else {
      setErrors(result.fields ?? {});
      setNotice({ tone: 'danger', text: result.message });
    }
  }

  const set = (key: keyof School) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setSchool((current) => (current ? { ...current, [key]: event.target.value } : current));

  const sessionOptions = sessions
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((value) => ({ value, label: value }));

  return (
    <AdminLayout>
      <div className="max-w-3xl py-8">
        <h1 className="text-2xl font-semibold text-brand-dark">Settings</h1>
        <p className="mt-1 text-sm text-muted">
          Fill in only details the school has confirmed. Empty fields are left off the website.
          {updatedAt && <> Last saved {formatInstant(updatedAt)}.</>}
        </p>

        <div aria-live="polite">
          {notice && (
            <p role={notice.tone === 'danger' ? 'alert' : 'status'} className={'mt-4 text-sm font-medium ' + (notice.tone === 'danger' ? 'text-danger' : 'text-success')}>
              {notice.text}
            </p>
          )}
        </div>

        {school && (
          <form onSubmit={save} noValidate className="mt-6 space-y-8">
            <section aria-labelledby="contact-heading" className="space-y-4">
              <h2 id="contact-heading" className="text-lg font-semibold text-brand-dark">
                Contact details
              </h2>
              <Field id="s-name" label="School name" maxLength={160} value={school.name} error={errors['school.name']} onChange={set('name')} />
              <Textarea id="s-address" label="Address" rows={3} maxLength={300} value={school.address} error={errors['school.address']} onChange={set('address')} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="s-phone" label="Phone" maxLength={30} value={school.phone} error={errors['school.phone']} onChange={set('phone')} />
                <Field id="s-email" type="email" label="Email" maxLength={254} value={school.email} error={errors['school.email']} onChange={set('email')} />
              </div>
              <Field
                id="s-whatsapp"
                label="WhatsApp number"
                hint="With the country code, e.g. 234 803 123 4567. Visitors get a button that opens a chat; nothing is sent automatically."
                maxLength={20}
                value={school.whatsapp}
                error={errors['school.whatsapp']}
                onChange={set('whatsapp')}
              />
              <Field id="s-map" label="Map link" hint="An https:// link, e.g. from Google Maps “Share”." maxLength={500} value={school.mapUrl} error={errors['school.mapUrl']} onChange={set('mapUrl')} />
            </section>

            <section aria-labelledby="social-heading" className="space-y-3">
              <h2 id="social-heading" className="text-lg font-semibold text-brand-dark">
                Official social accounts
              </h2>
              {social.length === 0 && <p className="text-sm text-muted">None added.</p>}
              {social.map((entry, index) => (
                <div key={index} className="grid gap-2 sm:grid-cols-[160px_1fr_auto] sm:items-end">
                  <Select
                    id={`social-platform-${index}`}
                    label="Platform"
                    options={PLATFORMS}
                    value={entry.platform}
                    onChange={(event) => setSocial(social.map((item, i) => (i === index ? { ...item, platform: event.target.value } : item)))}
                  />
                  <Field
                    id={`social-url-${index}`}
                    label="Link (https://)"
                    value={entry.url}
                    error={errors[`social.${index}.url`]}
                    onChange={(event) => setSocial(social.map((item, i) => (i === index ? { ...item, url: event.target.value } : item)))}
                  />
                  <Button type="button" size="sm" variant="ghost" onClick={() => setSocial(social.filter((_, i) => i !== index))}>
                    Remove
                  </Button>
                </div>
              ))}
              {social.length < 10 && (
                <Button type="button" size="sm" variant="secondary" onClick={() => setSocial([...social, { platform: 'facebook', url: '' }])}>
                  Add a social account
                </Button>
              )}
            </section>

            <section aria-labelledby="session-heading" className="space-y-4">
              <h2 id="session-heading" className="text-lg font-semibold text-brand-dark">
                Admissions
              </h2>
              <Textarea
                id="s-sessions"
                label="Academic sessions (one per line)"
                hint="Format 2026/2027."
                rows={3}
                value={sessions}
                error={errors['placement.academicSessions']}
                onChange={(event) => setSessions(event.target.value)}
              />
              <Select
                id="s-current"
                label="Session new applications are filed under"
                options={sessionOptions}
                value={currentSession}
                error={errors['placement.currentSession']}
                onChange={(event) => setCurrentSession(event.target.value)}
              />
            </section>

            <Button type="submit" disabled={busy}>
              {busy ? 'Saving…' : 'Save settings'}
            </Button>
          </form>
        )}
      </div>
    </AdminLayout>
  );
}
