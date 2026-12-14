export const TRADES = [
  'HVAC', 'Plumbing', 'Roofing', 'Drywall', 'Electrical', 'Automotive', 'General Labor',
];

// Nationwide city suggestions. Every city and ZIP stays free text.
export const CITY_SUGGESTIONS = [
  'New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego',
  'Dallas', 'San Jose', 'Austin', 'Jacksonville', 'Fort Worth', 'Columbus', 'Charlotte', 'Indianapolis',
  'San Francisco', 'Seattle', 'Denver', 'Washington', 'Boston', 'El Paso', 'Nashville', 'Detroit',
  'Oklahoma City', 'Portland', 'Las Vegas', 'Memphis', 'Louisville', 'Baltimore', 'Milwaukee', 'Albuquerque',
  'Tucson', 'Fresno', 'Sacramento', 'Kansas City', 'Mesa', 'Atlanta', 'Omaha', 'Colorado Springs',
  'Raleigh', 'Miami', 'Long Beach', 'Virginia Beach', 'Oakland', 'Minneapolis', 'Tulsa', 'Tampa',
  'Arlington', 'New Orleans', 'Salt Lake City', 'Boise', 'Des Moines', 'Little Rock', 'Birmingham',
  'Richmond', 'Orlando', 'Pittsburgh', 'Cincinnati', 'St. Louis', 'Cleveland', 'Buffalo', 'Hartford',
  'Providence', 'Manchester', 'Charleston', 'Savannah', 'Baton Rouge', 'Jackson', 'Sioux Falls',
  'Billings', 'Fargo', 'Cheyenne', 'Anchorage', 'Honolulu',
];

export const STATUS_LABELS = {
  draft: 'Draft',
  posted: 'Posted',
  applications_received: 'Applications received',
  worker_selected: 'Worker selected',
  booking_confirmed: 'Booking confirmed',
  on_the_way: 'Worker on the way',
  in_progress: 'In progress',
  completed: 'Completed',
  awaiting_approval: 'Awaiting approval',
  payment_processing: 'Payment processing',
  paid: 'Paid',
  cancelled: 'Cancelled',
  disputed: 'Disputed',
};

export const URGENCY_LABELS = {
  same_day: 'Same day',
  next_day: 'Tomorrow',
  scheduled: 'Scheduled',
  flexible: 'Flexible',
};

export const SCHEDULE_OPTIONS = [
  { value: 'today', label: 'Today (same-day)', days: 0 },
  { value: 'tomorrow', label: 'Tomorrow', days: 1 },
  { value: 'future', label: 'Pick a future date', days: 3 },
  { value: 'week', label: 'One week ahead', days: 7 },
  { value: 'month', label: 'One month ahead', days: 30 },
];

export function money(value) {
  const n = Number(value) || 0;
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
}

export function formatDate(value, withTime = false) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  });
}

export function formatTime(value) {
  if (!value) return '';
  const [h, m] = String(value).split(':');
  if (h === undefined) return value;
  const hour = Number(h);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}:${m || '00'} ${suffix}`;
}

export function isoForSchedule(option, dateValue) {
  const today = new Date();
  if (option === 'today') return today.toISOString().slice(0, 10);
  if (option === 'tomorrow') {
    const d = new Date(today.getTime() + 86400000);
    return d.toISOString().slice(0, 10);
  }
  if (option === 'week') {
    const d = new Date(today.getTime() + 7 * 86400000);
    return d.toISOString().slice(0, 10);
  }
  if (option === 'month') {
    const d = new Date(today.getTime() + 30 * 86400000);
    return d.toISOString().slice(0, 10);
  }
  return dateValue || today.toISOString().slice(0, 10);
}

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function initials(name) {
  return String(name || 'G').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}