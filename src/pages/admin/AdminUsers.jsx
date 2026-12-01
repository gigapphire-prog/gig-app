import { useEffect, useState } from 'react';
import { Search, Loader2, ShieldCheck, UserX, UserCheck } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import StatusBadge from '@/components/gig/StatusBadge';
import { formatDate } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const [u, w, c] = await Promise.all([
      base44.entities.User.list().catch(() => []),
      base44.entities.WorkerProfile.list('-created_date', 500).catch(() => []),
      base44.entities.CustomerProfile.list('-created_date', 500).catch(() => []),
    ]);
    setUsers(arr(u));
    setWorkers(arr(w));
    setCustomers(arr(c));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const workerFor = (userId) => workers.find((w) => w.user_id === userId);
  const customerFor = (userId) => customers.find((c) => c.user_id === userId);

  const setStatus = async (profileType, profileId, status) => {
    setBusy(profileId);
    setError('');
    setMessage('');
    try {
      const res = await base44.functions.invoke('adminOps', { action: 'set_status', profile_type: profileType, profile_id: profileId, status, reason: status === 'suspended' ? 'Suspended by administrator' : '' });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage(`Account ${status === 'suspended' ? 'suspended' : 'reactivated'}.`);
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  const setRole = async (userId, role) => {
    setBusy(userId);
    setError('');
    try {
      await base44.entities.User.update(userId, { role });
      await base44.functions.invoke('adminOps', { action: 'log', entry_action: 'change_role', target_type: 'User', target_id: userId, details: `role=${role}` });
      setMessage(`Role updated to ${role}.`);
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  const filtered = users.filter((u) => {
    const w = workerFor(u.id);
    const c = customerFor(u.id);
    const hay = `${u.full_name} ${u.email} ${w?.full_name} ${c?.full_name}`.toLowerCase();
    if (q && !hay.includes(q.toLowerCase())) return false;
    if (filter === 'workers') return Boolean(w) || u.account_type === 'worker';
    if (filter === 'customers') return !w && u.role !== 'admin';
    if (filter === 'admins') return u.role === 'admin';
    if (filter === 'suspended') return w?.account_status === 'suspended' || c?.account_status === 'suspended';
    return true;
  });

  return (
    <div>
      <PageHead eyebrow="User management" title="Users & accounts" subtitle="Search accounts, review verification, suspend or reactivate access and manage roles." />

      {(message || error) && (
        <div className="mb-4 space-y-2">
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-ink/30" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email" className="h-10 w-full rounded-lg border border-black/10 bg-white pl-9 pr-3 text-[12.5px] outline-none focus:border-brand-orange" />
        </div>
        {['all', 'customers', 'workers', 'admins', 'suspended'].map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`rounded-full px-3.5 py-2 text-[11.5px] font-semibold capitalize ${filter === f ? 'bg-brand-black text-white' : 'border border-black/10 bg-white text-brand-ink/60'}`}>{f}</button>
        ))}
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl bg-white" />
      ) : (
        <div className="overflow-hidden rounded-xl border border-black/10 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <thead>
                <tr className="border-b border-black/10 bg-brand-mist/50 text-[10.5px] uppercase tracking-wider text-brand-ink/45">
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Joined</th>
                  <th className="px-4 py-3 font-semibold">Verification</th>
                  <th className="px-4 py-3 font-semibold">Account</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => {
                  const w = workerFor(u.id);
                  const c = customerFor(u.id);
                  const profile = w || c;
                  const type = u.role === 'admin' ? 'Administrator' : w ? 'Worker' : 'Customer';
                  const status = profile?.account_status || 'active';
                  return (
                    <tr key={u.id} className="border-b border-black/5 text-[12.5px] last:border-0">
                      <td className="px-4 py-3">
                        <p className="font-semibold">{u.full_name || profile?.full_name || 'Unnamed'}</p>
                        <p className="text-[10.5px] text-brand-ink/45">{u.email}</p>
                        {profile?.phone && <p className="text-[10.5px] text-brand-ink/40">{profile.phone}</p>}
                      </td>
                      <td className="px-4 py-3 text-brand-ink/60">{type}</td>
                      <td className="px-4 py-3 text-brand-ink/50">{formatDate(u.created_date)}</td>
                      <td className="px-4 py-3">{w ? <StatusBadge status={w.verification_status} /> : <span className="text-brand-ink/30">—</span>}</td>
                      <td className="px-4 py-3"><StatusBadge status={status} /></td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {profile && (
                            <button
                              onClick={() => setStatus(w ? 'worker' : 'customer', profile.id, status === 'suspended' ? 'active' : 'suspended')}
                              disabled={busy === profile.id}
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold ${status === 'suspended' ? 'border-emerald-200 text-emerald-700' : 'border-red-200 text-red-600'} disabled:opacity-50`}
                            >
                              {busy === profile.id ? <Loader2 className="h-3 w-3 animate-spin" /> : status === 'suspended' ? <UserCheck className="h-3 w-3" /> : <UserX className="h-3 w-3" />}
                              {status === 'suspended' ? 'Reactivate' : 'Suspend'}
                            </button>
                          )}
                          {w && (
                            <a href="/admin/verifications" className="inline-flex items-center gap-1 rounded-full border border-black/10 px-2.5 py-1 text-[10.5px] font-semibold text-brand-ink/60">
                              <ShieldCheck className="h-3 w-3" /> Review
                            </a>
                          )}
                          {u.role !== 'admin' ? (
                            <button onClick={() => setRole(u.id, 'admin')} disabled={busy === u.id} className="rounded-full border border-black/10 px-2.5 py-1 text-[10.5px] font-semibold text-brand-ink/60">Make admin</button>
                          ) : (
                            <button onClick={() => setRole(u.id, 'user')} disabled={busy === u.id} className="rounded-full border border-black/10 px-2.5 py-1 text-[10.5px] font-semibold text-brand-ink/60">Remove admin</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-[12.5px] text-brand-ink/40">No accounts match that search.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <p className="mt-3 text-[11px] text-brand-ink/40">Role changes and account status changes are written to the administrative audit log.</p>
    </div>
  );
}