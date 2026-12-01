import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, Calendar, Star, Edit2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';

export default function TripPreviewCard({ trip, onClose, onEdit }) {
  if (!trip) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        style={{ zIndex: 10000 }}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-y-auto"
        >
          {/* Header Image */}
          {trip.photo_urls && trip.photo_urls.length > 0 && (
            <div className="relative h-64 overflow-hidden rounded-t-2xl">
              <img
                src={trip.photo_urls[0]}
                alt={trip.destination}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#111] via-transparent to-transparent" />
            </div>
          )}

          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-black/70 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>

          {/* Content */}
          <div className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-white mb-1">{trip.destination}</h2>
                <div className="flex items-center gap-2 text-gray-400">
                  <MapPin className="w-4 h-4" />
                  <span>{trip.country} • {trip.continent}</span>
                </div>
              </div>
              <Button
                onClick={() => onEdit(trip)}
                size="sm"
                variant="outline"
                className="border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
              >
                <Edit2 className="w-4 h-4" />
              </Button>
            </div>

            {/* Dates and Days */}
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <Calendar className="w-4 h-4" />
                <span>
                  {format(new Date(trip.arrival_date), 'MMM d, yyyy')} - {format(new Date(trip.departure_date), 'MMM d, yyyy')}
                </span>
              </div>
              <div className="px-3 py-1 bg-orange-500/20 border border-orange-500/30 rounded-lg">
                <span className="text-orange-400 font-semibold">{trip.days_spent} {trip.days_spent === 1 ? 'day' : 'days'}</span>
              </div>
            </div>

            {/* Mood Rating */}
            {trip.mood_rating && (
              <div className="flex items-center gap-2 mb-4">
                <span className="text-sm text-gray-400">Experience:</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        star <= trip.mood_rating
                          ? 'text-orange-500 fill-orange-500'
                          : 'text-gray-600'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Highlights */}
            {trip.highlights && trip.highlights.length > 0 && (
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-gray-400 mb-2">Highlights</h3>
                <div className="flex flex-wrap gap-2">
                  {trip.highlights.map((highlight, index) => (
                    <Badge
                      key={index}
                      className="bg-orange-500/20 text-orange-300 border-orange-500/30"
                    >
                      {highlight}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Notes */}
            {trip.notes && (
              <div>
                <h3 className="text-sm font-semibold text-gray-400 mb-2">Notes & Memories</h3>
                <p className="text-gray-300 leading-relaxed whitespace-pre-wrap">{trip.notes}</p>
              </div>
            )}

            {/* Photo Gallery */}
            {trip.photo_urls && trip.photo_urls.length > 1 && (
              <div className="mt-4">
                <h3 className="text-sm font-semibold text-gray-400 mb-2">Photos</h3>
                <div className="grid grid-cols-3 gap-2">
                  {trip.photo_urls.slice(1).map((url, index) => (
                    <img
                      key={index}
                      src={url}
                      alt={`${trip.destination} photo ${index + 2}`}
                      className="w-full h-24 object-cover rounded-lg"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}