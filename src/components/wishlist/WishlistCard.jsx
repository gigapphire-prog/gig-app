import React from 'react';
import { motion } from 'framer-motion';
import { Pencil, Trash2, ExternalLink, Flag, CheckCircle } from 'lucide-react';
import { formatCurrency } from '@/components/common/CurrencySelector';
import { useCurrencyToHUF } from '@/components/common/useCurrencyConversion';

const categoryColors = {
  material: 'bg-blue-500/20 text-blue-400',
  subscription: 'bg-purple-500/20 text-purple-400',
  experience: 'bg-green-500/20 text-green-400',
  future_purchase: 'bg-orange-500/20 text-orange-400'
};

const categoryLabels = {
  material: 'Material',
  subscription: 'Subscription',
  experience: 'Experience',
  future_purchase: 'Future'
};

const priorityColors = {
  low: 'text-gray-400',
  medium: 'text-orange-400',
  high: 'text-red-400'
};

const subscriptionLabels = {
  monthly: 'month',
  three_monthly: '3 months',
  yearly: 'year'
};

export default function WishlistCard({ item, onEdit, onDelete, onTogglePurchased, delay = 0 }) {
  const { convertedAmount: priceInHUF } = useCurrencyToHUF(item.price, item.currency);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className={`bg-white/[0.03] border border-white/10 rounded-2xl p-5 hover:border-orange-500/30 transition-all duration-300 group ${item.purchased ? 'opacity-60' : ''}`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${categoryColors[item.category]}`}>
            {categoryLabels[item.category]}
          </span>
          <Flag className={`w-4 h-4 ${priorityColors[item.priority]}`} />
        </div>
        
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {item.link && (
            <a
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
            >
              <ExternalLink className="w-4 h-4 text-gray-400" />
            </a>
          )}
          <button
            onClick={() => onTogglePurchased(item)}
            className="p-1.5 hover:bg-green-500/20 rounded-lg transition-colors"
            title={item.purchased ? 'Mark as not purchased' : 'Mark as purchased'}
          >
            <CheckCircle className={`w-4 h-4 ${item.purchased ? 'text-green-400' : 'text-gray-400'}`} />
          </button>
          <button
            onClick={() => onEdit(item)}
            className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
          >
            <Pencil className="w-4 h-4 text-gray-400" />
          </button>
          <button
            onClick={() => onDelete(item.id)}
            className="p-1.5 hover:bg-red-500/20 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4 text-red-400" />
          </button>
        </div>
      </div>

      <h3 className={`text-lg font-semibold text-white mb-2 ${item.purchased ? 'line-through' : ''}`}>
        {item.name}
      </h3>
      
      {item.notes && (
        <p className="text-sm text-gray-400 mb-4 line-clamp-2">{item.notes}</p>
      )}

      {/* Price - Always visible */}
      <div className="flex flex-col gap-1">
        <div className="flex items-baseline gap-2 flex-wrap">
          <span className="text-2xl font-bold text-orange-500">
            {formatCurrency(item.price || 0, item.currency || 'USD')}
          </span>
          {item.currency !== 'HUF' && priceInHUF && (
            <span className="text-sm text-gray-400">
              ({priceInHUF.toFixed(0)} Ft)
            </span>
          )}
          {item.category === 'subscription' && item.subscription_period && (
            <span className="text-sm text-gray-500">
              / {subscriptionLabels[item.subscription_period]}
            </span>
          )}
        </div>
        
        {item.purchased && (
          <div className="flex items-center gap-2 text-green-400 mt-2">
            <CheckCircle className="w-4 h-4" />
            <span className="text-sm font-medium">Purchased</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}