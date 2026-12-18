import { useCallback, useEffect, useState } from 'react';
import { Loader2, CalendarCheck, RefreshCw, CheckCircle2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';

const CONNECTOR_ID = '6b2481fe203d8e3ca6296a22';

export default function GoogleCalendarCard() {
  const [state, setState] = useState({ loading: true, connected: false, synced: 0, upcoming: 0 });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const check = useCallback(async () => {
    try {
      const res = await base44.functions.invoke('calendarSync', { action: 'sync' });
      const data = res.data || {};
      setState({
        loading: false,
        connected: !!data.connected,
        synced: data.synced || 0,
        upcoming: data.upcoming || 0,
      });
    } catch {
      setState({ loading: false, connected: false, synced: 0, upcoming: 0 });
    }
  }, []);

  useEffect(() => { check(); }, [check]);

  const connect = async () => {
    setError('');
    const url = await base44.connectors.connectAppUser(CONNECTOR_ID);
    const popup = window.open(url, '_blank');
    const timer = setInterval(() => {
      if (!popup || popup.closed) {
        clearInterval(timer);
        check();
      }
    }, 500);
  };

  const disconnect = async () => {
    await base44.connectors.disconnectAppUser(CONNECTOR_ID);
    setMessage('');
    setState({ loading: false, connected: false, synced: 0, upcoming: 0 });
  };

  const sync = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await base44.functions.invoke('calendarSync', { action: 'sync' });
      const data = res.data || {};
      if (data.connected === false) {
        setState((s) => ({ ...s, connected: false }));
        setError('Reconnect your Google Calendar to sync again.');
      } else {
        setState((s) => ({ ...s, connected: true, synced: data.synced ?? s.synced, upcoming: data.upcoming ?? s.upcoming }));
        setMessage(
          data.added > 0
            ? `${data.added} booking${data.added === 1 ? '' : 's'} added to your Google Calendar.`
            : 'Everything upcoming is already on your Google Calendar.',
        );
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not sync right now');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-black/10 bg-white p-5">
      <p className="flex items-center gap-2 font-display text-[15px] font-extrabold text-brand-black">
        <CalendarCheck className="h-4 w-4 text-brand-orange" /> Google Calendar
      </p>

      {state.loading ? (
        <div className="flex justify-center py-4"><Loader2 className="h-4 w-4 animate-spin text-brand-orange" /></div>
      ) : state.connected ? (
        <>
          <p className="mt-1 text-[12px] leading-relaxed text-brand-ink/50">
            Connected. {state.synced} of {state.upcoming} upcoming booking{state.upcoming === 1 ? '' : 's'} already on your calendar.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              onClick={sync}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-black px-4 py-2.5 text-[12px] font-semibold text-white disabled:opacity-40"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Sync bookings
            </button>
            <button onClick={disconnect} className="rounded-full border border-black/15 px-4 py-2.5 text-[12px] font-semibold text-brand-ink/60">
              Disconnect
            </button>
          </div>
          {message && (
            <p className="mt-3 flex items-center gap-1.5 text-[12px] text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> {message}
            </p>
          )}
        </>
      ) : (
        <>
          <p className="mt-1 text-[12px] leading-relaxed text-brand-ink/50">
            Connect your own Google Calendar and every confirmed booking appears there automatically, as soon as you open this page.
          </p>
          <button
            onClick={connect}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-black px-4 py-2.5 text-[12px] font-semibold text-white"
          >
            <CalendarCheck className="h-3.5 w-3.5" /> Connect Google Calendar
          </button>
        </>
      )}

      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
    </section>
  );
}