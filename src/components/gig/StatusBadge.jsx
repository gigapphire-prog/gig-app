const MAP = {
  draft: 'bg-gray-100 text-gray-600 border-gray-200',
  posted: 'bg-blue-50 text-blue-700 border-blue-200',
  applications_received: 'bg-purple-50 text-purple-700 border-purple-200',
  worker_selected: 'bg-purple-50 text-purple-700 border-purple-200',
  booking_confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  on_the_way: 'bg-orange-50 text-orange-700 border-orange-200',
  in_progress: 'bg-orange-50 text-orange-700 border-orange-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  awaiting_approval: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  payment_processing: 'bg-blue-50 text-blue-700 border-blue-200',
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
  disputed: 'bg-red-50 text-red-700 border-red-200',
  pending: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  awaiting_worker_acceptance: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  accepted: 'bg-blue-50 text-blue-700 border-blue-200',
  declined: 'bg-red-50 text-red-700 border-red-200',
  cancelled_by_customer: 'bg-red-50 text-red-700 border-red-200',
  cancelled_by_worker: 'bg-red-50 text-red-700 border-red-200',
  reschedule_requested: 'bg-purple-50 text-purple-700 border-purple-200',
  rescheduled: 'bg-blue-50 text-blue-700 border-blue-200',
  expired: 'bg-gray-100 text-gray-600 border-gray-200',
  on_the_way: 'bg-orange-50 text-orange-700 border-orange-200',
  authorized: 'bg-blue-50 text-blue-700 border-blue-200',
  processing: 'bg-blue-50 text-blue-700 border-blue-200',
  succeeded: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  refunded: 'bg-orange-50 text-orange-700 border-orange-200',
  partially_refunded: 'bg-orange-50 text-orange-700 border-orange-200',
  processed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  denied: 'bg-red-50 text-red-700 border-red-200',
  requested: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  charged: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  recorded: 'bg-blue-50 text-blue-700 border-blue-200',
  waived: 'bg-gray-100 text-gray-600 border-gray-200',
  not_required: 'bg-gray-100 text-gray-600 border-gray-200',
  unpaid: 'bg-gray-100 text-gray-600 border-gray-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  expired: 'bg-orange-50 text-orange-700 border-orange-200',
  suspended: 'bg-red-50 text-red-700 border-red-200',
  not_submitted: 'bg-gray-100 text-gray-600 border-gray-200',
  accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  declined: 'bg-red-50 text-red-700 border-red-200',
  withdrawn: 'bg-gray-100 text-gray-600 border-gray-200',
  open: 'bg-red-50 text-red-700 border-red-200',
  investigating: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  resolved_customer: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  resolved_worker: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  closed: 'bg-gray-100 text-gray-600 border-gray-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  requested: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  recorded: 'bg-blue-50 text-blue-700 border-blue-200',
  new: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  read: 'bg-blue-50 text-blue-700 border-blue-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  past_due: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  promo: 'bg-blue-50 text-blue-700 border-blue-200',
};

import { STATUS_LABELS } from '@/lib/gig';

export default function StatusBadge({ status, label, className = '' }) {
  if (!status) return null;
  const style = MAP[status] || 'bg-gray-100 text-gray-600 border-gray-200';
  const text = label || STATUS_LABELS[status] || String(status).replace(/_/g, ' ');
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold capitalize ${style} ${className}`}>
      {text}
    </span>
  );
}