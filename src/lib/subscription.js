import { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';

export const FALLBACK_ACCESS = {
  state: 'none',
  allowed: false,
  label: 'No membership',
  message: 'Start your 3-day free trial to unlock GIG. No card needed during the trial.',
  price: 14.99,
};

export function useSubscription() {
  const [state, setState] = useState({ subscription: null, access: FALLBACK_ACCESS, settings: null, trialUsed: false, loading: true });

  const refresh = useCallback(async () => {
    try {
      const res = await base44.functions.invoke('subscriptionOps', { action: 'status' });
      const data = res.data || {};
      setState({
        subscription: data.subscription || null,
        access: data.access || FALLBACK_ACCESS,
        settings: data.settings || null,
        trialUsed: Boolean(data.trial_used),
        loading: false,
      });
      return data;
    } catch (e) {
      setState((s) => ({ ...s, loading: false }));
      return null;
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return { ...state, refresh };
}

export function countdown(endsAt) {
  if (!endsAt) return '';
  const ms = new Date(endsAt).getTime() - Date.now();
  if (Number.isNaN(ms) || ms <= 0) return 'Ended';
  const days = Math.floor(ms / 86400000);
  const hours = Math.floor((ms % 86400000) / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  return `${minutes}m left`;
}