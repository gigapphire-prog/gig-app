import { useEffect, useState } from 'react';
import { CheckCircle2, FileCheck2, Loader2, PenLine } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import { AGREEMENT_VERSION, documentsFor, documentBody, hashText } from '@/lib/agreements';
import { formatDate } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));

export default function Agreements() {
  const { user } = useAuth();
  const [role, setRole] = useState('customer');
  const [settings, setSettings] = useState({});
  const [signed, setSigned] = useState({});
  const [names, setNames] = useState({});
  const [agreed, setAgreed] = useState({});
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const [profiles, acceptances, settingsList] = await Promise.all([
      base44.entities.WorkerProfile.filter({ user_id: user.id }).catch(() => []),
      base44.entities.AgreementAcceptance.filter({ user_id: user.id }, { sort: '-accepted_at', limit: 100 }).catch(() => []),
      base44.entities.PlatformSettings.list('-created_date', 1).catch(() => []),
    ]);
    setRole(arr(profiles).length ? 'worker' : 'customer');
    const map = {};
    arr(acceptances).forEach((a) => {
      if (a.signature_name && (!map[a.agreement_type] || new Date(a.signed_at || a.accepted_at) > new Date(map[a.agreement_type].signed_at || map[a.agreement_type].accepted_at))) {
        map[a.agreement_type] = a;
      }
    });
    setSigned(map);
    setSettings(arr(settingsList)[0] || {});
    setLoading(false);
  };

  useEffect(() => { if (user) load(); }, [user]);

  const sign = async (doc) => {
    const signature = (names[doc.type] || '').trim();
    if (signature.length < 3) {
      setError('Type your full name as your electronic signature');
      return;
    }
    if (!agreed[doc.type]) {
      setError('Confirm that you have read and agree before signing');
      return;
    }
    setBusy(doc.type);
    setError('');
    setMessage('');
    try {
      const body = documentBody(doc, settings);
      await base44.entities.AgreementAcceptance.create({
        user_id: user.id,
        user_email: user.email,
        user_name: user.full_name || user.email,
        role,
        agreement_type: doc.type,
        version: AGREEMENT_VERSION,
        accepted_at: new Date().toISOString(),
        signed_at: new Date().toISOString(),
        signature_name: signature,
        document_hash: hashText(body.join('\n')),
        policy_snapshot: body.join('\n\n'),
      });
      setMessage(`"${doc.title}" signed. A copy is stored on your account.`);
      setNames({ ...names, [doc.type]: '' });
      setAgreed({ ...agreed, [doc.type]: false });
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  if (loading) return <div className="h-64 animate-pulse rounded-xl bg-white" />;

  const docs = documentsFor(role);
  const outstanding = docs.filter((doc) => !signed[doc.type]).length;

  return (
    <div>
      <PageHead
        eyebrow="Agreements"
        title="Waivers and agreements"
        subtitle="Review and sign each document that applies to you. Signatures record your name, the document version and a timestamp, and are kept on your account."
      />

      {(message || error) && (
        <div className="mb-4 space-y-2">
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
        </div>
      )}

      {outstanding > 0 && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-[12.5px] font-semibold text-amber-900">{outstanding} document{outstanding === 1 ? '' : 's'} still need your signature</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-amber-800">Bookings and applications are blocked until the required agreements are signed.</p>
        </div>
      )}

      <div className="space-y-4">
        {docs.map((doc) => {
          const record = signed[doc.type];
          const body = documentBody(doc, settings);
          return (
            <section key={doc.type} className="rounded-xl border border-black/10 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><FileCheck2 className="h-4 w-4 text-brand-orange" /> {doc.title}</p>
                  <p className="mt-1 text-[11.5px] text-brand-ink/50">{doc.summary}</p>
                </div>
                {record ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10.5px] font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" /> Signed
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10.5px] font-semibold text-amber-700">Signature required</span>
                )}
              </div>

              <div className="mt-3 space-y-2 rounded-lg bg-brand-mist/50 p-3 text-[11.5px] leading-relaxed text-brand-ink/70">
                {body.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
              </div>

              {record ? (
                <p className="mt-3 text-[10.5px] text-brand-ink/45">
                  Signed by {record.signature_name} on {formatDate(record.signed_at || record.accepted_at)} · version {record.version || AGREEMENT_VERSION}
                  {record.document_hash ? ` · ${record.document_hash}` : ''}
                </p>
              ) : (
                <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
                  <div>
                    <label className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-ink/45">Type your full name to sign</label>
                    <input
                      value={names[doc.type] || ''}
                      onChange={(e) => setNames({ ...names, [doc.type]: e.target.value })}
                      placeholder={user.full_name || 'Full name'}
                      className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange"
                    />
                    <label className="mt-2 flex items-start gap-2 text-[11px] text-brand-ink/60">
                      <input type="checkbox" checked={Boolean(agreed[doc.type])} onChange={(e) => setAgreed({ ...agreed, [doc.type]: e.target.checked })} className="mt-0.5" />
                      I have read this document and agree to it. I understand this is an electronic signature.
                    </label>
                  </div>
                  <button
                    onClick={() => sign(doc)}
                    disabled={busy === doc.type}
                    className="h-10 self-end rounded-full bg-brand-black px-4 text-[11.5px] font-semibold text-white disabled:opacity-60"
                  >
                    {busy === doc.type ? <Loader2 className="mx-auto h-3.5 w-3.5 animate-spin" /> : <span className="inline-flex items-center gap-1"><PenLine className="h-3 w-3" /> Sign</span>}
                  </button>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}