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
        const result = await base44.integrations.Core.InvokeLLM({
          prompt: `Get current exchange rate from ${currency} to HUF (Hungarian Forint). Return only the numeric rate.`,
          add_context_from_internet: true,
          response_json_schema: {
            type: "object",
            properties: {
              rate: { type: "number" }
            }
          }
        });

        const rate = result.rate || 1;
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

export function formatWithHUF(amount, currency) {
  const { convertedAmount, isConverting } = useCurrencyToHUF(amount, currency);

  if (currency === 'HUF') {
    return null; // No conversion needed
  }

  if (isConverting) {
    return '(converting...)';
  }

  if (convertedAmount !== null) {
    return `(${convertedAmount.toFixed(0)} Ft)`;
  }

  return null;
}