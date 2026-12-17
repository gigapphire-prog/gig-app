import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';

// Cache for exchange rates (persists for the session)
const exchangeRateCache = {};
const CACHE_DURATION = 3600000; // 1 hour

export function useCurrencyToHUF(amount, currency) {
  const [convertedAmount, setConvertedAmount] = useState(null);
  const [isConverting, setIsConverting] = useState(false);

  useEffect(() => {
    if (!amount || !currency || currency === 'HUF') {
      setConvertedAmount(amount);
      return;
    }

    const cacheKey = `${currency}_HUF`;
    const cachedData = exchangeRateCache[cacheKey];

    // Use cache if valid
    if (cachedData && (Date.now() - cachedData.timestamp) < CACHE_DURATION) {
      setConvertedAmount(amount * cachedData.rate);
      return;
    }

    // Fetch new rate
    const fetchRate = async () => {
      setIsConverting(true);
      try {
        const res = await base44.functions.invoke('aiOps', { action: 'currency_rate', from: currency });
        const rate = res.data?.rate || 1;
        exchangeRateCache[cacheKey] = { rate, timestamp: Date.now() };
        setConvertedAmount(amount * rate);
      } catch (error) {
        console.error('Currency conversion error:', error);
        setConvertedAmount(amount); // Fallback
      } finally {
        setIsConverting(false);
      }
    };

    fetchRate();
  }, [amount, currency]);

  return { convertedAmount, isConverting };
}