import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Heart, Plus, TrendingUp, DollarSign, Calendar, X, Edit2, Trash2, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import DreamTripForm from './DreamTripForm';

export default function DreamTripPlanner() {
  const [showForm, setShowForm] = useState(false);
  const [editingTrip, setEditingTrip] = useState(null);
  const [expanded, setExpanded] = useState(false);

  const queryClient = useQueryClient();

  const { data: dreamTrips = [] } = useQuery({
    queryKey: ['dreamtrips'],
    queryFn: () => base44.entities.DreamTrip.list('-priority')
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.DreamTrip.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dreamtrips'] });
      setShowForm(false);
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.DreamTrip.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dreamtrips'] });
      setEditingTrip(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.DreamTrip.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['dreamtrips'] })
  });

  const handleSave = (data) => {
    if (editingTrip) {
      updateMutation.mutate({ id: editingTrip.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const statusColors = {
    planning: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    saving: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
    booked: 'bg-green-500/20 text-green-300 border-green-500/30',
    completed: 'bg-purple-500/20 text-purple-300 border-purple-500/30'
  };

  const priorityColors = {
    low: 'bg-gray-500/20 text-gray-300',
    medium: 'bg-orange-500/20 text-orange-300',
    high: 'bg-red-500/20 text-red-300'
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-purple-500/10 to-pink-600/5 border border-purple-500/30 rounded-2xl p-6 mb-8"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-500/20 rounded-xl">
            <Heart className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Dream Trip Planner</h2>
            <p className="text-sm text-gray-400">Save and plan for your aspirational travels</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setExpanded(!expanded)}
            variant="outline"
            className="border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
          >
            {expanded ? 'Collapse' : `View ${dreamTrips.length}`}
          </Button>
          <Button
            onClick={() => setShowForm(true)}
            className="bg-purple-500 hover:bg-purple-600 text-white gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Dream Trip
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-3 mt-6"
          >
            {dreamTrips.length === 0 ? (
              <div className="text-center py-8">
                <Heart className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <p className="text-gray-400">No dream trips yet. Start planning your future adventures!</p>
              </div>
            ) : (
              dreamTrips.map((trip, idx) => {
                const progress = trip.target_budget > 0 
                  ? Math.round((trip.saved_amount / trip.target_budget) * 100) 
                  : 0;

                return (
                  <motion.div
                    key={trip.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="bg-white/5 border border-white/10 rounded-xl p-5 hover:border-purple-500/30 transition-all"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold text-white text-lg">{trip.destination}</h3>
                          <span className={`text-xs px-2 py-1 rounded border ${statusColors[trip.status]}`}>
                            {trip.status}
                          </span>
                          <span className={`text-xs px-2 py-1 rounded ${priorityColors[trip.priority]}`}>
                            {trip.priority} priority
                          </span>
                        </div>
                        <p className="text-sm text-gray-400">{trip.country} • {trip.continent}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setEditingTrip(trip)}
                          className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                        >
                          <Edit2 className="w-4 h-4 text-gray-400" />
                        </button>
                        <button
                          onClick={() => deleteMutation.mutate(trip.id)}
                          className="p-2 hover:bg-red-500/20 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4 text-red-400" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {/* Budget Progress */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2 text-sm">
                            <DollarSign className="w-4 h-4 text-green-400" />
                            <span className="text-gray-400">Budget Progress</span>
                          </div>
                          <span className="text-sm font-semibold text-white">
                            {trip.saved_amount.toLocaleString()} / {trip.target_budget.toLocaleString()} {trip.currency}
                          </span>
                        </div>
                        <Progress value={progress} className="h-2" />
                        <p className="text-xs text-gray-500 mt-1">{progress}% saved</p>
                      </div>

                      {/* Trip Details */}
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        {trip.target_date && (
                          <div className="flex items-center gap-2 text-gray-400">
                            <Calendar className="w-4 h-4" />
                            <span>Target: {new Date(trip.target_date).toLocaleDateString()}</span>
                          </div>
                        )}
                        {trip.duration_days && (
                          <div className="flex items-center gap-2 text-gray-400">
                            <TrendingUp className="w-4 h-4" />
                            <span>{trip.duration_days} days</span>
                          </div>
                        )}
                      </div>

                      {/* Interests */}
                      {trip.interests && trip.interests.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {trip.interests.map((interest, i) => (
                            <span key={i} className="text-xs bg-purple-500/20 text-purple-300 px-2 py-1 rounded">
                              {interest}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Notes */}
                      {trip.notes && (
                        <p className="text-sm text-gray-400 italic">"{trip.notes}"</p>
                      )}
                    </div>
                  </motion.div>
                );
              })
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Form Modal */}
      {(showForm || editingTrip) && (
        <DreamTripForm
          trip={editingTrip}
          onSave={handleSave}
          onClose={() => {
            setShowForm(false);
            setEditingTrip(null);
          }}
        />
      )}
    </motion.div>
  );
}