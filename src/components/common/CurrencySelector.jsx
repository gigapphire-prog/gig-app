import React from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const currencies = [
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  { code: 'HUF', symbol: 'Ft', label: 'HUF (Ft)' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  { code: 'CNY', symbol: '¥', label: 'CNY (¥)' },
  { code: 'JPY', symbol: '¥', label: 'JPY (¥)' }
];

export function CurrencySelector({ value, onChange, className }) {
  const defaultCurrency = localStorage.getItem('app_currency') || 'USD';
  
  return (
    <Select value={value || defaultCurrency} onValueChange={onChange}>
      <SelectTrigger className={className}>
        <SelectValue placeholder="Currency" />
      </SelectTrigger>
      <SelectContent>
        {currencies.map((currency) => (
          <SelectItem key={currency.code} value={currency.code}>
            {currency.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function formatCurrency(amount, currency = 'USD') {
  const curr = currencies.find(c => c.code === currency) || currencies[0];
  
  if (currency === 'HUF' || currency === 'JPY') {
    return `${Math.round(amount).toLocaleString()} ${curr.symbol}`;
  }
  
  return `${curr.symbol}${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export { currencies };