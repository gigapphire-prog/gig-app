import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Calendar, Star, Pencil, Trash2, Tag } from 'lucide-react';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';

export default function TripCard({ trip, onEdit, onDelete, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="bg-white/[0.03] border border-white/10 rounded-2xl overflow-hidden hover:border-orange-500/30 transition-all duration-300 group"
    >
      {trip.photo_urls && trip.photo_urls.length > 0 ? (
        <div className="h-40 overflow-hidden">
          <img 
            src={trip.photo_urls[0]} 
            alt={trip.destination}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </div>
      ) : (
        <div className="h-40 bg-gradient-to-br from-orange-500/20 to-orange-600/5 flex items-center justify-center">
          <MapPin className="w-12 h-12 text-orange-500/50" />
        </div>
      )}

      <div className="p-5">
        <div className="flex items-start justify-between mb-2">
          <div>
            <h3 className="text-lg font-semibold text-white">{trip.destination}</h3>
            <p className="text-sm text-gray-400">{trip.country}, {trip.continent}</p>
          </div>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => onEdit(trip)}
              className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
            >
              <Pencil className="w-4 h-4 text-gray-400" />
            </button>
            <button
              onClick={() => onDelete(trip.id)}
              className="p-1.5 hover:bg-red-500/20 rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4 text-red-400" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm text-gray-500 mb-3 flex-wrap">
          {trip.arrival_date && (
            <div className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              <span>{format(new Date(trip.arrival_date), 'MMM d, yyyy')}</span>
            </div>
          )}
          {trip.days_spent > 0 && (
            <div className="flex items-center gap-1 text-orange-400 font-semibold">
              📅 {trip.days_spent} {trip.days_spent === 1 ? 'day' : 'days'}
            </div>
          )}
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map(star => (
              <Star 
                key={star}
                className={`w-3.5 h-3.5 ${star <= (trip.mood_rating || 0) ? 'text-orange-500 fill-orange-500' : 'text-gray-600'}`}
              />
            ))}
          </div>
        </div>

        {trip.highlights && trip.highlights.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {trip.highlights.slice(0, 3).map((highlight, idx) => (
              <Badge
                key={idx}
                className="bg-orange-500/20 text-orange-300 border-orange-500/30 text-xs"
              >
                {highlight}
              </Badge>
            ))}
            {trip.highlights.length > 3 && (
              <Badge className="bg-white/5 text-gray-400 border-white/10 text-xs">
                +{trip.highlights.length - 3}
              </Badge>
            )}
          </div>
        )}

        {trip.notes && (
          <p className="text-sm text-gray-400 line-clamp-2">{trip.notes}</p>
        )}
      </div>
    </motion.div>
  );
}