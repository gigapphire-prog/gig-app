// Default cancellation windows used until an administrator saves their own.
export const DEFAULT_TIERS = [
  { label: 'More than 24 hours before the job', hours_before: 24, fee_percent: 0 },
  { label: 'Between 24 and 12 hours before', hours_before: 12, fee_percent: 20 },
  { label: 'Between 12 and 6 hours before', hours_before: 6, fee_percent: 35 },
  { label: 'Between 6 and 2 hours before', hours_before: 2, fee_percent: 50 },
  { label: 'Less than 2 hours before', hours_before: 0, fee_percent: 75 },
];